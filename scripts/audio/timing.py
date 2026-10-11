from bisect import bisect_right
from dataclasses import dataclass
import math
import numbers
import numpy as np


def normalize_pcm(samples):
    samples=np.asarray(samples,dtype=np.float32)
    if samples.ndim!=1 or not samples.size or not np.all(np.isfinite(samples)):
        raise ValueError('Invalid PCM for amplitude normalization')
    peak=float(np.max(np.abs(samples)))
    rms=float(np.sqrt(np.mean(samples.astype(np.float64)**2)))
    if peak<.001 or rms<.0001:
        raise ValueError('Native PCM is silent or below the normalization signal floor')
    gain=.9/peak
    return samples*np.float32(gain),gain


@dataclass(frozen=True)
class SampleTimeline:
    frames: int
    cuts: tuple[tuple[int, int], ...]
    ends: tuple[int, ...]
    removed: tuple[int, ...]

    def map(self, frame):
        if not isinstance(frame, numbers.Integral) or not 0 <= frame <= self.frames:
            raise ValueError('Offset must be an original PCM frame boundary')
        index = bisect_right(self.ends, frame)
        removed = self.removed[index]
        if index < len(self.cuts) and frame > self.cuts[index][0]:
            removed += frame - self.cuts[index][0]
        return int(frame - removed)


def compress_silence(samples, sample_rate, scale):
    samples = np.asarray(samples, dtype=np.float32)
    if (samples.ndim != 1 or not samples.size or not np.all(np.isfinite(samples))
            or not isinstance(sample_rate, numbers.Integral) or not 0 < sample_rate <= 192000
            or not isinstance(scale, numbers.Real) or not math.isfinite(scale) or not .01 <= scale <= 1):
        raise ValueError('Invalid PCM, sample rate or silence compression scale')
    silent = np.abs(samples) <= np.float32(.01)
    edges = np.flatnonzero(np.diff(np.concatenate([[0], silent.astype(np.int8), [0]])))
    threshold = int(sample_rate * .2)
    cuts = []
    for start, end in zip(edges[::2], edges[1::2]):
        length = int(end - start)
        if length < threshold or (end == len(samples) and length == threshold):
            continue
        retained = int(np.float32(length) * np.float32(scale))
        if retained < length:
            cuts.append((int(start) + retained, int(end)))
    pieces, offset, removed = [], 0, [0]
    for start, end in cuts:
        pieces.append(samples[offset:start])
        offset = end
        removed.append(removed[-1] + end - start)
    pieces.append(samples[offset:])
    timeline = SampleTimeline(len(samples), tuple(cuts), tuple(end for _, end in cuts), tuple(removed))
    output = np.concatenate(pieces) if cuts else samples
    if timeline.map(len(samples)) != len(output):
        raise ValueError('PCM edits and timeline disagree')
    return output, timeline
