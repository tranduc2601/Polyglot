import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import unittest
import wave
from array import array
from unittest.mock import patch

SCRIPT=Path(__file__).parents[1]/'publish-audio.py'

class AudioPublicationTests(unittest.TestCase):
    def module(self):
        self.assertTrue(SCRIPT.exists(),'Verified local audio publication is missing')
        sys.path.insert(0,str(SCRIPT.parent))
        spec=importlib.util.spec_from_file_location('publish_audio',SCRIPT)
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        return module

    def fixture(self,root):
        stage=root/'stage';folder=stage/'zh';folder.mkdir(parents=True)
        fingerprint='a'*64;file=folder/(fingerprint+'.wav')
        with wave.open(str(file),'wb') as wav:
            wav.setparams((1,2,24000,0,'NONE','not compressed'))
            wav.writeframes(array('h',[1000]*24000).tobytes())
        sha=hashlib.sha256(file.read_bytes()).hexdigest();text='你好。'
        asset={'id':'lesson','language':'zh','text':text,'contentHash':fingerprint,'sha256':sha,
            'bytes':file.stat().st_size,
            'src':'/audio/zh/'+fingerprint+'.wav','durationSeconds':1,'sampleRate':24000,'channels':1,
            'source':'local-tts','synthetic':True,'voice':'fixture','reviewStatus':'pending'}
        alignment={'schemaVersion':1,'method':'acoustic-forced-v1',
            'textSha256':hashlib.sha256(text.encode()).hexdigest(),'wavSha256':sha,
            'tokens':[{'startOffset':i,'endOffset':i+1,'startSeconds':.1+i*.3,'endSeconds':.3+i*.3} for i in range(2)]}
        metadata=file.with_suffix('.json');metadata.write_text(json.dumps({**asset,'alignment':alignment}),encoding='utf8')
        asset.update(alignmentSrc=asset['src'].removesuffix('.wav')+'.json',
                     alignmentSha256=hashlib.sha256(metadata.read_bytes()).hexdigest())
        (stage/'manifest.json').write_text(json.dumps({'schemaVersion':1,'assets':[asset]}),encoding='utf8')
        public=root/'public';public.mkdir();(public/'manifest.json').write_bytes(b'previous-catalog')
        (public/'old.wav').write_bytes(b'previous-referenced-audio')
        return stage,public,[{'id':'lesson','language':'zh','text':text}]

    def test_complete_valid_catalog_swaps_only_manifest_after_assets_and_keeps_backup(self):
        module=self.module()
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary);stage,public,entries=self.fixture(root)
            report=module.publish_catalog(entries,stage,public,root/'backups')
            self.assertEqual((public/'manifest.json').read_bytes(),(stage/'manifest.json').read_bytes())
            self.assertEqual((public/'old.wav').read_bytes(),b'previous-referenced-audio')
            self.assertEqual(report['assets'],1)
            self.assertTrue(any(p.read_bytes()==b'previous-catalog' for p in (root/'backups').glob('*.json')))

    def test_missing_source_corrupt_wave_and_invalid_alignment_keep_old_manifest(self):
        module=self.module()
        for case in ('missing','wave','alignment','escape'):
            with self.subTest(case=case),tempfile.TemporaryDirectory() as temporary:
                root=Path(temporary);stage,public,entries=self.fixture(root)
                manifest=json.loads((stage/'manifest.json').read_text())
                if case=='missing':manifest['assets']=[]
                elif case=='escape':manifest['assets'][0]['src']='/audio/zh/../../escape.wav'
                elif case=='wave':next((stage/'zh').glob('*.wav')).write_bytes(b'broken')
                else:
                    metadata=next((stage/'zh').glob('*.json'));body=json.loads(metadata.read_text())
                    body['alignment']['tokens'][0]['endOffset']=2
                    metadata.write_text(json.dumps(body))
                    manifest['assets'][0]['alignmentSha256']=hashlib.sha256(metadata.read_bytes()).hexdigest()
                (stage/'manifest.json').write_text(json.dumps(manifest))
                with self.assertRaises(ValueError):module.publish_catalog(entries,stage,public,root/'backups')
                self.assertEqual((public/'manifest.json').read_bytes(),b'previous-catalog')

    def test_copy_failure_and_existing_content_address_collision_never_replace_old_data(self):
        module=self.module()
        for case in ('copy','collision'):
            with self.subTest(case=case),tempfile.TemporaryDirectory() as temporary:
                root=Path(temporary);stage,public,entries=self.fixture(root)
                if case=='collision':
                    folder=public/'zh';folder.mkdir();(folder/('a'*64+'.wav')).write_bytes(b'existing-other-audio')
                    with self.assertRaises(ValueError):module.publish_catalog(entries,stage,public,root/'backups')
                    self.assertEqual((folder/('a'*64+'.wav')).read_bytes(),b'existing-other-audio')
                else:
                    with patch.object(module.shutil,'copyfile',side_effect=OSError('disk full')):
                        with self.assertRaises(OSError):module.publish_catalog(entries,stage,public,root/'backups')
                self.assertEqual((public/'manifest.json').read_bytes(),b'previous-catalog')

    def test_late_copy_failure_changed_stage_and_manifest_commit_failure_preserve_old_catalog(self):
        module=self.module()
        for case in ('late-copy','stage-change','manifest-commit'):
            with self.subTest(case=case),tempfile.TemporaryDirectory() as temporary:
                root=Path(temporary);stage,public,entries=self.fixture(root)
                original_copy=module.shutil.copyfile;original_replace=module.os.replace;calls=[]
                def copy(source,target):
                    calls.append(source)
                    if case=='late-copy' and len(calls)==2:raise OSError('disk full after first asset')
                    result=original_copy(source,target)
                    if case=='stage-change' and len(calls)==2:(stage/'manifest.json').write_bytes(b'changed')
                    return result
                def replace(source,target):
                    if case=='manifest-commit' and Path(target)==public/'manifest.json':raise OSError('manifest locked')
                    return original_replace(source,target)
                with patch.object(module.shutil,'copyfile',side_effect=copy),patch.object(module.os,'replace',side_effect=replace):
                    with self.assertRaises((OSError,ValueError)):module.publish_catalog(entries,stage,public,root/'backups')
                self.assertEqual((public/'manifest.json').read_bytes(),b'previous-catalog')
                self.assertEqual((public/'old.wav').read_bytes(),b'previous-referenced-audio')
                self.assertFalse(list(public.rglob('*.publish-*')))

if __name__=='__main__':unittest.main()
