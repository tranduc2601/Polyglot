import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import subprocess
import tempfile
import unittest
import wave
from array import array

SCRIPT=Path(__file__).with_name('mfa_worker.py')

class MfaWorkerTests(unittest.TestCase):
    def test_acoustic_mapping_imports_without_native_phoneme_matching_dependencies(self):
        code = '''import sys
class BlockRapidFuzz:
    def find_spec(self, fullname, path=None, target=None):
        if fullname.startswith('rapidfuzz'):
            raise ModuleNotFoundError('native phoneme matcher is deliberately unavailable')
sys.meta_path.insert(0,BlockRapidFuzz())
sys.path.insert(0,sys.argv[1])
from audio.acoustic_alignment import normalization_plan
assert normalization_plan('一九八〇年。')[0]=='一九八零年。'
'''
        result=subprocess.run([sys.executable,'-c',code,str(SCRIPT.parents[1])],capture_output=True,text=True)
        self.assertEqual(result.returncode,0,result.stderr)

    def module(self):
        self.assertTrue(SCRIPT.exists(),'Maintained native acoustic worker is missing')
        spec=importlib.util.spec_from_file_location('mfa_worker',SCRIPT)
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        return module

    def fixture(self, folder):
        wav=folder/'input.wav'
        with wave.open(str(wav),'wb') as file:
            file.setparams((1,2,24000,0,'NONE','not compressed'))
            file.writeframes(array('h',[1000]*24000).tobytes())
        return {'id':'input','text':' \n一九八〇年。 ','file':str(wav),
                'wavSha256':hashlib.sha256(wav.read_bytes()).hexdigest()}

    def test_corpus_keeps_wave_identity_and_explicit_normalization_labels(self):
        module=self.module()
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary); job=self.fixture(root)
            prepared=module.prepare_corpus([job],root/'corpus')
            self.assertEqual((root/'corpus/original/input.wav').read_bytes(),Path(job['file']).read_bytes())
            self.assertEqual((root/'corpus/original/input.lab').read_text(encoding='utf8'),'一 九 八 零 年')
            self.assertEqual(prepared[0]['text'],job['text'])
            self.assertEqual(prepared[0]['sourceSha256'],hashlib.sha256(job['text'].encode()).hexdigest())

    def test_stale_wave_and_duplicate_or_escaping_ids_fail_before_native_alignment(self):
        module=self.module()
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary); job=self.fixture(root)
            for jobs in ([{**job,'id':'../escape'}], [job,job], [{**job,'wavSha256':'0'*64}]):
                with self.assertRaises(ValueError): module.prepare_corpus(jobs,root/'corpus')

    def test_mapping_rejects_changed_input_and_binds_real_raw_intervals(self):
        module=self.module()
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary); job=self.fixture(root)
            prepared=module.prepare_corpus([job],root/'corpus')
            raw=root/'raw/original';raw.mkdir(parents=True)
            export={'start':0,'end':1,'tiers':{
                'words':{'entries':[[i*.15+.01,i*.15+.12,c] for i,c in enumerate('一九八零年')]},
                'phones':{'entries':[[.01,.72,'a˥']]}}}
            (raw/'input.json').write_text(json.dumps(export),encoding='utf8')
            results=module.convert_results(prepared,root/'raw',root/'converted',{'dictionarySha256':'1'*64})
            self.assertEqual(len(results[0]['alignment']['tokens']),5)
            self.assertEqual(results[0]['alignment']['tokens'][0]['startOffset'],2)
            self.assertEqual(results[0]['rawSha256'],hashlib.sha256((raw/'input.json').read_bytes()).hexdigest())
            Path(job['file']).write_bytes(Path(job['file']).read_bytes()[:-20])
            with self.assertRaises(ValueError): module.convert_results(prepared,root/'raw',root/'converted',{})

if __name__=='__main__': unittest.main()
