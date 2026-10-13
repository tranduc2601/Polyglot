"""Reject audible material before/after the exact aligned transcript."""
from array import array
import hashlib
import sys
import wave


def verify_edge_voice(path, alignment):
    with open(path, 'rb') as source:
        if hashlib.file_digest(source, 'sha256').hexdigest() != alignment['wavSha256']:
            raise ValueError('Transcript waveform identity mismatch')
    with wave.open(str(path), 'rb') as source:
        rate, frames = source.getframerate(), source.getnframes()
        if source.getnchannels() != 1 or source.getsampwidth() != 2 or rate != 24000:
            raise ValueError('Unsupported transcript waveform')
        tokens = alignment['tokens']
        edges = [(0, max(0, round((tokens[0]['startSeconds']-.3)*rate))),
                 (min(frames, round((tokens[-1]['endSeconds']+.3)*rate)), frames)]
        for start, end in edges:
            source.setpos(start)
            samples = array('h', source.readframes(end-start))
            if sys.byteorder != 'little': samples.byteswap()
            voiced = 0
            for offset in range(0, len(samples), rate//50):
                window = samples[offset:offset+rate//50]
                if sum(value*value for value in window) >= len(window)*100**2:
                    voiced += len(window)
            if voiced/rate > .24:
                raise ValueError('Unmatched voiced audio outside the aligned transcript')
    return True
