from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts/audio'))
from alignment import source_units, phone_boundaries, utf16_offset


class AudioMappingTests(unittest.TestCase):
    def test_bounded_source_chunks_preserve_paragraphs_words_numbers_and_original_text(self):
        import alignment
        chunk=getattr(alignment,'source_chunks',None)
        self.assertTrue(callable(chunk),'Bounded exact-source chunks are missing')
        text=' 前句。\nHello, 世界！ 后句。'
        pieces=chunk(text,3)
        self.assertEqual(''.join(pieces),text)
        self.assertEqual(len(pieces),3)
        self.assertTrue(all(0<len(source_units(p))<=3 for p in pieces))
        text='😀2026年3月2日，three-week trial: 75% ready。你好！'
        pieces=chunk(text,2)
        self.assertEqual(''.join(pieces),text)
        self.assertEqual([u.text for p in pieces for u in source_units(p)],[u.text for u in source_units(text)])
        self.assertIn('2026年3月2日',[u.text for p in pieces for u in source_units(p)])
        self.assertIn('three-week',[u.text for p in pieces for u in source_units(p)])

    def test_chunk_budget_applies_when_a_sentence_has_no_punctuation(self):
        import alignment
        chunk=getattr(alignment,'source_chunks',None)
        self.assertTrue(callable(chunk),'Bounded exact-source chunks are missing')
        self.assertEqual(chunk('你好世界',2),['你好','世界'])
        self.assertEqual(chunk('hello extraordinary world',1),['hello ','extraordinary ','world'])
        self.assertEqual(chunk('你好。\n ',8),['你好。\n '])

    def test_invalid_chunk_budgets_and_sources_fail_explicitly(self):
        import alignment
        chunk=getattr(alignment,'source_chunks',None)
        self.assertTrue(callable(chunk),'Bounded exact-source chunks are missing')
        for budget in [0,-1,True,1.5,None]:
            with self.subTest(budget=budget),self.assertRaises(ValueError):chunk('你好',budget)
        for text in ['',None,'   ','кириллица']:
            with self.subTest(text=text),self.assertRaises(ValueError):chunk(text,2)

    def test_source_numbers_dates_percentages_and_non_bmp_offsets(self):
        text = '😀2026年3月2日，比例75%，你好。'
        units = source_units(text)
        self.assertEqual([u.text for u in units], ['2026年3月2日', '比', '例', '75%', '你', '好'])
        self.assertEqual(utf16_offset(text, units[0].start), 2)
        with self.assertRaises(ValueError): source_units('Hello кириллица')
        self.assertEqual([u.text for u in source_units('1,200 to 3.75')],['1,200','to','3.75'])

    def test_chinese_context_phones_keep_character_boundaries_at_actual_tones(self):
        units = source_units('银行')
        expected = [[('y', 0, 1), ('in', 0, 2), ('TONE', 0, 3)],
                    [('x', 0, 1), ('ing', 0, 2), ('TONE', 0, 3)]]
        actual = [('y', 0, 1), ('in', 0, 2), ('TONE', 0, 3),
                  ('h', 0, 5), ('ang', 0, 6), ('TONE', 0, 7)]
        self.assertEqual(phone_boundaries('zh', units, expected, actual), [(0, 1, 4), (0, 5, 8)])

    def test_context_number_syllable_changes_fail_instead_of_shifting_later_characters(self):
        units = source_units('2026年我')
        expected = [[('TONE', 0, i) for i in range(7)], [('TONE', 0, 1)]]
        actual = [('TONE', 0, i) for i in range(6)]
        with self.assertRaisesRegex(ValueError, 'syllable'): phone_boundaries('zh', units, expected, actual)

    def test_english_word_ranges_use_native_phone_positions_across_sentence_batches(self):
        units = source_units('Hello. World.')
        expected = [[(s,0,i) for i,s in enumerate('helo')], [(s,0,i) for i,s in enumerate('world')]]
        actual = [(s,0,i*2+3) for i,s in enumerate('helo')] + [(s,1,i*2+3) for i,s in enumerate('world')]
        self.assertEqual(phone_boundaries('en', units, expected, actual), [(0,3,10), (1,3,12)])

    def test_ambiguous_cross_word_insertions_or_missing_words_are_rejected(self):
        units = source_units('a b')
        expected = [[('a',0,1)],[('b',0,1)]]
        for symbols in ['axb','a']:
            actual = [(s,0,i) for i,s in enumerate(symbols)]
            with self.assertRaises(ValueError): phone_boundaries('en', units, expected, actual)

    def test_same_word_phone_substitution_does_not_estimate_time(self):
        units = source_units('the word')
        expected = [[('ð',0,1),('ə',0,2)],[(s,0,i) for i,s in enumerate('wɜd')]]
        actual = [('ð',0,4),('i',0,6),('w',0,10),('ɜ',0,12),('d',0,14)]
        self.assertEqual(phone_boundaries('en', units, expected, actual), [(0,4,7),(0,10,15)])

    def test_linking_r_is_assigned_only_using_a_real_native_word_separator(self):
        units = source_units('teacher is')
        expected = [[(s,0,i) for i,s in enumerate('titʃə')],[(s,0,i) for i,s in enumerate('ɪz')]]
        actual = [(s,0,i*2+2) for i,s in enumerate('titʃəɹɪz')]
        # Sherpa's space token occurs after the linking /r/, before "is".
        self.assertEqual(phone_boundaries('en', units, expected, actual, {(0,13)}), [(0,2,13),(0,14,17)])
        with self.assertRaises(ValueError): phone_boundaries('en',units,expected,actual)

    def test_native_linking_r_evidence_handles_connected_words_without_a_space_token(self):
        units=source_units('there are')
        expected=[[(s,0,i) for i,s in enumerate('ðeə')],[('ɑ',0,1)]]
        actual=[(s,0,i*2+2) for i,s in enumerate('ðeəɹɑ')]
        with self.assertRaises(ValueError): phone_boundaries('en',units,expected,actual)
        self.assertEqual(phone_boundaries('en',units,expected,actual,linking_r_owners={0}),[(0,2,9),(0,10,11)])

    def test_erhua_remains_a_single_native_spoken_source_span(self):
        self.assertEqual([u.text for u in source_units('等一会儿，我女儿在哪儿？')],['等','一','会儿','我','女儿','在','哪儿'])

    def test_a_native_unit_split_by_model_chunk_size_keeps_both_exact_edges(self):
        units=source_units('你')
        expected=[[('n',0,1),('i',0,2),('TONE',0,3)]]
        actual=[('n',0,499),('i',1,1),('TONE',1,2)]
        self.assertEqual(phone_boundaries('zh',units,expected,actual),[(0,499,1,3)])

    def test_melo_tone_pairs_keep_the_actual_model_phone_indices(self):
        from alignment import melo_speech_phones
        import numpy as np
        symbols={0:'_',1:'n',2:'i',3:','}
        batches=[np.array([[0,3073,0,3074,0,3,0]])]
        self.assertEqual(melo_speech_phones(batches,symbols),[('n',0,1),('i',0,3),('TONE',0,3)])
        for bad in [[0,3073,0,2050,0],[0,3073,0],[0,7169,0,7170,0]]:
            with self.assertRaises(ValueError):melo_speech_phones([np.array([bad])],symbols)


if __name__ == '__main__': unittest.main()
