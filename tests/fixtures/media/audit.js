(() => {
  const audit = {
    streams: [],
    peers: [],
    recorders: [],
    recorderBytes: [],
    bytes: 0,
    ready: false,
    calibrations: [],
    originalAudio: [],
  };
  window.mediaAudit = audit;
  const capture = navigator.mediaDevices.getUserMedia.bind(
    navigator.mediaDevices,
  );
  navigator.mediaDevices.getUserMedia = async (constraints) => {
    const stream = await capture(constraints);
    const frequency = window.nativeMediaCalibrationFrequency;
    if ([440, 997].includes(frequency) && stream.getAudioTracks().length) {
      const context = new AudioContext(),
        oscillator = context.createOscillator(),
        gain = context.createGain(),
        destination = context.createMediaStreamDestination();
      try {
        await context.resume();
        if (context.state !== "running")
          throw Error("Calibration source suspended");
        oscillator.frequency.value = frequency;
        gain.gain.value = 0.2;
        oscillator.connect(gain);
        gain.connect(destination);
        oscillator.start();
        for (const track of stream.getAudioTracks()) {
          audit.originalAudio.push(track);
          stream.removeTrack(track);
          track.stop();
        }
        stream.addTrack(destination.stream.getAudioTracks()[0]);
        audit.calibrations.push({ context, oscillator, destination });
      } catch (error) {
        stream.getTracks().forEach((track) => track.stop());
        destination.stream.getTracks().forEach((track) => track.stop());
        await context.close();
        throw error;
      }
    }
    audit.streams.push(stream);
    return stream;
  };
  const NativePeer = RTCPeerConnection;
  const NativeRecorder = MediaRecorder;
  Object.assign(window, {
    RTCPeerConnection: class extends NativePeer {
      constructor(configuration) {
        super(configuration);
        audit.peers.push(this);
      }
    },
    MediaRecorder: class extends NativeRecorder {
      constructor(stream, options) {
        super(stream, options);
        audit.recorders.push(this);
        const index = audit.recorderBytes.push(0) - 1;
        this.addEventListener("dataavailable", (event) => {
          audit.bytes += event.data.size;
          audit.recorderBytes[index] += event.data.size;
        });
      }
    },
  });
  audit.ready = true;
})();
