from pathlib import Path
import json
import subprocess
import sys
import tempfile
import unittest

ROOT=Path(__file__).resolve().parents[2]


class AlignedPreparationTests(unittest.TestCase):
    def test_mixed_audio_aligns_exact_source_and_corrupt_timing_cannot_be_reused(self):
        self.verify_mixed(None, 'zf_001', 24000)

    def test_melo_mixed_audio_uses_the_new_native_rate_and_source_boundaries(self):
        self.verify_mixed('melo', 'melo-zh', 44100)

    def verify_mixed(self, candidate, voice, rate):
        with tempfile.TemporaryDirectory() as temporary:
            directory=Path(temporary);source=directory/'input.json';output=directory/'audio'
            text='等一会儿，我说：There are 1,200 students. 比例75%。'
            source.write_text(json.dumps([{'id':'mixed-native','language':'zh','text':text}],ensure_ascii=False),encoding='utf8')
            command=[sys.executable,'-X','utf8',str(ROOT/'scripts/prepare-audio.py'),'--input',str(source),
                     '--output',str(output),'--cache',str(ROOT/'.data/audio-models'),'--offline','--aligned']
            if candidate:command.extend(['--mandarin-candidate',candidate])
            def run(*args):return subprocess.run([*command,*args],capture_output=True,text=True,encoding='utf8',timeout=120)
            result=run();self.assertEqual(result.returncode,0,result.stderr)
            manifest=json.loads((output/'manifest.json').read_text(encoding='utf8'));asset=manifest['assets'][0]
            self.assertEqual(asset['text'],text)
            self.assertEqual(asset['mixedVoices'],{'zh':voice,'en':'piper-en_US-ljspeech-medium'})
            self.assertEqual(asset['sampleRate'],rate)
            self.assertEqual(asset['alignment']['textSha256'],__import__('hashlib').sha256(text.encode()).hexdigest())
            self.assertGreater(len(asset['alignment']['tokens']),8)
            result=run('--verify-only');self.assertEqual(result.returncode,0,result.stderr)
            wav=output/'zh'/(asset['contentHash']+'.wav')
            wave_before=wav.read_bytes()
            result=run('--split-alignment');self.assertEqual(result.returncode,0,result.stderr)
            self.assertEqual(wav.read_bytes(),wave_before)
            summary=json.loads((output/'manifest.json').read_text(encoding='utf8'))['assets'][0]
            self.assertNotIn('alignment',summary)
            self.assertEqual(summary['alignmentSrc'],asset['src'].removesuffix('.wav')+'.json')
            detailed=output/'zh'/(asset['contentHash']+'.json')
            self.assertEqual(summary['alignmentSha256'],__import__('hashlib').sha256(detailed.read_bytes()).hexdigest())
            self.assertEqual(json.loads(detailed.read_text(encoding='utf8'))['alignment'],asset['alignment'])
            result=run('--verify-only','--split-alignment');self.assertEqual(result.returncode,0,result.stderr)
            old_manifest=(output/'manifest.json').read_bytes()
            trace=output/'zh'/(asset['contentHash']+'.timing.json')
            evidence=json.loads(trace.read_text(encoding='utf8'));evidence['batches'][0]['durations'][0]+=1
            trace.write_text(json.dumps(evidence),encoding='utf8')
            result=run('--verify-only','--split-alignment');self.assertNotEqual(result.returncode,0)
            self.assertIn('audio asset',result.stderr)
            self.assertEqual((output/'manifest.json').read_bytes(),old_manifest)


if __name__=='__main__':unittest.main()
