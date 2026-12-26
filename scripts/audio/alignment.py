"""Map source spans to native phonemes; time comes only from model durations."""
from dataclasses import dataclass
import re
import unicodedata


LATIN_LETTER = (
    r'A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u00ff'
    r'\u0100-\u024f\u1e00-\u1eff'
)
LATIN_WORD = rf'(?:[{LATIN_LETTER}][\u0300-\u036f]*)+'
UNIT = re.compile(
    r'[0-9]{2,4}年(?:[0-9]{1,2}月(?:[0-9]{1,2}[日号])?)?'
    r'|[0-9]{1,2}月[0-9]{1,2}[日号]'
    r'|[0-9]+(?:,[0-9]{3})*(?:[.:/][0-9]+)*(?:st|nd|rd|th)?(?:\s*[%％])?'
    r'|[\u3400-\u9fff〇]儿?'
    rf"|{LATIN_WORD}(?:['’\-]{LATIN_WORD})*")
NON_SPEECH = {'<pad>', '_', '^', '$', 'ˈ', 'ˌ', 'ː', ' ', '', ',', '.', '!', '?',
              ';', ':', '"', '“', '”', '(', ')', '—', '…', '-', '/', '❓'}


@dataclass(frozen=True)
class SourceUnit:
    start: int
    end: int
    text: str


def source_units(text):
    units, offset = [], 0
    for match in UNIT.finditer(text):
        if any(c.isalnum() for c in text[offset:match.start()]):
            raise ValueError('Unsupported source characters')
        units.append(SourceUnit(match.start(), match.end(), match.group()))
        offset = match.end()
    if any(c.isalnum() for c in text[offset:]):
        raise ValueError('Unsupported source characters')
    return units


def utf16_offset(text, offset):
    return len(text[:offset].encode('utf-16-le')) // 2


def source_chunks(text, max_units=80, protected_phrases=()):
    if (not isinstance(text, str) or text != unicodedata.normalize('NFC', text)
            or isinstance(max_units, bool) or not isinstance(max_units, int) or max_units < 1):
        raise ValueError('Invalid source or chunk budget')
    units = source_units(text)
    if not units:
        raise ValueError('Source contains no spoken units')
    protected = []
    for phrase in protected_phrases:
        if not isinstance(phrase, str) or not phrase:
            raise ValueError('Invalid protected source phrase')
        for match in re.finditer(re.escape(phrase), text):
            protected.append(match.span())
    chunks, offset, first = [], 0, 0
    while first < len(units):
        limit = min(first + max_units, len(units))
        cut = units[limit].start if limit < len(units) else len(text)
        boundaries = []
        for end in range(first + 1, limit + 1):
            right = units[end].start if end < len(units) else len(text)
            if re.search(r'[。！？!?；;，,:：\n]', text[units[end - 1].end:right]):
                boundaries.append(right)
        if limit < len(units) and boundaries:
            cut = boundaries[-1]
        while any(left < cut < right for left, right in protected):
            left = min(left for left, right in protected if left < cut < right)
            cut = max((u.start for u in units[first:limit] if u.start <= left), default=offset)
        if cut <= offset:
            raise ValueError('Protected phrase exceeds the chunk budget')
        chunks.append(text[offset:cut])
        offset = cut
        while first < len(units) and units[first].end <= cut:
            first += 1
    return chunks


def speech_phones(batches, symbols, language):
    result = []
    for batch_index, batch in enumerate(batches):
        for index, value in enumerate(batch.reshape(-1)):
            symbol = symbols.get(int(value))
            if symbol is None:
                raise ValueError('Native frontend emitted an unknown token ID')
            if symbol not in NON_SPEECH:
                result.append(('TONE' if language == 'zh' and symbol in '12345' else symbol, batch_index, index))
    return result


def melo_speech_phones(batches, symbols):
    result=[]
    for batch_index,batch in enumerate(batches):
        pending=None
        for index,value in enumerate(batch.reshape(-1)):
            identifier,tone=int(value)%1024,int(value)//1024
            symbol=symbols.get(identifier)
            if symbol is None:raise ValueError('Unknown Melo native token ID')
            if symbol in NON_SPEECH or symbol=='SP':continue
            if not 1<=tone<=5:raise ValueError('Unexpected non-Mandarin native phoneme')
            result.append((symbol,batch_index,index))
            if pending is None:
                pending=tone
            else:
                if pending!=tone:raise ValueError('Native syllable phone tones disagree')
                result.append(('TONE',batch_index,index));pending=None
        if pending is not None:raise ValueError('Incomplete native syllable at batch edge')
    return result


def phone_boundaries(language, units, expected, actual, separators=frozenset(), linking_r_owners=frozenset()):
    if not units or len(units) != len(expected) or not actual or any(not phones for phones in expected):
        raise ValueError('Empty or missing source phonemes')
    if max(sum(map(len, expected)), len(actual)) > 12000:
        raise ValueError('Source phoneme budget exceeded')
    if language == 'zh':
        counts = [sum(s == 'TONE' for s, _, _ in phones) for phones in expected]
        ends = [i + 1 for i, (s, _, _) in enumerate(actual) if s == 'TONE']
        if not all(counts) or sum(counts) != len(ends):
            raise ValueError('Context changes native syllable counts; source span needs review')
        ranges, offset, syllables = [], 0, 0
        for count in counts:
            syllables += count
            end = ends[syllables - 1]
            ranges.append(actual[offset:end])
            offset = end
        if offset != len(actual):
            raise ValueError('Unassigned Mandarin phonemes after last syllable')
    else:
        from rapidfuzz.distance import Levenshtein
        left = [(s, owner) for owner, phones in enumerate(expected) for s, _, _ in phones]
        left_symbols, right_symbols = [s for s, _ in left], [s for s, _, _ in actual]
        if Levenshtein.normalized_distance(left_symbols, right_symbols) > .25:
            raise ValueError('Native word phonemes differ excessively from source')
        owners = [None] * len(actual)
        for tag, i, j, a, b in Levenshtein.opcodes(left_symbols, right_symbols):
            if tag == 'equal' or (tag == 'replace' and j - i == b - a):
                owners[a:b] = [owner for _, owner in left[i:j]]
            elif tag == 'replace':
                candidates = {owner for _, owner in left[i:j]}
                if len(candidates) != 1:
                    raise ValueError('Ambiguous phoneme changes across word boundary')
                owners[a:b] = [candidates.pop()] * (b - a)
            elif tag == 'insert':
                candidates = {left[k][1] for k in [i - 1, i] if 0 <= k < len(left)}
                if len(candidates) != 1:
                    previous = actual[a - 1] if a else None
                    following = actual[b] if b < len(actual) else None
                    after = following and any(batch == following[1] and actual[b-1][2] < pos < following[2]
                                              for batch, pos in separators)
                    before = previous and any(batch == previous[1] and previous[2] < pos < actual[a][2]
                                               for batch, pos in separators)
                    if after and not before and i:
                        candidates = {left[i - 1][1]}
                    elif before and not after and i < len(left):
                        candidates = {left[i][1]}
                    elif i and left[i-1][1] in linking_r_owners and right_symbols[a:b] == ['ɹ']:
                        candidates = {left[i-1][1]}
                    else:
                        raise ValueError('Ambiguous phoneme insertion between words')
                owners[a:b] = [candidates.pop()] * (b - a)
        if any(owner is None for owner in owners) or owners != sorted(owners):
            raise ValueError('Incomplete or unordered source phoneme assignment')
        ranges = [[phone for phone, owner in zip(actual, owners) if owner == i] for i in range(len(units))]
    result = []
    for phones in ranges:
        if not phones:
            raise ValueError('Missing source unit')
        if phones[0][1] == phones[-1][1]:
            result.append((phones[0][1], phones[0][2], phones[-1][2] + 1))
        else:
            result.append((phones[0][1], phones[0][2], phones[-1][1], phones[-1][2] + 1))
    return result
