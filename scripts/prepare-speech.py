import sys, json, hashlib, urllib.request, pathlib, tarfile, tempfile, time
ROOT = pathlib.Path(__file__).resolve().parents[1]
DEST = (ROOT/'.data/speech-models').resolve()
assert DEST.is_relative_to(ROOT), 'Speech cache must stay inside the project'
ASSETS = [
    ('sherpa-onnx-whisper-base.tar.bz2',207557382,'911b2083efd7c0dca2ac3b358b75222660dc09fb716d64fbfc417ba6c99ff3de'),
    ('silero_vad.onnx',643854,'9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6'),
]
MODEL_FILES = {
    'base-encoder.int8.onnx':'0b8fb1304b6109976038efff5ace81720e00386f3ff6b54ee8c75291ca0a1e11',
    'base-decoder.int8.onnx':'9759d217388a01b3a4c7c15533201067b48ae819c4daafc8624e64b9409dc02d',
    'base-tokens.txt':'b34b360dbb493e781e479794586d661700670d65564001f23024971d1f2fa126',
}
def sha(path):
    value=hashlib.sha256()
    with path.open('rb') as f:
        while chunk:=f.read(1024*1024):value.update(chunk)
    return value.hexdigest()

def main():
    DEST.mkdir(parents=True,exist_ok=True)
    for name,size,expected in ASSETS:
        path=DEST/name
        if not path.exists():
            if '--offline' in sys.argv:raise RuntimeError('Missing pinned speech asset in offline mode: '+name)
            request=urllib.request.Request('https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/'+name,headers={'User-Agent':'Polyglot speech preparation'})
            began=time.monotonic();total=0;temporary=DEST/(name+'.part')
            with urllib.request.urlopen(request,timeout=25) as source, temporary.open('wb') as target:
                while chunk:=source.read(1024*1024):
                    total+=len(chunk)
                    if total>size or time.monotonic()-began>180:raise RuntimeError('Speech asset download exceeded its budget')
                    target.write(chunk)
            if total!=size or sha(temporary)!=expected:raise RuntimeError('Speech asset integrity check failed')
            temporary.replace(path)
        if path.stat().st_size!=size or sha(path)!=expected:raise RuntimeError('Cached speech asset integrity check failed: '+name)
        if name.endswith('.tar.bz2'):
            model=DEST/'sherpa-onnx-whisper-base'
            if not all((model/file).exists() and sha(model/file)==digest for file,digest in MODEL_FILES.items()):
                with tempfile.TemporaryDirectory(prefix='verified-speech-',dir=DEST) as staging:
                    staging=pathlib.Path(staging).resolve();assert staging.is_relative_to(DEST)
                    with tarfile.open(path,'r:bz2') as archive:
                        members=archive.getmembers()
                        if sum(item.size for item in members)>650000000:raise RuntimeError('Expanded speech asset exceeds its budget')
                        archive.extractall(staging,filter='data')
                    expanded=staging/'sherpa-onnx-whisper-base'
                    if not all((expanded/file).is_file() and sha(expanded/file)==digest for file,digest in MODEL_FILES.items()):raise RuntimeError('Expanded model integrity check failed')
                    model.mkdir(exist_ok=True)
                    for file in MODEL_FILES:(expanded/file).replace(model/file)
        print(json.dumps({'asset':name,'bytes':size,'sha256':expected}),flush=True)
    print('Pinned local speech models ready. Audio inference is enabled only with explicit learner upload consent.')
if __name__=='__main__':main()
