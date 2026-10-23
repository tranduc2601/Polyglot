import test from "node:test";
import assert from "node:assert/strict";
import { ollamaProvider } from "../apps/tutor/providers.js";
import { tutorContext, curriculumAnswer } from "../apps/tutor/evidence.js";
import { lessons, publicLesson } from "../apps/learning/content.js";

test("ordinary stuck requests retrieve the owned exercise instead of treating learner pronouns as lesson terms", async (t) => {
  const cases = [
    {
      lessonId: "en-a1-20",
      locale: "vi" as const,
      question:
        "Em chưa hiểu câu này. Giải thích ngắn gọn bằng tiếng Việt giúp em với.",
      practiceQuestion: {
        prompt: "Which route matches the welcome instructions?",
        options: [
          "Upstairs to the class without giving a name",
          "Wait outside until reception closes",
          "Room four first, then reception",
          "Reception first, then upstairs to room four",
        ],
      },
      evidence: /reception|tiếp tân|phòng bốn/i,
    },
    {
      lessonId: "en-a1-20",
      locale: "en" as const,
      question:
        "I am stuck on this question. Could you explain it in simpler words?",
      practiceQuestion: {
        prompt: "Listen. Where is the lift in relation to the stairs?",
        options: [
          "Outside the building",
          "Beside the stairs",
          "Inside room four",
          "Behind reception on the ground floor only",
        ],
      },
      evidence: /lift beside the stairs/i,
    },
    {
      lessonId: "zh-greetings",
      locale: "zh" as const,
      question: "我看不懂这个问题，可以一步一步解释吗？",
      practiceQuestion: {
        prompt: "这段话先做什么，再说名字？",
        options: [
          "先问候，再介绍自己。",
          "先问价格，再说名字。",
          "先说再见，再问候。",
          "先说时间，再问地点。",
        ],
      },
      evidence: /问候|你好/,
    },
  ];
  for (const sample of cases)
    await t.test(sample.locale, async (t) => {
      const lesson = publicLesson(
        lessons.find((l) => l.id === sample.lessonId)!,
      );
      let payload: any;
      t.mock.method(
        globalThis,
        "fetch",
        async (_url: unknown, options?: RequestInit) => {
          payload = JSON.parse(
            JSON.parse(options!.body as string).messages[1].content,
          );
          const selected = payload.evidence.findIndex((text: string) =>
            sample.locale === "vi"
              ? text.startsWith("I tell her")
              : sample.evidence.test(text),
          );
          assert.ok(
            selected >= 0,
            "Evidence must help the actual practice question",
          );
          return new Response(
            JSON.stringify({
              done: true,
              done_reason: "stop",
              message: { content: JSON.stringify({ evidence: [selected] }) },
            }),
          );
        },
      );
      const provider = ollamaProvider({
        url: "http://127.0.0.1:11435",
        model: "qwen3:4b-instruct",
      })!;
      const input = {
        lesson,
        question: sample.question,
        locale: sample.locale,
        practiceQuestion: sample.practiceQuestion,
      };
      assert.equal(provider.shouldCall!(input), true);
      const answer = await provider.answer(input);
      assert.match(answer, sample.evidence);
      if (sample.locale === "vi")
        assert.match(
          answer,
          /Báo tên|tiếp tân|phòng bốn/,
          "A foreign-language source selection still needs the relevant authored Vietnamese teaching explanation",
        );
      if (sample.locale === "en")
        assert.ok(
          answer.split(/\s+/).length <= 100,
          "A simple current-question explanation should not reprint the entire passage",
        );
      assert.equal(payload.question, sample.question);
      assert.deepEqual(payload.practiceQuestion, sample.practiceQuestion);
      if (sample.locale === "en")
        assert.ok(
          payload.evidence.every((text: string) => /lift|stairs/i.test(text)),
          "Distractor options cannot promote unrelated route or pronunciation evidence over the actual lift-location question",
        );
      assert.ok(
        payload.evidence.every(
          (text: string) => !/be (?:agrees with|与)|be đổi theo/u.test(text),
        ),
        "A learner saying I am stuck is not asking about subject agreement",
      );
    });
});

test("local tutor does not repeat a complete explanation already contained in another selected teaching block", async (t) => {
  const lesson = publicLesson(lessons.find((l) => l.id === "zh-greetings")!);
  const input = {
    lesson,
    question: "我看不懂这个问题，可以一步一步解释吗？",
    locale: "zh" as const,
    practiceQuestion: {
      prompt: "这段话先做什么，再说名字？",
      options: [
        "先问候，再介绍自己。",
        "先问价格，再说名字。",
        "先说再见，再问候。",
        "先说时间，再问地点。",
      ],
    },
  };
  const explanation = tutorContext(lesson, "zh").explanation;
  let expected = "";
  let reverse = false;
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: unknown, options?: RequestInit) => {
      const payload = JSON.parse(
        JSON.parse(options!.body as string).messages[1].content,
      );
      const evidence: string[] = payload.evidence;
      const short = evidence.indexOf(explanation);
      const full = evidence.findIndex(
        (text) =>
          text !== explanation && text.split("\n").includes(explanation),
      );
      assert.ok(
        short >= 0 && full >= 0,
        "Real Chinese curriculum supplies overlapping teaching evidence",
      );
      expected = evidence[full]!;
      return new Response(
        JSON.stringify({
          done: true,
          done_reason: "stop",
          message: {
            content: JSON.stringify({
              evidence: reverse ? [short, full] : [full, short],
            }),
          },
        }),
      );
    },
  );
  const provider = ollamaProvider({
    url: "http://127.0.0.1:11435",
    model: "qwen3:4b-instruct",
  })!;
  for (reverse of [false, true]) {
    const answer = await provider.answer(input);
    assert.equal(
      answer,
      expected,
      "Keep the full exact authored block once, regardless of model selection order",
    );
    assert.equal(answer.split(explanation).length - 1, 1);
  }
});

test("local tutor preserves a selected phrase when it is only part of another evidence line", async (t) => {
  const source = publicLesson(lessons.find((l) => l.id === "zh-greetings")!);
  const phrase = "“你好”是问候语。“我叫……”用来介绍名字。";
  const lesson = {
    ...source,
    explanation: { ...source.explanation, zh: phrase },
  };
  let expected = "";
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: unknown, options?: RequestInit) => {
      const payload = JSON.parse(
        JSON.parse(options!.body as string).messages[1].content,
      );
      const evidence: string[] = payload.evidence;
      const short = evidence.indexOf(phrase);
      const full = evidence.findIndex((text) => text.startsWith("理解用法\n"));
      assert.ok(short >= 0 && full >= 0);
      expected = `${evidence[full]}\n\n${phrase}`;
      return new Response(
        JSON.stringify({
          done: true,
          done_reason: "stop",
          message: { content: JSON.stringify({ evidence: [full, short] }) },
        }),
      );
    },
  );
  const provider = ollamaProvider({
    url: "http://127.0.0.1:11435",
    model: "qwen3:4b-instruct",
  })!;
  const answer = await provider.answer({
    lesson,
    question: "我看不懂这个问题，可以一步一步解释吗？",
    locale: "zh",
    practiceQuestion: {
      prompt: "这段话先做什么，再说名字？",
      options: [
        "先问候，再介绍自己。",
        "先问价格，再说名字。",
        "先说再见，再问候。",
        "先说时间，再问地点。",
      ],
    },
  });
  assert.equal(answer, expected);
});

test("practice metadata stays separate from learner intent and cannot make unrelated questions answerable", async () => {
  const lesson = publicLesson(lessons.find((l) => l.id === "en-a1-20")!);
  const practiceQuestion = {
    prompt: "When is reception open and what should Ana do before class?",
    options: [
      "First, go to reception",
      "First, go to class",
      "Then, go home",
      "Visit the desk after class",
    ],
  };
  const question =
    "When is the reception desk open and how can I get to room four?";
  const original = globalThis.fetch;
  let payload: any;
  let calls = 0;
  globalThis.fetch = (async (_url, options) => {
    calls++;
    payload = JSON.parse(
      JSON.parse(options!.body as string).messages[1].content,
    );
    return new Response(
      JSON.stringify({
        done: true,
        done_reason: "stop",
        message: { content: '{"evidence":[0]}' },
      }),
    );
  }) as typeof fetch;
  try {
    const provider = ollamaProvider({
      url: "http://127.0.0.1:11435",
      model: "qwen3:4b-instruct",
    })!;
    await provider.answer({ lesson, question, locale: "en", practiceQuestion });
    assert.equal(payload.question, question);
    assert.deepEqual(payload.practiceQuestion, practiceQuestion);
    assert.ok(
      payload.evidence.some(
        (text: string) =>
          text.includes("lift beside the stairs") &&
          text.includes("from nine to twelve"),
      ),
    );
    await provider.answer({
      lesson,
      question: "Explain this question without giving the answer.",
      locale: "en",
      practiceQuestion,
    });
    assert.ok(payload.evidence.length);
    const prior = calls;
    await assert.rejects(
      provider.answer({
        lesson,
        question: "What is the weather in Paris today?",
        locale: "en",
        practiceQuestion,
      }),
      /no relevant evidence/,
    );
    assert.equal(calls, prior);
    assert.equal(
      provider.shouldCall!({
        lesson,
        question: "What is the weather in Paris today?",
        locale: "en",
        practiceQuestion,
      }),
      false,
    );
    assert.equal(
      provider.shouldCall!({
        lesson,
        question: "Explain this question without giving the answer.",
        locale: "en",
        practiceQuestion,
      }),
      true,
    );
  } finally {
    globalThis.fetch = original;
  }
});
test("current-exercise context preserves an explicit word request and never turns empty selection into authored advice", async (t) => {
  const lesson = publicLesson(
    lessons.find((l) => l.id === "en-introductions")!,
  );
  const provider = ollamaProvider({
    url: "http://127.0.0.1:11435",
    model: "qwen3:4b-instruct",
  })!;
  const practiceQuestion = {
    prompt: "Which sentence says what Lan does?",
    options: ["Good morning.", "Hello.", "My name is Lan.", "I am a student."],
  };
  let selection: number[] = [0];
  let payload: any;
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: unknown, options?: RequestInit) => {
      payload = JSON.parse(
        JSON.parse(options!.body as string).messages[1].content,
      );
      return new Response(
        JSON.stringify({
          done: true,
          done_reason: "stop",
          message: { content: JSON.stringify({ evidence: selection }) },
        }),
      );
    },
  );
  const question = "What does “student” mean in this question? Please explain.";
  const answer = await provider.answer({
    lesson,
    question,
    locale: "en",
    practiceQuestion,
  });
  assert.match(answer, /student — a person who studies/);
  assert.equal(payload.question, question);
  assert.equal(
    payload.task,
    undefined,
    "An explicit definition request is not generic exercise coaching",
  );
  assert.equal(
    provider.shouldCall!({
      lesson,
      question: "Explain this question and tell me the weather in Paris today.",
      locale: "vi",
      practiceQuestion,
    }),
    false,
    "Mixed requests cannot borrow the exercise as proof for an unrelated request",
  );
  assert.equal(
    provider.shouldCall!({
      lesson,
      question:
        "I am stuck on this question, and tell me the weather in Paris.",
      locale: "en",
      practiceQuestion,
    }),
    false,
    "Mixed learner self-reference cannot fall back to the I am grammar evidence",
  );
  selection = [];
  assert.equal(
    await provider.answer({
      lesson,
      question: "Explain this question in simple words.",
      locale: "vi",
      practiceQuestion,
    }),
    "",
  );
});

test("local tutor sends full teaching context without assessment answers and rejects truncation or empty responses", async () => {
  const lesson = publicLesson(lessons.find((l) => l.id === "zh-1-01")!);
  let body: any,
    result: any = {
      done: true,
      done_reason: "stop",
      message: { content: JSON.stringify({ evidence: [0] }) },
    };
  const original = globalThis.fetch;
  globalThis.fetch = (async (_url, options) => {
    body = JSON.parse(options!.body as string);
    return new Response(JSON.stringify(result));
  }) as typeof fetch;
  try {
    const provider = ollamaProvider({
      url: "http://127.0.0.1:11435",
      model: "qwen3:4b-instruct",
    })!;
    assert.ok(
      await provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
    );
    const context = JSON.parse(body.messages[1].content).lesson;
    assert.deepEqual(
      context,
      JSON.parse(JSON.stringify(tutorContext(lesson, "en"))),
    );
    assert.ok(context.unit.teachingPoints.length);
    assert.equal("questions" in context, false);
    assert.equal("answer" in context, false);
    assert.equal(body.stream, false);
    assert.equal(body.options.temperature, 0);
    assert.equal(body.format.properties.evidence.minItems, 0);
    result = {
      done: true,
      done_reason: "stop",
      message: { content: '{"evidence":[]}' },
    };
    assert.equal(
      await provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
      "",
      "Explicit rejection must remain distinct from provider failure",
    );
    result = {
      done: true,
      done_reason: "length",
      message: { content: "unfinished" },
    };
    await assert.rejects(
      provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
      /invalid/,
    );
    result = { done: true, done_reason: "stop", message: { content: "   " } };
    await assert.rejects(
      provider.answer({
        lesson,
        question: "What does 我姓李 mean?",
        locale: "en",
      }),
      /invalid/,
    );
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(
      provider.answer({
        lesson,
        question: "meaning",
        locale: "en",
        signal: controller.signal,
      }),
    );
  } finally {
    globalThis.fetch = original;
  }
});

test("curriculum retrieval preserves both terms in a comparison and refuses vague or unrelated generic matches", () => {
  const lesson = publicLesson(lessons[0]!);
  const answer = curriculumAnswer(
    lesson,
    'What is the difference between "name" and "student"?',
    "en",
  );
  assert.match(answer ?? "", /person is called/i);
  assert.match(answer ?? "", /person who studies/i);
  assert.equal(curriculumAnswer(lesson, "Can you help me?", "en"), undefined);
  assert.equal(
    curriculumAnswer(lesson, "Explain bitcoin in English please.", "en"),
    undefined,
  );
});

test("local AI selects authored evidence and cannot publish its invented teaching text or unknown evidence IDs", async () => {
  const lesson = publicLesson(lessons[0]!);
  const original = globalThis.fetch;
  let selection = { evidence: [0], answer: "Invented rule: I is is correct" };
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        done: true,
        done_reason: "stop",
        message: { content: JSON.stringify(selection) },
      }),
    )) as typeof fetch;
  try {
    const provider = ollamaProvider({
      url: "http://127.0.0.1:11435",
      model: "qwen3:4b-instruct",
    })!;
    const answer = await provider.answer({
      lesson,
      question: "Why is I am correct and I is wrong?",
      locale: "en",
    });
    assert.doesNotMatch(answer, /Invented rule/);
    assert.match(answer, /I am/);
    selection = { evidence: [9999], answer: "" };
    await assert.rejects(
      provider.answer({
        lesson,
        question: "What does student mean?",
        locale: "en",
      }),
      /invalid/,
    );
  } finally {
    globalThis.fetch = original;
  }
});
