export {
  localSpeechProvider,
  type SpeechProvider,
} from "../../packages/runtime/local-speech.js";

export const LOCAL_SPEECH_MODEL_HASHES: Readonly<Record<string, string>> = {
  "sherpa-onnx-whisper-base/base-encoder.int8.onnx":
    "0b8fb1304b6109976038efff5ace81720e00386f3ff6b54ee8c75291ca0a1e11",
  "sherpa-onnx-whisper-base/base-decoder.int8.onnx":
    "9759d217388a01b3a4c7c15533201067b48ae819c4daafc8624e64b9409dc02d",
  "sherpa-onnx-whisper-base/base-tokens.txt":
    "b34b360dbb493e781e479794586d661700670d65564001f23024971d1f2fa126",
  "silero_vad.onnx":
    "9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6",
};
