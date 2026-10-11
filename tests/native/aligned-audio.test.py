"""Run explicitly with the pinned local neural models installed."""
from pathlib import Path
import hashlib
import importlib
import json
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
sys.path.insert(0,str(ROOT/'scripts/audio'))
from audio.native_duration import AlignedTts, verify_alignment
preparation=importlib.import_module('prepare-audio')


class NativeAlignedAudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temporary=tempfile.TemporaryDirectory()
        cls.out=Path(cls.temporary.name)
        cls.engines={language:AlignedTts(preparation,preparation.download_model(ROOT/'.data/audio-models',True,language),
                                       language,2,cls.out/language) for language in ['en','zh']}

    @classmethod
    def tearDownClass(cls): cls.temporary.cleanup()

    def test_english_coarticulation_numbers_and_sentence_boundaries(self):
        entry={'id':'native-en','language':'en','text':'There are 1,200 students. Their teacher is here.'}
        self.assert_native(entry)

    def test_mandarin_erhua_context_and_percentage_preserve_exact_source(self):
        entry={'id':'native-zh','language':'zh','text':'在银行等一会儿，75%的学生来了。'}
        result=self.assert_native(entry)
        spans=[entry['text'].encode('utf-16-le')[t['startOffset']*2:t['endOffset']*2].decode('utf-16-le') for t in result['alignment']['tokens']]
        self.assertIn('会儿',spans)
        self.assertIn('75%',spans)

    def test_melo_native_tones_context_overrides_and_original_source(self):
        engine=AlignedTts(preparation,ROOT/'.data/audio-models/vits-melo-tts-zh_en','zh',2,self.out/'melo',model_kind='melo')
        entry={'id':'native-melo','language':'zh','text':'请重读诗句：在银行等一会儿，比例75%。'}
        result=self.assert_native(entry,engine,{'sid':0,'speed':.95,'silenceScale':1,'sampleRate':44100})
        self.assertEqual(result['sampleRate'],44100)
        batches,spans=engine.plan(entry)
        unit=next(s for s in spans if entry['text'][s[0]:s[1]]=='重')
        bi,left,_,right=unit[2:];phones=[(engine.symbols[int(v)%1024],int(v)//1024) for v in batches[bi][0,left:right] if int(v)%1024]
        self.assertEqual(phones,[('ch',2),('ong',2)])
        stress={'id':'stress','language':'zh','text':'重读这个音节。'}
        batches,spans=engine.plan(stress);unit=spans[0];bi,left,_,right=unit[2:]
        phones=[(engine.symbols[int(v)%1024],int(v)//1024) for v in batches[bi][0,left:right] if int(v)%1024]
        self.assertEqual(phones,[('zh',4),('ong',4)])

    def test_melo_single_character_keeps_speech_frames_and_audible_gain(self):
        engine=AlignedTts(preparation,ROOT/'.data/audio-models/vits-melo-tts-zh_en','zh',2,self.out/'melo-quiet',model_kind='melo')
        entry={'id':'native-melo-quiet','language':'zh','text':'走'}
        voice={'sid':0,'speed':.95,'silenceScale':1,'sampleRate':44100}
        for i in range(12):
            path=self.out/f'melo-quiet-{i}.wav'
            result=engine.write_wave(entry,voice,path)
            evidence=json.loads(path.with_suffix('.timing.json').read_text(encoding='utf8'))
            self.assertTrue(verify_alignment(entry,result,evidence))
            self.assertEqual(len(result['alignment']['tokens']),1)
            self.assertTrue(all(not batch['cuts'] and batch['frames']==batch['rawFrames'] for batch in evidence['batches']))
            import wave
            import numpy as np
            with wave.open(str(path),'rb') as wav:pcm=np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2')
            self.assertGreater(int(np.abs(pcm).max()),29000)
        with self.assertRaisesRegex(ValueError,'silenceScale=1'):
            engine.write_wave(entry,{**voice,'silenceScale':.6},self.out/'trimmed.wav')

    def test_melo_short_word_stays_audible_and_repeatable_without_random_silent_outputs(self):
        engine=AlignedTts(preparation,ROOT/'.data/audio-models/vits-melo-tts-zh_en','zh',2,self.out/'melo-stable',model_kind='melo')
        entry={'id':'native-melo-stable','language':'zh','text':'阅览室'}
        voice={'sid':0,'speed':.95,'silenceScale':1,'sampleRate':44100}
        first=None
        for i in range(12):
            path=self.out/f'melo-stable-{i}.wav'
            result=engine.write_wave(entry,voice,path)
            evidence=json.loads(path.with_suffix('.timing.json').read_text(encoding='utf8'))
            self.assertTrue(verify_alignment(entry,result,evidence))
            self.assertEqual(len(result['alignment']['tokens']),3)
            first=result['sha256'] if first is None else first
            self.assertEqual(result['sha256'],first,'Prepared vocabulary must not depend on random latent noise')
            self.assertTrue(all(not batch['cuts'] for batch in evidence['batches']))
        engine.close()

    def test_melo_invalid_noise_is_rejected_before_inference_or_file_changes(self):
        engine=AlignedTts(preparation,ROOT/'.data/audio-models/vits-melo-tts-zh_en','zh',2,self.out/'melo-invalid-noise',model_kind='melo')
        entry={'id':'native-melo-invalid','language':'zh','text':'阅览室'}
        path=self.out/'preserved.wav'
        path.write_bytes(b'preserved existing bytes')
        with patch.object(engine.session,'run',side_effect=AssertionError('Inference must not run')):
            for value in [-1,2,float('nan'),float('inf'),'0',True]:
                with self.assertRaisesRegex(ValueError,'noiseScale'):
                    engine.write_wave(entry,{'sid':0,'speed':.95,'silenceScale':1,'sampleRate':44100,'noiseScale':value},path)
                self.assertEqual(path.read_bytes(),b'preserved existing bytes')
        engine.close()

    def assert_native(self,entry,engine=None,voice=None):
        engine=engine or self.engines[entry['language']]
        path=self.out/(entry['id']+'.wav')
        result=engine.write_wave(entry,voice or preparation.CONFIG['voices'][entry['language']],path)
        inspected=preparation.inspect_wave(path)
        self.assertEqual(result['sha256'],inspected['sha256'])
        self.assertEqual(result['alignment']['wavSha256'],hashlib.sha256(path.read_bytes()).hexdigest())
        self.assertEqual(result['alignment']['textSha256'],hashlib.sha256(entry['text'].encode()).hexdigest())
        evidence=json.loads(path.with_suffix('.timing.json').read_text(encoding='utf8'))
        self.assertTrue(verify_alignment(entry,result,evidence))
        self.assertGreater(len(result['alignment']['tokens']),3)
        for batch in evidence['batches']:
            self.assertEqual(sum(batch['durations'])*batch['hop'],batch['rawFrames'])
            self.assertEqual(batch['rawFrames']-sum(end-start for start,end in batch['cuts']),batch['frames'])
        altered=json.loads(json.dumps(result))
        altered['alignment']['tokens'][0]['endSeconds']+=.1
        self.assertFalse(verify_alignment(entry,altered,evidence))
        self.assertFalse(verify_alignment({**entry,'text':entry['text']+'!'},result,evidence))
        evidence['batches'][0]['durations'][0]+=1
        self.assertFalse(verify_alignment(entry,result,evidence))
        return result


if __name__=='__main__': unittest.main()
