import copy
import hashlib
import importlib.util
from pathlib import Path
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).parents[1] / 'prepare-qwen-audio.py'


class ScopedDictionaryTests(unittest.TestCase):
    def setUp(self):
        sys.path.insert(0, str(SCRIPT.parent))
        spec = importlib.util.spec_from_file_location('scoped_qwen_catalog', SCRIPT)
        self.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.module)
        self.entry = {'id': 'new-source', 'language': 'zh', 'text': '请保管钥匙。'}
        self.config = {'qwen': {'speaker': 'serena'}, 'mfa': {
            'dictionary': 'base.dict', 'dictionarySha256': 'a' * 64,
            'contextDictionary': 'rare.dict', 'contextDictionarySha256': 'b' * 64,
            'modelSha256': 'c' * 64,
        }}
        self.scoped = {'dictionary': 'reviewed.dict', 'dictionarySha256': 'd' * 64,
                       'textSha256': hashlib.sha256(self.entry['text'].encode()).hexdigest()}
        self.config['mfa']['sourceDictionaries'] = {self.entry['id']: self.scoped}

    def test_reviewed_dictionary_applies_only_to_exact_source_identity(self):
        self.assertEqual(self.module.dictionary_for(self.entry, self.config), ('reviewed.dict', 'd' * 64))
        unrelated = {**self.entry, 'id': 'another-source'}
        self.assertEqual(self.module.dictionary_for(unrelated, self.config), ('base.dict', 'a' * 64))

    def test_changed_source_fails_instead_of_using_an_old_review(self):
        with self.assertRaisesRegex(ValueError, 'source|text|review'):
            self.module.dictionary_for({**self.entry, 'text': '钥匙已更换。'}, self.config)

    def test_malformed_review_metadata_fails_closed(self):
        for key, value in [('textSha256', ''), ('dictionarySha256', 'not-a-hash'), ('dictionary', '')]:
            with self.subTest(key=key):
                config = copy.deepcopy(self.config)
                config['mfa']['sourceDictionaries'][self.entry['id']][key] = value
                with self.assertRaises(ValueError):
                    self.module.dictionary_for(self.entry, config)

    def test_mandarin_dictionary_cannot_apply_to_an_english_source(self):
        with self.assertRaisesRegex(ValueError, 'Mandarin|language|source'):
            self.module.dictionary_for({**self.entry, 'language': 'en'}, self.config)

    def test_existing_rare_character_review_remains_source_bound(self):
        old = {'id': 'zh-9-09-vocabulary-11', 'language': 'zh', 'text': '反诘'}
        self.assertEqual(self.module.dictionary_for(old, self.config), ('rare.dict', 'b' * 64))
        with self.assertRaisesRegex(ValueError, 'authored|context'):
            self.module.dictionary_for({**old, 'text': '新的反诘'}, self.config)

    def test_new_scopes_do_not_invalidate_existing_voice_pipeline_identity(self):
        original = copy.deepcopy(self.config)
        original['mfa'].pop('sourceDictionaries')
        self.assertEqual(self.module.identity(original), self.module.identity(self.config))

    def compiler(self):
        path = SCRIPT.parent / 'compile-curriculum-dictionary.py'
        self.assertTrue(path.exists(), 'Reviewed dictionary compilation must be reproducible')
        spec = importlib.util.spec_from_file_location('compile_curriculum_dictionary', path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module

    def compilation_fixture(self, root):
        base = root / 'base.dict'
        native = root / 'native.dict'
        base.write_text('中\tzh ong\n', encoding='utf8')
        native.write_text('因\t0.99\t0.09\t2.1\t0.78\ti˥ n\n', encoding='utf8')
        sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
        config = copy.deepcopy(self.config)
        config['mfa'].pop('sourceDictionaries')
        config['mfa'].update(dictionary=str(base), dictionarySha256=sha(base))
        entry = {'id': 'new-ink', 'language': 'zh', 'text': '洇'}
        review = {'schemaVersion': 1, 'baseDictionarySha256': sha(base), 'nativeDictionarySha256': sha(native),
                  'additions': [{'character': '洇', 'reading': 'yīn', 'phones': ['i˥', 'n'],
                                 'basis': {'word': '因', 'phones': ['i˥', 'n'], 'start': 0, 'end': 2,
                                           'homophone': True, 'sourceReading': 'yīn'}}],
                  'sources': [{'id': entry['id'], 'textSha256': hashlib.sha256(entry['text'].encode()).hexdigest(), 'characters': ['洇']}]}
        return config, review, entry, native, base

    def test_compiler_preserves_base_files_and_binds_the_derived_dictionary_to_reviewed_sources(self):
        compiler = self.compiler()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config, review, entry, native, base = self.compilation_fixture(root)
            before = base.read_bytes()
            snapshot = copy.deepcopy(config)
            output = root / 'new.dict'
            result = compiler.compile_dictionary(config, review, [entry], native, output)
            self.assertEqual(base.read_bytes(), before)
            self.assertEqual(config, snapshot)
            self.assertEqual(result['mfa']['dictionary'], str(base))
            self.assertTrue(output.read_bytes().startswith(before))
            scoped = result['mfa']['sourceDictionaries'][entry['id']]
            self.assertEqual(scoped['dictionarySha256'], hashlib.sha256(output.read_bytes()).hexdigest())
            self.assertEqual(scoped['textSha256'], review['sources'][0]['textSha256'])

    def test_compiler_rejects_stale_source_and_unreviewed_source_before_writing(self):
        compiler = self.compiler()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config, review, entry, native, _ = self.compilation_fixture(root)
            for changed in [{**entry, 'text': '洇开'}, {**entry, 'id': 'unreviewed'}]:
                output = root / 'must-not-exist.dict'
                with self.assertRaisesRegex(ValueError, 'source|review'):
                    compiler.compile_dictionary(config, review, [changed], native, output)
                self.assertFalse(output.exists())

    def test_compiler_rejects_invented_phones_and_changed_pinned_native_dictionary(self):
        compiler = self.compiler()
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            config, review, entry, native, _ = self.compilation_fixture(root)
            changed = copy.deepcopy(review)
            changed['additions'][0]['phones'] = ['invented']
            with self.assertRaisesRegex(ValueError, 'phone|derivation'):
                compiler.compile_dictionary(config, changed, [entry], native, root / 'bad.dict')
            native.write_text('changed', encoding='utf8')
            with self.assertRaisesRegex(ValueError, 'checksum|hash|pin'):
                compiler.compile_dictionary(config, review, [entry], native, root / 'bad.dict')


if __name__ == '__main__':
    unittest.main()
