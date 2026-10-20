from pathlib import Path
import importlib
import json
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
pipeline = importlib.import_module('prepare-qwen-audio')
from audio.alignment import source_units


class ReviewedBoundaryTests(unittest.TestCase):
    def test_exact_rejected_pdf_boundary_is_split_without_changing_any_source_character(self):
        entries = json.loads((ROOT / 'scripts/audio-input.json').read_text(encoding='utf-8'))
        entry = next(item for item in entries if item['id'] == 'zh-4-16')
        rejected = '，但原稿仍要保留，方便以后修改。说明要求先保存原稿，再选择导出，格式选'
        original = pipeline.base.aligned_segments(entry, max_units=40)
        parts = pipeline.plan_entry(entry)
        self.assertEqual(''.join(part['text'] for part in parts), entry['text'])
        self.assertNotIn(rejected, [part['text'] for part in parts])
        index = next(i for i, part in enumerate(original) if part['text'] == rejected)
        reviewed = {
            rejected: ['，', '但原稿仍要保留，方便以后修改。', '说明要求先保存原稿，再选择导出，格式选'],
            '，页面范围选全部，最后打开导出的文件检查两页是否完整。刚接手的同学看不懂导出，':
                ['，', '页面范围选全部，', '最后打开导出的文件检查两页是否完整。', '刚接手的同学看不懂导出，'],
        }
        self.assertEqual([part['text'] for part in parts],
                         [text for part in original for text in reviewed.get(part['text'], [part['text']])])
        replacements = parts[index:index+3]
        self.assertGreater(len(replacements), 1)
        self.assertEqual(''.join(part['text'] for part in replacements), rejected)
        self.assertTrue(all(0 < len(source_units(part['text'])) <= 20 for part in replacements if part['kind']=='qwen'))

    def test_leading_comma_is_preserved_as_a_silent_source_boundary_not_a_spoken_request_prefix(self):
        entries = json.loads((ROOT / 'scripts/audio-input.json').read_text(encoding='utf-8'))
        entry = next(item for item in entries if item['id'] == 'zh-4-16')
        replacement = pipeline.plan_entry(entry)[2]
        self.assertEqual(replacement['text'], '，')
        self.assertEqual(replacement['kind'], 'gap')

    def test_second_native_rejected_boundary_has_three_complete_short_chunks_and_keeps_every_other_fragment(self):
        entries = json.loads((ROOT / 'scripts/audio-input.json').read_text(encoding='utf-8'))
        entry = next(item for item in entries if item['id'] == 'zh-4-16')
        rejected = '，页面范围选全部，最后打开导出的文件检查两页是否完整。刚接手的同学看不懂导出，'
        parts = pipeline.plan_entry(entry)
        self.assertNotIn(rejected, [part['text'] for part in parts])
        expected = ['，', '页面范围选全部，', '最后打开导出的文件检查两页是否完整。', '刚接手的同学看不懂导出，']
        index = next(i for i, part in enumerate(parts) if part['text'] == '页面范围选全部，') - 1
        self.assertEqual([part['text'] for part in parts[index:index+4]], expected)
        self.assertEqual(parts[index]['kind'], 'gap')
        self.assertTrue(all(part['kind']=='qwen' for part in parts[index+1:index+4]))
        self.assertEqual(''.join(part['text'] for part in parts), entry['text'])

    def test_review_cannot_apply_to_a_different_source_id_or_revision(self):
        entries = json.loads((ROOT / 'scripts/audio-input.json').read_text(encoding='utf-8'))
        original = next(item for item in entries if item['id'] == 'zh-4-16')
        for entry in [dict(original, id='not-the-reviewed-source'), dict(original, text=original['text']+'新')]:
            self.assertEqual([p['text'] for p in pipeline.plan_entry(entry)],
                             [p['text'] for p in pipeline.base.aligned_segments(entry, max_units=40)])

    def test_all_3267_published_source_plans_keep_the_exact_prior_fragments(self):
        manifest = json.loads((ROOT / 'apps/web/public/audio/manifest.json').read_text(encoding='utf-8'))
        self.assertEqual(len(manifest['assets']), 3267)
        for asset in manifest['assets']:
            entry = {key: asset[key] for key in ['id','language','text']}
            self.assertEqual([p['text'] for p in pipeline.plan_entry(entry)],
                             [p['text'] for p in pipeline.base.aligned_segments(entry, max_units=40)], asset['id'])

    def test_actual_rejected_writing_and_speaking_boundaries_preserve_text_and_keep_unaffected_parts(self):
        entries = json.loads((ROOT / 'scripts/audio-input.json').read_text(encoding='utf-8'))
        reviewed = {
            'zh-4-16-writing-extended-model': {
                '，范围选全部页面。这会另外生成文件，不是只把名字改成',
                '，也不应该覆盖原稿。打开新文件后要检查两页和表格是否完整。如果右边截掉，',
            },
            'zh-4-16-speaking-model': {'。改名字不会改变格式。新文件能打开也要看表格有没有截掉，有问题回原稿调版式再导出。'},
        }
        for source_id, rejected in reviewed.items():
            entry = next(e for e in entries if e['id'] == source_id)
            original = pipeline.base.aligned_segments(entry, max_units=40)
            expected = [text for p in original for text in
                        ([p['text'][:1],*pipeline.source_chunks(p['text'][1:],20,protected_phrases=pipeline.base.CONTEXT_PHRASES)]
                         if p['text'] in rejected else [p['text']])]
            parts = pipeline.plan_entry(entry)
            self.assertEqual([p['text'] for p in parts], expected, source_id)
            self.assertEqual(''.join(p['text'] for p in parts), entry['text'])
            self.assertFalse(rejected.intersection(p['text'] for p in parts))
            for altered in [dict(entry, id='not-reviewed'),dict(entry,text=entry['text']+'新')]:
                self.assertEqual([p['text'] for p in pipeline.plan_entry(altered)],
                                 [p['text'] for p in pipeline.base.aligned_segments(altered,max_units=40)])


if __name__ == '__main__':
    unittest.main()
