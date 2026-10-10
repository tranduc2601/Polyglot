"""Opt-in regression against the installed CPU model, not a mocked TTS object."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@unittest.skipUnless(os.environ.get("POLYGLOT_NATIVE_AUDIO_TEST") == "1", "Requires verified local model/runtime")
class NativeFrontendTests(unittest.TestCase):
    def test_mandarin_percentages_keep_the_source_and_read_the_unit_in_chinese(self):
        texts = ["这是一项75%的调查结果。", "比例是12.5%。", "记录为100％。"]
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            input_file = directory / "input.json"
            input_file.write_text(json.dumps([
                {"id": f"percent-{index}", "language": "zh", "text": text}
                for index, text in enumerate(texts)
            ]), encoding="utf-8")
            result = subprocess.run([
                sys.executable, "-X", "utf8", str(ROOT / "scripts/prepare-audio.py"),
                "--input", str(input_file), "--output", str(directory / "audio"),
                "--cache", str(ROOT / ".data/audio-models"), "--offline"
            ], capture_output=True, text=True, encoding="utf-8", timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("Skip unknown phonemes", result.stderr)
            assets = json.loads((directory / "audio/manifest.json").read_text(encoding="utf-8"))["assets"]
            for asset, text, spoken in zip(assets, texts, ["这是一项百分之75的调查结果。", "比例是百分之12.5。", "记录为百分之100。"]):
                self.assertEqual(asset["text"], text)
                self.assertEqual(asset["spokenText"], spoken)
                self.assertEqual(asset["pronunciationTransforms"], ["zh-percent-v1"])
                self.assertEqual(asset["voice"], "zf_001")
                self.assertEqual(asset["sampleRate"], 24000)

    def test_mandarin_with_an_original_english_quote_keeps_all_phonemes(self):
        text = "下一句说：I am not yet convinced that the shorter guide improves understanding."
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            input_file = directory / "input.json"
            input_file.write_text(json.dumps([
                {"id": "zh9-original-quote", "language": "zh", "text": text}
            ]), encoding="utf-8")
            result = subprocess.run([
                sys.executable, "-X", "utf8", str(ROOT / "scripts/prepare-audio.py"),
                "--input", str(input_file), "--output", str(directory / "audio"),
                "--cache", str(ROOT / ".data/audio-models"), "--offline"
            ], capture_output=True, text=True, encoding="utf-8", timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("Skip unknown phonemes", result.stderr)
            asset = json.loads((directory / "audio/manifest.json").read_text(encoding="utf-8"))["assets"][0]
            self.assertEqual(asset["text"], text)
            self.assertEqual(asset["language"], "zh")
            self.assertEqual(asset["sampleRate"], 24000)
            self.assertEqual(asset["mixedVoices"], {
                "zh": "zf_001", "en": "piper-en_US-ljspeech-medium"
            })

    def test_rereading_context_uses_chong_without_changing_the_stress_reading(self):
        code = """
import importlib.util,sys
from pathlib import Path
import numpy as np
import sherpa_onnx
spec=importlib.util.spec_from_file_location('audio',sys.argv[1])
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
original=sherpa_onnx.OfflineTtsModelConfig
def traced_config(*args,**kwargs):
 kwargs['debug']=True
 return original(*args,**kwargs)
sherpa_onnx.OfflineTtsModelConfig=traced_config
tts=module.create_tts(Path(sys.argv[2]),2,'zh')
for text in ['重读诗句。','在家重读了文章。','重读这个音节。']:
 audio=tts.generate(text=text,sid=3,speed=0.9)
 assert audio.sample_rate==24000
 assert len(audio.samples)>=480 and np.all(np.isfinite(audio.samples))
"""
        result = subprocess.run([
            sys.executable, "-X", "utf8", "-c", code,
            str(ROOT / "scripts/prepare-audio.py"),
            str(ROOT / ".data/audio-models/kokoro-int8-multi-lang-v1_1")
        ], capture_output=True, text=True, encoding="utf-8", timeout=120)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertRegex(result.stderr, r"重读诗句: ㄔ 中 2 ㄉ ㄨ 2")
        self.assertRegex(result.stderr, r"在家重读了文章: ㄗ ㄞ 4 ㄐ 压 1 ㄔ 中 2 ㄉ ㄨ 2")
        self.assertRegex(result.stderr, r"重读: ㄓ 中 4 ㄉ ㄨ 2")
        for warning in ["Skip unknown phonemes", "Ignore OOV", "Skip OOV token"]:
            self.assertNotIn(warning, result.stderr)

    def test_mandarin_ideographic_zero_in_a_year_is_not_sent_to_english_fallback(self):
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            input_file = directory / "input.json"
            input_file.write_text(json.dumps([
                {"id": "mandarin-year-zero", "language": "zh", "text": "一九八〇年。"}
            ]), encoding="utf-8")
            result = subprocess.run([
                sys.executable, "-X", "utf8", str(ROOT / "scripts/prepare-audio.py"),
                "--input", str(input_file), "--output", str(directory / "audio"),
                "--cache", str(ROOT / ".data/audio-models"), "--offline"
            ], capture_output=True, text=True, encoding="utf-8", timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("Skip unknown phonemes", result.stderr)
            asset = json.loads((directory / "audio/manifest.json").read_text(encoding="utf-8"))["assets"][0]
            self.assertEqual(asset["text"], "一九八〇年。")
            self.assertEqual(asset["spokenText"], "一九八零年。")
            self.assertEqual(asset["voice"], "zf_001")
            self.assertEqual(asset["sampleRate"], 24000)
            verification = subprocess.run([
                sys.executable, "-X", "utf8", str(ROOT / "scripts/prepare-audio.py"),
                "--input", str(input_file), "--output", str(directory / "audio"),
                "--cache", str(ROOT / ".data/audio-models"), "--verify-only"
            ], capture_output=True, text=True, encoding="utf-8", timeout=120)
            self.assertEqual(verification.returncode, 0, verification.stderr)
            self.assertIn('"reused": 1', verification.stdout)

    def test_english_rhotic_sounds_are_not_silently_dropped(self):
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            input_file = directory / "input.json"
            input_file.write_text(json.dumps([
                {"id": "rhotic-regression", "language": "en",
                 "text": "Her teacher and her brother work together after dinner."}
            ]), encoding="utf-8")
            result = subprocess.run([
                sys.executable, "-X", "utf8", str(ROOT / "scripts/prepare-audio.py"),
                "--input", str(input_file), "--output", str(directory / "audio"),
                "--cache", str(ROOT / ".data/audio-models"), "--offline"
            ], capture_output=True, text=True, encoding="utf-8", timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("Skip unknown phonemes", result.stderr,
                             "The phonemizer emitted sounds absent from the model token table")
            manifest = json.loads((directory / "audio/manifest.json").read_text(encoding="utf-8"))
            self.assertEqual(len(manifest["assets"]), 1)
            self.assertGreater(manifest["assets"][0]["durationSeconds"], 1)

    def test_original_incompatible_kokoro_english_frontend_fails_before_writing_a_clip(self):
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / "must-not-exist.wav"
            code = """
import importlib.util,sys
from pathlib import Path
spec=importlib.util.spec_from_file_location('audio',sys.argv[1])
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
tts=module.NativeTtsWorker(module.download_model(Path(sys.argv[2]),True,'zh'),2,'zh')
try:
 module.generate_wave(tts,{'id':'incompatible','language':'zh','text':'Her teacher and her brother work together after dinner.'},
                      {'sid':0,'speed':0.9,'sampleRate':24000},Path(sys.argv[3]))
finally:
 tts.close()
"""
            result = subprocess.run([
                sys.executable, "-X", "utf8", "-c", code,
                str(ROOT / "scripts/prepare-audio.py"), str(ROOT / ".data/audio-models"), str(output)
            ], capture_output=True, text=True, encoding="utf-8", timeout=120)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("frontend dropped a phoneme", result.stderr)
            self.assertFalse(output.exists())

    def test_mandarin_keeps_native_voice_and_rate(self):
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            input_file = directory / "input.json"
            input_file.write_text(json.dumps([
                {"id": "mandarin-regression", "language": "zh", "text": "你好。今天我们一起学习中文。"}
            ]), encoding="utf-8")
            result = subprocess.run([
                sys.executable, "-X", "utf8", str(ROOT / "scripts/prepare-audio.py"),
                "--input", str(input_file), "--output", str(directory / "audio"),
                "--cache", str(ROOT / ".data/audio-models"), "--offline"
            ], capture_output=True, text=True, encoding="utf-8", timeout=120)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("Skip unknown phonemes", result.stderr)
            asset = json.loads((directory / "audio/manifest.json").read_text(encoding="utf-8"))["assets"][0]
            self.assertEqual(asset["voice"], "zf_001")
            self.assertEqual(asset["sampleRate"], 24000)


if __name__ == "__main__":
    unittest.main()
