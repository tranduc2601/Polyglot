import sys, json, base64, io, wave, pathlib, importlib.metadata
import numpy as np
import sherpa_onnx
from opencc import OpenCC

def transcribe():
    value = json.loads(sys.stdin.buffer.read(1400001))
    wav_bytes = base64.b64decode(value['wav'], validate=True)
    if not 16044 <= len(wav_bytes) <= 960044:
        raise ValueError('invalid audio size')
    with wave.open(io.BytesIO(wav_bytes), 'rb') as wav:
        if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate(), wav.getcomptype()) != (1, 2, 16000, 'NONE'):
            raise ValueError('use PCM16 mono 16000Hz')
        samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype='<i2').astype(np.float32) / 32768
    if not 0.5 <= len(samples)/16000 <= 30:
        raise ValueError('record between 0.5 and 30 seconds')
    if np.sqrt(np.mean(samples ** 2)) < 0.003:
        return {'uncertain': 'quiet'}
    if np.mean(np.abs(samples) >= 0.99) > 0.02:
        return {'uncertain': 'clipped'}
    model_root = pathlib.Path(value['models'])
    config = sherpa_onnx.VadModelConfig()
    config.silero_vad.model = str(model_root/'silero_vad.onnx')
    config.silero_vad.threshold = 0.5
    config.silero_vad.min_speech_duration = 0.25
    config.silero_vad.min_silence_duration = 0.3
    config.sample_rate = 16000
    config.num_threads = 1
    vad = sherpa_onnx.VoiceActivityDetector(config, buffer_size_in_seconds=31)
    for start in range(0,len(samples),512):
        frame = samples[start:start+512]
        vad.accept_waveform(np.pad(frame,(0,512-len(frame))))
    vad.flush()
    voiced = 0
    while not vad.empty():
        voiced += len(vad.front.samples)
        vad.pop()
    if voiced < 4000:
        return {'uncertain': 'no-speech'}
    base = model_root/'sherpa-onnx-whisper-base'
    recognizer = sherpa_onnx.OfflineRecognizer.from_whisper(
        encoder=str(base/'base-encoder.int8.onnx'), decoder=str(base/'base-decoder.int8.onnx'),
        tokens=str(base/'base-tokens.txt'), language=value['language'],num_threads=2)
    stream = recognizer.create_stream()
    stream.accept_waveform(16000, samples)
    recognizer.decode_stream(stream)
    transcript = stream.result.text.strip()
    if value['language'] == 'zh': transcript = OpenCC('t2s').convert(transcript)
    if not transcript or len(transcript) > 2000:
        return {'uncertain':'unrecognized'}
    return {'transcript':transcript,'engine':'whisper-base-int8','durationSeconds':len(samples)/16000}

if __name__ == '__main__':
    if '--check' in sys.argv:
        ready = sherpa_onnx.__version__ == '1.13.8' and np.__version__ == '2.2.6' and importlib.metadata.version('opencc-python-reimplemented') == '0.1.7'
        print(json.dumps({'ready':ready}))
        sys.exit(0 if ready else 1)
    else:
        try: print(json.dumps(transcribe(),ensure_ascii=False))
        except Exception: print(json.dumps({'uncertain':'invalid'}))
