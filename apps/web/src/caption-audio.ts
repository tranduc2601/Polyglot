export function captionWav(samples: Float32Array, rate: number) {
  if (!Number.isFinite(rate) || rate < 8000 || rate > 192000 || samples.length > rate * 6 || samples.length < rate / 2)
    throw new Error("Invalid caption audio segment");
  const length = Math.floor(samples.length * 16000 / rate);
  const bytes = new Uint8Array(44 + length * 2), view = new DataView(bytes.buffer);
  const write = (offset: number, text: string) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  write(0, "RIFF"); view.setUint32(4, bytes.length - 8, true);
  write(8, "WAVE"); write(12, "fmt "); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  write(36, "data"); view.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i++) {
    const at = i * rate / 16000, floor = Math.floor(at), fraction = at - floor;
    const value = samples[floor]! * (1 - fraction) + (samples[Math.min(floor + 1, samples.length - 1)]! * fraction);
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, value)) * 32767, true);
  }
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export async function startCaptionAudio(stream: MediaStream, segment: (wav: string) => void, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const context = new AudioContext({ sampleRate: 16000 });
  let node: AudioWorkletNode | undefined, source: MediaStreamAudioSourceNode | undefined;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    signal?.removeEventListener("abort", stop);
    if (node) { node.port.onmessage = null; node.port.close(); node.disconnect(); }
    source?.disconnect();
    void context.close().catch(() => {});
  };
  signal?.addEventListener("abort", stop, { once: true });
  try {
    await context.audioWorklet.addModule(new URL("./caption-processor.js", import.meta.url));
    if (stopped) return stop;
    source = context.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    node = new AudioWorkletNode(context, "polyglot-captions");
    node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      if (!stopped) segment(captionWav(data, context.sampleRate));
    };
    source.connect(node); node.connect(context.destination);
    await context.resume();
    return stop;
  } catch (error) { stop(); throw error; }
}
