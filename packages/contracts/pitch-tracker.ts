import type { Locale } from "./index.js";

export interface YinDetectionResult {
  frequencyHz: number | null;
  confidence: number;
  voiced: boolean;
  rms: number;
}

export interface PitchPoint {
  timeSeconds: number;
  frequencyHz: number;
  confidence: number;
}

export interface ToneTemplate {
  id: string;
  label: Record<Locale, string>;
  points: readonly number[]; // Chao 1..5 scale
}

export type ToneCoachingHint =
  | "good_contour_match"
  | "start_higher"
  | "dip_lower"
  | "finish_rising"
  | "steady_hold"
  | "need_more_voiced_audio";

export interface ToneComparisonResult {
  mae: number;
  correlation: number;
  learnerResampled: number[];
  targetResampled: number[];
  hints: ToneCoachingHint[];
  certifiedPronunciationGrade: false;
  method: "local-yin-f0-contour";
}

export const CHINESE_TONE_TEMPLATES: Record<1 | 2 | 3 | 4 | 5, ToneTemplate> = {
  1: {
    id: "zh-t1",
    label: { vi: "Thanh 1 (55 - Ngang cao)", en: "Tone 1 (55 - High level)", zh: "第一声（55 高平调）" },
    points: [5, 5, 5, 5, 5, 5],
  },
  2: {
    id: "zh-t2",
    label: { vi: "Thanh 2 (35 - Đi lên)", en: "Tone 2 (35 - Rising)", zh: "第二声（35 阳平调）" },
    points: [2.8, 3.1, 3.5, 4.0, 4.5, 5.0],
  },
  3: {
    id: "zh-t3",
    label: { vi: "Thanh 3 (214 - Xuống rồi lên)", en: "Tone 3 (214 - Dipping)", zh: "第三声（214 上声调）" },
    points: [2.3, 1.5, 1.0, 1.6, 2.8, 3.9],
  },
  4: {
    id: "zh-t4",
    label: { vi: "Thanh 4 (51 - Giáng dứt khoát)", en: "Tone 4 (51 - Sharp falling)", zh: "第四声（51 去声调）" },
    points: [5.0, 4.3, 3.4, 2.5, 1.6, 1.0],
  },
  5: {
    id: "zh-t5",
    label: { vi: "Thanh nhẹ (3 - Ngắn gọn)", en: "Neutral Tone (Short mid)", zh: "轻声（短轻调）" },
    points: [3.0, 2.9, 2.8],
  },
};

export const ENGLISH_INTONATION_TEMPLATES: Record<
  "statement_fall" | "yes_no_rise" | "contrastive_peak",
  ToneTemplate
> = {
  statement_fall: {
    id: "en-fall",
    label: { vi: "Câu trần thuật (Xuống cuối câu)", en: "Statement (Falling contour)", zh: "陈述句（句末降调）" },
    points: [3.4, 3.7, 3.5, 3.0, 2.1, 1.4],
  },
  yes_no_rise: {
    id: "en-rise",
    label: { vi: "Câu hỏi Yes/No (Lên cuối câu)", en: "Yes/No Question (Rising contour)", zh: "一般疑问句（句末升调）" },
    points: [2.6, 2.5, 2.7, 3.2, 4.0, 4.8],
  },
  contrastive_peak: {
    id: "en-peak",
    label: { vi: "Nhấn trọng âm tương phản", en: "Contrastive Focus Peak", zh: "对比重音高峰" },
    points: [2.4, 3.1, 4.8, 3.4, 2.2, 1.8],
  },
};

export const VIETNAMESE_TONE_TEMPLATES: Record<
  "ngang" | "huyen" | "sac" | "hoi" | "nga" | "nang",
  ToneTemplate
> = {
  ngang: {
    id: "vi-ngang",
    label: { vi: "Thanh ngang (33 - Bằng đều)", en: "Ngang Tone (Mid level)", zh: "平声（中平调）" },
    points: [3.3, 3.3, 3.3, 3.2, 3.2, 3.1],
  },
  huyen: {
    id: "vi-huyen",
    label: { vi: "Thanh huyền (21 - Xuống nhẹ)", en: "Huyền Tone (Low falling)", zh: "玄声（低降调）" },
    points: [2.8, 2.5, 2.2, 1.9, 1.6, 1.4],
  },
  sac: {
    id: "vi-sac",
    label: { vi: "Thanh sắc (35 - Vút lên cao)", en: "Sắc Tone (High rising)", zh: "锐声（高升调）" },
    points: [2.6, 3.0, 3.6, 4.2, 4.7, 5.0],
  },
  hoi: {
    id: "vi-hoi",
    label: { vi: "Thanh hỏi (313 - Trũng rồi lên nhẹ)", en: "Hỏi Tone (Dipping-rising)", zh: "问声（曲折调）" },
    points: [2.9, 2.2, 1.6, 1.8, 2.3, 2.7],
  },
  nga: {
    id: "vi-nga",
    label: { vi: "Thanh ngã (325 - Ngắt giữa rồi vút)", en: "Ngã Tone (Creaky rising)", zh: "跌声（喉塞高升）" },
    points: [3.0, 2.4, 2.9, 3.9, 4.6, 5.0],
  },
  nang: {
    id: "vi-nang",
    label: { vi: "Thanh nặng (21 - Hạ thấp dứt khoát)", en: "Nặng Tone (Low glottal stop)", zh: "重声（低短促调）" },
    points: [2.5, 1.9, 1.3, 1.0, 1.0, 1.0],
  },
};

function decimatePcm(pcm: Float32Array, factor: number): Float32Array {
  const outLen = Math.floor(pcm.length / factor);
  const out = new Float32Array(outLen);
  const inv = 1 / factor;
  for (let i = 0; i < outLen; i++) {
    const base = i * factor;
    let sum = 0;
    for (let k = 0; k < factor; k++) {
      sum += pcm[base + k]!;
    }
    out[i] = sum * inv;
  }
  return out;
}

function detectPitchYinInternal(
  frame: Float32Array,
  sampleRate: number,
  options?: { minFreqHz?: number; maxFreqHz?: number; threshold?: number },
  diffScratch?: Float32Array,
  cmndScratch?: Float32Array,
): YinDetectionResult {
  const minFreq = options?.minFreqHz ?? 75;
  const maxFreq = options?.maxFreqHz ?? 500;
  const threshold = options?.threshold ?? 0.15;

  if (!frame.length || !Number.isFinite(sampleRate) || sampleRate < 4000) {
    return { frequencyHz: null, confidence: 0, voiced: false, rms: 0 };
  }

  let sumSq = 0;
  for (let i = 0; i < frame.length; i++) {
    const s = frame[i]!;
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / frame.length);
  if (!Number.isFinite(rms) || rms < 0.01) {
    return { frequencyHz: null, confidence: 0, voiced: false, rms: Number(rms.toFixed(5)) };
  }

  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(Math.floor(frame.length / 2) - 1, Math.ceil(sampleRate / minFreq));
  if (maxTau <= minTau + 2) {
    return { frequencyHz: null, confidence: 0, voiced: false, rms: Number(rms.toFixed(5)) };
  }

  const windowSize = frame.length - maxTau - 1;
  const neededLen = maxTau + 1;
  const diff =
    diffScratch && diffScratch.length >= neededLen
      ? diffScratch
      : new Float32Array(neededLen);
  for (let tau = 1; tau <= maxTau; tau++) {
    let acc = 0;
    for (let j = 0; j < windowSize; j++) {
      const d = frame[j]! - frame[j + tau]!;
      acc += d * d;
    }
    diff[tau] = acc;
  }

  const cmnd =
    cmndScratch && cmndScratch.length >= neededLen
      ? cmndScratch
      : new Float32Array(neededLen);
  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    const dVal = diff[tau]!;
    runningSum += dVal;
    cmnd[tau] = runningSum > 0 ? (dVal * tau) / runningSum : 1;
  }

  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmnd[tau]! < threshold) {
      while (tau + 1 <= maxTau && cmnd[tau + 1]! < cmnd[tau]!) {
        tau += 1;
      }
      tauEstimate = tau;
      break;
    }
  }

  if (tauEstimate === -1) {
    let minVal = 1;
    let minIdx = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      const val = cmnd[tau]!;
      if (val < minVal) {
        minVal = val;
        minIdx = tau;
      }
    }
    if (minIdx !== -1 && minVal < 0.25) {
      tauEstimate = minIdx;
    }
  }

  if (tauEstimate === -1) {
    return { frequencyHz: null, confidence: 0, voiced: false, rms: Number(rms.toFixed(5)) };
  }

  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = cmnd[tauEstimate - 1]!;
    const s1 = cmnd[tauEstimate]!;
    const s2 = cmnd[tauEstimate + 1]!;
    const denom = 2 * (s0 - 2 * s1 + s2);
    if (Math.abs(denom) > 1e-9) {
      const shift = (s0 - s2) / denom;
      if (Math.abs(shift) < 1) betterTau = tauEstimate + shift;
    }
  }

  const frequencyHz = sampleRate / Math.max(1, betterTau);
  const confidence = Math.max(0, Math.min(1, 1 - cmnd[tauEstimate]!));
  if (!Number.isFinite(frequencyHz) || frequencyHz < minFreq * 0.9 || frequencyHz > maxFreq * 1.1) {
    return { frequencyHz: null, confidence: 0, voiced: false, rms: Number(rms.toFixed(5)) };
  }

  return {
    frequencyHz: Number(frequencyHz.toFixed(2)),
    confidence: Number(confidence.toFixed(4)),
    voiced: true,
    rms: Number(rms.toFixed(5)),
  };
}

/**
 * YIN fundamental frequency estimator with parabolic interpolation.
 * Pure client/Node DSP — zero external APIs or native binaries.
 */
export function detectPitchYin(
  frame: Float32Array,
  sampleRate: number,
  options?: { minFreqHz?: number; maxFreqHz?: number; threshold?: number },
): YinDetectionResult {
  return detectPitchYinInternal(frame, sampleRate, options);
}

export function extractPitchContour(
  pcm: Float32Array,
  sampleRate: number,
  options?: { frameSize?: number; hopSize?: number },
): PitchPoint[] {
  let workingPcm = pcm;
  let workingRate = sampleRate;
  if (
    !options?.frameSize &&
    !options?.hopSize &&
    Number.isFinite(sampleRate) &&
    sampleRate >= 32000
  ) {
    const factor = Math.floor(sampleRate / 16000);
    if (factor >= 2) {
      workingPcm = decimatePcm(pcm, factor);
      workingRate = sampleRate / factor;
    }
  }

  const frameSize = options?.frameSize ?? Math.max(512, Math.round(workingRate * 0.04));
  const hopSize = options?.hopSize ?? Math.max(128, Math.round(frameSize / 4));
  const maxTauCap =
    Math.min(Math.floor(frameSize / 2) - 1, Math.ceil(workingRate / 75)) + 2;
  const diffScratch = new Float32Array(Math.max(16, maxTauCap));
  const cmndScratch = new Float32Array(Math.max(16, maxTauCap));
  const raw: PitchPoint[] = [];

  for (let start = 0; start + frameSize <= workingPcm.length; start += hopSize) {
    const slice = workingPcm.subarray(start, start + frameSize);
    const res = detectPitchYinInternal(slice, workingRate, undefined, diffScratch, cmndScratch);
    if (res.voiced && res.frequencyHz !== null) {
      raw.push({
        timeSeconds: Number(((start + frameSize / 2) / workingRate).toFixed(4)),
        frequencyHz: res.frequencyHz,
        confidence: res.confidence,
      });
    }
  }

  // 3-point median filter rejects isolated octave-jump outliers
  if (raw.length < 3) return raw;
  return raw.map((pt, i) => {
    if (i === 0 || i === raw.length - 1) return pt;
    const trio = [raw[i - 1]!.frequencyHz, pt.frequencyHz, raw[i + 1]!.frequencyHz].sort((a, b) => a - b);
    return { ...pt, frequencyHz: trio[1]! };
  });
}

function percentile(sorted: readonly number[], q: number): number {
  if (!sorted.length) return 0;
  const idx = (sorted.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo]!;
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (idx - lo);
}

/**
 * Maps voiced F0 trajectory onto Chao's 1..5 tone scale using robust 5th-95th semitone span.
 * Monotone trajectories (< 1.2 semitones span) stay centered cleanly at high level 4.8 (Tone 1 safe).
 */
export function normalizeToChaoScale(points: readonly PitchPoint[]): number[] {
  if (!points.length) return [];
  const semitones = points.map((p) => 12 * Math.log2(Math.max(40, p.frequencyHz) / 55));
  const sorted = [...semitones].sort((a, b) => a - b);
  const lo = percentile(sorted, 0.05);
  const hi = percentile(sorted, 0.95);
  const span = hi - lo;

  if (span < 1.2) {
    const mid = (lo + hi) / 2;
    return semitones.map((s) => Number(Math.min(5, Math.max(1, 4.7 + (s - mid) * 0.2)).toFixed(3)));
  }

  return semitones.map((s) => {
    const norm = 1 + ((s - lo) / span) * 4;
    return Number(Math.min(5, Math.max(1, norm)).toFixed(3));
  });
}

function resampleCurve(values: readonly number[], count = 24): number[] {
  if (!values.length) return [];
  if (values.length === 1) return Array.from({ length: count }, () => values[0]!);
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const pos = (i / Math.max(1, count - 1)) * (values.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(values.length - 1, Math.ceil(pos));
    const frac = pos - lo;
    const v = values[lo]! * (1 - frac) + values[hi]! * frac;
    out.push(Number(v.toFixed(3)));
  }
  return out;
}

export function compareToneContours(
  learnerChao: readonly number[],
  targetTemplate: readonly number[],
): ToneComparisonResult {
  if (learnerChao.length < 2) {
    return {
      mae: 4,
      correlation: 0,
      learnerResampled: [],
      targetResampled: resampleCurve(targetTemplate, 24),
      hints: ["need_more_voiced_audio"],
      certifiedPronunciationGrade: false,
      method: "local-yin-f0-contour",
    };
  }

  const a = resampleCurve(learnerChao, 24);
  const b = resampleCurve(targetTemplate, 24);
  let absSum = 0;
  for (let i = 0; i < 24; i++) {
    absSum += Math.abs(a[i]! - b[i]!);
  }
  const mae = Number((absSum / 24).toFixed(4));

  const meanA = a.reduce((s, x) => s + x, 0) / 24;
  const meanB = b.reduce((s, x) => s + x, 0) / 24;
  let num = 0;
  let varA = 0;
  let varB = 0;
  for (let i = 0; i < 24; i++) {
    const da = a[i]! - meanA;
    const db = b[i]! - meanB;
    num += da * db;
    varA += da * da;
    varB += db * db;
  }

  const correlation =
    varB < 0.05
      ? Number(Math.max(0, Math.min(1, 1 - mae / 4)).toFixed(4))
      : varA < 1e-6
        ? 0
        : Number(Math.max(-1, Math.min(1, num / Math.sqrt(varA * varB))).toFixed(4));

  const hints: ToneCoachingHint[] = [];
  if (b[0]! - a[0]! > 0.9) hints.push("start_higher");
  const minA = Math.min(...a);
  const minB = Math.min(...b);
  if (minB <= 1.5 && minA - minB > 0.7) hints.push("dip_lower");
  if (b[23]! - b[0]! > 1.2 && a[23]! - a[0]! < 0.6) hints.push("finish_rising");
  if (varB < 0.05 && mae > 0.8) hints.push("steady_hold");
  if (hints.length === 0) hints.push("good_contour_match");

  return {
    mae,
    correlation,
    learnerResampled: a,
    targetResampled: b,
    hints,
    certifiedPronunciationGrade: false,
    method: "local-yin-f0-contour",
  };
}

export function shadowingCopy(locale: Locale) {
  if (locale === "zh") {
    return {
      title: "本地跟读与音高声调曲线对比室",
      subtitle: "浏览器本地 YIN 基频追踪（零外部 API 费用，非认证口语考试评分）",
      targetPhrase: "练习模板",
      speed: "播放速度",
      loopAb: "A-B 循环",
      listen: "听标准示范",
      record: "录制跟读对比",
      stop: "停止录音",
      micUnavailable: "当前环境不支持麦克风录音；您可以先听示范并观察标准声调曲线。",
      disclaimer: "本地音高曲线仅供参考，不代表官方语音评测。",
      hints: {
        good_contour_match: "音高走势与标准曲线接近",
        start_higher: "起音偏低，建议起调更高",
        dip_lower: "中间下沉还不够，再低一点再扬起",
        finish_rising: "句尾/字尾需要继续上扬",
        steady_hold: "保持平稳高调，减少起伏",
        need_more_voiced_audio: "未检测到足够浊音，请靠近麦克风清晰朗读",
      } as Record<ToneCoachingHint, string>,
    };
  }
  if (locale === "en") {
    return {
      title: "Local Shadowing & Pitch Contour Studio",
      subtitle: "On-device YIN F0 contour overlay (zero API cost; directional guidance only, not a certified pronunciation score)",
      targetPhrase: "Target Contour",
      speed: "Playback Rate",
      loopAb: "A-B Loop",
      listen: "Play Model",
      record: "Record Shadowing",
      stop: "Stop",
      micUnavailable: "Microphone capture is unavailable here; you can preview model playback and reference contours.",
      disclaimer: "Local acoustic F0 tracking is directional feedback, not an official speech certification.",
      hints: {
        good_contour_match: "Pitch contour closely tracks the reference curve",
        start_higher: "Start slightly higher on the onset",
        dip_lower: "Dip lower through the middle trough",
        finish_rising: "Keep rising cleanly through the ending",
        steady_hold: "Hold pitch level and steady across the syllable",
        need_more_voiced_audio: "Too few voiced frames captured — speak closer to the mic",
      } as Record<ToneCoachingHint, string>,
    };
  }
  return {
    title: "Phòng Luyện Nói Nhại & Đường Thanh Điệu YIN",
    subtitle: "Theo dõi cao độ F0 100% nội bộ trình duyệt (0 tốn API · gợi ý hướng chỉnh, không phải điểm thi chứng chỉ)",
    targetPhrase: "Mẫu luyện tập",
    speed: "Tốc độ",
    loopAb: "Lặp A-B",
    listen: "Nghe mẫu",
    record: "Thu âm đối chiếu",
    stop: "Dừng thu",
    micUnavailable: "Trình duyệt/thiết bị này chưa mở micro; bạn vẫn có thể nghe mẫu và xem đường chuẩn.",
    disclaimer: "Đường cao độ YIN là phản hồi trực quan cục bộ, không phải chấm điểm phát âm chứng chỉ.",
    hints: {
      good_contour_match: "Đường cao độ khớp sát đường thanh điệu chuẩn",
      start_higher: "Điểm khởi đầu hơi thấp — hãy bắt đầu cao hơn",
      dip_lower: "Nhấn xuống sâu hơn ở giữa âm tiết rồi mới luyến lên",
      finish_rising: "Kéo cao độ đi lên rõ hơn ở cuối cụm/âm tiết",
      steady_hold: "Giữ cao độ ngang đều và ổn định hơn",
      need_more_voiced_audio: "Chưa thu được đủ âm hữu thanh — hãy nói gần micro hơn",
    } as Record<ToneCoachingHint, string>,
  };
}
