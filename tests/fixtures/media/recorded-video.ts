import { prepareRoomRecordingGraph } from "../../../apps/web/src/room-recording-graph.js";

export async function measureRecordedVideo(inputs: MediaStream[]) {
  const reports = [];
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
        recorder.onerror = () => reject(new Error("Video codec failed"));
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
}
