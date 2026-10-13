import argparse
from contextlib import contextmanager
import hashlib
import json
import math
import os
import re
from queue import Queue, Empty
from threading import Thread
import subprocess
import sys
import tarfile
import tempfile
import time
import unicodedata
import urllib.request
import wave
from array import array
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
CONFIG = json.loads((ROOT / "scripts/audio-models.json").read_text(encoding="utf-8"))
CONTEXT_LEXICON = ROOT / "scripts/audio/zh-context-lexicon.txt"
CONTEXT_BYTES = CONTEXT_LEXICON.read_bytes()
CONTEXT_PHRASES = tuple(line.split()[0] for line in CONTEXT_BYTES.decode("utf-8").splitlines() if line.strip())
CONTEXT_SHA256 = hashlib.sha256(CONTEXT_BYTES).hexdigest()
WORKER_REQUEST_TIMEOUT = 600
LATIN = "A-Za-zÀ-ÖØ-öø-ÿ"
ENGLISH_SPAN = re.compile(
    rf"[{LATIN}][{LATIN}0-9]*(?:['’\-][{LATIN}0-9]+)*"
    rf"(?:(?:[ \t\r\n]+|[,;:][ \t]+)[{LATIN}0-9]+(?:['’\-][{LATIN}0-9]+)*)*[.!?]?"
)
PERCENT_NUMBER = re.compile(r"([0-9]+(?:\.[0-9]+)?)\s*[%％]")
MELO_PUNCTUATION = str.maketrans({character: "," for character in "—／：；"} |
                               {character: "" for character in "‘’“”《》【】"})


def validate_entries(entries):
    if not isinstance(entries, list) or not entries or len(entries) > 20000:
        raise ValueError("Input must contain 1 to 20000 audio entries")
    ids = set()
    result = []
    for entry in entries:
        if not isinstance(entry, dict):
            raise ValueError("Every audio entry must be an object")
        identifier, language, text = (entry.get(key) for key in ("id", "language", "text"))
        if not isinstance(identifier, str) or not identifier.strip() or len(identifier) > 200:
            raise ValueError("Audio IDs must be nonempty strings of at most 200 characters")
        if identifier in ids:
            raise ValueError(f"Duplicate audio ID: {identifier}")
        if not isinstance(language, str) or language not in CONFIG["voices"]:
            raise ValueError(f"Unsupported language for {identifier}: use en or zh")
        if not isinstance(text, str) or not text.strip() or len(text) > 5000:
            raise ValueError(f"Audio text for {identifier} must contain 1 to 5000 characters")
        text = unicodedata.normalize("NFC", text).strip()
        if language == "zh" and not re.search(r"[\u3400-\u9fff]", text):
            raise ValueError(f"Mandarin input for {identifier} must use Chinese characters, not pinyin")
        if not any(character.isalnum() for character in text):
            raise ValueError(f"Audio text for {identifier} contains no spoken characters")
        ids.add(identifier)
        result.append({"id": identifier, "language": language, "text": text})
    return result


def content_hash(entry, settings):
    value = {"language": entry["language"], "text": entry["text"], "settings": settings}
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()


def spoken_text(entry, model_kind=None):
    if entry["language"] != "zh":
        return entry["text"]
    text = PERCENT_NUMBER.sub(r"百分之\1", entry["text"].replace("〇", "零"))
    if (model_kind or CONFIG["model"].get("kind")) == "melo":
        text = text.translate(MELO_PUNCTUATION)
    return text


def pronunciation_transforms(entry):
    if entry["language"] != "zh":
        return []
    transforms = ["zh-ideographic-zero-v1"] if "〇" in entry["text"] else []
    if PERCENT_NUMBER.search(entry["text"]):
        transforms.append("zh-percent-v1")
    if CONFIG["model"].get("kind") == "melo" and entry["text"].translate(MELO_PUNCTUATION) != entry["text"]:
        transforms.append("zh-melo-punctuation-v1")
    return transforms


def context_pronunciation(entry):
    if entry["language"] != "zh":
        return None
    phrases = [phrase for phrase in CONTEXT_PHRASES if phrase in entry["text"]]
    return {"lexiconSha256": CONTEXT_SHA256, "phrases": phrases} if phrases else None


def speech_segments(entry):
    if entry["language"] != "zh":
        return [{"language": entry["language"], "text": entry["text"]}]
    segments, offset = [], 0
    for match in ENGLISH_SPAN.finditer(entry["text"]):
        if match.start() > offset:
            segments.append({"language": "zh", "text": entry["text"][offset:match.start()]})
        segments.append({"language": "en", "text": match.group()})
        offset = match.end()
    if offset < len(entry["text"]):
        segments.append({"language": "zh", "text": entry["text"][offset:]})
    return segments


def mixed_speech_settings(entry):
    segments = speech_segments(entry)
    if entry["language"] != "zh" or not any(segment["language"] == "en" for segment in segments):
        return None
    return {"policy": "english-spans-piper-linear-pcm-v1", "sampleRate": CONFIG["voices"]["zh"]["sampleRate"],
            "englishEngine": {**CONFIG["engine"], "model": CONFIG["englishModel"]["name"],
                              "modelArchiveSha256": CONFIG["englishModel"]["sha256"], "pipelineVersion": 3},
            "englishVoice": CONFIG["voices"]["en"], "segments": segments}


def aligned_segments(entry, max_units=80):
    from audio.alignment import source_chunks
    return [dict(segment, text=chunk)
            for segment in speech_segments(entry)
            for chunk in (source_chunks(segment['text'], max_units, protected_phrases=CONTEXT_PHRASES)
                          if segment['language'] == 'zh' and any(c.isalnum() for c in segment['text'])
                          else [segment['text']])]


def cached_native_chunk(worker, entry, voice, directory):
    from audio.native_duration import verify_alignment
    settings = {'policy':'exact-context-unit-chunks80-v1', 'voice':voice,
                'modelArchiveSha256':model_for(entry['language'])['sha256'],
                'engine':CONFIG['engine'], 'contextSha256':CONTEXT_SHA256,
                'generatorSha256':file_hash(Path(__file__).resolve()),
                'nativeSha256':file_hash(ROOT/'scripts/audio/native_duration.py'),
                'alignmentSha256':file_hash(ROOT/'scripts/audio/alignment.py'),
                'timingSha256':file_hash(ROOT/'scripts/audio/timing.py')}
    fingerprint = content_hash(entry, settings)
    directory.mkdir(parents=True, exist_ok=True)
    path = directory/(fingerprint+'.wav'); metadata = path.with_suffix('.json')
    try:
        saved = json.loads(metadata.read_text(encoding='utf8'))
        result = {**inspect_wave(path), 'alignment':saved['alignment']}
        evidence = json.loads(path.with_suffix('.timing.json').read_text(encoding='utf8'))
        if (saved['settings'] == settings and saved['text'] == entry['text']
                and saved['wave'] == result and verify_alignment(entry, result, evidence)):
            return path, result
    except (OSError, ValueError, KeyError, TypeError):
        pass
    result = generate_wave(worker, entry, voice, path)
    evidence = json.loads(path.with_suffix('.timing.json').read_text(encoding='utf8'))
    if not verify_alignment(entry, result, evidence):
        raise ValueError('Invalid completed native chunk')
    write_json(metadata, {'settings':settings, 'text':entry['text'], 'wave':result,
                          'alignment':result['alignment']})
    return path, result


def file_hash(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


@contextmanager
def preparation_lock(cache, output):
    directory = cache / ".preparation-locks"
    directory.mkdir(parents=True, exist_ok=True)
    key = hashlib.sha256(str(output.resolve()).casefold().encode()).hexdigest()
    with (directory / (key + ".lock")).open("a+b") as lock:
        lock.seek(0, 2)
        if lock.tell() == 0:
            lock.write(b"0")
            lock.flush()
        lock.seek(0)
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as error:
            raise ValueError("Audio preparation is already running for this output") from error
        try:
            yield
        finally:
            lock.seek(0)
            if os.name == "nt":
                msvcrt.locking(lock.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(lock.fileno(), fcntl.LOCK_UN)


def write_json(path, value, compact=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=None if compact else 2,
                                   separators=(",", ":") if compact else None) + "\n", encoding="utf-8")
    os.replace(temporary, path)


def inspect_wave(path):
    try:
        with wave.open(str(path), "rb") as wav:
            frames, rate, channels, width = (wav.getnframes(), wav.getframerate(), wav.getnchannels(), wav.getsampwidth())
            data = wav.readframes(frames)
    except (wave.Error, EOFError) as error:
        raise ValueError(f"Invalid WAV: {path.name}") from error
    if channels != 1 or width != 2 or rate not in (22050, 24000, 44100) or frames < 480 or len(data) != frames * width:
        raise ValueError(f"Truncated or unsupported WAV: {path.name}")
    samples = array("h", data)
    if sys.byteorder != "little":
        samples.byteswap()
    peak = max(abs(sample) for sample in samples)
    rms = math.sqrt(sum(sample * sample for sample in samples) / frames)
    if peak < 100 or rms < 20:
        raise ValueError(f"Silent WAV: {path.name}")
    return {"durationSeconds": round(frames / rate, 4), "sampleRate": rate, "channels": channels,
            "bytes": path.stat().st_size, "sha256": file_hash(path)}


def model_for(language):
    return CONFIG["englishModel"] if language == "en" else CONFIG["model"]


def download_model(cache, offline, language="zh"):
    model = model_for(language)
    directory = cache / model["directory"]
    required = ([model["file"], "tokens.txt", "MODEL_CARD"] if language == "en" else
                ["model.onnx", "tokens.txt", "lexicon.txt", "LICENSE", "date.fst", "phone.fst", "number.fst"]
                if model.get("kind") == "melo" else
                ["model.int8.onnx", "voices.bin", "tokens.txt", "lexicon-us-en.txt", "lexicon-zh.txt", "LICENSE"])
    if model.get("kind") != "melo":
        required.append("espeak-ng-data/phontab")
    marker = directory / ".verified.json"
    if marker.exists() and all((directory / name).is_file() for name in required):
        verified = json.loads(marker.read_text(encoding="utf-8"))
        if verified.get("archiveSha256") == model["sha256"]:
            return directory
    cache.mkdir(parents=True, exist_ok=True)
    archive = cache / (model["directory"] + ".tar.bz2")
    valid_archive = archive.exists() and archive.stat().st_size == model["bytes"] and file_hash(archive) == model["sha256"]
    if not valid_archive:
        if offline:
            raise ValueError("Verified model archive is unavailable in offline mode; run preparation online once")
        print(f"Downloading verified {model['directory']} ({model['bytes']} bytes)", flush=True)
        temporary = archive.with_name(archive.name + ".download")
        with urllib.request.urlopen(model["url"], timeout=60) as source, temporary.open("wb") as output:
            while chunk := source.read(1024 * 1024):
                output.write(chunk)
        if temporary.stat().st_size != model["bytes"] or file_hash(temporary) != model["sha256"]:
            temporary.unlink(missing_ok=True)
            raise ValueError("Model download checksum did not match the pinned official release")
        os.replace(temporary, archive)
    with tarfile.open(archive, "r:bz2") as bundle:
        for member in bundle.getmembers():
            candidate = (cache / member.name).resolve()
            if not candidate.is_relative_to(directory.resolve()) or member.issym() or member.islnk():
                raise ValueError("Unsafe path or link in model archive")
        bundle.extractall(cache, filter="data")
    if not all((directory / name).is_file() for name in required):
        raise ValueError("Model bundle is missing required files")
    write_json(marker, {"archiveSha256": model["sha256"]})
    return directory


def create_tts(directory, threads, language="zh", *, model_path=None, silence_scale=.2, model_kind=None):
    import sherpa_onnx

    if sherpa_onnx.__version__ != CONFIG["engine"]["version"]:
        raise ValueError("Installed sherpa-onnx version differs from scripts/audio-models.json")
    kind = model_kind or ("piper" if language == "en" else CONFIG["model"].get("kind", "kokoro"))
    if kind == "melo":
        model_config = sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=str(model_path or directory / "model.onnx"),
                tokens=str(directory / "tokens.txt"), lexicon=str(directory / "lexicon.txt")),
            provider="cpu", num_threads=threads, debug=False,
        )
    elif language == "en":
        model_config = sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(
                model=str(model_path or directory / CONFIG["englishModel"]["file"]),
                tokens=str(directory / "tokens.txt"), data_dir=str(directory / "espeak-ng-data"),
            ), provider="cpu", num_threads=threads, debug=False,
        )
    else:
        model_config = sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=str(model_path or directory / "model.int8.onnx"), voices=str(directory / "voices.bin"),
                tokens=str(directory / "tokens.txt"), data_dir=str(directory / "espeak-ng-data"),
                lexicon=",".join([str(CONTEXT_LEXICON)] + [str(directory / name) for name in ["lexicon-us-en.txt", "lexicon-zh.txt"]]),
            ), provider="cpu", num_threads=threads, debug=False,
        )
    config = sherpa_onnx.OfflineTtsConfig(
        model=model_config,
        rule_fsts=(",".join(str(directory / name) for name in (["date.fst", "phone.fst", "number.fst"] if kind == "melo" else ["date-zh.fst", "phone-zh.fst", "number-zh.fst"]))
                   if language == "zh" else ""),
        max_num_sentences=1,
        silence_scale=silence_scale,
    )
    if not config.validate():
        raise ValueError(f"Invalid {language} model configuration")
    return sherpa_onnx.OfflineTts(config)


class NativeTtsWorker:
    def __init__(self, directory, threads, language, aligned=False, command=None, request_timeout=None):
        self.aligned = aligned
        self.request_timeout = request_timeout
        self.diagnostics = tempfile.TemporaryFile()
        self.process = subprocess.Popen(
            command or [sys.executable, "-X", "utf8", "-u", str(Path(__file__).resolve()),
             "--worker", str(directory), "--language", language, "--threads", str(threads),
             *(["--aligned"] if aligned else []),
             *(["--mandarin-candidate", "melo"] if CONFIG["model"].get("kind") == "melo" else [])],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=self.diagnostics,
            encoding="utf-8", bufsize=1, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        self.responses = Queue(maxsize=2)
        self.reader = Thread(target=self._read_responses, daemon=True)
        self.reader.start()
        try:
            response = self._next_response(60)
            if not response or not json.loads(response).get("ready"):
                self.diagnostics.seek(0)
                diagnostic = self.diagnostics.read().decode("utf8", errors="replace")
                raise ValueError(f"Native audio worker failed to initialize: {diagnostic.strip()}")
        except Exception:
            self.close()
            raise

    def _read_responses(self):
        for line in self.process.stdout:
            self.responses.put(line)
        self.responses.put(None)

    def _next_response(self, timeout=None):
        try:
            return self.responses.get(timeout=(self.request_timeout or WORKER_REQUEST_TIMEOUT) if timeout is None else timeout)
        except Empty as error:
            self.process.kill()
            self.process.wait(timeout=5)
            raise ValueError("Native audio worker exceeded its response deadline") from error

    def request_body(self, entry, voice, path):
        return {'entry':entry, 'voice':voice, 'path':str(path)}

    def verify_response(self, entry, response, path):
        return {}

    def write_wave(self, entry, voice, path):
        staging = path.with_name(path.stem + ".native-tmp.wav") if self.aligned else path.with_name(path.name + ".native-tmp")
        offset = self.diagnostics.seek(0, 2)
        try:
            self.process.stdin.write(json.dumps(self.request_body(entry, voice, staging)) + "\n")
            self.process.stdin.flush()
            line = self._next_response()
            self.diagnostics.seek(offset)
            warning = self.diagnostics.read().decode("utf-8", errors="replace")
            if not line:
                code = self.process.wait(timeout=5)
                raise ValueError(f"Native audio worker exited while generating {entry['id']} (exit {code}): {warning.strip()}")
            response = json.loads(line)
            if "error" in response:
                raise ValueError(response["error"])
            extra = self.verify_response(entry, response, staging)
            if self.aligned:
                from audio.native_duration import verify_alignment
                inspected = inspect_wave(staging)
                result = {**inspected, "alignment": response["alignment"]}
                evidence = json.loads(staging.with_suffix(".timing.json").read_text(encoding="utf8"))
                if not verify_alignment(entry, result, evidence):
                    raise ValueError("Native worker timing evidence is invalid")
                promote_wave(staging, path, warning, entry["id"])
                os.replace(staging.with_suffix(".timing.json"), path.with_suffix(".timing.json"))
                return result
            return {**promote_wave(staging, path, warning, entry["id"]), **extra}
        finally:
            staging.unlink(missing_ok=True)
            if self.aligned:
                staging.with_suffix(".timing.json").unlink(missing_ok=True)

    def preflight(self, entry):
        if not self.aligned:
            raise ValueError("Timing preflight requires an aligned worker")
        offset = self.diagnostics.seek(0, 2)
        self.process.stdin.write(json.dumps({"action": "plan", "entry": entry}) + "\n")
        self.process.stdin.flush()
        line = self._next_response(30)
        self.diagnostics.seek(offset)
        warning = self.diagnostics.read().decode("utf8", errors="replace")
        if not line:
            raise ValueError("Native timing worker exited during source mapping")
        response = json.loads(line)
        if "error" in response or re.search(r"Skip unknown phonemes|Skip OOV token|Ignore OOV", warning):
            raise ValueError(response.get("error", f"Native frontend dropped a phoneme: {warning.strip()}"))
        return response

    def close(self):
        try:
            self.process.stdin.close()
        except BrokenPipeError:
            pass
        try:
            self.process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait()
        finally:
            self.reader.join(timeout=5)
            self.process.stdout.close()
            self.diagnostics.close()


class QwenTtsWorker(NativeTtsWorker):
    def __init__(self, model, python, quant_libraries, speaker):
        self.speaker = speaker
        super().__init__(None, 2, 'zh', command=[str(python), '-X', 'utf8', '-u',
            str(ROOT/'scripts/audio/qwen_worker.py'), '--model', str(model),
            '--quant-libraries', str(quant_libraries), '--speaker', speaker], request_timeout=250)

    def request_body(self, entry, voice, path):
        from audio.acoustic_alignment import normalization_plan
        from audio.alignment import source_units
        if entry['language'] != 'zh' or len(source_units(entry['text'])) > 80:
            raise ValueError('Qwen preparation requires a bounded Mandarin fragment')
        spoken, _ = normalization_plan(entry['text'].strip())
        spoken += getattr(self, 'spoken_suffix', '')
        return {**super().request_body(entry, voice, path), 'spokenText':spoken,
                'seed':getattr(self, 'generation_seed', 41)}

    def write_wave(self, entry, voice, path, *, start_variant=0):
        from audio import qwen_worker
        self.spoken_suffix = ''
        variants = ((41,''),(41,'。'),(42,''),(42,'。')) if qwen_worker.generation_limits(entry)[1] < 65 else ((41,''),)
        if type(start_variant) is not int or not 0 <= start_variant < len(variants):
            raise ValueError('Invalid bounded Qwen candidate index')
        self.active_request = True
        try:
            for index, (seed, suffix) in enumerate(variants[start_variant:], start_variant):
                self.generation_seed, self.spoken_suffix = seed, suffix
                try:
                    return super().write_wave(entry, voice, path)
                except ValueError as error:
                    if (index == len(variants)-1
                            or not any(reason in str(error) for reason in ('codec limit reached', 'word budget'))):
                        raise
        finally:
            self.spoken_suffix = ''
            self.generation_seed = 41
            self.active_request = False

    def verify_response(self, entry, response, path):
        from audio import qwen_worker
        inspected = inspect_wave(path)
        provenance = response.get('provenance', {})
        request = self.request_body(entry, {}, path)
        identity = qwen_worker.validate_request(request)
        cap, max_seconds = qwen_worker.generation_limits(entry)
        recorded_seed = provenance.get('seed') if isinstance(provenance, dict) else None
        expected_seed = (getattr(self, 'generation_seed', 41) if getattr(self, 'active_request', False)
                         else recorded_seed if max_seconds < 65 and recorded_seed in (41, 42) else 41)
        if isinstance(provenance, dict) and not getattr(self, 'active_request', False) and max_seconds < 65:
            alternate = {**request, 'spokenText':request['spokenText']+'。'}
            alternate_identity = qwen_worker.validate_request(alternate)
            if provenance.get('spokenSha256') == alternate_identity['spokenSha256']:
                identity = alternate_identity
        with wave.open(str(path), 'rb') as wav:
            frames = wav.getnframes()
        expected = {**identity, 'model':qwen_worker.MODEL, 'revision':qwen_worker.REVISION,
                    'speaker':self.speaker, 'sampleRate':24000, 'frames':frames,
                    'wavSha256':inspected['sha256'], 'nativeWordAlignment':False, 'listeningAccepted':False,
                    'inventorySha256':file_hash(ROOT/'scripts/audio/qwen-model-inventory.json'),
                    'instructSha256':hashlib.sha256(qwen_worker.INSTRUCTION.encode()).hexdigest(),
                    'quantization':'NF4-double-bfloat16', 'quantizedLinearLayers':234, 'seed':expected_seed}
        codec = provenance.get('codecFrames') if isinstance(provenance, dict) else None
        if (not response.get('ok') or not isinstance(provenance, dict)
                or any(provenance.get(key) != value for key,value in expected.items())
                or not isinstance(codec, list) or len(codec) != 1
                or isinstance(codec[0], bool) or not isinstance(codec[0], int) or not 0 < codec[0] < cap
                or frames > 24000*max_seconds
                or ('maxNewTokens' in provenance and provenance['maxNewTokens'] != cap)):
            raise ValueError('Qwen worker source/PCM provenance mismatch')
        return {'provenance':provenance}


def promote_wave(staging, path, warning, identifier):
    if re.search(r"Skip unknown phonemes|Skip OOV token|Ignore OOV", warning):
        raise ValueError(f"TTS frontend dropped a phoneme for {identifier}: {warning.strip()}")
    if warning:
        print(warning, end="", file=sys.stderr)
    inspected = inspect_wave(staging)
    os.replace(staging, path)
    return inspected


def generate_wave(worker, entry, voice, path):
    return worker.write_wave(entry, voice, path)


def join_waves(sources, path, rate):
    samples = array("h")
    for source in sources:
        inspect_wave(source)
        with wave.open(str(source), "rb") as wav:
            source_rate = wav.getframerate()
            pcm = array("h", wav.readframes(wav.getnframes()))
        if sys.byteorder != "little":
            pcm.byteswap()
        if source_rate == rate:
            samples.extend(pcm)
        else:
            for index in range(round(len(pcm) * rate / source_rate)):
                position = index * source_rate / rate
                left = min(int(position), len(pcm) - 1)
                right = min(left + 1, len(pcm) - 1)
                fraction = position - left
                samples.append(round(pcm[left] * (1 - fraction) + pcm[right] * fraction))
    temporary = path.with_name(path.name + ".tmp")
    try:
        if sys.byteorder != "little":
            samples.byteswap()
        with wave.open(str(temporary), "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(rate)
            wav.writeframes(samples.tobytes())
        return promote_wave(temporary, path, "", path.name)
    finally:
        temporary.unlink(missing_ok=True)


def compose_measured_wave(entry, parts, path, rate):
    from audio.alignment import source_units, utf16_offset
    text = entry['text']
    if (not isinstance(text, str) or not text or text != unicodedata.normalize('NFC', text).strip()
            or rate not in (22050, 24000, 44100) or not isinstance(parts, list) or not parts
            or any(not isinstance(part, dict) or not isinstance(part.get('text'), str) for part in parts)
            or ''.join(part['text'] for part in parts) != text):
        raise ValueError('Measured segments must preserve the complete source')
    tokens, segments, sources, source_offset, output_offset = [], [], [], 0, 0
    try:
        for part in parts:
            if 'file' not in part:
                if source_units(part['text']) or 'alignment' in part:
                    raise ValueError('An unspoken gap must contain only punctuation/whitespace')
                source_offset += len(part['text'].encode('utf-16-le')) // 2
                continue
            source, alignment = Path(part['file']), part['alignment']
            sources.append(source)
            inspected = inspect_wave(source)
            with wave.open(str(source), 'rb') as wav:
                frames, source_rate = wav.getnframes(), wav.getframerate()
            if (alignment['schemaVersion'] != 1
                    or alignment['method'] not in ('native-duration-v1', 'acoustic-forced-v1')
                    or alignment['textSha256'] != hashlib.sha256(part['text'].encode()).hexdigest()
                    or alignment['wavSha256'] != inspected['sha256']):
                raise ValueError('Segment source/WAV identity differs from measured alignment')
            expected = [(utf16_offset(part['text'], u.start), utf16_offset(part['text'], u.end))
                        for u in source_units(part['text'])]
            measured = alignment['tokens']
            if not expected or [(t['startOffset'], t['endOffset']) for t in measured] != expected:
                raise ValueError('Incomplete measured segment coverage')
            output_frames, previous = round(frames * rate / source_rate), 0
            for token in measured:
                start, end = token['startSeconds'], token['endSeconds']
                if (any(isinstance(token[k], bool) or not isinstance(token[k], int)
                        for k in ('startOffset', 'endOffset'))
                        or any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v)
                               for v in (start, end))
                        or not previous <= start < end <= frames / source_rate + .000001):
                    raise ValueError('Invalid measured segment timing')
                left, right = min(round(start * rate), output_frames), min(round(end * rate), output_frames)
                if right <= left:
                    raise ValueError('Measured token disappears on the output sample grid')
                tokens.append({'startOffset': source_offset + token['startOffset'],
                               'endOffset': source_offset + token['endOffset'],
                               'startSeconds': (output_offset + left) / rate,
                               'endSeconds': (output_offset + right) / rate})
                previous = end
            segments.append({'sourceSha256': alignment['textSha256'], 'wavSha256': inspected['sha256'],
                             'method': alignment['method'], 'sampleRate': source_rate, 'frames': frames,
                             'outputFrames': output_frames, 'outputStartFrame': output_offset,
                             'sourceStartOffset': source_offset})
            source_offset += len(part['text'].encode('utf-16-le')) // 2
            output_offset += output_frames
        if [(t['startOffset'], t['endOffset']) for t in tokens] != [
                (utf16_offset(text, u.start), utf16_offset(text, u.end)) for u in source_units(text)]:
            raise ValueError('Measured segment boundaries split a source unit')
        with tempfile.TemporaryDirectory(prefix='measured-audio-', dir=path.parent) as temporary:
            staging = Path(temporary) / 'joined.wav'
            inspected = join_waves(sources, staging, rate)
            with wave.open(str(staging), 'rb') as wav:
                if wav.getnframes() != output_offset:
                    raise ValueError('Joined waveform length differs from measured segments')
            if any(file_hash(source) != segment['wavSha256'] for source, segment in zip(sources, segments)):
                raise ValueError('Source waveform changed during composition')
            os.replace(staging, path)
    except (KeyError, TypeError, IndexError, OverflowError) as error:
        raise ValueError('Malformed measured segments') from error
    return {'wave': inspected, 'segments': segments,
            'alignment': {'schemaVersion': 1, 'method': 'measured-composite-v1',
                          'textSha256': hashlib.sha256(text.encode()).hexdigest(),
                          'wavSha256': inspected['sha256'], 'tokens': tokens}}


def generate_mixed_wave(workers, entry, mixed, path, cache, threads, offline, aligned=False):
    with tempfile.TemporaryDirectory(prefix="mixed-audio-", dir=path.parent) as temporary:
        sources, parts = [], []
        source_offset = 0
        segments = aligned_segments(entry) if aligned else mixed['segments']
        namespace = hashlib.sha256(str(path.parent.resolve()).casefold().encode()).hexdigest()
        for index, segment in enumerate(segments):
            if not any(character.isalnum() for character in segment["text"]):
                source_offset += len(segment["text"].encode("utf-16-le")) // 2
                continue
            language = segment["language"]
            if language not in workers:
                workers[language] = NativeTtsWorker(download_model(cache, offline, language), threads, language, aligned=True) if aligned else NativeTtsWorker(download_model(cache, offline, language), threads, language)
            source = Path(temporary) / f"{index}.wav"
            chunk = {"id": f"{entry['id']}-segment-{index}", **segment}
            if aligned:
                source, _ = cached_native_chunk(workers[language], chunk, CONFIG['voices'][language],
                                                 cache/'.aligned-chunks'/namespace)
            else:
                generate_wave(workers[language], chunk, CONFIG['voices'][language], source)
            sources.append(source)
            if aligned:
                parts.append((source_offset, json.loads(source.with_suffix(".timing.json").read_text(encoding="utf8"))))
            source_offset += len(segment["text"].encode("utf-16-le")) // 2
        staging = Path(temporary)/'joined.wav'
        inspected = join_waves(sources, staging, mixed["sampleRate"])
        if not aligned:
            os.replace(staging, path)
            return inspected
        from audio.native_duration import digest, aligned_tokens, verify_alignment
        evidence = {"schemaVersion": 1, "modelSha256": {}, "textSha256": hashlib.sha256(entry["text"].encode()).hexdigest(),
                    "sampleRate": mixed["sampleRate"], "frames": round(inspected["durationSeconds"] * mixed["sampleRate"]),
                    "wavSha256": inspected["sha256"], "batches": [], "units": [], "segments": []}
        with wave.open(str(staging), "rb") as wav:
            evidence["frames"] = wav.getnframes()
        for offset, part in parts:
            first = len(evidence["batches"])
            evidence["batches"].extend(part["batches"])
            evidence["units"].extend([[start+offset, end+offset, first+bi, left, first+last, right]
                                      for start, end, bi, left, last, right in part["units"]])
            evidence["modelSha256"][str(part["sampleRate"])] = part["modelSha256"]
            evidence["segments"].append({"firstBatch": first, "endBatch": len(evidence["batches"]),
                                         "sampleRate": part["sampleRate"], "frames": part["frames"],
                                         "outputFrames": round(part["frames"] * mixed["sampleRate"] / part["sampleRate"])})
        result = {**inspected, "alignment": {"schemaVersion": 1, "method": "native-duration-v1", "textSha256": evidence["textSha256"],
                   "wavSha256": inspected["sha256"], "evidenceSha256": digest(evidence), "tokens": aligned_tokens(evidence)}}
        if not verify_alignment(entry, result, evidence):
            raise ValueError("Mixed audio timing evidence is invalid")
        write_json(staging.with_suffix('.timing.json'), evidence)
        os.replace(staging, path)
        os.replace(staging.with_suffix('.timing.json'), path.with_suffix('.timing.json'))
        return result


def synthesize_wave(tts, entry, voice, path):
    import numpy as np
    audio = tts.generate(text=spoken_text(entry), sid=voice["sid"], speed=voice["speed"])
    samples = np.asarray(audio.samples, dtype=np.float32)
    if audio.sample_rate != voice["sampleRate"] or samples.size < 480 or not np.all(np.isfinite(samples)):
        raise ValueError(f"TTS produced invalid audio for {entry['id']}")
    temporary = path.with_name(path.name + ".tmp")
    with wave.open(str(temporary), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(audio.sample_rate)
        wav.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
    inspected = inspect_wave(temporary)
    os.replace(temporary, path)
    return inspected


def prepare(entries, output, cache, threads=2, offline=False, verify_only=False, url_prefix="/audio", aligned=False, split_alignment=False):
    if split_alignment and not aligned:
        raise ValueError('Split alignment requires --aligned')
    workers = {}
    try:
        with preparation_lock(cache, output):
            if aligned and not verify_only:
                preflight_entries(entries, cache, threads, offline, workers)
            return prepare_entries(entries, output, cache, threads, offline, verify_only, url_prefix, workers, aligned, split_alignment)
    finally:
        for worker in workers.values():
            worker.close()


def preflight_entries(entries, cache, threads, offline, workers):
    results, start = [], time.monotonic()
    for entry in validate_entries(entries):
        units, batches = 0, 0
        for segment in aligned_segments(entry):
            if not any(character.isalnum() for character in segment["text"]):
                continue
            language = segment["language"]
            if language not in workers:
                workers[language] = NativeTtsWorker(download_model(cache, offline, language), threads, language, aligned=True)
            result = workers[language].preflight({"id": entry["id"], **segment})
            units += result["units"]
            batches += result["batches"]
        results.append({"id": entry["id"], "units": units, "batches": batches})
    summary = {"entries": len(results), "units": sum(r["units"] for r in results),
               "nativeBatches": sum(r["batches"] for r in results), "seconds": round(time.monotonic()-start, 2)}
    print(json.dumps({"alignmentPreflight": summary}), flush=True)
    return {"summary": summary, "entries": results}


def prepare_entries(entries, output, cache, threads, offline, verify_only, url_prefix, tts, aligned=False, split_alignment=False):
    entries = validate_entries(entries)
    engine = {"name": CONFIG["engine"]["name"], "version": CONFIG["engine"]["version"],
              "models": {language: {"model": model_for(language).get("name", CONFIG["engine"]["model"]),
                                    "modelArchiveSha256": model_for(language)["sha256"]}
                         for language in ("en", "zh")}}
    output.mkdir(parents=True, exist_ok=True)
    assets, generated, skipped = [], 0, 0
    start = time.monotonic()
    for position, entry in enumerate(entries, 1):
        voice = CONFIG["voices"][entry["language"]]
        language = entry["language"]
        asset_engine = {**CONFIG["engine"], **engine["models"][language]}
        settings = {**asset_engine, "voice": voice["name"], "sid": voice["sid"], "speed": voice["speed"],
                    "pipelineVersion": 3 if language == "en" else 2}
        if aligned:
            settings.update(pipelineVersion=4, alignment="native-duration-v1", onnxVersion="1.20.1",
                            onnxruntimeVersion="1.24.4", silenceScale=voice.get("silenceScale", .2))
            if language == 'zh':
                settings['chunkPolicy'] = 'exact-context-unit-chunks80-v1'
            if language == 'zh' and CONFIG['model'].get('kind') == 'melo':
                settings.update(pipelineVersion=6, amplitudeNormalization='utterance-peak-0.9-signal-floor-v1',
                                noiseScale=voice.get('noiseScale',0))
        spoken = spoken_text(entry)
        if spoken != entry["text"]:
            settings["spokenText"] = spoken
            settings["pronunciationTransforms"] = pronunciation_transforms(entry)
        context = context_pronunciation(entry)
        if context:
            settings["contextPronunciation"] = context
        mixed = mixed_speech_settings(entry)
        if mixed and aligned:
            mixed = {**mixed, "policy": "english-spans-piper-linear-pcm-native-duration-v1",
                     "englishEngine": {**mixed["englishEngine"], "pipelineVersion": 4,
                                       "alignment": "native-duration-v1"}}
        if mixed:
            settings["mixedSpeech"] = mixed
        fingerprint = content_hash(entry, settings)
        provenance = {"language": language, "text": entry["text"], "contentHash": fingerprint,
                      "source": "local-tts", "voice": voice["name"], "locale": voice["locale"],
                      "synthetic": True, "engine": asset_engine}
        optional = {"spokenText": spoken if spoken != entry["text"] else None,
                    "pronunciationTransforms": settings.get("pronunciationTransforms"),
                    "contextPronunciation": context, "mixedSpeech": mixed,
                    "mixedVoices": {key: CONFIG["voices"][key]["name"] for key in ("zh", "en")} if mixed else None}
        directory = output / entry["language"]
        directory.mkdir(exist_ok=True)
        path = directory / (fingerprint + ".wav")
        metadata_path = path.with_suffix(".json")
        metadata = None
        if path.exists() and metadata_path.exists():
            try:
                cached = json.loads(metadata_path.read_text(encoding="utf-8"))
                inspected = inspect_wave(path)
                if (isinstance(cached, dict)
                        and all(cached.get(key) == value for key, value in {**provenance, **inspected}.items())
                        and all(cached.get(key) == value if value is not None else key not in cached
                                for key, value in optional.items())
                        and cached.get("synthetic") is True and "id" not in cached
                        and cached.get("reviewStatus") in ("pending", "reviewed")):
                    metadata = {**cached, **inspected}
                    if aligned:
                        from audio.native_duration import verify_alignment
                        evidence = json.loads(path.with_suffix(".timing.json").read_text(encoding="utf8"))
                        if not verify_alignment(entry, metadata, evidence):
                            metadata = None
            except (ValueError, OSError):
                metadata = None
        if metadata is None:
            if verify_only:
                raise ValueError(f"Missing, corrupt or stale audio asset for {entry['id']}")
            chunked = aligned and language == 'zh' and len(aligned_segments(entry)) > 1
            if mixed or chunked:
                segmented = mixed or {'segments':aligned_segments(entry), 'sampleRate':voice['sampleRate']}
                inspected = generate_mixed_wave(tts, entry, segmented, path, cache, threads, offline, aligned=True) if aligned else generate_mixed_wave(tts, entry, segmented, path, cache, threads, offline)
            else:
                if language not in tts:
                    tts[language] = NativeTtsWorker(download_model(cache, offline, language), threads, language, aligned=True) if aligned else NativeTtsWorker(download_model(cache, offline, language), threads, language)
                inspected = generate_wave(tts[language], entry, voice, path)
            metadata = {"language": entry["language"], "text": entry["text"],
                        "src": f"{url_prefix.rstrip('/')}/{entry['language']}/{fingerprint}.wav",
                        "contentHash": fingerprint, **inspected, "source": "local-tts", "voice": voice["name"],
                        "locale": voice["locale"], "synthetic": True, "reviewStatus": "pending", "engine": asset_engine}
            if spoken != entry["text"]:
                metadata.update(spokenText=spoken, pronunciationTransforms=settings["pronunciationTransforms"])
            if context:
                metadata["contextPronunciation"] = context
            if mixed:
                metadata["mixedVoices"] = {key: CONFIG["voices"][key]["name"] for key in ("zh", "en")}
                metadata["mixedSpeech"] = mixed
            write_json(metadata_path, metadata)
            generated += 1
        else:
            skipped += 1
        metadata["src"] = f"{url_prefix.rstrip('/')}/{entry['language']}/{fingerprint}.wav"
        assets.append({**metadata, "id": entry["id"]})
        if generated and (position % 10 == 0 or position == len(entries)):
            print(f"Audio {position}/{len(entries)}: generated={generated}, reused={skipped}", flush=True)
    if split_alignment:
        assets = [{**{key: value for key, value in asset.items() if key != 'alignment'},
                   'alignmentSrc': asset['src'].removesuffix('.wav')+'.json',
                   'alignmentSha256': file_hash(output / asset['language'] / (asset['contentHash']+'.json'))}
                  for asset in assets]
    manifest = {"schemaVersion": 1, "engine": engine, "assets": assets}
    if verify_only:
        try:
            published = json.loads((output / "manifest.json").read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            raise ValueError("Missing or invalid audio manifest") from error
        if published != manifest:
            raise ValueError("Published audio manifest does not match verified input and WAV files")
    else:
        write_json(output / "manifest.json", manifest, compact=aligned)
    print(json.dumps({"entries": len(entries), "generated": generated, "reused": skipped,
                      "seconds": round(time.monotonic() - start, 2), "verifiedOnly": verify_only}, ensure_ascii=False), flush=True)
    return manifest


def main():
    parser = argparse.ArgumentParser(description="Prepare static English/Mandarin synthetic lesson audio locally")
    parser.add_argument("--input", type=Path, default=ROOT / "scripts/audio-input.json")
    parser.add_argument("--output", type=Path, default=ROOT / "apps/web/public/audio")
    parser.add_argument("--cache", type=Path, default=ROOT / ".data/audio-models")
    parser.add_argument("--threads", type=int, choices=range(1, 9), default=2)
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--verify-only", action="store_true")
    parser.add_argument("--aligned", action="store_true", help="Generate WAVs and native word/character timing together")
    parser.add_argument('--split-alignment', action='store_true', help='Keep verified timings in hashed per-asset metadata instead of the whole catalog')
    parser.add_argument("--alignment-preflight-only", type=Path, help="Audit all native source mappings without generating WAVs; save the report")
    parser.add_argument("--mandarin-candidate", choices=["melo"], help="Use a pinned Mandarin candidate for an aligned preparation/probe")
    parser.add_argument("--url-prefix", default="/audio")
    parser.add_argument("--worker", type=Path, help=argparse.SUPPRESS)
    parser.add_argument("--language", choices=["en", "zh"], default="zh", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.mandarin_candidate:
        if not (args.aligned or args.alignment_preflight_only):
            parser.error("Mandarin candidate preparation requires --aligned or --alignment-preflight-only")
        candidate = CONFIG["mandarinCandidates"][args.mandarin_candidate]
        CONFIG["model"], CONFIG["voices"]["zh"] = candidate["model"], candidate["voice"]
        CONFIG["engine"]["model"] = candidate["model"]["name"]
    try:
        if args.worker:
            if args.aligned:
                from audio.native_duration import AlignedTts
                tts = AlignedTts(sys.modules[__name__], args.worker, args.language, args.threads,
                                 args.worker / ".native-duration-v1")
            else:
                tts = create_tts(args.worker, args.threads, args.language)
            print(json.dumps({"ready": True}), flush=True)
            for line in sys.stdin:
                try:
                    request = json.loads(line)
                    if args.aligned:
                        if request.get("action") == "plan":
                            batches, units = tts.plan(request["entry"])
                            budget = 2048 if tts.kind == "melo" else 511 if tts.kind == "kokoro" else 12000
                            if any(batch.shape[1] > budget for batch in batches):
                                raise ValueError("Native batch exceeds pinned style budget")
                            print(json.dumps({"ok": True, "units": len(units), "batches": len(batches),
                                              "maxTokens": max(batch.shape[1] for batch in batches)}), flush=True)
                        else:
                            result = tts.write_wave(request["entry"], request["voice"], Path(request["path"]))
                            print(json.dumps({"ok": True, "alignment": result["alignment"]}), flush=True)
                    else:
                        synthesize_wave(tts, request["entry"], request["voice"], Path(request["path"]))
                        print(json.dumps({"ok": True}), flush=True)
                except Exception as error:
                    print(json.dumps({"error": str(error)}), flush=True)
            return 0
        entries = json.loads(args.input.read_text(encoding="utf-8-sig"))
        if args.alignment_preflight_only:
            workers = {}
            try:
                report = preflight_entries(entries, args.cache.resolve(), args.threads, args.offline, workers)
                report.update(inputSha256=file_hash(args.input), configSha256=file_hash(ROOT / "scripts/audio-models.json"))
                write_json(args.alignment_preflight_only.resolve(), report)
            finally:
                for worker in workers.values():
                    worker.close()
            return 0
        prepare(entries, args.output.resolve(), args.cache.resolve(), args.threads, args.offline, args.verify_only, args.url_prefix, args.aligned, args.split_alignment)
    except (ValueError, OSError, ImportError) as error:
        print(f"Audio preparation failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
