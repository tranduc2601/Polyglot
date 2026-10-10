"""Create native duration fixtures for browser tests; never publish lesson audio."""
from pathlib import Path
import hashlib
import importlib
import json
import sys
import wave

import numpy as np
import onnx
import onnxruntime as ort
import sherpa_onnx
from onnx import helper, TensorProto

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
preparation = importlib.import_module('prepare-audio')
OUT = ROOT / '.data/task5-probes'
OUT.mkdir(parents=True, exist_ok=True)
ZH = ROOT / '.data/audio-models/kokoro-int8-multi-lang-v1_1'
EN = ROOT / '.data/audio-models/vits-piper-en_US-ljspeech-medium'


def echo_model(path, output):
    original = onnx.load(str(path))
    tokens = original.graph.input[0]
    graph = helper.make_graph(
        [helper.make_node('Cast', [tokens.name], ['echo'], to=TensorProto.FLOAT)],
        'frontend-ids-only', list(original.graph.input),
        [helper.make_tensor_value_info('echo', TensorProto.FLOAT, [1, None])])
    model = helper.make_model(graph, opset_imports=list(original.opset_import))
    model.ir_version = original.ir_version
    model.metadata_props.extend(original.metadata_props)
    onnx.checker.check_model(model)
    onnx.save(model, str(output))


def frontend(language):
    directory = ZH if language == 'zh' else EN
    original = directory / ('model.int8.onnx' if language == 'zh' else 'en_US-ljspeech-medium.onnx')
    echo = OUT / (language + '-frontend.onnx')
    echo_model(original, echo)
    if language == 'zh':
        model = sherpa_onnx.OfflineTtsModelConfig(
            kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
                model=str(echo), voices=str(directory / 'voices.bin'), tokens=str(directory / 'tokens.txt'),
                data_dir=str(directory / 'espeak-ng-data'),
                lexicon=','.join(str(path) for path in [preparation.CONTEXT_LEXICON, directory / 'lexicon-us-en.txt', directory / 'lexicon-zh.txt'])),
            num_threads=1)
    else:
        model = sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(
                model=str(echo), tokens=str(directory / 'tokens.txt'), data_dir=str(directory / 'espeak-ng-data')),
            num_threads=1)
    config = sherpa_onnx.OfflineTtsConfig(
        model=model, max_num_sentences=1, silence_scale=1,
        rule_fsts=','.join(str(directory / name) for name in ['date-zh.fst', 'phone-zh.fst', 'number-zh.fst']) if language == 'zh' else '')
    if not config.validate():
        raise ValueError('Invalid native frontend')
    return sherpa_onnx.OfflineTts(config)


def native_ids(tts, text):
    batches = []
    def callback(samples, progress):
        batches.append(np.asarray(samples, dtype=np.int64).reshape(1, -1))
        return 1
    tts.generate(text, sid=3 if tts.num_speakers > 1 else 0, speed=.9, callback=callback)
    return batches


def generate():
    if (sherpa_onnx.__version__, ort.__version__, onnx.__version__) != ('1.13.8', '1.24.4', '1.20.1'):
        raise ValueError('Use the pinned native audio and ONNX runtime versions')
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    styles = np.fromfile(ZH / 'voices.bin', dtype=np.float32).reshape(103, 510, 256)
    piper = onnx.load(str(EN / 'en_US-ljspeech-medium.onnx'))
    piper.graph.output.append(helper.make_tensor_value_info('/Ceil_output_0', TensorProto.FLOAT, [1, 1, None]))
    piper_path = OUT / 'piper-with-durations.onnx'
    onnx.save(piper, str(piper_path))
    fixtures = []
    for language, text in [('en', 'Hello. World.'), ('zh', '你好，')]:
        session = ort.InferenceSession(str(ZH / 'model.int8.onnx' if language == 'zh' else piper_path), sess_options=options, providers=['CPUExecutionProvider'])
        batches = native_ids(frontend(language), text)
        samples, tokens, frame_offset = [], [], 0
        for index, batch in enumerate(batches):
            if language == 'zh':
                audio, durations = session.run(None, {'tokens': batch, 'style': styles[3, batch.shape[1] - 2].reshape(1, 256), 'speed': np.array([.9], dtype=np.float32)})
                rate, hop = 24000, 600
                symbols = {int(line.rsplit(' ', 1)[1]): line.rsplit(' ', 1)[0] for line in (ZH / 'tokens.txt').read_text(encoding='utf8').splitlines()}
                if [symbols.get(int(n), '<pad>') for n in batch[0]] != ['<pad>', 'ㄋ', 'ㄧ', '2', 'ㄏ', 'ㄠ', '3', ',', '<pad>']:
                    raise ValueError('Unexpected Mandarin native phones')
                boundaries = [(0, 1, 1, 4), (1, 2, 4, 7)]
            else:
                audio, durations = session.run(None, {'input': batch, 'input_lengths': np.array([batch.shape[1]], dtype=np.int64), 'scales': np.array([.667, 1 / .9, .8], dtype=np.float32)})
                rate, hop = 22050, 256
                symbols = {int(line.rsplit(' ', 1)[1]): line.rsplit(' ', 1)[0] for line in (EN / 'tokens.txt').read_text(encoding='utf8').splitlines()}
                spoken = [i for i, value in enumerate(batch[0]) if symbols[int(value)] not in ['^', '_', '$', '.', ' ']]
                boundaries = [(0 if index == 0 else 7, 5 if index == 0 else 12, min(spoken), max(spoken) + 1)]
            durations = durations.reshape(-1)
            prefix = np.concatenate([[0], np.cumsum(durations)]) * hop
            if len(durations) != batch.shape[1] or int(prefix[-1]) != audio.size or not np.all(np.isfinite(audio)):
                raise ValueError('Native durations do not describe this waveform')
            for start, end, left, right in boundaries:
                tokens.append({'startOffset': start, 'endOffset': end, 'startSeconds': float((frame_offset + prefix[left]) / rate), 'endSeconds': float((frame_offset + prefix[right]) / rate)})
            samples.append(audio.reshape(-1))
            frame_offset += audio.size
        if len(tokens) != 2:
            raise ValueError('Expected exactly two native lexical units')
        samples = np.concatenate(samples)
        file = OUT / f'ui-{language}.wav'
        with wave.open(str(file), 'wb') as wav:
            wav.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
            wav.writeframes((np.clip(samples, -1, 1) * 32767).astype('<i2').tobytes())
        sha = hashlib.sha256(file.read_bytes()).hexdigest()
        fingerprint = hashlib.sha256(('native-ui-fixture:' + text).encode()).hexdigest()
        asset = {'id': f'ui-{language}', 'language': language, 'text': text, 'src': f'/audio/{language}/{fingerprint}.wav', 'contentHash': fingerprint, 'sha256': sha, 'durationSeconds': samples.size / rate, 'sampleRate': rate, 'channels': 1, 'source': 'local-tts', 'voice': 'zf_001' if language == 'zh' else 'piper-en_US-ljspeech-medium', 'synthetic': True, 'reviewStatus': 'pending', 'alignment': {'schemaVersion': 1, 'method': 'native-duration-v1', 'textSha256': hashlib.sha256(text.encode()).hexdigest(), 'wavSha256': sha, 'tokens': tokens}}
        fixtures.append({'file': str(file), 'asset': asset})
    (OUT / 'ui-fixtures.json').write_text(json.dumps(fixtures, ensure_ascii=False, indent=2), encoding='utf8')
    print(json.dumps({'nativeFixtures': [(x['asset']['language'], x['asset']['durationSeconds']) for x in fixtures]}))


if __name__ == '__main__':
    generate()
