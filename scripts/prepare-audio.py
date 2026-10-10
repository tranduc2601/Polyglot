import argparse
import hashlib
import json
import math
import os
import re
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
CONFIG = json.loads((ROOT / "scripts/audio-models.json").read_text(encoding="utf-8"))
CONTEXT_LEXICON = ROOT / "scripts/audio/zh-context-lexicon.txt"
CONTEXT_BYTES = CONTEXT_LEXICON.read_bytes()
CONTEXT_PHRASES = tuple(line.split()[0] for line in CONTEXT_BYTES.decode("utf-8").splitlines() if line.strip())
CONTEXT_SHA256 = hashlib.sha256(CONTEXT_BYTES).hexdigest()
LATIN = "A-Za-zÀ-ÖØ-öø-ÿ"
ENGLISH_SPAN = re.compile(
    rf"[{LATIN}][{LATIN}0-9]*(?:['’\-][{LATIN}0-9]+)*"
    rf"(?:(?:[ \t\r\n]+|[,;:][ \t]+)[{LATIN}0-9]+(?:['’\-][{LATIN}0-9]+)*)*[.!?]?"
)
PERCENT_NUMBER = re.compile(r"([0-9]+(?:\.[0-9]+)?)\s*[%％]")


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


def spoken_text(entry):
    if entry["language"] != "zh":
        return entry["text"]
    return PERCENT_NUMBER.sub(r"百分之\1", entry["text"].replace("〇", "零"))


def pronunciation_transforms(entry):
    if entry["language"] != "zh":
        return []
    transforms = ["zh-ideographic-zero-v1"] if "〇" in entry["text"] else []
    if PERCENT_NUMBER.search(entry["text"]):
        transforms.append("zh-percent-v1")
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
    return {"policy": "english-spans-piper-linear-pcm-v1", "sampleRate": 24000,
            "englishEngine": {**CONFIG["engine"], "model": CONFIG["englishModel"]["name"],
                              "modelArchiveSha256": CONFIG["englishModel"]["sha256"], "pipelineVersion": 3},
            "englishVoice": CONFIG["voices"]["en"], "segments": segments}


def file_hash(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temporary, path)


def inspect_wave(path):
    try:
        with wave.open(str(path), "rb") as wav:
            frames, rate, channels, width = (wav.getnframes(), wav.getframerate(), wav.getnchannels(), wav.getsampwidth())
            data = wav.readframes(frames)
    except (wave.Error, EOFError) as error:
        raise ValueError(f"Invalid WAV: {path.name}") from error
    if channels != 1 or width != 2 or rate not in (22050, 24000) or frames < 480 or len(data) != frames * width:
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
                ["model.int8.onnx", "voices.bin", "tokens.txt", "lexicon-us-en.txt", "lexicon-zh.txt", "LICENSE"])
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


def create_tts(directory, threads, language="zh"):
    import sherpa_onnx

    if sherpa_onnx.__version__ != CONFIG["engine"]["version"]:
        raise ValueError("Installed sherpa-onnx version differs from scripts/audio-models.json")
    if language == "en":
        model_config = sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(
                model=str(directory / CONFIG["englishModel"]["file"]),
                tokens=str(directory / "tokens.txt"), data_dir=str(directory / "espeak-ng-data"),
            ), provider="cpu", num_threads=threads, debug=False,
        )
    else:
        model_config = sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=str(directory / "model.int8.onnx"), voices=str(directory / "voices.bin"),
                tokens=str(directory / "tokens.txt"), data_dir=str(directory / "espeak-ng-data"),
                lexicon=",".join([str(CONTEXT_LEXICON)] + [str(directory / name) for name in ["lexicon-us-en.txt", "lexicon-zh.txt"]]),
            ), provider="cpu", num_threads=threads, debug=False,
        )
    config = sherpa_onnx.OfflineTtsConfig(
        model=model_config,
        rule_fsts=(",".join(str(directory / name) for name in ["date-zh.fst", "phone-zh.fst", "number-zh.fst"])
                   if language == "zh" else ""),
        max_num_sentences=1,
    )
    if not config.validate():
        raise ValueError(f"Invalid {language} model configuration")
    return sherpa_onnx.OfflineTts(config)


class NativeTtsWorker:
    def __init__(self, directory, threads, language):
        self.diagnostics = tempfile.TemporaryFile()
        self.process = subprocess.Popen(
            [sys.executable, "-X", "utf8", "-u", str(Path(__file__).resolve()),
             "--worker", str(directory), "--language", language, "--threads", str(threads)],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=self.diagnostics,
            encoding="utf-8", bufsize=1, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        try:
            response = self.process.stdout.readline()
            if not response or not json.loads(response).get("ready"):
                raise ValueError("Native audio worker failed to initialize")
        except Exception:
            self.close()
            raise

    def write_wave(self, entry, voice, path):
        staging = path.with_name(path.name + ".native-tmp")
        offset = self.diagnostics.seek(0, 2)
        try:
            self.process.stdin.write(json.dumps({"entry": entry, "voice": voice, "path": str(staging)}) + "\n")
            self.process.stdin.flush()
            line = self.process.stdout.readline()
            self.diagnostics.seek(offset)
            warning = self.diagnostics.read().decode("utf-8", errors="replace")
            if not line:
                raise ValueError(f"Native audio worker exited while generating {entry['id']}: {warning.strip()}")
            response = json.loads(line)
            if "error" in response:
                raise ValueError(response["error"])
            return promote_wave(staging, path, warning, entry["id"])
        finally:
            staging.unlink(missing_ok=True)

    def close(self):
        self.process.stdin.close()
        try:
            self.process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            self.process.kill()
            self.process.wait()
        finally:
            self.process.stdout.close()
            self.diagnostics.close()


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


def generate_mixed_wave(workers, entry, mixed, path, cache, threads, offline):
    with tempfile.TemporaryDirectory(prefix="mixed-audio-", dir=path.parent) as temporary:
        sources = []
        for index, segment in enumerate(mixed["segments"]):
            if not any(character.isalnum() for character in segment["text"]):
                continue
            language = segment["language"]
            if language not in workers:
                workers[language] = NativeTtsWorker(download_model(cache, offline, language), threads, language)
            source = Path(temporary) / f"{index}.wav"
            generate_wave(workers[language], {"id": f"{entry['id']}-segment-{index}", **segment},
                          CONFIG["voices"][language], source)
            sources.append(source)
        return join_waves(sources, path, mixed["sampleRate"])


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


def prepare(entries, output, cache, threads=2, offline=False, verify_only=False, url_prefix="/audio"):
    workers = {}
    try:
        return prepare_entries(entries, output, cache, threads, offline, verify_only, url_prefix, workers)
    finally:
        for worker in workers.values():
            worker.close()


def prepare_entries(entries, output, cache, threads, offline, verify_only, url_prefix, tts):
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
        spoken = spoken_text(entry)
        if spoken != entry["text"]:
            settings["spokenText"] = spoken
            settings["pronunciationTransforms"] = pronunciation_transforms(entry)
        context = context_pronunciation(entry)
        if context:
            settings["contextPronunciation"] = context
        mixed = mixed_speech_settings(entry)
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
            except (ValueError, OSError):
                pass
        if metadata is None:
            if verify_only:
                raise ValueError(f"Missing, corrupt or stale audio asset for {entry['id']}")
            if mixed:
                inspected = generate_mixed_wave(tts, entry, mixed, path, cache, threads, offline)
            else:
                if language not in tts:
                    tts[language] = NativeTtsWorker(download_model(cache, offline, language), threads, language)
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
    manifest = {"schemaVersion": 1, "engine": engine, "assets": assets}
    if verify_only:
        try:
            published = json.loads((output / "manifest.json").read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            raise ValueError("Missing or invalid audio manifest") from error
        if published != manifest:
            raise ValueError("Published audio manifest does not match verified input and WAV files")
    else:
        write_json(output / "manifest.json", manifest)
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
    parser.add_argument("--url-prefix", default="/audio")
    parser.add_argument("--worker", type=Path, help=argparse.SUPPRESS)
    parser.add_argument("--language", choices=["en", "zh"], default="zh", help=argparse.SUPPRESS)
    args = parser.parse_args()
    try:
        if args.worker:
            tts = create_tts(args.worker, args.threads, args.language)
            print(json.dumps({"ready": True}), flush=True)
            for line in sys.stdin:
                try:
                    request = json.loads(line)
                    synthesize_wave(tts, request["entry"], request["voice"], Path(request["path"]))
                    print(json.dumps({"ok": True}), flush=True)
                except Exception as error:
                    print(json.dumps({"error": str(error)}), flush=True)
            return 0
        entries = json.loads(args.input.read_text(encoding="utf-8-sig"))
        prepare(entries, args.output.resolve(), args.cache.resolve(), args.threads, args.offline, args.verify_only, args.url_prefix)
    except (ValueError, OSError, ImportError) as error:
        print(f"Audio preparation failed: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
