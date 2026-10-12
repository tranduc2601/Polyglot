import importlib.util
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest

SCRIPT=Path(__file__).parents[1]/'prepare-qwen-audio.py'

class QwenCatalogTests(unittest.TestCase):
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
        part={'text':'你好。','wave':{'sha256':'6'*64,'durationSeconds':1}}
        alignment=module.build_fragment_acoustic_alignment(part['text'],'6'*64,1,raw)
        with tempfile.TemporaryDirectory() as temporary:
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

if __name__=='__main__': unittest.main()
