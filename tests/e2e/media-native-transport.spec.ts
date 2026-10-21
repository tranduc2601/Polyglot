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
    for (const [page, frequency, width, height, color] of [
      [a, 440, 320, 180, "#ed2638"],
      [b, 997, 180, 320, "#264de4"],
    ] as const) {
      await page.evaluate(
        async ({ frequency, width, height, color }) => {
          const s = (window as any).nativeRoom;
          const playback = document.createElement("audio");
          s.remotePlayback = playback;
          playback.volume = 0;
          playback.srcObject = new MediaStream(
            s
              .remote()
              .filter((track: MediaStreamTrack) => track.kind === "audio"),
          );
          document.body.append(playback);
          await playback.play();
          const context = new AudioContext(),
            oscillator = context.createOscillator(),
            gain = context.createGain(),
            destination = context.createMediaStreamDestination();
          s.calibration = { context, oscillator, destination };
          await context.resume();
          if (context.state !== "running")
            throw Error("Calibration source suspended");
          oscillator.frequency.value = frequency;
          gain.gain.value = 0.2;
          oscillator.connect(gain);
          gain.connect(destination);
          oscillator.start();
          const sender = s.pc
            .getSenders()
            .find((sender: RTCRtpSender) => sender.track?.kind === "audio");
          if (!sender) throw Error("No negotiated native audio sender");
          await sender.replaceTrack(destination.stream.getAudioTracks()[0]);
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const drawing = canvas.getContext("2d")!;
          drawing.fillStyle = color;
          drawing.fillRect(0, 0, width, height);
          const video = canvas.captureStream(20);
          const videoTimer = setInterval(() => {
            drawing.fillRect(0, 0, width, height);
            (
              video.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack
            ).requestFrame();
          }, 50);
          Object.assign(s.calibration, { canvas, video, videoTimer });
          const videoSender = s.pc
            .getSenders()
            .find((sender: RTCRtpSender) => sender.track?.kind === "video");
          if (!videoSender) throw Error("No negotiated native video sender");
          await videoSender.replaceTrack(video.getVideoTracks()[0]);
        },
        { frequency, width, height, color },
      );
    }
    await a.waitForTimeout(500);
    const contributors = await a.evaluate(async () => {
      const path =
        "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/tests/fixtures/media/recorded-audio.ts";
      const { measureRecordedAudio } = (await import(
        path
      )) as typeof import("../fixtures/media/recorded-audio.js");
      const s = (window as any).nativeRoom;
      const remote = new MediaStream(
        s.remote().filter((track: MediaStreamTrack) => track.kind === "audio"),
      );
      const reports = await measureRecordedAudio(
        [s.calibration.destination.stream, remote],
        s.calibration.context,
        [440, 997, 677],
      );
      return {
        reports,
        inputStates: [
          ...s.calibration.destination.stream.getTracks(),
          ...remote.getTracks(),
        ].map((track) => track.readyState),
      };
    });
    console.info(
      JSON.stringify({ nativeRtpRecordedContributors: contributors }),
    );
    expect(contributors.inputStates).toEqual(["live", "live"]);
    expect(contributors.reports).toHaveLength(3);
    for (const report of contributors.reports)
      expect(report.bytes).toBeGreaterThan(0);
    const [both, local, remote] = contributors.reports.map(
      (report) => report.amplitudes,
    );
    for (const amplitude of both!.slice(0, 2))
      expect(amplitude).toBeGreaterThan(0.02);
    expect(local![0]).toBeGreaterThan(0.04);
    expect(local![1]).toBeLessThan(0.005);
    expect(remote![0]).toBeLessThan(0.005);
    expect(remote![1]).toBeGreaterThan(0.04);
    for (const amplitudes of [both!, local!, remote!])
      expect(amplitudes[2]).toBeLessThan(0.005);
    const videoContributors = await a.evaluate(async () => {
      const path =
        "/@fs/D:/Desktop/t-i-2/outputs/polyglot-platform/tests/fixtures/media/recorded-video.ts";
      const { measureRecordedVideo } = (await import(
        path
      )) as typeof import("../fixtures/media/recorded-video.js");
      const s = (window as any).nativeRoom;
      const remote = new MediaStream(
        s.remote().filter((track: MediaStreamTrack) => track.kind === "video"),
      );
      return measureRecordedVideo([s.calibration.video, remote]);
    });
    console.info(
      JSON.stringify({ nativeRtpRecordedVideoContributors: videoContributors }),
    );
    expect(videoContributors.previewsPreserved).toBe(true);
    expect(videoContributors.reports).toHaveLength(2);
    for (const report of videoContributors.reports) {
      expect(report.bytes).toBeGreaterThan(0);
      expect(report.dimensions).toEqual([1280, 720]);
      expect(report.frameTime).toBeGreaterThanOrEqual(0.3);
    }
    const red = [237, 38, 56],
      blue = [38, 77, 228],
      background = [17, 24, 39];
    const expectedVideo = [
      [red, blue, background, background],
      [blue, background, background],
    ];
    for (let i = 0; i < expectedVideo.length; i++)
      for (let j = 0; j < expectedVideo[i]!.length; j++)
        for (let channel = 0; channel < 3; channel++)
          expect(
            Math.abs(
              videoContributors.reports[i]!.samples[j]![channel]! -
                expectedVideo[i]![j]![channel]!,
            ),
          ).toBeLessThan(25);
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
      const ended = await page.evaluate(async () => {
        const s = (window as any).nativeRoom,
          local = s.local.getTracks(),
          remote = s.remote();
        s.client.close();
        s.capture.dispose();
        s.remotePlayback.pause();
        s.remotePlayback.srcObject = null;
        s.remotePlayback.remove();
        s.calibration.oscillator.stop();
        s.calibration.destination.stream
          .getTracks()
          .forEach((track: MediaStreamTrack) => track.stop());
        s.calibration.video
          .getTracks()
          .forEach((track: MediaStreamTrack) => track.stop());
        clearInterval(s.calibration.videoTimer);
        await s.calibration.context.close();
        return {
          connection: s.pc.connectionState,
          local: local.map((t: MediaStreamTrack) => t.readyState),
          remote: remote.map((t: MediaStreamTrack) => t.readyState),
          owned: s.capture.snapshot().stream,
          calibrationTracks: [
            ...s.calibration.destination.stream.getTracks(),
            ...s.calibration.video.getTracks(),
          ].map((track) => track.readyState),
          calibrationContext: s.calibration.context.state,
        };
      });
      expect(ended.connection).toBe("closed");
      expect(ended.local).toEqual(["ended", "ended"]);
      expect(ended.remote).toEqual(["ended", "ended"]);
      expect(ended.owned).toBeNull();
      expect(ended.calibrationTracks).toEqual(["ended", "ended"]);
      expect(ended.calibrationContext).toBe("closed");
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
            signaling: s.pc.signalingState,
            iceConnection: s.pc.iceConnectionState,
            iceGathering: s.pc.iceGatheringState,
            descriptions: [s.pc.localDescription, s.pc.remoteDescription].map(
              (description: RTCSessionDescription | null) =>
                description && {
                  type: description.type,
                  media: description.sdp
                    .split("\r\n")
                    .filter((line) =>
                      /^(m=|a=(mid:|sendrecv|recvonly|sendonly|inactive))/.test(
                        line,
                      ),
                    ),
                  candidateCount: (
                    description.sdp.match(/^a=candidate:/gm) ?? []
                  ).length,
                  iceUfragCount: (
                    description.sdp.match(/^a=ice-ufrag:/gm) ?? []
                  ).length,
                },
            ),
            pendingSignaling: s.outbox.length,
            calibration: s.calibration && {
              time: s.calibration.context.currentTime,
              state: s.calibration.context.state,
            },
            audioSources: [...stats.values()]
              .filter(
                (r: any) => r.type === "media-source" && r.kind === "audio",
              )
              .map((r: any) => ({
                level: r.audioLevel,
                energy: r.totalAudioEnergy,
                duration: r.totalSamplesDuration,
              })),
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
                totalAudioEnergy: r.totalAudioEnergy,
                totalSamplesDuration: r.totalSamplesDuration,
                concealedSamples: r.concealedSamples,
              })),
          };
        })
        .catch(() => null);
      console.log(JSON.stringify({ nativeMediaDiagnostic: diagnostic }));
      await page
        .evaluate(async () => {
          const s = (window as any).nativeRoom;
          s?.client.close();
          s?.capture.dispose();
          if (s?.remotePlayback) {
            s.remotePlayback.pause();
            s.remotePlayback.srcObject = null;
            s.remotePlayback.remove();
          }
          if (s?.calibration) {
            clearInterval(s.calibration.videoTimer);
            try {
              s.calibration.oscillator.stop();
            } catch {}
            s.calibration.destination.stream
              .getTracks()
              .forEach((track: MediaStreamTrack) => track.stop());
            s.calibration.video
              ?.getTracks()
              .forEach((track: MediaStreamTrack) => track.stop());
            if (s.calibration.context.state !== "closed")
              await s.calibration.context.close();
          }
        })
        .catch(() => {});
      await page.close();
    }
  }
});
