import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { MediaSignal } from "../../packages/contracts/media-consent.js";

test.skip(
  !process.env.UNIT_FIXTURE,
  "Native local browser transport fixture; authenticated canonical QA and physical devices are separate",
);
test("native two-page peers negotiate simultaneous offers exchange live media and release remote capture", async ({
  context,
}) => {
  const a = await context.newPage(),
    b = await context.newPage(),
    ea = randomUUID(),
    eb = randomUUID();
  const setup = async (
    page: Page,
    own: string,
    peer: string,
    polite: boolean,
  ) => {
    await page.route("**/rtc-fixture", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><html><body><main>Native media fixture</main></body></html>",
      }),
    );
    await page.goto("/rtc-fixture");
    await page.evaluate(
      async ({ own, peer, polite }) => {
        const captureUrl =
          "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/room-capture.ts";
        const peerUrl =
          "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/apps/web/src/room-peer.ts";
        const { createRoomCapture } = (await import(
          captureUrl
        )) as typeof import("../../apps/web/src/room-capture.js");
        const { createRoomPeer } = (await import(
          peerUrl
        )) as typeof import("../../apps/web/src/room-peer.js");
        const outbox: MediaSignal[] = [],
          revokes: string[] = [],
          errors: string[] = [],
          states: string[] = [];
        let remote: MediaStreamTrack[] = [];
        const capture = createRoomCapture(() => {});
        const local = await capture.choose({ camera: true, microphone: true });
        if (!local) throw Error("Native fake capture unavailable");
        const pc = new RTCPeerConnection({ iceServers: [] });
        const client = createRoomPeer(
          {
            sessionEpoch: own,
            peerEpoch: peer,
            polite,
            send: async (signal) => {
              outbox.push(signal);
            },
            onRemoteTracks: (tracks) => {
              remote = tracks;
            },
            onState: (state) => states.push(state),
            onError: (error) => errors.push(error.message),
            onRecordingRevoke: (requestId) => revokes.push(requestId),
          },
          pc,
        );
        await client.publish(local, { audio: true, video: true });
        Object.assign(window, {
          nativeRoom: {
            outbox,
            revokes,
            errors,
            states,
            pc,
            client,
            capture,
            local,
            remote: () => remote,
          },
        });
      },
      { own, peer, polite },
    );
  };
  try {
    await Promise.all([setup(a, ea, eb, false), setup(b, eb, ea, true)]);
    let offersA = 0,
      offersB = 0;
    const relay = async (from: Page, to: Page, epoch: string) => {
      const batch = await from.evaluate(() => {
        const state = (window as any).nativeRoom;
        return state.outbox.splice(0) as MediaSignal[];
      });
      for (const signal of batch) {
        if (signal.kind === "offer") {
          if (from === a) offersA++;
          else offersB++;
        }
        await to.evaluate(
          async ({ fromSessionEpoch, signal }) => {
            await (window as any).nativeRoom.client.receive({
              fromSessionEpoch,
              signal,
            });
          },
          { fromSessionEpoch: epoch, signal },
        );
      }
    };
    for (let i = 0; i < 160; i++) {
      await relay(a, b, ea);
      await relay(b, a, eb);
      const live = await Promise.all(
        [a, b].map((page) =>
          page.evaluate(() => {
            const s = (window as any).nativeRoom;
            return {
              connection: s.pc.connectionState,
              errors: s.errors,
              tracks: s.remote().map((t: MediaStreamTrack) => ({
                kind: t.kind,
                state: t.readyState,
              })),
            };
          }),
        ),
      );
      expect(live.flatMap((s) => s.errors)).toEqual([]);
      if (
        live.every(
          (s) =>
            s.connection === "connected" &&
            s.tracks.filter((t: { state: string }) => t.state === "live")
              .length === 2,
        )
      )
        break;
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    expect(offersA).toBeGreaterThan(0);
    expect(offersB).toBeGreaterThan(0);
    for (const page of [a, b]) {
      const stats = await page.evaluate(async () => {
        const s = (window as any).nativeRoom;
        const stats = await s.pc.getStats();
        return {
          connection: s.pc.connectionState,
          live: s
            .remote()
            .filter((t: MediaStreamTrack) => t.readyState === "live")
            .map((t: MediaStreamTrack) => t.kind)
            .sort(),
          inbound: [...stats.values()]
            .filter((r: any) => r.type === "inbound-rtp")
            .map((r: any) => ({ kind: r.kind, bytes: r.bytesReceived ?? 0 })),
          errors: s.errors,
        };
      });
      expect(stats.connection).toBe("connected");
      expect(stats.live).toEqual(["audio", "video"]);
      expect(stats.errors).toEqual([]);
      await expect
        .poll(async () => {
          await relay(a, b, ea);
          await relay(b, a, eb);
          return page.evaluate(async () => {
            const stats = await (window as any).nativeRoom.pc.getStats();
            return [...stats.values()]
              .filter((r: any) => r.type === "inbound-rtp")
              .map((r: any) => ({
                kind: r.kind,
                receiving: (r.bytesReceived ?? 0) > 0,
              }));
          });
        })
        .toEqual(
          expect.arrayContaining([
            { kind: "audio", receiving: true },
            { kind: "video", receiving: true },
          ]),
        );
    }
    for (const [from, to] of [
      [a, b],
      [b, a],
    ] as const) {
      const requestId = randomUUID();
      await expect
        .poll(() =>
          from.evaluate(
            (requestId) =>
              (window as any).nativeRoom.client.revokeRecording(requestId),
            requestId,
          ),
        )
        .toBe(true);
      await expect
        .poll(() => to.evaluate(() => (window as any).nativeRoom.revokes))
        .toEqual([requestId]);
      expect(
        await from.evaluate(
          (requestId) =>
            (window as any).nativeRoom.client.revokeRecording(requestId),
          requestId,
        ),
      ).toBe(true);
      await to.waitForTimeout(100);
      expect(
        await to.evaluate(() => (window as any).nativeRoom.revokes),
      ).toEqual([requestId]);
    }
    for (const page of [a, b]) {
      const ended = await page.evaluate(() => {
        const s = (window as any).nativeRoom,
          local = s.local.getTracks(),
          remote = s.remote();
        s.client.close();
        s.capture.dispose();
        return {
          connection: s.pc.connectionState,
          local: local.map((t: MediaStreamTrack) => t.readyState),
          remote: remote.map((t: MediaStreamTrack) => t.readyState),
          owned: s.capture.snapshot().stream,
        };
      });
      expect(ended.connection).toBe("closed");
      expect(ended.local).toEqual(["ended", "ended"]);
      expect(ended.remote).toEqual(["ended", "ended"]);
      expect(ended.owned).toBeNull();
    }
  } finally {
    for (const page of [a, b]) {
      const diagnostic = await page
        .evaluate(async () => {
          const s = (window as any).nativeRoom;
          if (!s) return null;
          const stats = await s.pc.getStats();
          return {
            connection: s.pc.connectionState,
            pendingSignaling: s.outbox.length,
            receivedRevokeCount: s.revokes.length,
            sctp: s.pc.sctp?.state,
            transceivers: s.pc
              .getTransceivers()
              .map((t: RTCRtpTransceiver) => ({
                mid: t.mid,
                direction: t.direction,
                currentDirection: t.currentDirection,
                senderKind: t.sender.track?.kind,
                senderState: t.sender.track?.readyState,
              })),
            errors: s.errors,
            tracks: s.remote().map((t: MediaStreamTrack) => ({
              kind: t.kind,
              readyState: t.readyState,
              muted: t.muted,
              enabled: t.enabled,
            })),
            rtp: [...stats.values()]
              .filter(
                (r: any) =>
                  r.type === "inbound-rtp" || r.type === "outbound-rtp",
              )
              .map((r: any) => ({
                kind: r.kind,
                type: r.type,
                bytesReceived: r.bytesReceived,
                bytesSent: r.bytesSent,
                framesDecoded: r.framesDecoded,
                framesEncoded: r.framesEncoded,
              })),
          };
        })
        .catch(() => null);
      console.log(JSON.stringify({ nativeMediaDiagnostic: diagnostic }));
      await page
        .evaluate(() => {
          const s = (window as any).nativeRoom;
          s?.client.close();
          s?.capture.dispose();
        })
        .catch(() => {});
      await page.close();
    }
  }
});
