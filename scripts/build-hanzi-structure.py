import argparse
import hashlib
import io
import json
import re
import unicodedata
import zipfile
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--cache', type=Path, required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
expected = {'Unihan.zip': '4c93ea9c1f636451729a840978f1667a53886af37ba854fdcce109721c63d43e', 'CJKRadicals.txt': '689e2e5852699e7115823dc0b6d3e615eb767c7f477b615678f4f989d1f06105'}
sources = {}
for name, digest in expected.items():
    data = (args.cache / name).read_bytes()
    assert hashlib.sha256(data).hexdigest() == digest, 'Pinned Unicode source changed: ' + name
    sources[name] = data
properties = {}
with zipfile.ZipFile(io.BytesIO(sources['Unihan.zip'])) as zipped:
    for member in zipped.infolist():
        if not re.fullmatch(r'Unihan_[A-Za-z]+\.txt', member.filename):
            continue
        assert member.file_size <= 96 * 1024 * 1024
        for line in zipped.read(member).decode('utf-8').splitlines():
            if line.startswith('#') or not line.strip():
                continue
            code, key, value = line.split('\t', 2)
            if key in ('kRSUnicode', 'kTotalStrokes'):
                properties.setdefault(chr(int(code[2:], 16)), {})[key] = value
radicals = {}
for line in sources['CJKRadicals.txt'].decode('utf-8').splitlines():
    if not line.strip() or line.startswith('#'):
        continue
    number, symbol, code = [part.strip() for part in line.split(';')]
    radical = chr(int(code, 16))
    radicals[number] = (radical, unicodedata.name(chr(int(symbol, 16))).replace('KANGXI RADICAL ', '').replace('CJK RADICAL ', '') if symbol else 'Radical ' + number)
source = (root / 'apps/web/src/full-curriculum-hanzi-data.ts').read_text(encoding='utf-8')
start = source.index('= {', source.index('export const FULL_CURRICULUM_HANZI_DATA')) + 2
characters = json.loads(re.sub(r',\s*}$', '}', source[start:source.index('\n};', start) + 2]))
result = {}
for char in characters:
    record = properties.get(char, {})
    choices = record.get('kRSUnicode', '').split()
    glyphs, names, stroke_counts = [], [], set()
    for choice in choices:
        number, _ = choice.split('.', 1)
        radical, name = radicals[number]
        if radical not in glyphs:
            glyphs.append(radical)
            entry = characters.get(radical, {})
            names.append(entry.get('radicalName') if entry.get('radical') == radical else name)
            counts = properties.get(radical, {}).get('kTotalStrokes', '').split()
            stroke_counts.update(int(value) for value in counts)
    totals = {int(number) for number in record.get('kTotalStrokes', '').split()}
    result[char] = [' / '.join(glyphs) or '—', ' / '.join(names) or '—', next(iter(stroke_counts)) if len(stroke_counts) == 1 else 0, next(iter(totals)) if len(totals) == 1 else 0]
assert len(result) == 1676
assert all(row[0] != '—' for row in result.values())
assert result['你'][0] == '人' and result['你'][3] == 7
text = 'export const HANZI_STRUCTURE: Record<string, readonly [string, string, number, number]> = ' + json.dumps(result, ensure_ascii=False, separators=(',', ':')) + ';\n'
output = root / 'apps/web/src/hanzi-structure-data.ts'
output.write_bytes(text.encode('utf-8'))
receipt = {'unicodeVersion': '18.0.0', 'basis': 'Unihan kRSUnicode indexing radicals and kTotalStrokes; not etymology or semantic decomposition', 'sourceHashes': expected, 'sourceUrls': {'Unihan.zip': 'https://www.unicode.org/Public/18.0.0/ucd/Unihan.zip', 'CJKRadicals.txt': 'https://www.unicode.org/Public/18.0.0/ucd/CJKRadicals.txt'}, 'characters': len(result), 'multipleRadicals': sum(' / ' in row[0] for row in result.values()), 'unknownOrAmbiguousStrokeCount': sum(row[3] == 0 for row in result.values()), 'missingRadical': sum(row[0] == '—' for row in result.values()), 'outputSha256': hashlib.sha256(text.encode('utf-8')).hexdigest(), 'bytes': len(text.encode('utf-8')), 'readingScope': 'Existing curated/curriculum Pinyin and Sino-Vietnamese retained, not linguistically certified. Unihan kVietnamese is not substituted for Sino-Vietnamese.'}
(root / 'docs/v4-evidence/hanzi-structure-provenance.json').write_text(json.dumps(receipt, indent=2) + '\n', encoding='utf-8')
print(json.dumps(receipt))
