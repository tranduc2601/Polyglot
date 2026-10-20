import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("formal exam fullscreen is invoked in the click turn and must succeed before any issue request", async () => {
  const module = await import("../apps/web/src/exam-fullscreen.js").catch(
    () => null,
  );
  assert.equal(
    typeof module?.requestExamFullscreen,
    "function",
    "A native fullscreen preflight is required",
  );
  let resolve!: () => void;
  let requests = 0,
    issues = 0;
  const doc = {
    fullscreenEnabled: true,
    fullscreenElement: null as unknown,
    documentElement: {
      requestFullscreen() {
        requests++;
        return new Promise<void>((done) => {
          resolve = done;
        });
      },
    },
  };
  const started = module!.requestExamFullscreen(doc).then(() => {
    issues++;
  });
  assert.equal(
    requests,
    1,
    "A deferred request loses the click's transient activation",
  );
  assert.equal(issues, 0);
  doc.fullscreenElement = doc.documentElement;
  resolve();
  await started;
  assert.equal(issues, 1);
  await module!.requestExamFullscreen(doc);
  assert.equal(
    requests,
    1,
    "An already fullscreen exam does not repeat the permission request",
  );
});

test("refused unsupported and interrupted fullscreen cannot silently issue a timed formal exam", async () => {
  const module = await import("../apps/web/src/exam-fullscreen.js").catch(
    () => null,
  );
  assert.equal(typeof module?.requestExamFullscreen, "function");
  const isCode = (code: string) => (error: unknown) =>
    !!error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === code;
  let requests = 0;
  const unsupported = {
    fullscreenEnabled: false,
    fullscreenElement: null,
    documentElement: {
      requestFullscreen() {
        requests++;
        return Promise.resolve();
      },
    },
  };
  await assert.rejects(
    module!.requestExamFullscreen(unsupported),
    isCode("EXAM_FULLSCREEN_UNSUPPORTED"),
  );
  assert.equal(requests, 0);
  await assert.rejects(
    module!.requestExamFullscreen({
      ...unsupported,
      fullscreenEnabled: true,
      documentElement: {},
    }),
    isCode("EXAM_FULLSCREEN_UNSUPPORTED"),
  );
  await assert.rejects(
    module!.requestExamFullscreen({
      ...unsupported,
      fullscreenEnabled: true,
      documentElement: {
        requestFullscreen: () =>
          Promise.reject(new Error("permission refused")),
      },
    }),
    isCode("EXAM_FULLSCREEN_REFUSED"),
  );
  await assert.rejects(
    module!.requestExamFullscreen({ ...unsupported, fullscreenEnabled: true }),
    isCode("EXAM_FULLSCREEN_INTERRUPTED"),
  );
});

test("formal recovery offers localized return controls without replacing answers or exposing technical notes", async () => {
  const module =
    await import("../apps/web/src/exam-fullscreen-notice.js").catch(() => null);
  assert.equal(
    typeof module?.ExamFullscreenNotice,
    "function",
    "A visible return control is required after fullscreen exit",
  );
  for (const [locale, expected] of [
    ["en", "Return to fullscreen"],
    ["vi", "Quay lại toàn màn hình"],
    ["zh", "恢复全屏"],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(module!.ExamFullscreenNotice, { required: true, locale }),
    );
    assert.ok(html.includes(expected));
    assert.ok(html.includes('role="alert"'));
    assert.ok(!html.includes("API") && !html.includes("telemetry"));
    assert.equal(
      renderToStaticMarkup(
        createElement(module!.ExamFullscreenNotice, {
          required: false,
          locale,
        }),
      ),
      "",
    );
  }
});
