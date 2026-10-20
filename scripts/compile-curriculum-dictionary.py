"""Compile reviewed, exact-source Mandarin dictionary additions without changing base files."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import re


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_immutable(path, data):
    path = Path(path)
    if path.exists():
        if path.read_bytes() != data:
            raise ValueError('Existing scoped output differs: ' + str(path))
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('xb') as output:
        output.write(data)


def compile_dictionary(config, review, entries, native_path, output_path):
    base_path = Path(config['mfa']['dictionary'])
    base = base_path.read_bytes()
    native = Path(native_path).read_bytes()
    if (review.get('schemaVersion') != 1
            or digest(base) != review.get('baseDictionarySha256')
            or digest(base) != config['mfa']['dictionarySha256']
            or digest(native) != review.get('nativeDictionarySha256')):
        raise ValueError('Reviewed dictionary pin/checksum mismatch')
    lexicon = {}
    for line in native.decode('utf8').splitlines():
        fields = line.split()
        if len(fields) < 2:
            continue
        start = 5 if len(fields) >= 6 and all(re.fullmatch(r'\d+(?:\.\d+)?', v) for v in fields[1:5]) else 1
        lexicon.setdefault(fields[0], set()).add(tuple(fields[start:]))
    additions = review.get('additions')
    if not isinstance(additions, list) or not additions:
        raise ValueError('Reviewed character additions are required')
    characters = {}
    for item in additions:
        char, phones, basis = item.get('character'), item.get('phones'), item.get('basis')
        if (not isinstance(char, str) or not re.fullmatch(r'[\u3400-\u9fff]', char)
                or char in characters or not isinstance(phones, list) or not 1 <= len(phones) <= 5
                or not all(isinstance(p, str) and p for p in phones) or not isinstance(basis, dict)):
            raise ValueError('Invalid reviewed character phone derivation')
        word, original = basis.get('word'), basis.get('phones')
        start, end = basis.get('start'), basis.get('end')
        if (not isinstance(word, str) or not isinstance(original, list)
                or tuple(original) not in lexicon.get(word, set())
                or type(start) is not int or type(end) is not int or not 0 <= start < end <= len(original)
                or original[start:end] != phones):
            raise ValueError('Phone derivation does not match the pinned native word')
        if char not in word and (basis.get('homophone') is not True
                                or not item.get('reading') or item['reading'] != basis.get('sourceReading')):
            raise ValueError('Homophone derivation requires an explicit matching reading review')
        if sum(bool(re.search('[˥˦˧˨˩]', p)) for p in phones) != 1:
            raise ValueError('Character phones must retain one native tone-bearing syllable')
        characters[char] = phones
    if not isinstance(entries, list) or not entries or len(entries) > 20000:
        raise ValueError('Expected a bounded complete audio source catalog')
    by_id = {e['id']: e for e in entries}
    if len(by_id) != len(entries):
        raise ValueError('Duplicate audio source ID')
    required = {e['id'] for e in entries if e.get('language') == 'zh' and set(e['text']) & characters.keys()}
    sources = review.get('sources')
    if not isinstance(sources, list) or {s['id'] for s in sources} != required or len(sources) != len(required):
        raise ValueError('Every affected source needs exactly one source-bound review')
    for source in sources:
        entry = by_id[source['id']]
        if (source.get('textSha256') != digest(entry['text'].encode('utf8'))
                or source.get('characters') != sorted(set(entry['text']) & characters.keys())):
            raise ValueError('Reviewed source text or character coverage changed')
    result_bytes = base + (b'' if base.endswith(b'\n') else b'\n')
    result_bytes += ''.join(f"{char}\t{' '.join(characters[char])}\n" for char in sorted(characters)).encode('utf8')
    dictionary_hash = digest(result_bytes)
    result = copy.deepcopy(config)
    scopes = result['mfa'].setdefault('sourceDictionaries', {})
    for source in sources:
        value = {'textSha256': source['textSha256'], 'dictionary': str(Path(output_path).resolve()),
                 'dictionarySha256': dictionary_hash}
        if source['id'] in scopes and scopes[source['id']] != value:
            raise ValueError('An existing reviewed source scope cannot be replaced')
        scopes[source['id']] = value
    write_immutable(output_path, result_bytes)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for argument in ['config', 'review', 'input', 'native-dictionary', 'output', 'output-config']:
        parser.add_argument('--' + argument, type=Path, required=True)
    args = parser.parse_args()
    def load(path):
        if path.stat().st_size > 32 * 1024 * 1024:
            raise ValueError('Dictionary input exceeds the file budget')
        return json.loads(path.read_text(encoding='utf-8-sig'))
    review = load(args.review)
    result = compile_dictionary(load(args.config), review, load(args.input), args.native_dictionary, args.output)
    data = (json.dumps(result, ensure_ascii=False, indent=2) + '\n').encode('utf8')
    write_immutable(args.output_config, data)
    print(json.dumps({'characters': len(review['additions']), 'reviewedSources': len(review['sources']),
                      'dictionarySha256': digest(args.output.read_bytes()), 'configSha256': digest(data),
                      'scope': 'Reviewed lexicon compilation only; no acoustic or voice-quality verdict'}))


if __name__ == '__main__':
    main()
