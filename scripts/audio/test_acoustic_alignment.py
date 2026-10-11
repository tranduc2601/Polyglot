import hashlib
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from acoustic_alignment import build_acoustic_alignment, normalization_plan


def exported(labels):
    return {
        'start': 0, 'end': 10,
        'tiers': {
            'words': {'entries': [[0, .1, '<eps>']] + [[.2 + i * .5, .4 + i * .5, label] for i, label in enumerate(labels)]},
            'phones': {'entries': [[.2, .4, 'a˥']]},
        },
    }


class AcousticAlignmentTests(unittest.TestCase):
    def test_fragment_keeps_outer_whitespace_in_the_hash_and_utf16_offsets(self):
        import acoustic_alignment
        function=getattr(acoustic_alignment,'build_fragment_acoustic_alignment',None)
        self.assertTrue(callable(function),'Exact whitespace-preserving fragment mapping is missing')
        text=' \n你好，\n '
        result=function(text,'b'*64,10,exported(list('你好')))
        self.assertEqual(result['textSha256'],hashlib.sha256(text.encode()).hexdigest())
        self.assertEqual([(t['startOffset'],t['endOffset']) for t in result['tokens']],[(2,3),(3,4)])
        self.assertEqual(result['tokens'][0]['startSeconds'],.2)
        for bad in ['   ',None,' \nI am a student '] :
            with self.subTest(text=bad),self.assertRaises(ValueError):function(bad,'b'*64,10,exported(list('你好')))

    def test_zero_and_percentage_keep_source_offsets_and_explicit_spoken_text(self):
        spoken, groups = normalization_plan('二〇二六，75%。')
        self.assertEqual(spoken, '二零二六，百分之七十五。')
        self.assertEqual(groups[-1], {'startOffset': 5, 'endOffset': 8, 'labels': list('百分之七十五')})
        self.assertEqual(groups[1], {'startOffset': 1, 'endOffset': 2, 'labels': ['零']})

    def test_decimal_and_integer_percentages_have_complete_chinese_readings(self):
        self.assertEqual(normalization_plan('比例12.5%，记录100％，另有0%。')[0], '比例百分之十二点五，记录百分之一百，另有百分之零。')
        self.assertEqual(normalization_plan('10%，101%，1005%，9999%。')[0], '百分之十，百分之一百零一，百分之一千零五，百分之九千九百九十九。')

    def test_transformed_group_uses_actual_export_boundaries_without_proportional_times(self):
        raw = exported(list('二零二六百分之七十五'))
        result = build_acoustic_alignment('二〇二六，75%。', 'b' * 64, 10, raw)
        self.assertEqual(result['method'], 'acoustic-forced-v1')
        self.assertEqual(result['textSha256'], hashlib.sha256('二〇二六，75%。'.encode()).hexdigest())
        self.assertEqual(result['wavSha256'], 'b' * 64)
        self.assertEqual(len(result['tokens']), 5)
        self.assertEqual(result['tokens'][-1], {'startOffset': 5, 'endOffset': 8, 'startSeconds': 2.2, 'endSeconds': 4.9})

    def test_incomplete_or_different_spoken_text_is_never_assumed_aligned(self):
        for labels in [list('你好'), list('二二六百分之七十五'), list('二零二六七十五'), list('二零二六百分之七十四')]:
            with self.subTest(labels=labels), self.assertRaises(ValueError):
                build_acoustic_alignment('二〇二六，75%。', 'b' * 64, 10, exported(labels))

    def test_invalid_native_timing_or_unknown_audio_is_rejected(self):
        for start, end in [(float('nan'), .4), (.2, float('inf')), (.2, .2), (-.1, .4), (.2, 11), (.6, .8)]:
            raw = exported(list('你好'))
            raw['tiers']['words']['entries'][1][0:2] = [start, end]
            with self.subTest(start=start, end=end), self.assertRaises(ValueError):
                build_acoustic_alignment('你好', 'b' * 64, 10, raw)
        raw = exported(list('你好'))
        raw['tiers']['phones']['entries'][0][2] = 'spn'
        with self.assertRaises(ValueError):
            build_acoustic_alignment('你好', 'b' * 64, 10, raw)

    def test_malformed_phone_tier_is_not_treated_as_native_acoustic_evidence(self):
        for entry in [[float('nan'), .4, 'a˥'], [.2, .2, 'a˥'], [.2, 11, 'a˥'], [.2, .4], [.2, .4, None]]:
            raw = exported(list('你好'))
            raw['tiers']['phones']['entries'] = [entry]
            with self.subTest(entry=entry), self.assertRaises(ValueError):
                build_acoustic_alignment('你好', 'b' * 64, 10, raw)

    def test_malformed_exports_and_unsupported_sources_fail_explicitly(self):
        for raw in [{}, [], {'tiers': {}}, exported(list('你好')) | {'end': 9}, exported(list('你好')) | {'end': float('nan')}]:
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                build_acoustic_alignment('你好', 'b' * 64, 10, raw)
        for text in ['I am a student', '2026年', '12345%', '', ' 你好 ', '一𠀀']:
            with self.subTest(text=text), self.assertRaises(ValueError):
                normalization_plan(text)
        for digest, duration in [('bad', 10), ('b' * 64, 0), ('b' * 64, float('nan'))]:
            with self.assertRaises(ValueError):
                build_acoustic_alignment('你好', digest, duration, exported(list('你好')))


if __name__ == '__main__':
    unittest.main()
