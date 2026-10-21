import { test, expect, type Page } from "@playwright/test";
import type { Lesson } from "../../packages/contracts/index.js";
import { lessons as c2Lessons } from "../../apps/learning/curriculum/en-c2.js";
import { lessons as b2Lessons } from "../../apps/learning/curriculum/en-b2.js";
import { lessons as zh3Lessons } from "../../apps/learning/curriculum/zh-3.js";
import { lessons as zh4Lessons } from "../../apps/learning/curriculum/zh-4.js";
import { lessons as zh5Lessons } from "../../apps/learning/curriculum/zh-5.js";
import { lessons as zh6Lessons } from "../../apps/learning/curriculum/zh-6.js";
import { lessons as zh7Lessons } from "../../apps/learning/curriculum/zh-7.js";
import { lessons as zh8Lessons } from "../../apps/learning/curriculum/zh-8.js";
import { lessons as zh9Lessons } from "../../apps/learning/curriculum/zh-9.js";
import { readFile } from "node:fs/promises";
import type {
  ProductiveWork,
  SaveProductiveWork,
} from "../../packages/contracts/productive-work.js";
test.skip(!process.env.UNIT_FIXTURE, "Use the isolated unit fixture config");
const l = (vi: string, en: string, zh: string) => ({ vi, en, zh });
const lesson: Lesson = {
  id: "zh-unit",
  courseId: "zh-course",
  title: l("Giới thiệu", "Introductions", "介绍"),
  level: 1,
  position: 1,
  minutes: 25,
  skill: "reading",
  version: 1,
  text: "你好！我是一名学生。我学中文。",
  audioLocale: "zh-CN",
  explanation: l(
    "Dùng 是 để giới thiệu.",
    "Use 是 for introductions.",
    "用是介绍身份。",
  ),
  vocabulary: [],
  questions: [],
  unit: {
    band: "Chinese 1",
    objectives: [
      l("Giới thiệu bản thân.", "Introduce yourself.", "介绍自己。"),
    ],
    readingTranslation: l(
      "Xin chào! Tôi là học viên. Tôi học tiếng Trung.",
      "Hello! I am a student. I study Chinese.",
      "你好！我是一名学生。我学中文。",
    ),
    teachingPoints: [
      {
        title: l("Động từ 是", "The verb 是", "动词是"),
        explanation: l(
          "是 nối danh tính.",
          "是 links identities.",
          "是连接身份。",
        ),
        examples: [
          {
            text: "我是学生。",
            pinyin: "wǒ shì xuésheng",
            translation: l("Tôi là học viên.", "I am a student.", "我是学生。"),
          },
        ],
      },
    ],
    pronunciation: [
      {
        text: "你好",
        pinyin: "nǐ hǎo",
        guide: l(
          "Hai thanh ba: âm đầu đổi sang thanh hai trong lời nói.",
          "In two adjacent third tones, pronounce the first with a rising tone.",
          "两个三声相连，前一个读升调。",
        ),
      },
    ],
    tasks: [
      {
        id: "write",
        kind: "writing",
        prompt: l(
          "Viết giới thiệu bằng tiếng Trung.",
          "Write an introduction in Chinese.",
          "用中文写自我介绍。",
        ),
        model: "你好。我是新学生。我学中文。",
        minLength: 5,
        maxLength: 70,
        lengthUnit: "characters",
        rubric: [
          l("Giới thiệu tên.", "Introduce your name.", "介绍姓名。"),
          l("Dùng 是.", "Use 是.", "使用是。"),
          l("Có dấu câu.", "Use punctuation.", "使用标点。"),
        ],
      },
      {
        id: "speak",
        kind: "speaking",
        prompt: l(
          "Nói lời giới thiệu.",
          "Say an introduction.",
          "说一段自我介绍。",
        ),
        model: "你好。我是学生。",
        minLength: 5,
        maxLength: 70,
        lengthUnit: "characters",
        rubric: [
          l("Nói rõ.", "Speak clearly.", "发音清楚。"),
          l("Giữ thanh điệu.", "Keep the tones.", "保持声调。"),
          l("Chào người nghe.", "Greet your listener.", "问候听众。"),
        ],
      },
    ],
    review: [l("Ôn lại 是 ngày mai.", "Review 是 tomorrow.", "明天复习是。")],
    sources: [{ title: "Authoring reference", url: "https://www.moe.gov.cn/" }],
  },
};
async function setup(page: Page, fixtureLesson: Lesson = lesson) {
  const language = fixtureLesson.audioLocale.startsWith("zh") ? "zh" : "en";
  const records = new Map<string, ProductiveWork>(),
    commands = new Map<string, ProductiveWork>(),
    posts: SaveProductiveWork[] = [];
  let loseReply = false,
    conflict = false;
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    const owner = request.headers().cookie?.includes("fixtureOwner=two")
      ? "two"
      : "one";
    const send = (data: unknown) => route.fulfill({ json: { data } });
    if (url.pathname.endsWith("/lessons/" + fixtureLesson.id))
      return send(fixtureLesson);
    if (url.pathname.endsWith("/enrollments"))
      return send([
        {
          id: "enrollment",
          courseId: fixtureLesson.courseId,
          language,
          goals: [],
          explanationLocale: "vi",
          showPinyin: language === "zh",
          placementLevel: fixtureLesson.level,
          completedLessons: [],
          skillProfile: {},
        },
      ]);
    if (url.pathname.endsWith("/attempts/active")) return send(null);
    if (url.pathname.endsWith("/capabilities"))
      return send({ speech: { available: false } });
    if (url.pathname.endsWith("/tutor/speaking/history")) return send([]);
    if (url.pathname.endsWith("/attempts") && request.method() === "POST")
      return send({
        id: "exam",
        lessonId: fixtureLesson.id,
        mode: "exam",
        passages: [
          {
            id: fixtureLesson.id,
            text: fixtureLesson.text,
            audioLocale: fixtureLesson.audioLocale,
          },
        ],
        questions: fixtureLesson.questions.length
          ? fixtureLesson.questions.map(
              ({ id, type, skill, prompt, options }) => ({
                id,
                type,
                skill,
                prompt,
                options,
                passageId: fixtureLesson.id,
              }),
            )
          : [
              {
                id: "q",
                type: "typing",
                skill: "typing",
                prompt: "Complete the sentence",
                passageId: fixtureLesson.id,
              },
            ],
        expiresAt: new Date(Date.now() + 600000).toISOString(),
      });
    if (url.pathname.endsWith("/work") && request.method() === "GET")
      return send(
        [...records.entries()]
          .filter(([key]) => key.startsWith(owner + ":"))
          .map(([, record]) => record),
      );
    if (url.pathname.endsWith("/work") && request.method() === "POST") {
      const input = request.postDataJSON() as SaveProductiveWork;
      posts.push(input);
      const commandKey = `${owner}:${input.requestId}`,
        key = `${owner}:${input.taskId}`,
        current = records.get(key);
      if (commands.has(commandKey)) return send(commands.get(commandKey));
      if (conflict || input.expectedRevision !== (current?.revision ?? 0)) {
        conflict = false;
        records.set(key, {
          id: key,
          lessonId: fixtureLesson.id,
          lessonVersion: 1,
          taskId: input.taskId,
          kind: "writing",
          language,
          title: fixtureLesson.title,
          text: "其他设备的文章。",
          checks: [],
          status: "draft",
          revision: 1,
          updatedAt: new Date().toISOString(),
        });
        return route.fulfill({
          status: 409,
          json: { error: { code: "WORK_CONFLICT", message: "Conflict" } },
        });
      }
      const record: ProductiveWork = {
        id: key,
        lessonId: input.lessonId,
        lessonVersion: input.lessonVersion,
        taskId: input.taskId,
        kind:
          fixtureLesson.unit?.tasks.find((item) => item.id === input.taskId)
            ?.kind ?? "writing",
        language,
        title: fixtureLesson.title,
        text: input.text,
        checks: input.checks,
        status:
          input.action === "self-review"
            ? "self-reviewed"
            : input.action === "submit"
              ? "submitted"
              : "draft",
        revision: input.expectedRevision + 1,
        updatedAt: new Date().toISOString(),
      };
      records.set(key, record);
      commands.set(commandKey, record);
      if (loseReply) {
        loseReply = false;
        return route.abort("failed");
      }
      return send(record);
    }
    return send(null);
  });
  await page.goto("/?lesson=" + encodeURIComponent(fixtureLesson.id));
  return {
    records,
    posts,
    loseNextReply: () => {
      loseReply = true;
    },
    conflictNext: () => {
      conflict = true;
    },
  };
}
test("malformed speaking history cannot crash the lesson or erase its writing draft", async ({
  page,
}) => {
  await setup(page);
  await page.route("**/api/v1/tutor/speaking/history?*", (route) =>
    route.fulfill({ json: { data: null } }),
  );
  await page.reload();
  await expect(
    page.getByRole("textbox", { name: "Writing draft" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Retry feedback history" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start local recording" }),
  ).toBeVisible();
});
for (const capstone of [
  c2Lessons.at(-1)!,
  zh5Lessons.at(-1)!,
  zh6Lessons.at(-1)!,
  zh7Lessons.at(-1)!,
  zh8Lessons.at(-1)!,
  zh9Lessons.at(-1)!,
]) {
  test(`${capstone.id}: authored capstone renders its full reading, keeps course language independent, saves work and hides teaching in exams`, async ({
    page,
  }) => {
    const backend = await setup(page, capstone);
    await expect(
      page.getByRole("heading", { name: capstone.title.en, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".reading-card .target-text")).toHaveText(
      capstone.text,
    );
    await page.getByText("Reading translation", { exact: true }).click();
    await expect(
      page.getByText(capstone.unit!.readingTranslation.vi!, { exact: true }),
    ).toBeVisible();
    await page.getByLabel("Fixture UI locale").selectOption("vi");
    await expect(
      page.getByRole("heading", { name: capstone.title.vi, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".reading-card .target-text")).toHaveText(
      capstone.text,
    );
    await page.getByLabel("Fixture UI locale").selectOption("en");
    const task = capstone.unit!.tasks.find((item) => item.kind === "writing")!;
    const panel = page.getByRole("region", {
      name: "Writing practice",
      exact: true,
    });
    await panel.getByText("Worked model", { exact: true }).click();
    await expect(panel.getByText(task.model, { exact: true })).toBeVisible();
    const input = panel.getByRole("textbox", {
      name: "Writing draft",
      exact: true,
    });
    await input.fill(task.model);
    await panel
      .getByRole("button", { name: "Save draft", exact: true })
      .click();
    await expect(
      panel.getByRole("status").filter({ hasText: "Saved draft" }),
    ).toBeVisible();
    await page.reload();
    await expect(input).toHaveValue(task.model);
    expect(backend.posts.at(-1)?.lessonId).toBe(capstone.id);
    expect(backend.posts.at(-1)?.taskId).toBe(task.id);
    await page.getByRole("button", { name: "Self test", exact: true }).click();
    await expect(
      page
        .getByRole("region", { name: "Assessment reading", exact: true })
        .locator(".target-text"),
    ).toHaveText(capstone.text);
    await expect(page.locator(".attempt-card legend").first()).toContainText(
      capstone.questions[0]!.prompt,
    );
    await expect(
      page.getByRole("heading", { name: "Learning objectives" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("textbox", { name: "Writing draft", exact: true }),
    ).toHaveCount(0);
    await expect(page.getByText(task.model, { exact: true })).toHaveCount(0);
    await expect(
      page.getByText(capstone.unit!.readingTranslation.vi!, { exact: true }),
    ).toHaveCount(0);
  });
}

test("real LessonPage renders tri-locale teaching and saves a private writing/self-review cycle", async ({
  page,
}) => {
  const backend = await setup(page);
  await expect(
    page.getByRole("heading", { name: "Learning objectives" }),
  ).toBeVisible();
  await expect(
    page.getByText("Giới thiệu bản thân.", { exact: true }),
  ).toBeVisible();
  await page.getByText("Reading translation", { exact: true }).click();
  await expect(
    page.getByText("Xin chào! Tôi là học viên. Tôi học tiếng Trung.", {
      exact: true,
    }),
  ).toBeVisible();
  const panel = page.getByRole("region", {
    name: "Writing practice",
    exact: true,
  });
  const input = panel.getByRole("textbox", {
    name: "Writing draft",
    exact: true,
  });
  await expect(input).toBeEnabled();
  await input.fill("我叫小明。我是新学生。");
  await panel.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    panel.getByRole("status").filter({ hasText: "Saved draft" }),
  ).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue("我叫小明。我是新学生。");
  await panel
    .getByRole("button", { name: "Submit practice", exact: true })
    .click();
  await expect(
    panel.getByRole("status").filter({ hasText: "Submitted" }),
  ).toBeVisible();
  await panel.getByLabel("Giới thiệu tên.", { exact: true }).check();
  await panel
    .getByRole("button", { name: "Save self-review", exact: true })
    .click();
  await expect(
    panel.getByRole("status").filter({ hasText: "Self-reviewed" }),
  ).toBeVisible();
  expect(backend.posts.at(-1)?.checks).toEqual([true, false, false]);
  await expect(panel).not.toContainText(
    "Self-review does not assign a proficiency score",
  );
  await expect(panel).not.toContainText("%");
  expect(backend.posts.at(-1)).not.toHaveProperty("score");
  await page.getByLabel("Fixture UI locale").selectOption("zh");
  await expect(page.getByRole("heading", { name: "学习目标" })).toBeVisible();
  await expect(
    page.getByText("Giới thiệu bản thân.", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".target-text").first()).toHaveText(lesson.text);
});
test("unsaved drafts survive reload and stay scoped to the account", async ({
  page,
}) => {
  await setup(page);
  const input = page.getByRole("textbox", {
    name: "Writing draft",
    exact: true,
  });
  await expect(input).toBeEnabled();
  await input.fill("本机尚未提交的练习。");
  await page.reload();
  await expect(input).toHaveValue("本机尚未提交的练习。");
  await page.getByLabel("Fixture account").selectOption("two");
  await expect(input).toHaveValue("");
  await input.fill("第二位学员。");
  await page.getByLabel("Fixture account").selectOption("one");
  await expect(input).toHaveValue("本机尚未提交的练习。");
});
test("unknown save outcome reloads with the same command and resolves without duplicate revisions", async ({
  page,
}) => {
  const backend = await setup(page),
    panel = page.getByRole("region", { name: "Writing practice", exact: true });
  const input = panel.getByRole("textbox", {
    name: "Writing draft",
    exact: true,
  });
  await expect(input).toBeEnabled();
  await input.fill("已经收到但回复丢失。");
  backend.loseNextReply();
  await panel.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    panel.getByRole("button", { name: "Retry the same save", exact: true }),
  ).toBeVisible();
  await expect(input).toBeDisabled();
  await page.reload();
  await panel
    .getByRole("button", { name: "Retry the same save", exact: true })
    .click();
  await expect(
    panel.getByRole("status").filter({ hasText: "Saved draft" }),
  ).toBeVisible();
  expect(backend.posts).toHaveLength(2);
  expect(backend.posts[1]).toEqual(backend.posts[0]);
  expect(backend.records.get("one:write")?.revision).toBe(1);
});
test("a conflicting server draft is shown without erasing the local draft; rebasing is explicit", async ({
  page,
}) => {
  const backend = await setup(page),
    panel = page.getByRole("region", { name: "Writing practice", exact: true });
  const input = panel.getByRole("textbox", {
    name: "Writing draft",
    exact: true,
  });
  await expect(input).toBeEnabled();
  await input.fill("保留我自己的新文章。");
  backend.conflictNext();
  await panel.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(input).toHaveValue("保留我自己的新文章。");
  await panel
    .getByRole("button", { name: "Load saved account version", exact: true })
    .click();
  await expect(
    panel.getByText("其他设备的文章。", { exact: true }),
  ).toBeVisible();
  await panel
    .getByRole("button", { name: "Continue with my draft", exact: true })
    .click();
  await panel.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    panel.getByRole("status").filter({ hasText: "Saved draft" }),
  ).toBeVisible();
  expect(backend.posts.at(-1)?.expectedRevision).toBe(1);
  expect(backend.records.get("one:write")?.text).toBe("保留我自己的新文章。");
});
test("starting an exam removes rich teaching, worked models and productive controls", async ({
  page,
}) => {
  await setup(page);
  await expect(
    page.getByRole("heading", { name: "Learning objectives" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Self test", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: "Complete the sentence", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Assessment reading", exact: true })
      .locator(".target-text"),
  ).toHaveText(lesson.text);
  await expect(
    page.getByRole("link", { name: "Passage 1", exact: true }),
  ).toHaveAttribute("href", "#passage-exam-zh-unit");
  await expect(
    page.getByRole("heading", { name: "Learning objectives" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("textbox", { name: "Writing draft", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("你好。我是新学生。我学中文。", { exact: true }),
  ).toHaveCount(0);
});
test("local speaking requires consent, records actual browser media and preserves private replay/download/delete on reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    (window as any).micCalls = 0;
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      (window as any).micCalls++;
      const stream = await original(constraints);
      (window as any).micTracks = stream.getTracks();
      return stream;
    };
  });
  await setup(page);
  const panel = page.getByRole("region", {
    name: "Local speaking recordings",
    exact: true,
  });
  const start = panel.getByRole("button", {
    name: "Start local recording",
    exact: true,
  });
  await expect(start).toBeDisabled();
  expect(await page.evaluate(() => (window as any).micCalls)).toBe(0);
  await panel
    .getByLabel("I agree to record and keep this audio in this browser only.", {
      exact: true,
    })
    .check();
  await start.click();
  await expect(panel.getByLabel("Recording time", { exact: true })).toHaveText(
    /0:0[1-9]/,
  );
  await panel
    .getByRole("button", { name: "Stop and keep locally", exact: true })
    .click();
  const media = panel.locator("audio");
  await expect(media).toHaveCount(1);
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as any).micTracks.every(
          (track: MediaStreamTrack) => track.readyState === "ended",
        ),
      ),
    )
    .toBe(true);
  await expect
    .poll(() => media.evaluate((audio: HTMLAudioElement) => audio.readyState))
    .toBeGreaterThanOrEqual(1);
  expect(
    await media.evaluate((audio: HTMLAudioElement) => audio.duration),
  ).toBeGreaterThan(0);
  await media.evaluate((audio: HTMLAudioElement) => audio.play());
  await expect
    .poll(() => media.evaluate((audio: HTMLAudioElement) => audio.paused))
    .toBe(false);
  await page.reload();
  await expect(media).toHaveCount(1);
  await expect(start).toBeDisabled();
  expect(await page.evaluate(() => (window as any).micCalls)).toBe(0);
  await page.getByLabel("Fixture account").selectOption("two");
  await expect(media).toHaveCount(0);
  await page.getByLabel("Fixture account").selectOption("one");
  await expect(media).toHaveCount(1);
  const download = page.waitForEvent("download");
  await panel
    .getByRole("link", { name: "Download recording", exact: true })
    .click();
  expect((await download).suggestedFilename()).toMatch(
    /^zh-unit-v1-.*\.(webm|ogg|mp4)$/,
  );
  await panel
    .getByRole("button", { name: "Delete recording", exact: true })
    .click();
  await expect(media).toHaveCount(0);
  await page.reload();
  await expect(media).toHaveCount(0);
});

test("a long clip retains all segment feedback and remaining-segment access across reload", async ({
  page,
}) => {
  await setup(page);
  const results: any[] = [];
  await page.route("**/api/v1/capabilities", (route) =>
    route.fulfill({
      json: {
        data: { speech: { available: true, recognitionAvailable: true } },
      },
    }),
  );
  await page.route("**/api/v1/tutor/speaking/history?**", (route) =>
    route.fulfill({ json: { data: results } }),
  );
  await page.route("**/api/v1/tutor/speaking", (route) => {
    const input = route.request().postDataJSON();
    const result = {
      ...input,
      wav: undefined,
      consent: undefined,
      language: "zh",
      transcript: `Segment ${input.segmentStartSeconds ?? 0}`,
      durationSeconds: 30,
      createdAt: new Date().toISOString(),
      engine: "fixture-asr",
      sample: null,
      comparison: null,
      feedback: {
        engine: "checks-v1",
        inputRevision: 1,
        textHash: "fixture",
        createdAt: new Date().toISOString(),
        issues: [],
        observed: [
          {
            code: "fixture",
            message: l("Nhận xét tiếng Việt", "English feedback", "中文反馈"),
          },
        ],
        model: "你好",
        rubric: [],
        focus: [],
      },
    };
    results.unshift(result);
    return route.fulfill({ json: { data: result } });
  });
  // Seed a 65-second PCM clip to exercise real decoding/slicing without a 65-second microphone wait.
  await page.evaluate(async () => {
    const bytes = new ArrayBuffer(44 + 65 * 16000 * 2),
      view = new DataView(bytes);
    const write = (at: number, value: string) =>
      [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    write(0, "RIFF");
    view.setUint32(4, bytes.byteLength - 8, true);
    write(8, "WAVE");
    write(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, 16000, true);
    view.setUint32(28, 32000, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, "data");
    view.setUint32(40, bytes.byteLength - 44, true);
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("polyglot.local-speaking");
      request.onsuccess = () => {
        const db = request.result,
          tx = db.transaction("clips", "readwrite");
        tx.objectStore("clips").add({
          id: crypto.randomUUID(),
          owner: "one",
          lessonId: "zh-unit",
          version: 1,
          taskId: "speak",
          blob: new Blob([bytes], { type: "audio/wav" }),
          durationSeconds: 65,
          createdAt: new Date().toISOString(),
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      request.onerror = () => reject(request.error);
    });
  });
  await page.reload();
  const panel = page.locator(".recording-feedback");
  await expect(panel).toHaveCount(1);
  const segment = panel
    .locator("select")
    .filter({ has: page.locator('option[value="60"]') });
  await panel.getByRole("checkbox").check();
  await panel
    .getByRole("button", { name: "Get speaking feedback", exact: true })
    .click();
  await expect(panel.locator(".speaking-result")).toHaveCount(1);
  await expect(segment).toBeVisible();
  await segment.selectOption("30");
  await panel
    .getByRole("button", { name: "Get speaking feedback", exact: true })
    .click();
  await expect(panel.locator(".speaking-result")).toHaveCount(2);
  await page.reload();
  await expect(panel.locator(".speaking-result")).toHaveCount(2);
  await expect(panel).toContainText("Segment 0");
  await expect(panel).toContainText("Segment 30");
  await segment.selectOption("60");
  await expect(panel.getByRole("checkbox")).not.toBeChecked();
  await panel.getByRole("checkbox").check();
  await expect(
    panel.getByRole("button", { name: "Get speaking feedback", exact: true }),
  ).toBeEnabled();
  await expect(panel.locator(".feedback-details").first()).toContainText(
    "Nhận xét tiếng Việt",
  );
});
test("a delayed stop or error from a failed recorder cannot end or save over the next recording", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const NativeRecorder = window.MediaRecorder;
    const captures: MediaRecorder[] = [];
    (window as any).recordingCaptures = captures;
    class ControlledRecorder extends NativeRecorder {
      constructor(stream: MediaStream, options?: MediaRecorderOptions) {
        super(stream, options);
        captures.push(this);
        if (captures.length === 1) {
          this.addEventListener(
            "stop",
            (event) => event.stopImmediatePropagation(),
            { capture: true },
          );
        }
      }
    }
    window.MediaRecorder = ControlledRecorder;
    (window as any).failFirstCapture = () => {
      const first = captures[0]!;
      const lateStop = first.onstop;
      const lateError = first.onerror;
      first.dispatchEvent(new ErrorEvent("error"));
      if (first.state !== "inactive") first.stop();
      (window as any).deliverLateEvents = () => {
        lateStop?.call(first, new Event("stop"));
        lateError?.call(first, new ErrorEvent("error"));
      };
    };
  });
  await setup(page);
  const panel = page.getByRole("region", {
    name: "Local speaking recordings",
    exact: true,
  });
  await panel
    .getByLabel("I agree to record and keep this audio in this browser only.", {
      exact: true,
    })
    .check();
  const start = panel.getByRole("button", {
    name: "Start local recording",
    exact: true,
  });
  await start.click();
  await expect(
    panel.getByLabel("Recording time", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => (window as any).failFirstCapture());
  await expect(start).toBeEnabled();
  await expect(panel.getByRole("alert")).toBeVisible();
  await expect(panel.locator("audio")).toHaveCount(0);
  await start.click();
  await expect(
    panel.getByLabel("Recording time", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => (window as any).deliverLateEvents());
  const recordingLive = () =>
    page.evaluate(() => {
      const capture = (window as any).recordingCaptures[1] as MediaRecorder;
      return (
        capture.state === "recording" &&
        capture.stream.getTracks().every((track) => track.readyState === "live")
      );
    });
  expect(await recordingLive()).toBe(true);
  await expect(panel.getByRole("alert")).toHaveCount(0);
  await expect(panel.locator("audio")).toHaveCount(0);
  await expect(panel.getByLabel("Recording time", { exact: true })).toHaveText(
    /0:0[1-9]/,
  );
  await panel
    .getByRole("button", { name: "Stop and keep locally", exact: true })
    .click();
  await expect(panel.locator("audio")).toHaveCount(1);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const captures = (window as any).recordingCaptures as MediaRecorder[];
        return captures.every((capture) =>
          capture.stream
            .getTracks()
            .every((track) => track.readyState === "ended"),
        );
      }),
    )
    .toBe(true);
  await page.reload();
  await expect(panel.locator("audio")).toHaveCount(1);
});

test("microphone permission denial leaves no recording and no invented speaking score", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await setup(page);
  const panel = page.getByRole("region", {
    name: "Local speaking recordings",
    exact: true,
  });
  await panel
    .getByLabel("I agree to record and keep this audio in this browser only.", {
      exact: true,
    })
    .check();
  await panel
    .getByRole("button", { name: "Start local recording", exact: true })
    .click();
  await expect(panel.getByRole("alert")).toContainText(
    "Microphone access was unavailable",
  );
  await expect(panel.locator("audio")).toHaveCount(0);
  await expect(panel).not.toContainText("%");
  await expect(panel).not.toContainText("not a pronunciation score");
});
test("an account change while microphone permission is pending stops late tracks and saves nothing", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(
      navigator.mediaDevices,
    );
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      await new Promise<void>((resolve) => {
        (window as any).releaseMic = resolve;
      });
      const stream = await original(constraints);
      (window as any).lateTracks = stream.getTracks();
      return stream;
    };
  });
  await setup(page);
  const panel = page.getByRole("region", {
    name: "Local speaking recordings",
    exact: true,
  });
  await panel
    .getByLabel("I agree to record and keep this audio in this browser only.", {
      exact: true,
    })
    .check();
  await panel
    .getByRole("button", { name: "Start local recording", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => typeof (window as any).releaseMic))
    .toBe("function");
  await page.getByLabel("Fixture account").selectOption("two");
  await page.evaluate(() => (window as any).releaseMic());
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as any).lateTracks?.every(
            (track: MediaStreamTrack) => track.readyState === "ended",
          ) ?? false,
      ),
    )
    .toBe(true);
  await expect(panel.locator("audio")).toHaveCount(0);
  await page.getByLabel("Fixture account").selectOption("one");
  await expect(panel.locator("audio")).toHaveCount(0);
});

test("audio retry refreshes a previously valid catalog when a prepared sample becomes available", async ({
  page,
}) => {
  let published = false;
  let requests = 0;
  const src = `/audio/zh/${"f".repeat(64)}.wav`;
  await page.route("**/audio/manifest.json", (route) => {
    requests++;
    return route.fulfill({
      json: {
        schemaVersion: 1,
        assets: published
          ? [
              {
                id: lesson.id,
                language: "zh",
                text: lesson.text,
                src,
                contentHash: "f".repeat(64),
                sha256: "a".repeat(64),
                durationSeconds: 4,
                sampleRate: 24000,
                channels: 1,
                source: "local-tts",
                voice: "zf_001",
                synthetic: true,
                reviewStatus: "pending",
              },
            ]
          : [],
      },
    });
  });
  await setup(page);
  const sample = page.locator(".audio-sample").first();
  await expect(sample.locator("audio")).toHaveCount(0);
  await expect(
    sample.getByRole("button", { name: "Try again", exact: true }),
  ).toBeEnabled();
  const initialRequests = requests;
  published = true;
  await sample.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(sample.locator("audio")).toHaveAttribute("src", src);
  expect(requests).toBeGreaterThan(initialRequests);
});

for (const preparedLesson of [
  zh3Lessons[0]!,
  b2Lessons[0]!,
  c2Lessons[0]!,
  zh4Lessons[0]!,
  zh5Lessons[0]!,
  zh6Lessons[0]!,
  zh7Lessons[0]!,
  zh8Lessons[0]!,
  zh9Lessons[0]!,
  zh9Lessons[6]!,
]) {
  test(`${preparedLesson.id}: actual prepared passage audio plays without browser voices and supports speed/stop`, async ({
    page,
  }) => {
    const manifest = JSON.parse(
      await readFile(
        new URL("../../apps/web/public/audio/manifest.json", import.meta.url),
        "utf8",
      ),
    ) as {
      assets: {
        text: string;
        language: string;
        src: string;
        durationSeconds: number;
      }[];
    };
    const language = preparedLesson.audioLocale.startsWith("zh") ? "zh" : "en";
    const asset = manifest.assets.find(
      (entry) =>
        entry.text === preparedLesson.text && entry.language === language,
    );
    expect(
      asset,
      "The authored passage requires a genuinely prepared local clip",
    ).toBeDefined();
    await page.addInitScript(() => {
      Object.defineProperty(speechSynthesis, "getVoices", { value: () => [] });
      Object.defineProperty(speechSynthesis, "speak", {
        value: () => {
          throw new Error("Prepared audio must not invoke browser speech");
        },
      });
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await setup(page, preparedLesson);
    const sample = page.locator(".reading-card .audio-sample").first();
    const audio = sample.locator("audio");
    await expect(audio).toHaveAttribute("src", asset!.src);
    const download = page.waitForResponse(
      (response) => new URL(response.url()).pathname === asset!.src,
      { timeout: 15000 },
    );
    await sample
      .getByRole("button", { name: "Listen to sample", exact: true })
      .click();
    const response = await download;
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("audio/wav");
    await expect
      .poll(() => audio.evaluate((node) => (node as HTMLAudioElement).duration))
      .toBeCloseTo(asset!.durationSeconds, 1);
    await expect
      .poll(() =>
        audio.evaluate((node) => (node as HTMLAudioElement).currentTime),
      )
      .toBeGreaterThan(0);
    await sample.getByLabel("Playback speed").selectOption("0.75");
    await expect
      .poll(() =>
        audio.evaluate((node) => (node as HTMLAudioElement).playbackRate),
      )
      .toBe(0.75);
    await sample
      .getByRole("button", { name: "Stop audio", exact: true })
      .click();
    await expect
      .poll(() => audio.evaluate((node) => (node as HTMLAudioElement).paused))
      .toBe(true);
    await expect(sample).not.toContainText("Prepared synthetic sample audio");
    expect(errors).toEqual([]);
  });
}
