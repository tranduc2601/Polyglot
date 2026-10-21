import { test, expect, type Page } from "@playwright/test";

test.skip(
  !process.env.UNIT_FIXTURE,
  "Native codec/composition fixture with fake devices and controlled authorization; actual room HTTP consent and physical devices are separate gates",
);

async function setup(page: Page, kind: "audio" | "video") {
  await page.route("**/native-recording-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Native recording fixture</title><button id="start">Start recording</button>',
    }),
  );
  await page.goto("/native-recording-fixture");
  await page.evaluate(async (kind) => {
    const recorderPath =
      "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/room-recorder.ts";
    const graphPath =
      "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/room-recording-graph.ts";
    const capturePath =
      "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/room-capture.ts";
    const { createRoomRecorder } = (await import(
      recorderPath
    )) as typeof import("../../apps/web/src/room-recorder.js");
    const { prepareRoomRecordingGraph } = (await import(
      graphPath
    )) as typeof import("../../apps/web/src/room-recording-graph.js");
    const { createRoomCapture } = (await import(
      capturePath
    )) as typeof import("../../apps/web/src/room-capture.js");
    const captures = [createRoomCapture(() => {}), createRoomCapture(() => {})];
    const inputs: MediaStream[] = [];
    try {
      for (const capture of captures) {
        const stream = await capture.choose({
          camera: kind === "video",
          microphone: true,
        });
        if (!stream) throw new Error("Native fake capture unavailable");
        inputs.push(stream);
      }
      const owner = crypto.randomUUID(),
        peer = crypto.randomUUID(),
        roomId = crypto.randomUUID(),
        requestId = crypto.randomUUID();
      const participants = [
        { userId: owner, sessionEpoch: crypto.randomUUID() },
        { userId: peer, sessionEpoch: crypto.randomUUID() },
      ];
      const state = {
        owner,
        peer,
        roomId,
        requestId,
        captures,
        inputs,
        output: null as MediaStream | null,
        phase: "idle",
        errors: [] as string[],
        recorder: null as ReturnType<typeof createRoomRecorder> | null,
      };
      const recorder = createRoomRecorder({
        ownerId: owner,
        roomId,
        authorize: async () => {
          const stamp = performance.now();
          return {
            observedAt: stamp,
            authorityUntil: stamp + 15000,
            current: {
              roomId,
              ownerId: owner,
              state: "active",
              consentRevision: 7,
              participants,
              serverTime: "2026-10-21T00:00:00.000Z",
            },
            grant: {
              roomId,
              requestId,
              requesterId: owner,
              kind,
              revision: 7,
              state: "recording",
              participants: participants.map((p) => ({ ...p, allowed: true })),
              expiresAt: "2026-10-21T00:02:00.000Z",
            },
          };
        },
        prepare: async (recordKind, signal) => {
          const graph = await prepareRoomRecordingGraph(
            recordKind,
            inputs,
            signal,
          );
          state.output = graph.stream;
          return graph;
        },
        onState: (value) => {
          state.phase = value;
        },
        onError: (error) => state.errors.push(error.message),
      });
      state.recorder = recorder;
      Object.assign(window, { nativeRecording: state });
      document.getElementById("start")!.onclick = () => {
        void recorder.start();
      };
    } catch (e) {
      for (const capture of captures) capture.dispose();
      throw e;
    }
  }, kind);
  expect(
    await page.evaluate(() => {
      const s = (window as any).nativeRecording;
      return {
        phase: s.phase,
        output: s.output,
        pending: s.recorder.pending(),
        errors: s.errors,
      };
    }),
  ).toEqual({ phase: "idle", output: null, pending: null, errors: [] });
  await page
    .getByRole("button", { name: "Start recording", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const s = (window as any).nativeRecording;
        return { phase: s.phase, errors: s.errors };
      }),
    )
    .toEqual({ phase: "recording", errors: [] });
}
async function dispose(page: Page) {
  return page
    .evaluate(() => {
      const s = (window as any).nativeRecording;
      if (!s) return null;
      const tracks = s.inputs.flatMap((stream: MediaStream) =>
        stream.getTracks(),
      );
      s.recorder.dispose();
      for (const capture of s.captures) capture.dispose();
      return tracks.map((track: MediaStreamTrack) => track.readyState);
    })
    .catch(() => null);
}

for (const kind of ["audio", "video"] as const) {
  test(`native ${kind} recording produces decodable bytes preserves previews and saves only explicitly`, async ({
    page,
  }) => {
    try {
      await setup(page, kind);
      await page.waitForTimeout(1200);
      await page.evaluate(() =>
        (window as any).nativeRecording.recorder.stop(),
      );
      await expect
        .poll(() =>
          page.evaluate(() => {
            const s = (window as any).nativeRecording;
            return { phase: s.phase, errors: s.errors };
          }),
        )
        .toEqual({ phase: "ready", errors: [] });
      const report = await page.evaluate(async (kind) => {
        const s = (window as any).nativeRecording;
        const clip = s.recorder.pending();
        if (!clip) throw new Error("Missing native recording bytes");
        const data = await clip.blob.arrayBuffer();
        const hash = async (buffer: ArrayBuffer) =>
          Array.from(
            new Uint8Array(await crypto.subtle.digest("SHA-256", buffer)),
            (n) => n.toString(16).padStart(2, "0"),
          ).join("");
        let decoded:
          | { duration: number; samples: number; rate: number }
          | { width: number; height: number };
        if (kind === "audio") {
          const context = new AudioContext();
          try {
            const audio = await context.decodeAudioData(data.slice(0));
            decoded = {
              duration: audio.duration,
              samples: audio.length,
              rate: audio.sampleRate,
            };
          } finally {
            await context.close();
          }
        } else {
          const video = document.createElement("video"),
            url = URL.createObjectURL(clip.blob);
          video.muted = true;
          video.playsInline = true;
          try {
            await new Promise<void>((resolve, reject) => {
              const timer = setTimeout(
                () => reject(new Error("Recorded video decode deadline")),
                5000,
              );
              video.onloadeddata = () => {
                clearTimeout(timer);
                resolve();
              };
              video.onerror = () => {
                clearTimeout(timer);
                reject(new Error("Recorded video could not decode"));
              };
              video.src = url;
            });
            decoded = { width: video.videoWidth, height: video.videoHeight };
          } finally {
            video.onloadeddata = null;
            video.onerror = null;
            video.pause();
            video.removeAttribute("src");
            video.load();
            URL.revokeObjectURL(url);
          }
        }
        const autoPersisted = (await indexedDB.databases()).some(
          (db) => db.name === "polyglot.local-speaking",
        );
        const storagePath =
          "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/local-recordings.ts";
        const storage = (await import(
          storagePath
        )) as typeof import("../../apps/web/src/local-recordings.js");
        const before = await storage.listRoomRecordings(s.owner, s.roomId);
        await storage.saveRoomRecording(clip);
        const saved = await storage.listRoomRecordings(s.owner, s.roomId);
        const other = await storage.listRoomRecordings(s.peer, s.roomId);
        const savedHash = await hash(await saved[0]!.blob.arrayBuffer());
        const scope = {
          owner: saved[0]!.owner === s.owner,
          room: saved[0]!.roomId === s.roomId,
          request: saved[0]!.requestId === s.requestId,
          revision: saved[0]!.consentRevision,
        };
        await storage.deleteRoomRecording(s.owner, s.roomId, clip.id);
        const afterDelete = (
          await storage.listRoomRecordings(s.owner, s.roomId)
        ).length;
        return {
          kind: clip.kind,
          mime: clip.blob.type,
          bytes: clip.blob.size,
          duration: clip.durationSeconds,
          decoded,
          autoPersisted,
          before: before.length,
          saved: saved.length,
          other: other.length,
          hash: await hash(data),
          savedHash,
          afterDelete,
          scope,
          outputs: s.output
            .getTracks()
            .map((track: MediaStreamTrack) => track.readyState),
          previews: s.inputs
            .flatMap((stream: MediaStream) => stream.getTracks())
            .map((track: MediaStreamTrack) => track.readyState),
          errors: s.errors,
        };
      }, kind);
      expect(report.kind).toBe(kind);
      expect(report.mime.startsWith(`${kind}/`)).toBe(true);
      expect(report.bytes).toBeGreaterThan(0);
      expect(report.duration).toBeGreaterThan(0.5);
      expect(report.duration).toBeLessThanOrEqual(120);
      if (kind === "audio") {
        expect(
          (report.decoded as { duration: number }).duration,
        ).toBeGreaterThan(0.5);
        expect((report.decoded as { samples: number }).samples).toBeGreaterThan(
          0,
        );
      } else expect(report.decoded).toEqual({ width: 1280, height: 720 });
      expect(report.autoPersisted).toBe(false);
      expect(report.before).toBe(0);
      expect(report.saved).toBe(1);
      expect(report.afterDelete).toBe(0);
      expect(report.other).toBe(0);
      expect(report.savedHash).toBe(report.hash);
      expect(report.scope).toEqual({
        owner: true,
        room: true,
        request: true,
        revision: 7,
      });
      expect(report.outputs).toHaveLength(kind === "audio" ? 1 : 2);
      expect(report.previews).toHaveLength(kind === "audio" ? 2 : 4);
      expect(report.outputs.every((state: string) => state === "ended")).toBe(
        true,
      );
      expect(report.previews.every((state: string) => state === "live")).toBe(
        true,
      );
      expect(report.errors).toEqual([]);
      const ended = await dispose(page);
      expect(ended?.every((state: string) => state === "ended")).toBe(true);
    } finally {
      await dispose(page);
    }
  });
}

test("native recording revoke stops output and discards unsaved bytes without persisting or ending preview ownership", async ({
  page,
}) => {
  try {
    await setup(page, "audio");
    await page.waitForTimeout(600);
    await page.evaluate(() =>
      (window as any).nativeRecording.recorder.revoke(),
    );
    await page.waitForTimeout(200);
    const result = await page.evaluate(async () => {
      const s = (window as any).nativeRecording;
      return {
        phase: s.phase,
        pending: s.recorder.pending(),
        errors: s.errors,
        stored: (await indexedDB.databases()).some(
          (db) => db.name === "polyglot.local-speaking",
        ),
        outputs: s.output
          .getTracks()
          .map((track: MediaStreamTrack) => track.readyState),
        previews: s.inputs
          .flatMap((stream: MediaStream) => stream.getTracks())
          .map((track: MediaStreamTrack) => track.readyState),
      };
    });
    expect(result.phase).toBe("idle");
    expect(result.pending).toBeNull();
    expect(result.errors).toEqual(["MEDIA_CONSENT_ENDED"]);
    expect(result.stored).toBe(false);
    expect(result.outputs).toHaveLength(1);
    expect(result.outputs.every((state: string) => state === "ended")).toBe(
      true,
    );
    expect(result.previews).toEqual(["live", "live"]);
    const ended = await dispose(page);
    expect(ended).toEqual(["ended", "ended"]);
  } finally {
    await dispose(page);
  }
});

test("native recorded audio contains both distinguishable inputs with single-input negative controls", async ({
  page,
}) => {
  await page.route("**/native-mix-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><button id="start">Measure recorded mix</button>',
    }),
  );
  await page.goto("/native-mix-fixture");
  await page.evaluate(async () => {
    const path =
      "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/room-recording-graph.ts";
    const { prepareRoomRecordingGraph } = (await import(
      path
    )) as typeof import("../../apps/web/src/room-recording-graph.js");
    document.getElementById("start")!.onclick = () => {
      (window as any).mixResult = (async () => {
        const context = new AudioContext(),
          oscillators: OscillatorNode[] = [],
          inputs: MediaStream[] = [],
          frequencies = [440, 997, 677];
        try {
          await context.resume();
          if (context.state !== "running") throw new Error("Source suspended");
          for (const frequency of frequencies.slice(0, 2)) {
            const oscillator = context.createOscillator(),
              gain = context.createGain(),
              destination = context.createMediaStreamDestination();
            oscillator.frequency.value = frequency;
            gain.gain.value = 0.2;
            oscillator.connect(gain);
            gain.connect(destination);
            oscillator.start();
            oscillators.push(oscillator);
            inputs.push(destination.stream);
          }
          const reports = [];
          for (const sources of [inputs, [inputs[0]!], [inputs[1]!]]) {
            const graph = await prepareRoomRecordingGraph(
              "audio",
              sources,
              new AbortController().signal,
            );
            const recorder = new MediaRecorder(graph.stream),
              chunks: Blob[] = [];
            let stop: ReturnType<typeof setTimeout> | undefined,
              deadline: ReturnType<typeof setTimeout> | undefined;
            try {
              await new Promise<void>((resolve, reject) => {
                recorder.ondataavailable = (event) => {
                  if (event.data.size) chunks.push(event.data);
                };
                recorder.onstop = () => resolve();
                recorder.onerror = () => reject(new Error("Codec failed"));
                deadline = setTimeout(
                  () => reject(new Error("Native mix deadline")),
                  5000,
                );
                recorder.start(250);
                const sourceStart = context.currentTime;
                function stopAfterAudio() {
                  if (context.currentTime - sourceStart >= 1.2) recorder.stop();
                  else stop = setTimeout(stopAfterAudio, 25);
                }
                stop = setTimeout(stopAfterAudio, 25);
              });
              const blob = new Blob(chunks, { type: recorder.mimeType });
              const audio = await context.decodeAudioData(
                  await blob.arrayBuffer(),
                ),
                samples = audio.getChannelData(0),
                start = Math.round(audio.sampleRate * 0.2),
                length = Math.min(
                  Math.round(audio.sampleRate * 0.5),
                  samples.length - start,
                );
              if (length < audio.sampleRate * 0.3)
                throw new Error(
                  `Insufficient decoded audio: ${JSON.stringify({
                    samples: audio.length,
                    rate: audio.sampleRate,
                    duration: audio.duration,
                    sourceTime: context.currentTime,
                    sourceState: context.state,
                    bytes: blob.size,
                    tracks: graph.stream.getTracks().map((t) => t.readyState),
                  })}`,
                );
              const amplitudes = frequencies.map((frequency) => {
                let real = 0,
                  imaginary = 0,
                  weights = 0;
                for (let i = 0; i < length; i++) {
                  const window =
                      0.5 * (1 - Math.cos((2 * Math.PI * i) / (length - 1))),
                    phase = (2 * Math.PI * frequency * i) / audio.sampleRate,
                    sample = samples[start + i]! * window;
                  real += sample * Math.cos(phase);
                  imaginary += sample * Math.sin(phase);
                  weights += window;
                }
                return (2 * Math.hypot(real, imaginary)) / weights;
              });
              reports.push({
                bytes: blob.size,
                duration: audio.duration,
                amplitudes,
              });
            } finally {
              clearTimeout(stop);
              clearTimeout(deadline);
              recorder.ondataavailable = null;
              recorder.onstop = null;
              recorder.onerror = null;
              if (recorder.state !== "inactive") recorder.stop();
              graph.release();
            }
          }
          return reports;
        } finally {
          for (const oscillator of oscillators) oscillator.stop();
          for (const input of inputs)
            input.getTracks().forEach((track) => track.stop());
          await context.close();
        }
      })();
    };
  });
  await page.getByRole("button", { name: "Measure recorded mix" }).click();
  const reports = await page.evaluate(() => (window as any).mixResult);
  expect(reports).toHaveLength(3);
  for (const report of reports) expect(report.bytes).toBeGreaterThan(0);
  const [both, first, second] = reports.map(
    (report: { amplitudes: number[] }) => report.amplitudes,
  );
  for (const amplitude of both.slice(0, 2))
    expect(amplitude).toBeGreaterThan(0.02);
  expect(first[0]).toBeGreaterThan(0.04);
  expect(first[1]).toBeLessThan(0.005);
  expect(second[0]).toBeLessThan(0.005);
  expect(second[1]).toBeGreaterThan(0.04);
  for (const amplitudes of [both, first, second])
    expect(amplitudes[2]).toBeLessThan(0.005);
  console.info(JSON.stringify({ nativeRecordedMix: reports }));
});

test("native recorded video preserves both distinct participant images and aspect ratios with a single-input control", async ({
  page,
}) => {
  await page.route("**/native-video-layout-fixture", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><button>Measure recorded video</button>",
    }),
  );
  await page.goto("/native-video-layout-fixture");
  await page.evaluate(async () => {
    const path =
      "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/room-recording-graph.ts";
    const { prepareRoomRecordingGraph } = (await import(
      path
    )) as typeof import("../../apps/web/src/room-recording-graph.js");
    document.querySelector("button")!.onclick = () => {
      (window as any).videoLayoutResult = (async () => {
        const inputs: MediaStream[] = [],
          reports = [];
        try {
          for (const [width, height, color] of [
            [320, 180, "#ed2638"],
            [180, 320, "#264de4"],
          ] as const) {
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const drawing = canvas.getContext("2d")!;
            drawing.fillStyle = color;
            drawing.fillRect(0, 0, width, height);
            inputs.push(canvas.captureStream(20));
          }
          for (const sources of [inputs, [inputs[1]!]]) {
            const graph = await prepareRoomRecordingGraph(
                "video",
                sources,
                new AbortController().signal,
              ),
              recorder = new MediaRecorder(graph.stream),
              chunks: Blob[] = [];
            let stop: ReturnType<typeof setTimeout> | undefined,
              deadline: ReturnType<typeof setTimeout> | undefined;
            try {
              await new Promise<void>((resolve, reject) => {
                recorder.ondataavailable = (event) => {
                  if (event.data.size) chunks.push(event.data);
                };
                recorder.onstop = () => resolve();
                recorder.onerror = () =>
                  reject(new Error("Video codec failed"));
                deadline = setTimeout(
                  () => reject(new Error("Video recording deadline")),
                  5000,
                );
                recorder.start(250);
                stop = setTimeout(() => recorder.stop(), 1200);
              });
              const blob = new Blob(chunks, { type: recorder.mimeType }),
                url = URL.createObjectURL(blob),
                video = document.createElement("video");
              video.muted = true;
              video.playsInline = true;
              try {
                await new Promise<void>((resolve, reject) => {
                  const timer = setTimeout(
                    () => reject(new Error("Video frame decode deadline")),
                    5000,
                  );
                  video.onseeked = () => {
                    clearTimeout(timer);
                    resolve();
                  };
                  video.onloadeddata = () => {
                    video.currentTime = 0.3;
                  };
                  video.onerror = () => {
                    clearTimeout(timer);
                    reject(new Error("Video frame decode failed"));
                  };
                  video.src = url;
                });
                const canvas = document.createElement("canvas");
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const drawing = canvas.getContext("2d")!;
                drawing.drawImage(video, 0, 0);
                const pixel = (x: number, y: number) =>
                  Array.from(drawing.getImageData(x, y, 1, 1).data).slice(0, 3);
                reports.push({
                  bytes: blob.size,
                  dimensions: [video.videoWidth, video.videoHeight],
                  frameTime: video.currentTime,
                  samples:
                    sources.length === 2
                      ? [
                          pixel(320, 360),
                          pixel(960, 360),
                          pixel(320, 40),
                          pixel(660, 360),
                        ]
                      : [pixel(640, 360), pixel(320, 360), pixel(1180, 360)],
                });
              } finally {
                video.onloadeddata = null;
                video.onseeked = null;
                video.onerror = null;
                video.pause();
                video.removeAttribute("src");
                video.load();
                URL.revokeObjectURL(url);
              }
            } finally {
              clearTimeout(stop);
              clearTimeout(deadline);
              recorder.ondataavailable = null;
              recorder.onstop = null;
              recorder.onerror = null;
              if (recorder.state !== "inactive") recorder.stop();
              graph.release();
            }
          }
          return {
            reports,
            previewsPreserved: inputs.every((s) =>
              s.getTracks().every((t) => t.readyState === "live"),
            ),
          };
        } finally {
          for (const input of inputs)
            input.getTracks().forEach((track) => track.stop());
        }
      })();
    };
  });
  await page.getByRole("button", { name: "Measure recorded video" }).click();
  const result = await page.evaluate(() => (window as any).videoLayoutResult);
  expect(result.previewsPreserved).toBe(true);
  expect(result.reports).toHaveLength(2);
  for (const report of result.reports) {
    expect(report.bytes).toBeGreaterThan(0);
    expect(report.dimensions).toEqual([1280, 720]);
    expect(report.frameTime).toBeGreaterThanOrEqual(0.3);
  }
  const red = [237, 38, 56],
    blue = [38, 77, 228],
    background = [17, 24, 39],
    expected = [
      [red, blue, background, background],
      [blue, background, background],
    ];
  for (let i = 0; i < expected.length; i++)
    for (let j = 0; j < expected[i]!.length; j++)
      for (let channel = 0; channel < 3; channel++)
        expect(
          Math.abs(
            result.reports[i].samples[j][channel] - expected[i]![j]![channel]!,
          ),
        ).toBeLessThan(25);
  console.info(JSON.stringify({ nativeRecordedVideoLayout: result }));
});
