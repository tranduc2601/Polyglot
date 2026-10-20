export interface RoomCaptureState {
  stream: MediaStream | null;
  camera: boolean;
  microphone: boolean;
  pending: boolean;
}

export function createRoomCapture(
  onChange: (state: RoomCaptureState) => void,
  capture: (constraints: MediaStreamConstraints) => Promise<MediaStream> = (
    constraints,
  ) => {
    if (!globalThis.navigator?.mediaDevices?.getUserMedia)
      return Promise.reject(new Error("MEDIA_CAPTURE_UNAVAILABLE"));
    return navigator.mediaDevices.getUserMedia(constraints);
  },
) {
  let stream: MediaStream | null = null,
    pending = false,
    generation = 0,
    disposed = false;
  function snapshot(): RoomCaptureState {
    const live =
      stream?.getTracks().filter((track) => track.readyState === "live") ?? [];
    return {
      stream,
      camera: live.some((track) => track.kind === "video"),
      microphone: live.some((track) => track.kind === "audio"),
      pending,
    };
  }
  const emit = () => {
    if (!disposed) onChange(snapshot());
  };
  function release(source: MediaStream | null) {
    for (const track of source?.getTracks() ?? []) {
      track.removeEventListener("ended", stop);
      if (track.readyState !== "ended") track.stop();
    }
  }
  function clear() {
    const old = stream;
    stream = null;
    pending = false;
    release(old);
  }
  function stop() {
    generation++;
    clear();
    emit();
  }
  return {
    snapshot,
    stop,
    dispose() {
      disposed = true;
      stop();
    },
    async choose(choices: {
      camera: boolean;
      microphone: boolean;
    }): Promise<MediaStream | null> {
      if (disposed) return null;
      const ticket = ++generation;
      clear();
      if (
        typeof choices?.camera !== "boolean" ||
        typeof choices?.microphone !== "boolean"
      ) {
        emit();
        throw new Error("INVALID_INPUT");
      }
      pending = choices.camera || choices.microphone;
      emit();
      if (!pending || disposed || ticket !== generation) return null;
      try {
        const acquired = await capture({
          audio: choices.microphone,
          video: choices.camera
            ? {
                width: { ideal: 640, max: 1280 },
                height: { ideal: 360, max: 720 },
                frameRate: { ideal: 20, max: 24 },
              }
            : false,
        });
        if (disposed || ticket !== generation) {
          release(acquired);
          return null;
        }
        const tracks = acquired.getTracks();
        if (
          tracks.some(
            (track) =>
              track.readyState !== "live" ||
              (track.kind === "video"
                ? !choices.camera
                : track.kind === "audio"
                  ? !choices.microphone
                  : true),
          ) ||
          (choices.camera && !tracks.some((track) => track.kind === "video")) ||
          (choices.microphone &&
            !tracks.some((track) => track.kind === "audio"))
        ) {
          release(acquired);
          throw new Error("MEDIA_CAPTURE_INCOMPLETE");
        }
        stream = acquired;
        pending = false;
        for (const track of tracks) track.addEventListener("ended", stop);
        emit();
        return disposed || ticket !== generation ? null : acquired;
      } catch (error) {
        if (disposed || ticket !== generation) return null;
        pending = false;
        emit();
        throw error;
      }
    },
  };
}
