import importlib.util
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
import wave
from array import array
from unittest.mock import patch

SCRIPT=Path(__file__).parents[1]/'prepare-qwen-audio.py'

class QwenCatalogTests(unittest.TestCase):
    def test_qwen_chunks_bound_long_dialogue_without_losing_protected_readings(self):
        module=self.module()
        entry={'id':'dialogue','language':'zh','text':'中'*36+'在家重读了文章'+'文'*77}
        parts=module.plan_entry(entry)
        self.assertEqual(''.join(p['text'] for p in parts),entry['text'])
        self.assertTrue(all(len(module.source_units(p['text']))<=40 for p in parts))
        self.assertTrue(any('在家重读了文章' in p['text'] for p in parts))

    def module(self):
        self.assertTrue(SCRIPT.exists(),'Whole-catalog Qwen orchestrator is missing')
        sys.path.insert(0,str(SCRIPT.parent))
        spec=importlib.util.spec_from_file_location('qwen_catalog',SCRIPT)
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        return module

    def test_plans_keep_punctuation_only_gaps_and_both_language_sources(self):
        module=self.module()
        entry={'id':'mixed','language':'zh','text':'你好，hello。'}
        planned=module.plan_entry(entry)
        self.assertEqual(''.join(p['text'] for p in planned),entry['text'])
        self.assertEqual([p['kind'] for p in planned],['qwen','native','gap'])
        self.assertEqual(planned[0]['spokenText'],'你好，')
        self.assertEqual(planned[1]['text'],'hello')

    def test_all_failed_assets_leave_previous_catalog_intact(self):
        module=self.module()
        with tempfile.TemporaryDirectory() as temporary:
            folder=Path(temporary); manifest=folder/'manifest.json';manifest.write_bytes(b'previous')
            entry={'id':'sample','language':'zh','text':'你好。'}
            for assets in ([],[{'id':'wrong','language':'zh','text':'你好。'}],
                           [{'id':'sample','language':'zh','text':'changed'}]):
                with self.assertRaises(ValueError):module.publish_manifest([entry],assets,folder)
                self.assertEqual(manifest.read_bytes(),b'previous')

    def test_rare_character_dictionary_is_scoped_to_the_authored_context(self):
        module=self.module()
        config={'mfa':{'dictionary':'base.dict','dictionarySha256':'1'*64,
                      'contextDictionary':'jie.dict','contextDictionarySha256':'2'*64}}
        self.assertEqual(module.dictionary_for({'id':'zh-9-09-vocabulary-11','text':'反诘'},config),('jie.dict','2'*64))
        self.assertEqual(module.dictionary_for({'id':'normal','text':'你好'},config),('base.dict','1'*64))
        with self.assertRaises(ValueError):module.dictionary_for({'id':'other','text':'诘问'},config)

    def test_cached_acoustic_timings_reject_wrong_native_model_and_changed_raw_file(self):
        module=self.module()
        raw={'start':0,'end':1,'tiers':{'words':{'entries':[[.1,.3,'你'],[.4,.6,'好']]},
                                     'phones':{'entries':[[.1,.6,'a˥']]}}}
        settings={'mfaModelSha256':'1'*64,'dictionarySha256':'2'*64,
                  'mfaWorkerSha256':'3'*64,'mapperSha256':'4'*64,'sourceMapperSha256':'5'*64}
        provenance={'modelSha256':settings['mfaModelSha256'],'dictionarySha256':settings['dictionarySha256'],
                    'workerSha256':settings['mfaWorkerSha256'],'mapperSha256':settings['mapperSha256'],
                    'sourceMapperSha256':settings['sourceMapperSha256']}
        with tempfile.TemporaryDirectory() as temporary:
            waveform=Path(temporary)/'sample.wav'
            with wave.open(str(waveform),'wb') as output:
                output.setparams((1,2,24000,0,'NONE','not compressed'))
                output.writeframes(array('h',[1000]*24000).tobytes())
            digest=hashlib.sha256(waveform.read_bytes()).hexdigest()
            part={'text':'你好。','file':str(waveform),'wave':{'sha256':digest,'durationSeconds':1}}
            alignment=module.build_fragment_acoustic_alignment(part['text'],digest,1,raw)
            metadata=Path(temporary)/'sample.alignment.json';rawfile=metadata.with_suffix('.raw.json')
            rawfile.write_text(json.dumps(raw),encoding='utf8')
            saved={'settings':settings,'result':{'alignment':alignment,'provenance':provenance,
                   'rawSha256':hashlib.sha256(rawfile.read_bytes()).hexdigest()}}
            metadata.write_text(json.dumps(saved),encoding='utf8')
            self.assertEqual(module.cached_alignment(part,settings,metadata),alignment)
            saved['result']['provenance']={**provenance,'modelSha256':'0'*64}
            metadata.write_text(json.dumps(saved),encoding='utf8')
            self.assertIsNone(module.cached_alignment(part,settings,metadata))
            saved['result']['provenance']=provenance
            metadata.write_text(json.dumps(saved),encoding='utf8');rawfile.write_bytes(b'corrupt')
            self.assertIsNone(module.cached_alignment(part,settings,metadata))

    def test_verify_only_reuses_generated_english_fragment_without_starting_a_model(self):
        module=self.module();base=module.base
        loader=getattr(module,'native_fragment',None)
        self.assertTrue(callable(loader),'Cached generated English fragments cannot be verified')
        from audio.native_duration import digest,aligned_tokens
        import hashlib
        class Worker:
            def write_wave(self,entry,voice,path):
                with wave.open(str(path),'wb') as wav:
                    wav.setparams((1,2,22050,0,'NONE','not compressed'))
                    wav.writeframes(array('h',[1000]*512).tobytes())
                inspected=base.inspect_wave(path)
                evidence={'schemaVersion':1,'modelSha256':'fixture','textSha256':hashlib.sha256(entry['text'].encode()).hexdigest(),
                    'wavSha256':inspected['sha256'],'sampleRate':22050,'frames':512,
                    'batches':[{'ids':[1],'durations':[2],'hop':256,'rawFrames':512,'frames':512,'cuts':[]}],
                    'units':[[0,len(entry['text']),0,0,0,1]],
                    'segments':[{'firstBatch':0,'endBatch':1,'sampleRate':22050,'frames':512,'outputFrames':512}]}
                base.write_json(path.with_suffix('.timing.json'),evidence)
                return {**inspected,'alignment':{'schemaVersion':1,'method':'native-duration-v1',
                    'textSha256':evidence['textSha256'],'wavSha256':evidence['wavSha256'],
                    'evidenceSha256':digest(evidence),'tokens':aligned_tokens(evidence)}}
        entry={'id':'provided','language':'en','text':'provided'}
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary);cache=root/'chunks'
            file,expected=base.cached_native_chunk(Worker(),entry,base.CONFIG['voices']['en'],cache)
            config={'englishDirectory':str(root/'missing'),'modelCache':str(root/'models')}
            with patch.object(base,'NativeTtsWorker',side_effect=AssertionError('No model may start')):
                actual_file,actual=loader(entry,config,cache,{},True)
            self.assertEqual(actual_file,file);self.assertEqual(actual,expected)
            file.write_bytes(file.read_bytes()[:-20])
            with patch.object(base,'NativeTtsWorker',side_effect=AssertionError('No model may start')):
                with self.assertRaises(ValueError):loader(entry,config,cache,{},True)

if __name__=='__main__': unittest.main()
