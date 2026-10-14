"""Offline Qwen PCM worker; word timing is supplied by acoustic alignment separately."""
import argparse
from contextlib import redirect_stdout
import hashlib
import importlib.metadata
import json
import math
import os
from pathlib import Path
import sys
import re
import threading
import time
import unicodedata

MODEL = 'Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice'
REVISION = '0c0e3051f131929182e2c023b9537f8b1c68adfe'
INSTRUCTION = '请用清晰自然的标准普通话朗读，像耐心的中文老师一样，语速适中，语气平稳。严格朗读给定文字，不添加、遗漏或改写内容。'


def file_hash(path):
    with Path(path).open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()


def verify_files(directory, files):
    directory = Path(directory).resolve()
    if not isinstance(files, list) or not files:
        raise ValueError('Missing model file inventory')
    names = set()
    for item in files:
        try:
            name = item['name']; path = (directory/name).resolve()
            if (not isinstance(name, str) or name in names or not path.is_relative_to(directory)
                    or Path(name).is_absolute() or not path.is_file()
                    or path.stat().st_size != item['size'] or file_hash(path) != item['sha256']):
                raise ValueError('Model file integrity mismatch')
            names.add(name)
        except (OSError, KeyError, TypeError) as error:
            raise ValueError('Invalid model file inventory') from error


def validate_request(request):
    try:
        entry, spoken, path = request['entry'], request['spokenText'], request['path']
        source = entry['text']
        if (entry['language'] != 'zh' or not isinstance(source, str) or not source.strip()
                or len(source) > 500 or source != unicodedata.normalize('NFC', source)
                or not isinstance(spoken, str) or not spoken.strip() or len(spoken) > 500
                or spoken != unicodedata.normalize('NFC', spoken)
                or not isinstance(path, str) or not path):
            raise ValueError('Invalid bounded Mandarin request')
        seed = request.get('seed', 41)
        if type(seed) is not int or seed not in (41, 42):
            raise ValueError('Invalid bounded Mandarin generation seed')
        return {'sourceSha256':hashlib.sha256(source.encode()).hexdigest(),
                'spokenSha256':hashlib.sha256(spoken.encode()).hexdigest()}
    except (KeyError, TypeError) as error:
        raise ValueError('Invalid worker request') from error


def generation_limits(entry):
    text = re.sub(r'[、；;，,\s]', '', entry['text'])
    if re.fullmatch(r'[\u3400-\u9fff〇]{1,8}', text):
        seconds = len(text)*1.25+.75
        return math.ceil((seconds+.4)/.08), seconds
    return 768, 65


def generation_candidates(entry):
    if generation_limits(entry)[1] < 65:
        return ((41,''),(41,'。'),(42,''),(42,'。'))
    return ((41,''),(42,''))


def validate_pcm(samples, rate, codec_frames, cap, max_seconds=65):
    import numpy as np
    samples = np.asarray(samples)
    if (rate != 24000 or samples.ndim != 1 or not 480 <= samples.size <= rate*65
            or not np.isfinite(samples).all() or not isinstance(codec_frames, list)
            or len(codec_frames) != 1 or any(isinstance(n, bool) or not isinstance(n, int)
                                          or not 0 < n < cap for n in codec_frames)):
        raise ValueError('Invalid waveform or codec limit reached')
    if samples.size > rate*max_seconds:
        raise ValueError('Short Mandarin output exceeds word budget')
    peak = float(np.max(np.abs(samples))); rms = float(np.sqrt(np.mean(samples.astype('float64')**2)))
    if peak < .001 or rms < .0001 or peak > 1:
        raise ValueError('Invalid native signal; no automatic boosting')
    return {'frames':int(samples.size), 'sampleRate':rate, 'peak':peak, 'rms':rms}


def main():
    parser = argparse.ArgumentParser(description='Isolated offline Mandarin PCM worker')
    parser.add_argument('--model', type=Path, required=True)
    parser.add_argument('--quant-libraries', type=Path, required=True)
    parser.add_argument('--speaker', choices=('serena','vivian'), required=True)
    parser.add_argument('--deadline', type=int, choices=range(30,241), default=240)
    args = parser.parse_args()
    inventory_path = Path(__file__).with_name('qwen-model-inventory.json')
    inventory = json.loads(inventory_path.read_text(encoding='utf8'))
    if (inventory.get('model'), inventory.get('revision')) != (MODEL,REVISION):
        raise ValueError('Unexpected pinned model revision')
    verify_files(args.model, inventory['files'])
    sys.path.insert(0,str(args.quant_libraries.resolve()))
    os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1',
                      OMP_NUM_THREADS='2')
    started = time.monotonic()
    with redirect_stdout(sys.stderr):
        import numpy as np
        import soundfile as sf
        import torch
        import bitsandbytes as bnb
        from qwen_tts import Qwen3TTSModel
        from transformers import BitsAndBytesConfig
        if (importlib.metadata.version('qwen-tts'), importlib.metadata.version('transformers'),
                torch.__version__, bnb.__version__) != ('0.1.1','4.57.3','2.9.1+cu128','0.50.2'):
            raise ValueError('Unexpected isolated Qwen runtime versions')
        torch.set_num_threads(2); torch.set_num_interop_threads(2)
        if not torch.cuda.is_available() or torch.cuda.mem_get_info()[0] < 3_000_000_000:
            raise ValueError('Insufficient CUDA memory; no CPU fallback or foreign model unloading')
        torch.cuda.set_per_process_memory_fraction(.875)
        model = Qwen3TTSModel.from_pretrained(str(args.model.resolve()), device_map='cuda:0',
            dtype=torch.bfloat16, attn_implementation='sdpa', local_files_only=True,
            quantization_config=BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type='nf4',
                bnb_4bit_compute_dtype=torch.bfloat16, bnb_4bit_use_double_quant=True,
                llm_int8_skip_modules=['talker.codec_head','talker.code_predictor.lm_head']))
        layers = sum(isinstance(m,bnb.nn.Linear4bit) for m in model.model.modules())
        if layers != 234 or args.speaker not in model.get_supported_speakers():
            raise ValueError('Unexpected native quantization or unsupported speaker')
    print(json.dumps({'ready':True,'loadSeconds':time.monotonic()-started}),flush=True)
    for line in sys.stdin:
        request = None; timer = None
        try:
            request = json.loads(line); identity = validate_request(request)
            cap, max_seconds = generation_limits(request['entry'])
            seed = request.get('seed', 41)
            torch.manual_seed(seed); torch.cuda.reset_peak_memory_stats()
            native = []; original = model.model.generate
            def traced_generate(*a, **kw):
                result = original(*a, **kw)
                native.extend(int(c.shape[0]) for c in result[0])
                return result
            model.model.generate = traced_generate
            timer = threading.Timer(args.deadline,lambda:os._exit(124)); timer.daemon=True; timer.start()
            start = time.monotonic()
            try:
                with redirect_stdout(sys.stderr), torch.inference_mode():
                    waves,rate = model.generate_custom_voice(text=request['spokenText'], language='Chinese',
                        speaker=args.speaker, instruct=INSTRUCTION, non_streaming_mode=True, max_new_tokens=cap)
            finally:
                model.model.generate = original
            samples = np.asarray(waves[0],dtype=np.float32)
            signal = validate_pcm(samples,int(rate),native,cap,max_seconds)
            destination=Path(request['path']); temporary=destination.with_name(destination.name+'.qwen-tmp')
            try:
                sf.write(temporary,samples,rate,subtype='PCM_16',format='WAV')
                os.replace(temporary,destination)
            finally:
                temporary.unlink(missing_ok=True)
            provenance = {**identity,**signal,'model':MODEL,'revision':REVISION,'speaker':args.speaker,
                'inventorySha256':file_hash(inventory_path),'instructSha256':hashlib.sha256(INSTRUCTION.encode()).hexdigest(),
                'quantization':'NF4-double-bfloat16','quantizedLinearLayers':layers,'seed':seed,
                'codecFrames':native,'wavSha256':file_hash(destination),'generationSeconds':time.monotonic()-start,
                'maxNewTokens':cap,
                'gpuPeakReservedBytes':torch.cuda.max_memory_reserved(),'nativeWordAlignment':False,
                'listeningAccepted':False}
            print(json.dumps({'ok':True,'provenance':provenance}),flush=True)
        except Exception as error:
            print(json.dumps({'error':str(error)}),flush=True)
        finally:
            if timer: timer.cancel()
    return 0


if __name__=='__main__':
    raise SystemExit(main())
