import { fileURLToPath } from "node:url";
import { findAudioSample } from "../../packages/contracts/audio.js";
import {
  loadCachedAudioManifest,
  verifyCachedPcmWav,
} from "./audio-manifest-cache.js";
import type {
  AssessmentPassage,
  Enrollment,
  Grade,
} from "../../packages/contracts/index.js";
import type {
  FourSkillPlacement,
  PlacementBreakdown,
  PlacementEvidence,
  PlacementRecommendation,
  SkillAssessment,
} from "../../packages/contracts/placement.js";
import { foundationLessons } from "./content.js";
import type {
  ContentLesson,
  ContentQuestion,
  FourSkillSnapshot,
} from "./content-types.js";
import { pcmDuration } from "./checkpoint-media.js";

export type { FourSkillSnapshot } from "./content-types.js";

const l = (vi: string, en: string, zh: string) => ({ vi, en, zh });
const unassessed = (reason: string): SkillAssessment => ({
  status: "unassessed",
  score: null,
  assessedItems: 0,
  reason,
});

export async function addFourSkillPlacement(
  content: ContentLesson,
  language: string,
  publicRoot = fileURLToPath(new URL("../web/public/", import.meta.url)),
): Promise<ContentLesson> {
  if (!["en", "zh"].includes(language)) return content;
  const model = foundationLessons.find(
    (lesson) =>
      lesson.id === (language === "en" ? "en-questions" : "zh-characters"),
  )!;
  const speakingModel = foundationLessons.find(
    (lesson) =>
      lesson.id === (language === "en" ? "en-introductions" : "zh-greetings"),
  )!;
  let audio:
    { src: string; sha256: string; durationSeconds: number } | undefined;
  let speakingAudio: typeof audio;
  let manifestSha256: string | undefined;
  try {
    const loaded = await loadCachedAudioManifest(publicRoot);
    const manifest = loaded.manifest;
    const verify = async (lesson: ContentLesson) => {
      const sample = findAudioSample(manifest, lesson.text, lesson.audioLocale);
      if (!sample) throw Error("Missing model");
      const measured = await verifyCachedPcmWav(
        publicRoot,
        sample,
        pcmDuration,
        0.002,
      );
      return {
        src: sample.src,
        sha256: sample.sha256,
        durationSeconds: measured.seconds,
      };
    };
    const logPlacementMediaSkip = (stage: string, err: unknown) => {
      const code = (err as NodeJS.ErrnoException)?.code;
      const message = err instanceof Error ? err.message : "";
      if (code === "ENOENT" || message === "Missing model") return;
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "placement_media_unavailable",
          stage,
          code: code ?? null,
          errorName: err instanceof Error ? err.name : "UnknownError",
        }),
      );
    };
    try {
      audio = await verify(model);
    } catch (err) {
      logPlacementMediaSkip("listening", err);
    }
    try {
      speakingAudio = await verify(speakingModel);
    } catch (err) {
      logPlacementMediaSkip("speaking", err);
    }
    manifestSha256 = loaded.sha256;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== "ENOENT") {
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "placement_manifest_unavailable",
          code: code ?? null,
          errorName: err instanceof Error ? err.name : "UnknownError",
        }),
      );
    }
  }
  const passageId = `placement-listening-${language}`;
  const listening: ContentQuestion[] = !audio
    ? []
    : language === "en"
      ? [
          {
            id: "placement-listening-en-city",
            prompt: "Which city does the person live in?",
            options: ["Hanoi", "London", "Paris", "Shanghai"],
            answer: "Hanoi",
            type: "choice",
            skill: "listening",
            feedback: "The speaker says: I live in Hanoi.",
          },
          {
            id: "placement-listening-en-study",
            prompt: "What does the person study?",
            options: ["English", "History", "Mathematics", "Music"],
            answer: "English",
            type: "choice",
            skill: "listening",
            feedback: "The speaker says: I study English.",
          },
        ]
      : [
          {
            id: "placement-listening-zh-first",
            prompt: "录音中最先读出的是哪个字？",
            options: ["人", "口", "日", "月"],
            answer: "人",
            type: "choice",
            skill: "listening",
            feedback: "录音开头先读“人”。",
          },
          {
            id: "placement-listening-zh-count",
            prompt: "录音中提到了几个人？",
            options: ["一个人", "两个人", "三个人", "十个人"],
            answer: "一个人",
            type: "choice",
            skill: "listening",
            feedback: "录音中说“一个人”。",
          },
        ];
  const reading = content.questions
    .filter((question) => question.skill === "reading")
    .map((question) => {
      const options = [...(question.options ?? [])];
      if (
        question.type !== "choice" ||
        options.length < 2 ||
        options.length > 4 ||
        !options.includes(question.answer)
      )
        throw Error("Invalid placement reading item");
      for (const extra of language === "en"
        ? ["None of these choices", "Not stated in the passage"]
        : ["以上都不是", "文中没有说明"])
        if (options.length < 4 && !options.includes(extra)) options.push(extra);
      if (new Set(options).size !== 4)
        throw Error("Placement requires four distinct options");
      return { ...question, options };
    });
  const writing = content.questions.filter(
    (question) => question.skill === "typing",
  );
  const usedIds = new Set(content.questions.map((question) => question.id));
  for (const question of listening) {
    while (usedIds.has(question.id)) question.id = `v2-${question.id}`;
    usedIds.add(question.id);
  }
  if (!reading.length || !writing.length)
    throw Error("Incomplete placement reading/writing");
  const placement: FourSkillPlacement = {
    version: "four-skills-v2",
    sections: [
      {
        skill: "listening",
        title: l("Nghe hiểu", "Listening", "听力"),
        questionIds: listening.map((question) => question.id),
        availability: audio ? "available" : "unavailable",
        ...(!audio ? { reason: "model-audio-unavailable" } : {}),
      },
      {
        skill: "reading",
        title: l("Đọc hiểu và từ vựng", "Reading and lexis", "阅读与词汇"),
        questionIds: reading.map((question) => question.id),
      },
      {
        skill: "writing",
        title: l("Viết cấu trúc", "Structured writing", "结构书写"),
        questionIds: writing.map((question) => question.id),
        inputModes: ["typing", "handwriting"],
        handwriting: {
          status: "unassessed",
          optional: true,
          target: language === "zh" ? "我" : "student",
        },
      },
      {
        skill: "speaking",
        title: l("Nói", "Speaking", "口语"),
        questionIds: [],
        optional: true,
        prompt: l(
          "Nghe mẫu rồi thu âm đọc lại. Chỉ thu âm khi bạn đồng ý.",
          "Listen, then record yourself repeating the sample. Record only when you consent.",
          "听范例后录音跟读。只有同意后才开始录音。",
        ),
        referenceText: speakingModel.text,
        ...(speakingAudio ? { modelAudio: speakingAudio } : {}),
        skipLabel: l(
          "Tạm bỏ qua phần Nói nếu thiết bị chưa có Micro",
          "Skip Speaking if your device has no microphone",
          "设备没有麦克风时可暂时跳过口语",
        ),
        recording: {
          format: "PCM16-mono-16k-WAV",
          maxSeconds: 30,
          consentRequired: true,
        },
      },
    ],
  };
  const listeningPassages: AssessmentPassage[] = audio
    ? [
        {
          id: passageId,
          kind: "listening",
          audioLocale: model.audioLocale,
          audio,
        },
      ]
    : [];
  return {
    ...content,
    questions: [...listening, ...reading, ...writing],
    fourSkills: {
      public: placement,
      listeningPassages,
      questionPassages: Object.fromEntries(
        listening.map((question) => [question.id, passageId]),
      ),
      ...(manifestSha256 ? { manifestSha256 } : {}),
    },
    assessmentTiming: content.assessmentTiming
      ? {
          ...content.assessmentTiming,
          version: "placement-timing-v2",
          questionCount: listening.length + reading.length + writing.length,
          durationSeconds:
            content.assessmentTiming.durationSeconds +
            Math.ceil(
              ((audio?.durationSeconds ?? 0) * 2 +
                180 +
                listening.length * 45) /
                60,
            ) *
              60,
        }
      : undefined,
  };
}

export function fourSkillOutcome(
  content: ContentLesson,
  grade: Pick<Grade, "feedback" | "outcome">,
  evidence: Partial<Record<"speaking" | "handwriting", PlacementEvidence>> = {},
) {
  if (!content.fourSkills) return undefined;
  const scored = (
    skill: "listening" | "reading" | "typing",
  ): SkillAssessment => {
    const items = content.questions.filter(
      (question) => question.skill === skill,
    );
    if (
      !items.length ||
      grade.outcome === "tab-switch-limit" ||
      grade.outcome === "abandoned"
    )
      return unassessed(grade.outcome ?? "model-audio-unavailable");
    const correct = items.filter(
      (question) =>
        grade.feedback.find((feedback) => feedback.questionId === question.id)
          ?.correct,
    ).length;
    return {
      status: "assessed",
      score: Math.round((100 * correct) / items.length),
      assessedItems: items.length,
    };
  };
  const typing = scored("typing");
  const invalidated =
    grade.outcome === "tab-switch-limit" || grade.outcome === "abandoned";
  const hand = invalidated
    ? unassessed(grade.outcome!)
    : (evidence.handwriting ?? unassessed("handwriting-not-assessed"));
  const spoken = invalidated
    ? unassessed(grade.outcome!)
    : (evidence.speaking ?? unassessed("speaking-not-submitted"));
  const summarize = (entry: SkillAssessment): SkillAssessment => ({
    status: entry.status,
    score: entry.score,
    assessedItems: entry.assessedItems,
    ...(entry.reason ? { reason: entry.reason } : {}),
    ...(entry.requiresHumanCalibration
      ? { requiresHumanCalibration: true }
      : {}),
  });
  const skillBreakdown: PlacementBreakdown = {
    listening: scored("listening"),
    reading: scored("reading"),
    writing: {
      ...typing,
      basis: "typed-structure",
      typing,
      handwriting: summarize(hand),
    },
    speaking: summarize(spoken),
  };
  const recommendations: PlacementRecommendation[] = (
    ["listening", "reading", "writing", "speaking"] as const
  )
    .flatMap((skill) => {
      const result = skillBreakdown[skill];
      return result.status === "assessed" &&
        result.score !== null &&
        result.score < 70
        ? [{ skill, score: result.score, reason: "measured-weakness" as const }]
        : [];
    })
    .sort((a, b) => a.score - b.score);
  return {
    skillBreakdown,
    recommendations,
    scoreBasis: "objective-items-only" as const,
  };
}
export function fourSkillProfile(
  breakdown: PlacementBreakdown,
): Enrollment["skillProfile"] {
  const profile: Enrollment["skillProfile"] = {};
  for (const [skill, result] of Object.entries({
    listening: breakdown.listening,
    reading: breakdown.reading,
    typing: breakdown.writing.typing,
    handwriting: breakdown.writing.handwriting,
    speaking: breakdown.speaking,
  })) {
    profile[skill as keyof typeof profile] =
      result.status === "assessed" && result.score !== null
        ? { status: "assessed", score: result.score }
        : { status: "unassessed" };
  }
  return profile;
}
