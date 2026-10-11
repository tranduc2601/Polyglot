from pathlib import Path
import sys
import unittest
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts/audio'))
from timing import compress_silence
import timing


class NativeTimingTests(unittest.TestCase):
    def test_quiet_speech_gain_preserves_every_frame_and_relative_amplitude(self):
        pcm=np.concatenate([np.zeros(1000,dtype=np.float32),np.linspace(-.003,.003,15000,dtype=np.float32),np.zeros(1000,dtype=np.float32)])
        output,gain=timing.normalize_pcm(pcm)
        self.assertEqual(len(output),len(pcm))
        self.assertAlmostEqual(float(np.max(np.abs(output))),.9,places=5)
        np.testing.assert_allclose(output,pcm*gain,rtol=1e-6)
        self.assertTrue(np.all(output[pcm==0]==0))

    def test_gain_does_not_promote_silence_noise_or_invalid_pcm(self):
        for pcm in [np.zeros(1000,dtype=np.float32),np.full(1000,1e-6,dtype=np.float32),np.array([np.nan]),np.ones((2,10)),np.array([])]:
            with self.assertRaises(ValueError):timing.normalize_pcm(pcm)

    def test_speech_samples_remain_identical_and_word_boundaries_follow_removed_pcm(self):
        pcm = np.concatenate([np.full(5000, .3, dtype=np.float32), np.zeros(5000, dtype=np.float32), np.full(5000, -.3, dtype=np.float32)])
        output, timeline = compress_silence(pcm, 24000, .6)
        np.testing.assert_array_equal(output[:5000], pcm[:5000])
        np.testing.assert_array_equal(output[8000:], pcm[10000:])
        self.assertEqual(len(output), 13000)
        for original, expected in [(0,0),(5000,5000),(7999,7999),(8000,8000),(9500,8000),(10000,8000),(10100,8100),(15000,13000)]:
            self.assertEqual(timeline.map(original), expected)

    def test_leading_and_trailing_edits_do_not_scale_spoken_word_lengths(self):
        pcm = np.concatenate([np.zeros(6000, dtype=np.float32), np.full(4000,.2,dtype=np.float32), np.zeros(6000,dtype=np.float32)])
        output, timeline = compress_silence(pcm,24000,.5)
        self.assertEqual(len(output),10000)
        self.assertEqual(timeline.map(10000)-timeline.map(6000),4000)
        self.assertEqual(timeline.map(16000),len(output))

    def test_exact_threshold_matches_native_middle_and_trailing_rules(self):
        middle=np.concatenate([np.full(100,.2,dtype=np.float32),np.zeros(4800,dtype=np.float32),np.full(100,.2,dtype=np.float32)])
        trailing=np.concatenate([np.full(100,.2,dtype=np.float32),np.zeros(4800,dtype=np.float32)])
        self.assertEqual(len(compress_silence(middle,24000,.5)[0]),2600)
        self.assertEqual(len(compress_silence(trailing,24000,.5)[0]),4900)

    def test_short_pauses_and_scale_one_preserve_waveform(self):
        pcm=np.concatenate([np.full(100,.2,dtype=np.float32),np.zeros(4000,dtype=np.float32),np.full(100,.2,dtype=np.float32)])
        for scale in [.2,1]:
            output,timeline=compress_silence(pcm,24000,scale)
            np.testing.assert_array_equal(output,pcm)
            self.assertEqual(timeline.map(4100),4100)

    def test_rejects_invalid_samples_scale_and_offsets(self):
        for samples,rate,scale in [(np.array([np.nan],dtype=np.float32),24000,.5),(np.zeros((2,3),dtype=np.float32),24000,.5),(np.zeros(3,dtype=np.float32),0,.5),(np.zeros(3,dtype=np.float32),24000,float('nan')),(np.zeros(3,dtype=np.float32),24000,0),(np.zeros(3,dtype=np.float32),24000,2)]:
            with self.assertRaises(ValueError):compress_silence(samples,rate,scale)
        _,timeline=compress_silence(np.ones(10,dtype=np.float32),24000,.5)
        for offset in [-1,11,float('nan'),2.5]:
            with self.assertRaises(ValueError):timeline.map(offset)


if __name__=='__main__':
    unittest.main()
