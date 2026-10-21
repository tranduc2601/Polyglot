(() => {
  const audit = {
    streams: [],
    peers: [],
    recorders: [],
    recorderBytes: [],
    bytes: 0,
    ready: false,
  };
  window.mediaAudit = audit;
  const capture = navigator.mediaDevices.getUserMedia.bind(
    navigator.mediaDevices,
  );
  navigator.mediaDevices.getUserMedia = async (constraints) => {
    const stream = await capture(constraints);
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
