"""Bind native MFA intervals to the exact authored text, including explicit reading transforms."""
import hashlib
import math
import re
import unicodedata

if __package__:
    from .alignment import source_units, utf16_offset
else:
    from alignment import source_units, utf16_offset


def chinese_number(number):
    digits = '零一二三四五六七八九'
    whole, dot, fraction = number.partition('.')
    value = int(whole)
    result, zero = '', False
    for place, unit in [(1000, '千'), (100, '百'), (10, '十'), (1, '')]:
        digit, value = divmod(value, place)
        if digit:
            result += ('零' if zero else '') + ('' if digit == 1 and place == 10 and not result else digits[digit]) + unit
            zero = False
        elif result:
            zero = True
    result = result or '零'
    return result + ('点' + ''.join(digits[int(c)] for c in fraction) if dot else '')


def normalization_plan(text):
    if not isinstance(text, str) or not text or text != unicodedata.normalize('NFC', text).strip():
        raise ValueError('Source must be nonempty canonical text')
    groups, spoken, previous = [], '', 0
    for unit in source_units(text):
        percentage = re.fullmatch(r'([0-9]{1,4}(?:\.[0-9]{1,12})?)\s*[%％]', unit.text)
        if percentage:
            reading = '百分之' + chinese_number(percentage[1])
        elif all('\u3400' <= c <= '\u9fff' or c == '〇' for c in unit.text):
            reading = unit.text.replace('〇', '零')
        else:
            raise ValueError('Unsupported acoustic source unit: ' + unit.text)
        groups.append({'startOffset': utf16_offset(text, unit.start), 'endOffset': utf16_offset(text, unit.end), 'labels': list(reading)})
        spoken += text[previous:unit.start] + reading
        previous = unit.end
    if not groups:
        raise ValueError('Source contains no spoken units')
    return spoken + text[previous:], groups


def build_fragment_acoustic_alignment(text, wav_sha256, duration_seconds, raw):
    if not isinstance(text, str) or text != unicodedata.normalize('NFC', text):
        raise ValueError('Fragment must preserve canonical source text')
    result = build_acoustic_alignment(text.strip(), wav_sha256, duration_seconds, raw)
    offset = utf16_offset(text, len(text) - len(text.lstrip()))
    for token in result['tokens']:
        token['startOffset'] += offset
        token['endOffset'] += offset
    result['textSha256'] = hashlib.sha256(text.encode('utf8')).hexdigest()
    return result


def build_acoustic_alignment(text, wav_sha256, duration_seconds, raw):
    if (not isinstance(wav_sha256, str) or not re.fullmatch('[a-f0-9]{64}', wav_sha256)
            or not isinstance(duration_seconds, (int, float)) or isinstance(duration_seconds, bool)
            or not math.isfinite(duration_seconds) or duration_seconds <= 0):
        raise ValueError('Invalid waveform identity or duration')
    _, groups = normalization_plan(text)
    try:
        if (not isinstance(raw, dict) or raw.get('start') != 0
                or not math.isfinite(raw['end']) or abs(raw['end'] - duration_seconds) > .001):
            raise ValueError('Native export duration differs from waveform')
        entries = raw['tiers']['words']['entries']
        phones = raw['tiers']['phones']['entries']
        if not isinstance(entries, list) or not isinstance(phones, list) or not phones:
            raise ValueError('Missing native interval tiers')
        speech = []
        for intervals, is_words in [(phones, False), (entries, True)]:
            previous = 0
            for entry in intervals:
                start, end, label = entry
                if (not isinstance(label, str) or not label or label in ('spn', '<unk>')
                        or any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in (start, end))
                        or not previous <= start <= end <= duration_seconds + .001
                        or (start == end and not (is_words and label == '<eps>'))):
                    raise ValueError('Invalid native interval or unknown phone')
                previous = end
                if is_words and label != '<eps>':
                    speech.append(entry)
        labels = [label for group in groups for label in group['labels']]
        if [e[2] for e in speech] != labels:
            raise ValueError('Native labels do not completely match the spoken source')
        tokens, offset = [], 0
        for group in groups:
            end = offset + len(group['labels'])
            tokens.append({'startOffset': group['startOffset'], 'endOffset': group['endOffset'], 'startSeconds': speech[offset][0], 'endSeconds': speech[end - 1][1]})
            offset = end
    except (KeyError, TypeError, IndexError, OverflowError) as error:
        raise ValueError('Malformed native acoustic export') from error
    return {'schemaVersion': 1, 'method': 'acoustic-forced-v1', 'textSha256': hashlib.sha256(text.encode('utf8')).hexdigest(), 'wavSha256': wav_sha256, 'tokens': tokens}
