export function startMicrophoneMeter(
  stream: MediaStream,
  onLevel: (level: number | null) => void,
) {
  const tracks = stream.getAudioTracks().filter((track) => track.readyState === "live");
  let context: AudioContext | undefined,
    source: MediaStreamAudioSourceNode | undefined,
    analyser: AnalyserNode | undefined,
    frame: number | undefined,
    disposed = false;
  function stop() {
    if (disposed) return;
    disposed = true;
    if (frame !== undefined) cancelAnimationFrame(frame);
    for (const track of tracks) track.removeEventListener("ended", ended);
    source?.disconnect();
    analyser?.disconnect();
    if (context) void context.close().catch(() => {});
  }
  function ended() {
    if (disposed) return;
    onLevel(null);
    stop();
  }
  if (!tracks.length || typeof AudioContext === "undefined") {
    onLevel(null);
    return stop;
  }
  try {
    context = new AudioContext();
    analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    function sample() {
      if (disposed) return;
      if (context?.state !== "running") onLevel(null);
      else {
        analyser!.getFloatTimeDomainData(samples);
        let energy = 0;
        if (tracks.some((track) => track.readyState === "live" && track.enabled && !track.muted))
          for (const value of samples) energy += value * value;
        onLevel(Math.min(1, Math.sqrt(energy / samples.length)));
      }
      frame = requestAnimationFrame(sample);
    }
    for (const track of tracks) track.addEventListener("ended", ended);
    void context.resume().then(() => {
      if (!disposed) sample();
    }).catch(ended);
  } catch {
    ended();
  }
  return stop;
}
