import test from "node:test";
import assert from "node:assert/strict";
import { createServer as portServer } from "node:net";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  chromium,
  expect,
  type Browser,
  type BrowserContext,
  type APIResponse,
  type Page,
} from "@playwright/test";
import { createServer as createViteServer, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import {
  openDatabase,
  type Database,
} from "../../packages/runtime/database.js";
import { createIdentityApp } from "../../apps/identity/app.js";
import { createCommunityApp } from "../../apps/community/app.js";
import { createGatewayApp } from "../../apps/gateway/app.js";

function audioSnapshot() {
  const owner = JSON.parse(
    readFileSync(".data/task5-probes/p07-qwen-catalog-owner.json", "utf8"),
  );
  assert.equal(owner.attempt, 10);
  const value = JSON.parse(
    execFileSync(
      "python",
      ["-X", "utf8", ".data/task5-probes/p07-observe-audio.py"],
      { encoding: "utf8", windowsHide: true },
    ),
  );
  assert.equal(value.attempt, owner.attempt);
  assert.equal(value.producer.pid, owner.pid);
  assert.equal(value.manager.pid, owner.manager.pid);
  if (value.producer.live || value.manager.live) {
    assert.equal(value.producer.live, true);
    assert.equal(value.manager.live, true);
    assert.equal(value.producerBirthMatches, true);
    assert.equal(value.managerBirthMatches, true);
  } else {
    const terminal = JSON.parse(
      readFileSync(
        ".data/task5-probes/p07-qwen-catalog-attempt10-exit.json",
        "utf8",
      ),
    );
    assert.equal(owner.status, "complete");
    assert.equal(terminal.attempt, owner.attempt);
    assert.equal(terminal.pid, owner.pid);
    assert.equal(terminal.createdAtUtc, owner.createdAtUtc);
    assert.equal(terminal.manager.pid, owner.manager.pid);
    assert.equal(terminal.manager.createdAtUtc, owner.manager.createdAtUtc);
    assert.equal(terminal.nativeExit, 0);
    assert.equal(value.nativeExit, 0);
  }
  const manifestSha256 = createHash("sha256")
    .update(readFileSync("apps/web/public/audio/manifest.json"))
    .digest("hex");
  let expectedManifest = owner.publishedManifestBefore;
  if (owner.status === "complete") {
    const publication = JSON.parse(
      readFileSync(".history/evidence/curriculum-native-publication-evidence.json", "utf8"),
    );
    assert.equal(publication.audio.publisherNativeExit, 0);
    assert.equal(publication.audio.publicEqualsStage, true);
    assert.equal(
      publication.audio.oldManifestPreservedSha256,
      owner.publishedManifestBefore,
    );
    expectedManifest = publication.audio.manifestSha256;
  }
  assert.equal(manifestSha256, expectedManifest);
  return {
    producerPid: value.producer.pid,
    producerBorn: owner.createdAtUtc,
    live: value.producer.live,
    sourcePosition: value.sourcePosition,
    publicUnchanged: manifestSha256 === expectedManifest,
    manifestSha256,
  };
}
async function headroom() {
  let value: { physicalKiB: number; commitKiB: number } = {
    physicalKiB: 0,
    commitKiB: 0,
  };
  for (let attempt = 0; attempt < 8; attempt++) {
    value = JSON.parse(
      execFileSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-Command",
          "$os=Get-CimInstance Win32_OperatingSystem; @{physicalKiB=$os.FreePhysicalMemory;commitKiB=$os.FreeVirtualMemory}|ConvertTo-Json",
        ],
        { encoding: "utf8", windowsHide: true },
      ),
    );
    if (value.physicalKiB >= 4194304 && value.commitKiB >= 6291456)
      return value;
    if (attempt === 0)
      console.info(
        JSON.stringify({
          nativeBrowserResourceWait: {
            ...value,
            nodeRssKiB: Math.round(process.memoryUsage().rss / 1024),
          },
        }),
      );
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  console.info(JSON.stringify({ nativeBrowserResourceRefused: value }));
  assert.ok(
    value.physicalKiB >= 4194304 && value.commitKiB >= 6291456,
    "Browser requires unchanged4GiBphysical/6GiBcommit headroom",
  );
  return value;
}
async function freePort() {
  const server = portServer();
  await new Promise<void>((res, rej) => {
    server.once("error", rej);
    server.listen(0, "127.0.0.1", res);
  });
  const port = (server.address() as { port: number }).port;
  await new Promise<void>((res, rej) =>
    server.close((e) => (e ? rej(e) : res())),
  );
  return port;
}
async function observe(page: Page) {
  return page.evaluate(async () => {
    const s = (window as any).mediaAudit;
    const incoming = [];
    for (const pc of s.peers as RTCPeerConnection[]) {
      const stats = await pc.getStats();
      incoming.push(
        ...[...stats.values()]
          .filter((r: any) => r.type === "inbound-rtp")
          .map((r: any) => ({ kind: r.kind, bytes: r.bytesReceived ?? 0 })),
      );
    }
    return {
      captures: [
        ...s.streams.flatMap((stream: MediaStream) => stream.getTracks()),
        ...s.originalAudio,
        ...s.originalVideo,
      ].map((t: MediaStreamTrack) => t.readyState),
      peers: s.peers.map((pc: RTCPeerConnection) => pc.connectionState),
      recorders: s.recorders.map((r: MediaRecorder) => r.state),
      mimeTypes: s.recorders.map((r: MediaRecorder) => r.mimeType),
      recorderBytes: s.recorderBytes,
      bytes: s.bytes,
      incoming,
    };
  });
}
async function prepare(page: Page, frequency: 440 | 997) {
  await page.addInitScript({
    content:
      `window.nativeMediaCalibrationFrequency=${frequency};\n` +
      readFileSync("tests/fixtures/media/audit.js", "utf8"),
  });
}

async function recordSourceWindow(page: Page) {
  const start = await page.evaluate(
    () => (window as any).mediaAudit.calibrations.at(-1).context.currentTime,
  );
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (window as any).mediaAudit.calibrations.at(-1).context.currentTime,
        ),
      { timeout: 5000 },
    )
    .toBeGreaterThanOrEqual(start + 1.2);
}

test(
  "native real two-account Practice consent media recording save revoke and leave",
  { timeout: 120000 },
  async () => {
    const audioBefore = audioSnapshot();
    const target = new URL(process.env.CHECKPOINT_NATIVE_TEST_URL!);
    assert.equal(target.hostname, "127.0.0.1");
    assert.equal(target.port, "5449");
    assert.match(target.pathname, /^\/coreqa_p08_race_[a-f0-9]{12}$/);
    const artifacts = resolve(
      ".data/test-results",
      `native-media-browser-${target.pathname.slice(1)}`,
    );
    mkdirSync(artifacts, { recursive: true });
    const bootstrap = await openDatabase({
      name: "media-browser-bootstrap",
      postgresUrl: target.href,
    });
    await bootstrap.exec(
      "CREATE SCHEMA browser_identity; CREATE SCHEMA browser_community",
    );
    await bootstrap.close();
    const handles: Database[] = [],
      apps: Awaited<ReturnType<typeof createIdentityApp>>[] = [];
    let browser: Browser | undefined,
      vite: ViteDevServer | undefined,
      stage = "bootstrap";
    const pages: Page[] = [];
    try {
      const urls = ["browser_identity", "browser_community"].map((schema) => {
        const url = new URL(target);
        url.searchParams.set("options", `-csearch_path=${schema}`);
        return url.href;
      });
      const identityDb = await openDatabase({
        name: "media-browser-identity",
        postgresUrl: urls[0]!,
      });
      handles.push(identityDb);
      const communityDb = await openDatabase({
        name: "media-browser-community",
        postgresUrl: urls[1]!,
      });
      handles.push(communityDb);
      const secret = randomBytes(48).toString("hex"),
        webPort = await freePort(),
        origin = `http://127.0.0.1:${webPort}`;
      const identity = await createIdentityApp({ db: identityDb, secret });
      const identityRegistrationTimings: { status: number; ms: number }[] = [];
      const registrationStarts = new WeakMap<object, number>();
      identity.addHook("onRequest", async (request) => {
        if (request.url === "/v1/auth/register")
          registrationStarts.set(request, performance.now());
      });
      identity.addHook("onResponse", async (request, reply) => {
        const started = registrationStarts.get(request);
        if (started !== undefined)
          identityRegistrationTimings.push({
            status: reply.statusCode,
            ms: performance.now() - started,
          });
      });
      apps.push(identity);
      const identityUrl = await identity.listen({ host: "127.0.0.1", port: 0 });
      const community = await createCommunityApp({
        db: communityDb,
        secret,
        services: { identity: identityUrl },
        examObservations: { enabled: false },
        media: { enabled: true, ice: { urls: [], transportPolicy: "all" } },
      });
      apps.push(community);
      const communityUrl = await community.listen({
        host: "127.0.0.1",
        port: 0,
      });
      const gateway = createGatewayApp({
        secret,
        origin,
        services: { identity: identityUrl, community: communityUrl },
      });
      apps.push(gateway);
      const gatewayUrl = await gateway.listen({ host: "127.0.0.1", port: 0 });
      vite = await createViteServer({
        configFile: false,
        envFile: false,
        root: resolve("tests/fixtures/media"),
        publicDir: resolve("apps/web/public"),
        plugins: [react()],
        logLevel: "error",
        server: {
          host: "127.0.0.1",
          port: webPort,
          strictPort: true,
          fs: { allow: [process.cwd()] },
          proxy: { "/api": { target: gatewayUrl, changeOrigin: false } },
        },
      });
      await vite.listen();
      const memory = await headroom();
      audioSnapshot();
      console.info(
        JSON.stringify({
          nativeBrowserEnvironment: {
            memory,
            audioBefore,
            originScope: "owned-loopback-only",
            sources: "actual-Practice-and-real-HTTP-PG",
          },
        }),
      );
      browser = await chromium.launch({
        executablePath:
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        args: [
          "--disable-gpu",
          "--use-fake-ui-for-media-stream",
          "--use-fake-device-for-media-stream",
        ],
      });
      const users: { id: string }[] = [];
      for (let i = 0; i < 2; i++) {
        stage = `configure-devices-${i}`;
        const context: BrowserContext = await browser.newContext({
          viewport: { width: 1365, height: 950 },
        });
        const register: APIResponse = await context.request.post(
          `${origin}/api/v1/auth/register`,
          {
            headers: { origin, "accept-language": "en" },
            data: {
              name: `Media learner ${i}`,
              email: `browser-${i}-${randomUUID()}@example.invalid`,
              password: "private-fixture-password",
              dateOfBirth: "2000-01-01",
              uiLocale: "en",
            },
          },
        );
        assert.equal(
          register.status(),
          201,
          `Real Gateway registration failed: ${JSON.stringify({ identityRegistrationTimings, errorCode: register.status() === 201 ? null : (await register.json().catch(() => null))?.error?.code })}`,
        );
        users.push((await register.json()).data.user);
        const page = await context.newPage();
        pages.push(page);
        await prepare(page, users.length === 1 ? 440 : 997);
        await page.goto(origin);
        assert.equal(
          await page.evaluate(() => (window as any).mediaAudit?.ready),
          true,
          "Native audit hook must initialize before flow assertions",
        );
        await expect(
          page.getByRole("heading", { name: "Voice and video", exact: true }),
        ).toBeVisible({ timeout: 15000 });
        assert.equal((await observe(page)).captures.length, 0);
        assert.equal((await observe(page)).recorders.length, 0);
        await page
          .getByRole("button", { name: "Turn on camera", exact: true })
          .click();
        await expect(
          page.getByRole("button", { name: "Turn off camera", exact: true }),
        ).toBeEnabled();
        await page
          .getByRole("button", { name: "Turn on microphone", exact: true })
          .click();
        await expect(
          page.getByRole("button", {
            name: "Turn off microphone",
            exact: true,
          }),
        ).toBeEnabled();
        await page
          .getByRole("checkbox", { name: "Listen to partner", exact: true })
          .check();
        await page
          .getByRole("checkbox", { name: "Show partner's camera", exact: true })
          .check();
      }
      const [a, b] = pages as [Page, Page];
      stage = "queue-warning";
      for (const page of pages) {
        await page
          .getByRole("button", { name: "Find a practice partner", exact: true })
          .click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await dialog.getByLabel("Don't remind me again today").check();
        await dialog
          .getByRole("button", { name: "Keep on and continue", exact: true })
          .click();
        await expect(dialog).not.toBeVisible();
      }
      stage = "ready";
      for (const page of pages) {
        await expect(
          page.getByRole("button", { name: "I am ready", exact: true }),
        ).toBeVisible({ timeout: 12000 });
        await page
          .getByRole("button", { name: "I am ready", exact: true })
          .click();
      }
      for (const page of pages) {
        await expect(
          page.getByRole("heading", { name: "Room is active", exact: true }),
        ).toBeVisible({ timeout: 12000 });
        await expect(
          page.getByText(
            "A partner is available. Confirm before the offer expires.",
            { exact: true },
          ),
        ).toHaveCount(0);
        await expect(
          page.getByRole("button", { name: "Stop attempt", exact: true }),
        ).toHaveCount(0);
      }
      const matchA = await a.request.get(`${origin}/api/v1/matchmaking`),
        matchB = await b.request.get(`${origin}/api/v1/matchmaking`);
      const roomId = (await matchA.json()).data.match.id;
      assert.equal((await matchB.json()).data.match.id, roomId);
      const ranksBefore = (
        await communityDb.query(
          "SELECT * FROM ranked_results ORDER BY match_id,user_id",
        )
      ).rows;
      stage = "connect";
      for (const page of pages)
        await page
          .getByRole("button", { name: "Connect call", exact: true })
          .click();
      for (const page of pages)
        await expect
          .poll(
            async () => {
              const s = await observe(page);
              return {
                connected: s.peers.includes("connected"),
                audio: s.incoming.some(
                  (r: any) => r.kind === "audio" && r.bytes > 0,
                ),
                video: s.incoming.some(
                  (r: any) => r.kind === "video" && r.bytes > 0,
                ),
              };
            },
            { timeout: 12000 },
          )
          .toEqual({ connected: true, audio: true, video: true });
      stage = "first-consent";
      await a.screenshot({
        path: resolve(artifacts, "connected-a.png"),
        fullPage: true,
      });
      await a
        .getByRole("button", { name: "Ask to record", exact: true })
        .click();
      await expect(
        b.getByRole("button", { name: "Allow recording", exact: true }),
      ).toBeVisible({ timeout: 12000 });
      for (const page of pages)
        assert.equal((await observe(page)).recorders.length, 0);
      await b
        .getByRole("button", { name: "Allow recording", exact: true })
        .click();
      await expect(
        a.getByRole("button", { name: "Start recording", exact: true }),
      ).toBeEnabled({ timeout: 12000 });
      for (const page of pages)
        assert.equal((await observe(page)).recorders.length, 0);
      stage = "first-recording";
      await a
        .getByRole("button", { name: "Start recording", exact: true })
        .click();
      await expect
        .poll(async () => (await observe(a)).recorders)
        .toEqual(["recording"]);
      assert.equal((await observe(b)).recorders.length, 0);
      assert.match((await observe(a)).mimeTypes[0], /^audio\//);
      const recordingScope = (
        await communityDb.query<{
          request_id: string;
          requester_id: string;
          revision: number;
        }>(
          "SELECT request_id,requester_id,revision FROM community_room_recording_requests WHERE room_id=$1 AND state='recording'",
          [roomId],
        )
      ).rows[0];
      assert.ok(recordingScope);
      await recordSourceWindow(a);
      await a
        .getByRole("button", { name: "Stop recording", exact: true })
        .click();
      await expect(
        a.getByRole("button", { name: "Save in this browser", exact: true }),
      ).toBeVisible();
      assert.ok((await observe(a)).bytes > 0);
      stage = "save";
      await a.screenshot({
        path: resolve(artifacts, "pending-recording-a.png"),
        fullPage: true,
      });
      await a
        .getByRole("button", { name: "Save in this browser", exact: true })
        .click();
      const historyA = a.getByRole("region", {
          name: "Saved practice recordings",
          exact: true,
        }),
        historyB = b.getByRole("region", {
          name: "Saved practice recordings",
          exact: true,
        });
      await expect(historyA.locator("audio")).toHaveCount(1);
      await expect(historyB.locator("audio")).toHaveCount(0);
      await a.screenshot({
        path: resolve(artifacts, "saved-recording-a.png"),
        fullPage: true,
      });
      const clip = await a.evaluate(
        async ({ owner, roomId, sourceRoot }) => {
          const path = sourceRoot + "/apps/web/src/local-recordings.ts";
          const store = (await import(
            path
          )) as typeof import("../../apps/web/src/local-recordings.js");
          const saved = await store.listRoomRecordings(owner, roomId);
          if (saved.length !== 1) throw Error("Missing owned UI-saved clip");
          const item = saved[0]!;
          const measurementPath =
            sourceRoot + "/tests/fixtures/media/recorded-audio.ts";
          const { analyzeRecordedAudio } = (await import(
            measurementPath
          )) as typeof import("../fixtures/media/recorded-audio.js");
          const context = new AudioContext();
          let measured;
          try {
            measured = await analyzeRecordedAudio(
              item.blob,
              context,
              [440, 997, 677],
            );
          } finally {
            await context.close();
          }
          return {
            owner: item.owner,
            roomId: item.roomId,
            requestId: item.requestId,
            revision: item.consentRevision,
            bytes: item.blob.size,
            measured,
          };
        },
        {
          owner: users[0]!.id,
          roomId,
          sourceRoot: "/@fs/" + process.cwd().replaceAll("\\", "/"),
        },
      );
      const persisted = (
        await communityDb.query<{
          requester_id: string;
          revision: number;
          state: string;
        }>(
          "SELECT requester_id,revision,state FROM community_room_recording_requests WHERE room_id=$1 AND request_id=$2",
          [roomId, clip.requestId],
        )
      ).rows[0]!;
      assert.equal(clip.owner, users[0]!.id);
      assert.equal(clip.roomId, roomId);
      assert.ok(clip.bytes > 0);
      console.info(
        JSON.stringify({ authenticatedRoomRecordedAudio: clip.measured }),
      );
      assert.ok(
        clip.measured.amplitudes[0]! > 0.02,
        "UI-saved clip must contain accountA440Hz",
      );
      assert.ok(
        clip.measured.amplitudes[1]! > 0.02,
        "UI-saved clip must contain accountB997Hz via native RTP",
      );
      assert.ok(
        clip.measured.amplitudes[2]! < 0.005,
        "UI-saved clip must exclude neither-input677Hz",
      );
      assert.equal(clip.requestId, recordingScope.request_id);
      assert.equal(clip.revision, recordingScope.revision);
      assert.equal(clip.owner, recordingScope.requester_id);
      assert.equal(persisted.requester_id, clip.owner);
      assert.ok(persisted.revision >= clip.revision);
      assert.equal(persisted.state, "stopped");
      stage = "second-consent";
      await a
        .getByRole("combobox", { name: "Ask to record", exact: true })
        .selectOption("video");
      await a
        .getByRole("button", { name: "Ask to record", exact: true })
        .click();
      await expect(
        b.getByRole("button", { name: "Allow recording", exact: true }),
      ).toBeVisible({ timeout: 12000 });
      await b
        .getByRole("button", { name: "Allow recording", exact: true })
        .click();
      await expect(
        a.getByRole("button", { name: "Start recording", exact: true }),
      ).toBeEnabled({ timeout: 12000 });
      await a
        .getByRole("button", { name: "Start recording", exact: true })
        .click();
      await expect
        .poll(async () => (await observe(a)).recorders)
        .toEqual(["inactive", "recording"]);
      assert.match((await observe(a)).mimeTypes[1], /^video\//);
      const videoScope = (
        await communityDb.query<{
          request_id: string;
          requester_id: string;
          revision: number;
        }>(
          "SELECT request_id,requester_id,revision FROM community_room_recording_requests WHERE room_id=$1 AND state='recording'",
          [roomId],
        )
      ).rows[0];
      assert.ok(videoScope);
      stage = "video-save";
      await recordSourceWindow(a);
      await a
        .getByRole("button", { name: "Stop recording", exact: true })
        .click();
      await expect(
        a.getByRole("button", { name: "Save in this browser", exact: true }),
      ).toBeVisible();
      await a
        .getByRole("button", { name: "Save in this browser", exact: true })
        .click();
      await expect(historyA.locator("video")).toHaveCount(1);
      await expect(historyB.locator("video")).toHaveCount(0);
      await expect(historyA.locator("audio")).toHaveCount(1);
      const savedVideo = await a.evaluate(
        async ({ owner, roomId, sourceRoot }) => {
          const storePath = sourceRoot + "/apps/web/src/local-recordings.ts";
          const store = (await import(
            storePath
          )) as typeof import("../../apps/web/src/local-recordings.js");
          const items = await store.listRoomRecordings(owner, roomId);
          const video = items.find((item) => item.kind === "video");
          if (items.length !== 2 || !video)
            throw Error("Missing owned UI-saved audio/video clips");
          const measurementPath =
            sourceRoot + "/tests/fixtures/media/recorded-video.ts";
          const { analyzeRecordedVideo } = (await import(
            measurementPath
          )) as typeof import("../fixtures/media/recorded-video.js");
          return {
            owner: video.owner,
            roomId: video.roomId,
            requestId: video.requestId,
            revision: video.consentRevision,
            measured: await analyzeRecordedVideo(video.blob, 2),
          };
        },
        {
          owner: users[0]!.id,
          roomId,
          sourceRoot: "/@fs/" + process.cwd().replaceAll("\\", "/"),
        },
      );
      assert.equal(savedVideo.owner, users[0]!.id);
      assert.equal(savedVideo.roomId, roomId);
      assert.equal(savedVideo.requestId, videoScope.request_id);
      assert.equal(savedVideo.revision, videoScope.revision);
      assert.equal(savedVideo.owner, videoScope.requester_id);
      assert.ok(savedVideo.measured.bytes > 0);
      assert.deepEqual(savedVideo.measured.dimensions, [1280, 720]);
      assert.ok(savedVideo.measured.frameTime >= 0.3);
      const expectedPixels = [
        [237, 38, 56],
        [38, 77, 228],
        [17, 24, 39],
        [17, 24, 39],
      ];
      for (let sample = 0; sample < expectedPixels.length; sample++)
        for (let channel = 0; channel < 3; channel++)
          assert.ok(
            Math.abs(
              savedVideo.measured.samples[sample]![channel]! -
                expectedPixels[sample]![channel]!,
            ) < 25,
            `UI-saved video sample${sample}/channel${channel} must preserve both participants and aspect boxing`,
          );
      console.info(
        JSON.stringify({ authenticatedRoomRecordedVideo: savedVideo }),
      );
      await a.screenshot({
        path: resolve(artifacts, "saved-video-a.png"),
        fullPage: true,
      });
      stage = "third-consent";
      await a
        .getByRole("button", { name: "Ask to record", exact: true })
        .click();
      await expect(
        b.getByRole("button", { name: "Allow recording", exact: true }),
      ).toBeVisible({ timeout: 12000 });
      await b
        .getByRole("button", { name: "Allow recording", exact: true })
        .click();
      await expect(
        a.getByRole("button", { name: "Start recording", exact: true }),
      ).toBeEnabled({ timeout: 12000 });
      await a
        .getByRole("button", { name: "Start recording", exact: true })
        .click();
      await expect
        .poll(async () => (await observe(a)).recorders)
        .toEqual(["inactive", "inactive", "recording"]);
      assert.match((await observe(a)).mimeTypes[2], /^video\//);
      stage = "peer-revoke";
      await a.waitForTimeout(600);
      await expect
        .poll(async () => (await observe(a)).recorderBytes[2])
        .toBeGreaterThan(0);
      await b
        .getByRole("button", { name: "Withdraw consent", exact: true })
        .click();
      await expect
        .poll(async () => (await observe(a)).recorders, { timeout: 3000 })
        .toEqual(["inactive", "inactive", "inactive"]);
      await expect(
        a.getByRole("button", { name: "Save in this browser", exact: true }),
      ).toHaveCount(0);
      await expect(historyA.locator("audio")).toHaveCount(1);
      await expect(historyA.locator("video")).toHaveCount(1);
      assert.deepEqual(
        (
          await communityDb.query(
            "SELECT * FROM ranked_results ORDER BY match_id,user_id",
          )
        ).rows,
        ranksBefore,
      );
      stage = "delete";
      await historyA
        .getByRole("button", { name: "Delete recording", exact: true })
        .first()
        .click();
      await expect(
        historyA.getByRole("button", { name: "Delete recording", exact: true }),
      ).toHaveCount(1);
      await historyA
        .getByRole("button", { name: "Delete recording", exact: true })
        .click();
      await expect(historyA.locator("audio,video")).toHaveCount(0);
      stage = "leave";
      await a.getByRole("button", { name: "Leave room", exact: true }).click();
      for (const page of pages)
        await expect
          .poll(
            async () => {
              const s = await observe(page);
              return {
                tracks: s.captures.every((x: string) => x === "ended"),
                peers: s.peers.every((x: string) => x === "closed"),
                recorders: s.recorders.every((x: string) => x === "inactive"),
              };
            },
            { timeout: 12000 },
          )
          .toEqual({ tracks: true, peers: true, recorders: true });
      for (const page of pages) {
        const contexts = await page.evaluate(async () => {
          const s = (window as any).mediaAudit;
          for (const source of s.calibrations) {
            clearInterval(source.videoTimer);
            source.oscillator.stop();
            await source.context.close();
          }
          return s.calibrations.map((source: any) => source.context.state);
        });
        assert.deepEqual(contexts, ["closed"]);
      }
      await a.screenshot({
        path: resolve(artifacts, "learner-a.png"),
        fullPage: true,
      });
      await b.screenshot({
        path: resolve(artifacts, "learner-b.png"),
        fullPage: true,
      });
      const after = audioSnapshot();
      assert.equal(after.producerPid, audioBefore.producerPid);
      assert.equal(after.producerBorn, audioBefore.producerBorn);
      assert.equal(after.publicUnchanged, true);
      assert.equal(after.manifestSha256, audioBefore.manifestSha256);
      console.info(
        JSON.stringify({
          nativeBrowserResult: {
            stage: "complete",
            contexts: 2,
            realHttp: true,
            realPostgres: true,
            fakeDevices: true,
            noRequestMocks: true,
            syntheticAudioCalibrationHz: [440, 997],
            syntheticVideoCalibration: ["red320x180", "blue180x320"],
            rankedRowsUnchangedBeforeLeave: true,
            sourceScope: "actual-Practice-not-full-login-app",
            audioAfter: after,
          },
        }),
      );
    } catch (error) {
      console.info(JSON.stringify({ nativeBrowserFailureStage: stage }));
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i]!;
        console.info(
          JSON.stringify({
            actor: i,
            observation: await observe(p).catch(() => null),
            alerts: await p
              .getByRole("alert")
              .allTextContents()
              .catch(() => []),
          }),
        );
        await p
          .screenshot({
            path: resolve(artifacts, `actor-${i}-failure.png`),
            fullPage: true,
          })
          .catch(() => {});
      }
      throw error;
    } finally {
      await browser?.close();
      await vite?.close();
      for (const app of apps.reverse()) await app.close();
      for (const db of handles.reverse()) await db.close();
    }
  },
);
