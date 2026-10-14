import hashlib
import importlib.util
import json
import sys
import tempfile
import unittest
import wave
from unittest.mock import patch
from array import array
from pathlib import Path

SCRIPT = Path(__file__).with_name('qwen_worker.py')

class QwenWorkerTests(unittest.TestCase):
    def module(self):
        self.assertTrue(SCRIPT.exists(), 'Maintained isolated Qwen worker is missing')
        spec = importlib.util.spec_from_file_location('qwen_worker', SCRIPT)
        module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        return module

    def test_pinned_snapshot_rejects_missing_corrupt_and_escaping_files(self):
        module = self.module()
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary); file=root/'config.json'; file.write_bytes(b'config')
            item={'name':'config.json','size':6,'sha256':hashlib.sha256(b'config').hexdigest()}
            module.verify_files(root,[item])
            for modified in ({**item,'name':'../config.json'}, {**item,'size':7},
                             {**item,'sha256':'0'*64}, {**item,'name':'missing.json'}):
                with self.assertRaises(ValueError): module.verify_files(root,[modified])

    def test_exact_source_and_spoken_job_binding_rejects_oversize_and_invalid_requests(self):
        module=self.module()
        text=' \n妈妈、一九八〇年。 '
        request={'entry':{'id':'sample','language':'zh','text':text}, 'spokenText':'妈妈、一九八零年。',
                 'path':'destination.wav'}
        result=module.validate_request(request)
        self.assertEqual(result['sourceSha256'],hashlib.sha256(text.encode()).hexdigest())
        self.assertEqual(result['spokenSha256'],hashlib.sha256(request['spokenText'].encode()).hexdigest())
        for modified in ({**request,'spokenText':''}, {**request,'spokenText':'中'*501},
                         {**request,'entry':{**request['entry'],'language':'en'}},
                         {**request,'entry':{**request['entry'],'text':'中'*501}},
                         {**request,'entry':{**request['entry'],'text':'e\u0301'}},
                         {**request,'path':None}):
            with self.assertRaises(ValueError): module.validate_request(modified)

    def test_native_pcm_is_not_written_when_codec_cap_or_signal_checks_fail(self):
        module=self.module()
        import numpy as np
        samples=np.full(2400,.1,dtype=np.float32)
        module.validate_pcm(samples,24000,[24],768)
        for wave,rate,frames in ((samples,22050,[24]),(samples,24000,[768]),
                                (samples,24000,[]),(samples*0,24000,[24]),
                                (samples*float('nan'),24000,[24]),(samples*20,24000,[24]),
                                (samples.reshape(2,-1),24000,[24])):
            with self.assertRaises(ValueError): module.validate_pcm(wave,rate,frames,768)

    def test_provider_converts_explicit_reading_without_losing_original_source(self):
        import importlib
        sys.path.insert(0,str(SCRIPT.parents[1]))
        preparation=importlib.import_module('prepare-audio')
        cls=getattr(preparation,'QwenTtsWorker',None)
        self.assertTrue(cls is not None,'Standard preparation has no isolated Qwen provider')
        worker=object.__new__(cls)
        request=worker.request_body({'id':'zero','language':'zh','text':' \n一九八〇年有75%。 '}, {}, Path('sample.wav'))
        self.assertEqual(request['entry']['text'],' \n一九八〇年有75%。 ')
        self.assertEqual(request['spokenText'],'一九八零年有百分之七十五。')

    def test_bare_mandarin_word_retry_preserves_the_exact_source(self):
        import importlib
        sys.path.insert(0,str(SCRIPT.parents[1]))
        preparation=importlib.import_module('prepare-audio')
        worker=object.__new__(preparation.QwenTtsWorker)
        for source,spoken in [('口','口'),('人','人'),('什么','什么'),
                              (' 口 ','口'),('一九八〇','一九八零'),
                              ('你好。','你好。'),('字；日','字；日'),('你好，','你好，')]:
            with self.subTest(source=source):
                entry={'id':'word','language':'zh','text':source}
                request=worker.request_body(entry,{},Path('sample.wav'))
                self.assertEqual(request['entry'],entry)
                self.assertEqual(request['spokenText'],spoken)
                self.assertEqual(self.module().validate_request(request)['sourceSha256'],
                                 hashlib.sha256(source.encode()).hexdigest())
        calls=[]
        def generate(instance,entry,voice,path):
            calls.append(instance.request_body(entry,voice,path)['spokenText'])
            if len(calls)==1:raise ValueError('Invalid waveform or codec limit reached')
            return {'sha256':'verified-second-candidate'}
        with patch.object(preparation.NativeTtsWorker,'write_wave',generate):
            result=worker.write_wave({'id':'word','language':'zh','text':'口'},{},Path('sample.wav'))
        self.assertEqual(calls,['口','口。'])
        self.assertEqual(result['sha256'],'verified-second-candidate')
        with patch.object(preparation.NativeTtsWorker,'write_wave',side_effect=ValueError('Insufficient CUDA memory')) as generate:
            with self.assertRaisesRegex(ValueError,'Insufficient CUDA'):
                worker.write_wave({'id':'word','language':'zh','text':'口'},{},Path('sample.wav'))
            self.assertEqual(generate.call_count,1)

    def test_short_word_limits_reject_extra_utterances_and_preserve_long_readings(self):
        module=self.module()
        limits=module.generation_limits
        self.assertEqual(limits({'text':'口'}),(30,2.0))
        self.assertEqual(limits({'text':'什么'}),(46,3.25))
        self.assertEqual(limits({'text':'这是一段完整的长文章。'}),(768,65))
        import numpy as np
        with self.assertRaisesRegex(ValueError,'word budget'):
            module.validate_pcm(np.full(24000*4,.1,dtype=np.float32),24000,[20],30,2.0)

    def test_short_word_retry_is_bounded_and_records_the_secondary_seed(self):
        import importlib
        sys.path.insert(0,str(SCRIPT.parents[1]))
        preparation=importlib.import_module('prepare-audio')
        worker=object.__new__(preparation.QwenTtsWorker);calls=[]
        def generate(instance,entry,voice,path):
            request=instance.request_body(entry,voice,path)
            calls.append((request.get('seed',41),request['spokenText']))
            if len(calls)<3:raise ValueError('Short Mandarin output exceeds word budget')
            return {'nativeSeed':request.get('seed',41)}
        with patch.object(preparation.NativeTtsWorker,'write_wave',generate):
            result=worker.write_wave({'id':'de','language':'zh','text':'的'},{},Path('sample.wav'))
        self.assertEqual(calls,[(41,'的'),(41,'的。'),(42,'的')])
        self.assertEqual(result['nativeSeed'],42)
        with patch.object(preparation.NativeTtsWorker,'write_wave',side_effect=ValueError('codec limit reached')) as generate:
            with self.assertRaisesRegex(ValueError,'codec limit'):
                worker.write_wave({'id':'de','language':'zh','text':'的'},{},Path('sample.wav'))
            self.assertEqual(generate.call_count,4)
        with patch.object(preparation.NativeTtsWorker,'write_wave',side_effect=ValueError('codec limit reached')) as generate:
            with self.assertRaisesRegex(ValueError,'codec limit'):
                worker.write_wave({'id':'dialogue','language':'zh','text':'老师：你好。'},{},Path('sample.wav'))
            self.assertEqual(generate.call_count,2)

    def test_secondary_seed_preserves_long_sources_and_rejects_unknown_seeds(self):
        module=self.module()
        request={'entry':{'id':'de','language':'zh','text':'的'},'spokenText':'的','path':'sample.wav','seed':42}
        module.validate_request(request)
        source='免得你多准备。谢谢你理解。'
        longer={**request,'entry':{**request['entry'],'text':source},'spokenText':source}
        self.assertEqual(module.validate_request(longer)['sourceSha256'],hashlib.sha256(source.encode()).hexdigest())
        for changed in ({**request,'seed':True},{**request,'seed':43},{**request,'seed':41.0}):
            with self.assertRaises(ValueError):module.validate_request(changed)

    def test_long_quality_retry_uses_one_secondary_seed_and_keeps_the_exact_reading(self):
        import importlib
        sys.path.insert(0,str(SCRIPT.parents[1]));preparation=importlib.import_module('prepare-audio')
        worker=object.__new__(preparation.QwenTtsWorker);calls=[]
        entry={'id':'sentence','language':'zh','text':'免得你多准备。谢谢你理解。'}
        def generate(instance,source,voice,path):
            request=instance.request_body(source,voice,path)
            self.module().validate_request(request)
            calls.append((request['seed'],request['spokenText']))
            return {'accepted':True}
        with patch.object(preparation.NativeTtsWorker,'write_wave',generate):
            worker.write_wave(entry,{},Path('sample.wav'),start_variant=1)
        self.assertEqual(calls,[(42,entry['text'])])
        with self.assertRaises(ValueError):worker.write_wave(entry,{},Path('sample.wav'),start_variant=2)

    def test_short_pronunciation_lists_share_word_limits_and_bounded_candidates(self):
        module=self.module()
        self.assertEqual(module.generation_limits({'text':'着；正在'}),(62,4.5))
        self.assertEqual(module.generation_limits({'text':'妈、麻、马、骂'}),(77,5.75))
        module.validate_request({'entry':{'id':'aspect','language':'zh','text':'着；正在'},
                                 'spokenText':'着；正在。','path':'sample.wav','seed':42})
        self.assertEqual(module.generation_limits({'text':'老师：请读课文。'}),(768,65))

    def test_quality_retry_resumes_after_the_rejected_variant_and_cannot_restart_it(self):
        import importlib
        sys.path.insert(0,str(SCRIPT.parents[1]));preparation=importlib.import_module('prepare-audio')
        worker=object.__new__(preparation.QwenTtsWorker);calls=[]
        def generate(instance,entry,voice,path):
            request=instance.request_body(entry,voice,path)
            calls.append((request['seed'],request['spokenText']))
            return {'accepted':True}
        with patch.object(preparation.NativeTtsWorker,'write_wave',generate):
            worker.write_wave({'id':'word','language':'zh','text':'中文'},{},Path('sample.wav'),start_variant=2)
        self.assertEqual(calls,[(42,'中文')])
        for index in [True,-1,4]:
            with self.assertRaises(ValueError):
                worker.write_wave({'id':'word','language':'zh','text':'中文'},{},Path('sample.wav'),start_variant=index)

    def test_provider_rejects_stale_source_wave_model_and_boolean_codec_evidence(self):
        import importlib
        sys.path.insert(0,str(SCRIPT.parents[1]))
        preparation=importlib.import_module('prepare-audio'); module=self.module()
        worker=object.__new__(preparation.QwenTtsWorker); worker.speaker='serena'
        entry={'id':'sample','language':'zh','text':'你好。'}
        with tempfile.TemporaryDirectory() as temporary:
            path=Path(temporary)/'sample.wav'
            with wave.open(str(path),'wb') as wav:
                wav.setparams((1,2,24000,0,'NONE','not compressed'))
                wav.writeframes(array('h',[1000]*2400).tobytes())
            provenance={**module.validate_request(worker.request_body(entry,{},path)),
                'model':module.MODEL,'revision':module.REVISION,'speaker':'serena','sampleRate':24000,
                'frames':2400,'wavSha256':preparation.file_hash(path),'nativeWordAlignment':False,
                'listeningAccepted':False,'inventorySha256':preparation.file_hash(SCRIPT.with_name('qwen-model-inventory.json')),
                'instructSha256':hashlib.sha256(module.INSTRUCTION.encode()).hexdigest(),
                'quantization':'NF4-double-bfloat16','quantizedLinearLayers':234,'seed':41,'codecFrames':[1]}
            worker.verify_response(entry,{'ok':True,'provenance':provenance},path)
            for change in ({'sourceSha256':'0'*64},{'wavSha256':'0'*64},{'revision':'stale'},
                           {'codecFrames':[True]},{'codecFrames':[]},{'codecFrames':[768]},
                           {'seed':43},{'seed':41.0}):
                with self.subTest(change=change),self.assertRaises(ValueError):
                    worker.verify_response(entry,{'ok':True,'provenance':{**provenance,**change}},path)
            worker.verify_response(entry,{'ok':True,'provenance':{**provenance,'seed':42}},path)
            worker.active_request=True
            with self.assertRaises(ValueError):
                worker.verify_response(entry,{'ok':True,'provenance':{**provenance,'seed':42}},path)
            worker.active_request=False
            short={'id':'word','language':'zh','text':'口'}
            short_proof={**provenance,**module.validate_request(worker.request_body(short,{},path)),'seed':42}
            worker.verify_response(short,{'ok':True,'provenance':short_proof},path)
            with self.assertRaises(ValueError):
                worker.verify_response(short,{'ok':True,'provenance':{**short_proof,'seed':43}},path)

if __name__=='__main__': unittest.main()
