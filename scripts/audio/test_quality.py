import hashlib
import importlib.util
import tempfile
import unittest
import wave
from array import array
from pathlib import Path


class AudioQualityTests(unittest.TestCase):
    def test_alignment_cannot_certify_voiced_audio_outside_the_transcript(self):
        script=Path(__file__).with_name('quality.py')
        self.assertTrue(script.exists(),'Missing actual-wave transcript coverage check')
        spec=importlib.util.spec_from_file_location('quality',script)
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        with tempfile.TemporaryDirectory() as temporary:
            path=Path(temporary)/'sample.wav'
            def write(samples):
                with wave.open(str(path),'wb') as output:
                    output.setparams((1,2,24000,0,'NONE','not compressed'))
                    output.writeframes(array('h',samples).tobytes())
                return {'wavSha256':hashlib.sha256(path.read_bytes()).hexdigest(),
                        'tokens':[{'startSeconds':1.0,'endSeconds':1.5}]}
            valid=write([0]*24000+[1000]*12000+[0]*60000)
            module.verify_edge_voice(path,valid)
            for samples in ([1000]*12000+[0]*12000+[1000]*12000+[0]*60000,
                            [0]*24000+[1000]*12000+[0]*12000+[1000]*48000):
                with self.assertRaisesRegex(ValueError,'Unmatched voiced audio'):
                    module.verify_edge_voice(path,write(samples))
            changed=write([0]*24000+[1000]*12000+[0]*60000)
            changed['wavSha256']='0'*64
            with self.assertRaisesRegex(ValueError,'identity'):
                module.verify_edge_voice(path,changed)


if __name__=='__main__':unittest.main()
