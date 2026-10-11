import importlib.util
import json
import sys
import tempfile
import unittest
import wave
from array import array
from pathlib import Path
from unittest.mock import patch


SCRIPT = Path(__file__).parents[1] / "prepare-audio.py"
sys.dont_write_bytecode = True


class AudioPreparationTests(unittest.TestCase):
    def measured_parts(self, directory):
        import hashlib
        parts = []
        for text, rate, frames, method, spans in [
            ("你好，", 24000, 960, "acoustic-forced-v1", [(0, 1, .002, .015), (1, 2, .02, .035)]),
            ("Hi!", 22050, 661, "native-duration-v1", [(0, 2, .004, .02)]),
        ]:
            path = directory / (str(rate) + '.wav')
            with wave.open(str(path), 'wb') as wav:
                wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(rate)
                wav.writeframes(array('h', [1200] * frames).tobytes())
            parts.append({'text': text, 'file': path, 'alignment': {
                'schemaVersion': 1, 'method': method,
                'textSha256': hashlib.sha256(text.encode()).hexdigest(),
                'wavSha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                'tokens': [dict(zip(('startOffset','endOffset','startSeconds','endSeconds'), span)) for span in spans],
            }})
        return parts

    def test_acoustic_and_native_segments_join_with_real_pcm_frames_and_utf16_offsets(self):
        module = self.preparer()
        self.assertTrue(callable(getattr(module, 'compose_measured_wave', None)), 'Measured bilingual composition is missing')
        with tempfile.TemporaryDirectory() as temporary:
            folder = Path(temporary); parts = self.measured_parts(folder)
            result = module.compose_measured_wave({'text':'你好，Hi!'}, parts, folder/'joined.wav', 24000)
            with wave.open(str(folder/'joined.wav'), 'rb') as wav:
                self.assertEqual(wav.getnframes(), 1679)
            self.assertEqual(result['alignment']['method'], 'measured-composite-v1')
            self.assertEqual(result['alignment']['tokens'][-1], {'startOffset':3,'endOffset':5,'startSeconds':.044,'endSeconds':.06})
            self.assertEqual([p['outputFrames'] for p in result['segments']], [960,719])
            self.assertEqual(result['alignment']['wavSha256'], result['wave']['sha256'])

    def test_measured_composition_rejects_missing_tampered_or_invalid_parts_before_publication(self):
        import copy
        module = self.preparer()
        self.assertTrue(callable(getattr(module, 'compose_measured_wave', None)), 'Measured bilingual composition is missing')
        with tempfile.TemporaryDirectory() as temporary:
            folder=Path(temporary); original=self.measured_parts(folder)
            mutations = [
                lambda p:p[1].update(text='Bye!'),
                lambda p:p[0]['alignment'].update(textSha256='0'*64),
                lambda p:p[0]['alignment'].update(wavSha256='0'*64),
                lambda p:p[0]['alignment'].update(tokens=p[0]['alignment']['tokens'][:1]),
                lambda p:p[0]['alignment'].update(method='estimated'),
                lambda p:p[1]['alignment']['tokens'][0].update(startSeconds=float('nan')),
                lambda p:p[1]['alignment']['tokens'][0].update(endSeconds=1),
                lambda p:p[1]['alignment']['tokens'][0].update(startOffset=True),
            ]
            for change in mutations:
                parts=copy.deepcopy(original);change(parts);path=folder/'must-not-exist.wav'
                with self.subTest(change=change),self.assertRaises(ValueError):
                    module.compose_measured_wave({'text':'你好，Hi!'},parts,path,24000)
                self.assertFalse(path.exists())

    def test_malformed_parts_and_word_split_cannot_replace_an_existing_output(self):
        import hashlib
        module=self.preparer()
        with tempfile.TemporaryDirectory() as temporary:
            folder=Path(temporary);path=folder/'existing.wav';path.write_bytes(b'preserve')
            for parts in [[{}], [None], 'bad']:
                with self.subTest(parts=parts),self.assertRaises(ValueError):
                    module.compose_measured_wave({'text':'Hi!'},parts,path,24000)
                self.assertEqual(path.read_bytes(),b'preserve')
            parts=self.measured_parts(folder)
            for part,text in zip(parts,['H','i!']):
                part['text']=text;part['alignment']['textSha256']=hashlib.sha256(text.encode()).hexdigest()
                part['alignment']['tokens']=[{'startOffset':0,'endOffset':1,'startSeconds':.004,'endSeconds':.02}]
            with self.assertRaises(ValueError):
                module.compose_measured_wave({'text':'Hi!'},parts,path,24000)
            self.assertEqual(path.read_bytes(),b'preserve')

    def test_native_timeout_stops_only_the_owned_worker_and_publishes_nothing(self):
        module=self.preparer()
        self.assertTrue(hasattr(module.NativeTtsWorker, '_next_response'), 'Native worker has no response deadline')
        original=module.subprocess.Popen
        code="import sys,time; print('{\"ready\":true}',flush=True); sys.stdin.readline(); time.sleep(60)"
        def start(*args,**kwargs):
            return original([sys.executable,'-u','-c',code],**kwargs)
        with tempfile.TemporaryDirectory() as temporary, patch.object(module.subprocess,'Popen',side_effect=start), \
                patch.object(module,'WORKER_REQUEST_TIMEOUT',.05):
            worker=module.NativeTtsWorker(Path(temporary),2,'en')
            try:
                path=Path(temporary)/'must-not-exist.wav'
                with self.assertRaisesRegex(ValueError,'deadline'):
                    worker.write_wave({'id':'timeout','language':'en','text':'Hello.'},{'sid':0,'speed':.9},path)
                self.assertIsNotNone(worker.process.poll())
                self.assertFalse(path.exists())
            finally:worker.close()

    def test_only_one_preparation_can_own_an_output_and_the_lock_releases(self):
        module = self.preparer()
        with tempfile.TemporaryDirectory() as temporary:
            cache, output = Path(temporary)/'cache', Path(temporary)/'output'
            with module.preparation_lock(cache, output):
                with self.assertRaisesRegex(ValueError, 'already running'):
                    with module.preparation_lock(cache, output):
                        self.fail('A duplicate producer acquired the output')
            with module.preparation_lock(cache, output):
                self.assertFalse(output.exists())

    @classmethod
    def setUpClass(cls):
        if SCRIPT.exists():
            spec = importlib.util.spec_from_file_location("prepare_audio", SCRIPT)
            cls.module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(cls.module)

    def preparer(self):
        self.assertTrue(SCRIPT.exists(), "The batch audio preparer is missing")
        return self.module

    def test_mandarin_percent_transform_is_disclosed_separately_from_ideographic_zero(self):
        module = self.preparer()
        for language, text, spoken, transforms in [
            ("zh", "这是一项75%的调查结果。", "这是一项百分之75的调查结果。", ["zh-percent-v1"]),
            ("zh", "一九八〇年有12.5％。", "一九八零年有百分之12.5。", ["zh-ideographic-zero-v1", "zh-percent-v1"]),
            ("zh", "比例为七十五。", "比例为七十五。", []),
            ("en", "The result was 75% in 〇.", "The result was 75% in 〇.", []),
        ]:
            entry = {"language": language, "text": text}
            self.assertEqual(module.spoken_text(entry), spoken)
            self.assertEqual(module.pronunciation_transforms(entry), transforms)

    def test_mixed_language_segments_preserve_order_words_and_chinese_numbers(self):
        module = self.preparer()
        entry = {"id": "mixed", "language": "zh", "text":
                 "2026年他说：I can support a three-week trial, provided it works. 下一句是not yet convinced。"}
        segments = module.speech_segments(entry)
        self.assertEqual("".join(segment["text"] for segment in segments), entry["text"])
        self.assertEqual([segment["language"] for segment in segments], ["zh", "en", "zh", "en", "zh"])
        self.assertEqual(segments[1]["text"], "I can support a three-week trial, provided it works.")
        self.assertEqual(segments[3]["text"], "not yet convinced")
        for language, text in [("zh", "2026年3月2日。"), ("en", "English with 中文 remains one English input.")]:
            self.assertEqual(module.speech_segments({"language": language, "text": text}),
                             [{"language": language, "text": text}])

    def test_pcm_join_preserves_segment_duration_rate_and_order(self):
        module = self.preparer()
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            sources = []
            for index, (rate, amplitude) in enumerate([(24000, 1000), (22050, -2000), (24000, 3000)]):
                path = directory / f"{index}.wav"
                with wave.open(str(path), "wb") as wav:
                    wav.setnchannels(1)
                    wav.setsampwidth(2)
                    wav.setframerate(rate)
                    wav.writeframes(array("h", [amplitude] * (rate // 10)).tobytes())
                sources.append(path)
            destination = directory / "joined.wav"
            module.join_waves(sources, destination, 24000)
            with wave.open(str(destination), "rb") as wav:
                self.assertEqual(wav.getnframes(), 7200)
                samples = array("h", wav.readframes(wav.getnframes()))
            self.assertEqual([samples[1200], samples[3600], samples[6000]], [1000, -2000, 3000])
            self.assertEqual(module.inspect_wave(destination)["sampleRate"], 24000)
            sources[1].write_bytes(sources[1].read_bytes()[:-20])
            with self.assertRaises(ValueError):
                module.join_waves(sources, directory / "corrupt.wav", 24000)
            self.assertFalse((directory / "corrupt.wav").exists())

    def test_mixed_cache_has_both_voices_and_invalidates_only_when_relevant(self):
        module = self.preparer()
        calls = []

        class Worker:
            def __init__(self, directory, threads, language):
                self.language = language

            def write_wave(self, entry, voice, path):
                calls.append((self.language, entry["text"]))
                with wave.open(str(path), "wb") as wav:
                    wav.setnchannels(1)
                    wav.setsampwidth(2)
                    wav.setframerate(voice["sampleRate"])
                    wav.writeframes(array("h", [1000, -1000] * 1200).tobytes())
                return module.inspect_wave(path)

            def close(self):
                pass

        entries = [{"id": "plain", "language": "zh", "text": "今天学习中文。"},
                   {"id": "mixed", "language": "zh", "text": "下一句说：not yet convinced。"}]
        with tempfile.TemporaryDirectory() as temporary, \
                patch.object(module, "NativeTtsWorker", Worker), \
                patch.object(module, "download_model", return_value=Path(temporary)):
            output, cache = Path(temporary) / "audio", Path(temporary) / "models"
            first = module.prepare(entries, output, cache)
            mixed = first["assets"][1]
            self.assertEqual(mixed["mixedVoices"], {"zh": "zf_001", "en": "piper-en_US-ljspeech-medium"})
            self.assertEqual(mixed["text"], entries[1]["text"])
            self.assertEqual(mixed["sampleRate"], 24000)
            self.assertEqual(calls, [("zh", entries[0]["text"]), ("zh", "下一句说："), ("en", "not yet convinced")])
            calls.clear()
            module.prepare(entries, output, cache, verify_only=True)
            self.assertEqual(calls, [])
            original_voice = module.CONFIG["voices"]["en"]
            with patch.dict(module.CONFIG["voices"], en={**original_voice, "speed": 1.0}):
                second = module.prepare(entries, output, cache)
            self.assertEqual(first["assets"][0]["contentHash"], second["assets"][0]["contentHash"])
            self.assertNotEqual(mixed["contentHash"], second["assets"][1]["contentHash"])
            self.assertEqual(calls, [("zh", "下一句说："), ("en", "not yet convinced")])

    def test_rejects_duplicate_ids_and_unsupported_languages(self):
        module = self.preparer()
        for entries in [
            [{"id": "same", "language": "zh", "text": "你好"}] * 2,
            [{"id": "a", "language": "vi", "text": "Xin chào"}],
            [{"id": "a", "language": [], "text": "你好"}],
            [{"id": "a", "language": "zh", "text": "  "}],
            [{"id": "a", "language": "zh", "text": "mā"}],
        ]:
            with self.assertRaises(ValueError):
                module.validate_entries(entries)

    def test_content_cache_changes_with_text_language_and_voice_settings(self):
        module = self.preparer()
        entry = {"id": "a", "language": "zh", "text": "你好"}
        settings = {"model": "model-v1", "voice": "zf_001", "speed": 0.9}
        original = module.content_hash(entry, settings)
        self.assertEqual(original, module.content_hash({**entry, "id": "another"}, settings))
        for modified_entry, modified_settings in [
            ({**entry, "text": "再见"}, settings),
            ({**entry, "language": "en"}, settings),
            (entry, {**settings, "speed": 1.0}),
            (entry, {**settings, "model": "model-v2"}),
        ]:
            self.assertNotEqual(original, module.content_hash(modified_entry, modified_settings))

    def test_detects_silent_and_truncated_wave_files_before_reuse(self):
        module = self.preparer()
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "audio.wav"
            with wave.open(str(path), "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(24000)
                wav.writeframes(array("h", [0] * 2400).tobytes())
            with self.assertRaises(ValueError):
                module.inspect_wave(path)
            with wave.open(str(path), "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(24000)
                wav.writeframes(array("h", [1000, -1000] * 1200).tobytes())
            self.assertEqual(module.inspect_wave(path)["durationSeconds"], 0.1)
            path.write_bytes(path.read_bytes()[:-20])
            with self.assertRaises(ValueError):
                module.inspect_wave(path)

    def test_atomically_written_manifest_replaces_complete_json(self):
        module = self.preparer()
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "manifest.json"
            module.write_json(path, {"assets": [{"text": "你好"}]})
            self.assertIn("你好", path.read_text(encoding="utf-8"))
            module.write_json(path, {"assets": []})
            self.assertEqual(json.loads(path.read_text(encoding="utf-8")), {"assets": []})

    def test_verify_only_requires_the_published_manifest_to_match_verified_clips(self):
        module = self.preparer()
        entries = [{"id": "zh", "language": "zh", "text": "你好。"},
                   {"id": "en", "language": "en", "text": "Hello."}]

        def generate(_worker, _entry, voice, path):
            with wave.open(str(path), "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(voice["sampleRate"])
                wav.writeframes(array("h", [1000, -1000] * 1200).tobytes())
            return module.inspect_wave(path)

        with tempfile.TemporaryDirectory() as temporary, \
                patch.object(module, "NativeTtsWorker"), \
                patch.object(module, "download_model", return_value=Path(temporary)), \
                patch.object(module, "generate_wave", side_effect=generate):
            output, cache = Path(temporary) / "audio", Path(temporary) / "models"
            expected = module.prepare(entries, output, cache)
            path = output / "manifest.json"
            original = path.read_bytes()
            module.prepare(entries, output, cache, verify_only=True)
            self.assertEqual(path.read_bytes(), original)
            for change in ["missing entry", "checksum", "voice", "text", "URL", "engine"]:
                with self.subTest(change=change):
                    altered = json.loads(original)
                    if change == "missing entry":
                        altered["assets"].pop()
                    elif change == "engine":
                        altered["engine"]["version"] = "wrong"
                    else:
                        field = {"checksum": "sha256", "voice": "voice", "text": "text", "URL": "src"}[change]
                        altered["assets"][0][field] = "wrong"
                    module.write_json(path, altered)
                    before = path.read_bytes()
                    with self.assertRaisesRegex(ValueError, "manifest"):
                        module.prepare(entries, output, cache, verify_only=True)
                    self.assertEqual(path.read_bytes(), before, "Verification must not silently repair a bad publication")
            path.unlink()
            with self.assertRaisesRegex(ValueError, "manifest"):
                module.prepare(entries, output, cache, verify_only=True)
            self.assertFalse(path.exists())
            self.assertEqual(expected["assets"][0]["text"], entries[0]["text"])

    def test_cache_rejects_corrupt_source_provenance_even_when_public_manifest_agrees(self):
        module = self.preparer()
        entries = [{"id": "source-id", "language": "zh", "text": "你好。"}]

        def generate(tts, entry, voice, path):
            with wave.open(str(path), "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(voice["sampleRate"])
                wav.writeframes(array("h", [1000, -1000] * 1200).tobytes())
            return module.inspect_wave(path)

        with tempfile.TemporaryDirectory() as temporary, \
                patch.object(module, "NativeTtsWorker"), \
                patch.object(module, "download_model", return_value=Path(temporary)), \
                patch.object(module, "generate_wave", side_effect=generate) as synthesis:
            output, cache = Path(temporary) / "audio", Path(temporary) / "models"
            expected = module.prepare(entries, output, cache)
            asset = expected["assets"][0]
            sidecar = output / "zh" / (asset["contentHash"] + ".json")
            original = sidecar.read_bytes()
            for field, value in [
                ("text", "再见。"), ("language", "en"), ("voice", "wrong"),
                ("locale", "en-US"), ("engine", {"name": "wrong"}),
                ("source", "remote"), ("synthetic", False), ("id", "wrong-id"),
                ("spokenText", "wrong"), ("pronunciationTransforms", ["wrong"]),
                ("contextPronunciation", {"phrases": ["wrong"]}),
                ("mixedSpeech", {"segments": []}), ("mixedVoices", {"zh": "wrong"}),
                ("reviewStatus", "invalid"),
            ]:
                with self.subTest(field=field):
                    corrupted = json.loads(original)
                    corrupted[field] = value
                    module.write_json(sidecar, corrupted)
                    published = json.loads(json.dumps(expected))
                    published["assets"][0] = {"id": entries[0]["id"], **corrupted}
                    module.write_json(output / "manifest.json", published)
                    before = sidecar.read_bytes()
                    with self.assertRaisesRegex(ValueError, "audio asset"):
                        module.prepare(entries, output, cache, verify_only=True)
                    self.assertEqual(sidecar.read_bytes(), before)
                    calls = synthesis.call_count
                    repaired = module.prepare(entries, output, cache)
                    self.assertEqual(synthesis.call_count, calls + 1)
                    self.assertEqual(repaired, expected)
                    self.assertEqual(sidecar.read_bytes(), original)

            for invalid in [None, [], 7, "invalid"]:
                with self.subTest(non_object=invalid):
                    module.write_json(sidecar, invalid)
                    with self.assertRaisesRegex(ValueError, "audio asset"):
                        module.prepare(entries, output, cache, verify_only=True)
                    calls = synthesis.call_count
                    self.assertEqual(module.prepare(entries, output, cache), expected)
                    self.assertEqual(synthesis.call_count, calls + 1)
                    self.assertEqual(sidecar.read_bytes(), original)

            rich_entries = [{"id": "rich-source", "language": "zh",
                             "text": "75%的学生在家重读了文章。I am a student."}]
            rich_output = Path(temporary) / "rich-audio"
            with patch.object(module, "generate_mixed_wave", side_effect=lambda workers, entry, mixed, path, *args:
                              generate(None, entry, module.CONFIG["voices"]["zh"], path)) as mixed_synthesis:
                rich_expected = module.prepare(rich_entries, rich_output, cache)
                rich_asset = rich_expected["assets"][0]
                rich_sidecar = rich_output / "zh" / (rich_asset["contentHash"] + ".json")
                rich_original = rich_sidecar.read_bytes()
                for field in ["spokenText", "pronunciationTransforms", "contextPronunciation", "mixedSpeech", "mixedVoices"]:
                    with self.subTest(missing=field):
                        corrupted = json.loads(rich_original)
                        self.assertIn(field, corrupted)
                        del corrupted[field]
                        module.write_json(rich_sidecar, corrupted)
                        published = json.loads(json.dumps(rich_expected))
                        published["assets"][0] = {"id": rich_entries[0]["id"], **corrupted}
                        module.write_json(rich_output / "manifest.json", published)
                        with self.assertRaisesRegex(ValueError, "audio asset"):
                            module.prepare(rich_entries, rich_output, cache, verify_only=True)
                        calls = mixed_synthesis.call_count
                        self.assertEqual(module.prepare(rich_entries, rich_output, cache), rich_expected)
                        self.assertEqual(mixed_synthesis.call_count, calls + 1)
                        self.assertEqual(rich_sidecar.read_bytes(), rich_original)

    def test_accepts_native_piper_rate_without_resampling_and_rejects_unconfigured_rates(self):
        module = self.preparer()
        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "english.wav"
            for rate in [22050, 16000]:
                with wave.open(str(path), "wb") as wav:
                    wav.setnchannels(1)
                    wav.setsampwidth(2)
                    wav.setframerate(rate)
                    wav.writeframes(array("h", [1000, -1000] * 1200).tobytes())
                if rate == 22050:
                    self.assertEqual(module.inspect_wave(path)["sampleRate"], rate)
                else:
                    with self.assertRaises(ValueError):
                        module.inspect_wave(path)

    def test_refuses_phoneme_deletion_even_when_the_generated_wave_is_valid(self):
        module = self.preparer()

        with tempfile.TemporaryDirectory() as temporary:
            path = Path(temporary) / "broken.wav"
            staging = Path(temporary) / "staging.wav"
            with wave.open(str(staging), "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(22050)
                wav.writeframes(array("h", [1000, -1000] * 2205).tobytes())
            with self.assertRaisesRegex(ValueError, "phoneme"):
                module.promote_wave(staging, path, "Skip unknown phonemes. Unicode codepoint: \\U+025a.", "broken")
            self.assertFalse(path.exists(), "A defective clip must not enter the asset cache")


if __name__ == "__main__":
    unittest.main()
