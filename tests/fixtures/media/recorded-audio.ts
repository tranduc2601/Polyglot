import { prepareRoomRecordingGraph } from "../../../apps/web/src/room-recording-graph.js";

export async function measureRecordedAudio(
  inputs: MediaStream[],
  context: AudioContext,
  frequencies: readonly number[],
) {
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
      reports.push(
        await analyzeRecordedAudio(
          blob,
          context,
          frequencies,
          graph.stream.getTracks(),
        ),
      );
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
}

export async function analyzeRecordedAudio(
  blob: Blob,
  context: AudioContext,
  frequencies: readonly number[],
  tracks: readonly MediaStreamTrack[] = [],
) {
  const audio = await context.decodeAudioData(await blob.arrayBuffer()),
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
        tracks: tracks.map((t) => t.readyState),
      })}`,
    );
  const amplitudes = frequencies.map((frequency) => {
    let real = 0,
      imaginary = 0,
      weights = 0;
    for (let i = 0; i < length; i++) {
      const window = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (length - 1))),
        phase = (2 * Math.PI * frequency * i) / audio.sampleRate,
        sample = samples[start + i]! * window;
      real += sample * Math.cos(phase);
      imaginary += sample * Math.sin(phase);
      weights += window;
    }
    return (2 * Math.hypot(real, imaginary)) / weights;
  });
  return { bytes: blob.size, duration: audio.duration, amplitudes };
}
