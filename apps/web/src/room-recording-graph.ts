export async function prepareRoomRecordingGraph(
  kind: "audio" | "video",
  sources: readonly (MediaStream | null)[],
  signal: AbortSignal,
) {
  if (
    signal.aborted ||
    !["audio", "video"].includes(kind) ||
    sources.length > 2
  )
    throw new Error("MEDIA_RECORDING_UNAVAILABLE");
  const input = sources
    .filter((source): source is MediaStream => source !== null)
    .map((source) =>
      source
        .getTracks()
        .filter(
          (track) =>
            track.readyState === "live" &&
            (kind === "video" || track.kind === "audio"),
        ),
    );
  if (
    input.some(
      (tracks) =>
        tracks.filter((t) => t.kind === "audio").length > 1 ||
        tracks.filter((t) => t.kind === "video").length > 1,
    ) ||
    !input.flat().some((track) => track.kind === kind)
  )
    throw new Error("MEDIA_RECORDING_UNAVAILABLE");
  const output = new MediaStream(),
    clones: MediaStreamTrack[] = [],
    videos: HTMLVideoElement[] = [],
    nodes: AudioNode[] = [];
  const lifetime = new AbortController();
  let context: AudioContext | null = null,
    timer: ReturnType<typeof setTimeout> | undefined,
    released = false;
  function release() {
    if (released) return;
    released = true;
    lifetime.abort();
    signal.removeEventListener("abort", release);
    clearTimeout(timer);
    for (const track of clones) {
      track.removeEventListener("ended", release);
      if (track.readyState !== "ended") track.stop();
    }
    for (const track of output.getTracks())
      if (track.readyState !== "ended") track.stop();
    for (const node of nodes) node.disconnect();
    for (const video of videos) {
      video.pause();
      video.srcObject = null;
      video.remove();
    }
    if (context) {
      context.onstatechange = null;
      void context.close().catch(() => {});
    }
  }
  signal.addEventListener("abort", release, { once: true });
  async function ready(work: Promise<unknown>) {
    const stopped = AbortSignal.any([signal, lifetime.signal]);
    let timeout: ReturnType<typeof setTimeout> | undefined,
      abort: () => void = () => {};
    try {
      await Promise.race([
        work,
        new Promise<never>((_, reject) => {
          abort = () => reject(new Error("MEDIA_RECORDING_UNAVAILABLE"));
          if (stopped.aborted) {
            abort();
            return;
          }
          stopped.addEventListener("abort", abort, { once: true });
          timeout = setTimeout(abort, 3000);
        }),
      ]);
    } finally {
      clearTimeout(timeout);
      stopped.removeEventListener("abort", abort);
    }
    if (released) throw new Error("MEDIA_RECORDING_UNAVAILABLE");
  }
  try {
    const seen = new Set<MediaStreamTrack>();
    for (const tracks of input)
      for (const track of tracks) {
        if (seen.has(track)) continue;
        seen.add(track);
        const clone = track.clone();
        clones.push(clone);
        clone.addEventListener("ended", release, { once: true });
      }
    const audio = clones.filter((t) => t.kind === "audio"),
      video = clones.filter((t) => t.kind === "video");
    if (audio.length) {
      context = new AudioContext();
      const destination = context.createMediaStreamDestination();
      for (const track of destination.stream.getAudioTracks())
        output.addTrack(track);
      for (const track of audio) {
        const source = context.createMediaStreamSource(
            new MediaStream([track]),
          ),
          gain = context.createGain();
        nodes.push(source, gain);
        gain.gain.value = 1 / audio.length;
        source.connect(gain);
        gain.connect(destination);
      }
      await ready(context.resume());
      if (context.state !== "running")
        throw new Error("MEDIA_RECORDING_UNAVAILABLE");
      context.onstatechange = () => {
        if (context?.state !== "running") release();
      };
    }
    if (kind === "video") {
      for (const track of video) {
        const element = document.createElement("video");
        element.muted = true;
        element.playsInline = true;
        element.srcObject = new MediaStream([track]);
        videos.push(element);
        await ready(element.play());
      }
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const drawing = canvas.getContext("2d");
      if (!drawing) throw new Error("MEDIA_RECORDING_UNAVAILABLE");
      function draw() {
        if (released) return;
        try {
          drawing!.fillStyle = "#111827";
          drawing!.fillRect(0, 0, canvas.width, canvas.height);
          const width = canvas.width / videos.length;
          videos.forEach((element, index) => {
            if (
              element.readyState < 2 ||
              !element.videoWidth ||
              !element.videoHeight
            )
              return;
            const scale = Math.min(
                width / element.videoWidth,
                canvas.height / element.videoHeight,
              ),
              w = element.videoWidth * scale,
              h = element.videoHeight * scale;
            drawing!.drawImage(
              element,
              index * width + (width - w) / 2,
              (canvas.height - h) / 2,
              w,
              h,
            );
          });
          timer = setTimeout(draw, 50);
        } catch {
          release();
        }
      }
      draw();
      if (released) throw new Error("MEDIA_RECORDING_UNAVAILABLE");
      for (const track of canvas.captureStream(20).getVideoTracks())
        output.addTrack(track);
    }
    if (released || signal.aborted || !output.getTracks().length)
      throw new Error("MEDIA_RECORDING_UNAVAILABLE");
    return { stream: output, release };
  } catch {
    release();
    throw new Error("MEDIA_RECORDING_UNAVAILABLE");
  }
}
