"""Run pinned native MFA and bind its intervals to exact PCM/source hashes."""
import argparse
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import re
import shutil
import sys
import threading
import time
import uuid
import wave

sys.path.insert(0,str(Path(__file__).resolve().parent))
from acoustic_alignment import normalization_plan, build_fragment_acoustic_alignment


def file_hash(path):
    with Path(path).open('rb') as file:
        return hashlib.file_digest(file,'sha256').hexdigest()


def write_json(path, value):
    temporary=path.with_name(path.name+'.tmp')
    try:
        temporary.write_text(json.dumps(value,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf8')
        os.replace(temporary,path)
    finally: temporary.unlink(missing_ok=True)


def inspect_job(job):
    try:
        path=Path(job['file'])
        if file_hash(path)!=job['wavSha256'] or path.stat().st_size>20*1024*1024:
            raise ValueError('Changed or oversized native input WAV')
        with wave.open(str(path),'rb') as wav:
            rate,frames=wav.getframerate(),wav.getnframes()
            if (wav.getnchannels()!=1 or wav.getsampwidth()!=2 or rate not in (22050,24000,44100)
                    or frames<480 or len(wav.readframes(frames))!=frames*2):
                raise ValueError('Invalid native PCM input')
        return frames/rate
    except (KeyError,TypeError,OSError,wave.Error) as error:
        raise ValueError('Invalid native acoustic job') from error


def prepare_corpus(jobs, corpus):
    if not isinstance(jobs,list) or not 1<=len(jobs)<=64:
        raise ValueError('Acoustic batch must contain 1 to 64 samples')
    prepared,ids=[],set()
    for job in jobs:
        if (not isinstance(job,dict) or not isinstance(job.get('id'),str)
                or not re.fullmatch(r'[a-zA-Z0-9_-]{1,100}',job['id']) or job['id'] in ids):
            raise ValueError('Invalid or duplicate acoustic ID')
        text=job.get('text')
        if not isinstance(text,str) or len(text)>500:
            raise ValueError('Invalid bounded acoustic source')
        duration=inspect_job(job)
        _,groups=normalization_plan(text.strip())
        if len(groups)>80:
            raise ValueError('Acoustic source exceeds its unit budget')
        labels=[label for group in groups for label in group['labels']]
        ids.add(job['id'])
        prepared.append({**job,'sourceSha256':hashlib.sha256(text.encode()).hexdigest(),
                         'durationSeconds':duration,'labels':labels})
    folder=corpus/'original';folder.mkdir(parents=True,exist_ok=True)
    for job in prepared:
        target=folder/(job['id']+'.wav');shutil.copyfile(job['file'],target)
        if file_hash(target)!=job['wavSha256']:
            raise ValueError('PCM changed while staging native corpus')
        (folder/(job['id']+'.lab')).write_text(' '.join(job['labels']),encoding='utf8')
    return prepared


def convert_results(jobs, raw_folder, output, provenance):
    output.mkdir(parents=True,exist_ok=True)
    results=[]
    for job in jobs:
        duration=inspect_job(job)
        if (job['sourceSha256']!=hashlib.sha256(job['text'].encode()).hexdigest()
                or duration!=job['durationSeconds']):
            raise ValueError('Source changed during native alignment')
        raw_path=raw_folder/'original'/(job['id']+'.json')
        raw=raw_path.read_bytes()
        alignment=build_fragment_acoustic_alignment(job['text'],job['wavSha256'],duration,json.loads(raw))
        results.append({'id':job['id'],'alignment':alignment,
                        'rawSha256':hashlib.sha256(raw).hexdigest(),'provenance':provenance})
    for result in results:
        write_json(output/(result['id']+'.alignment.json'),result)
    return results


def main():
    parser=argparse.ArgumentParser(description='Prepare exact-source native Mandarin acoustic timings')
    parser.add_argument('--jobs',type=Path,required=True)
    parser.add_argument('--dictionary',type=Path,required=True)
    parser.add_argument('--dictionary-sha256',required=True)
    parser.add_argument('--model',type=Path,required=True)
    parser.add_argument('--model-sha256',required=True)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--work',type=Path,required=True)
    parser.add_argument('--deadline',type=int,choices=range(30,301),default=180)
    args=parser.parse_args()
    if (file_hash(args.dictionary)!=args.dictionary_sha256 or file_hash(args.model)!=args.model_sha256):
        raise ValueError('Native acoustic dictionary/model identity mismatch')
    if importlib.metadata.version('montreal-forced-aligner')!='3.4.2':
        raise ValueError('Unexpected MFA runtime version')
    args.output.mkdir(parents=True,exist_ok=True)
    run=args.work/('mfa-'+uuid.uuid4().hex[:12]);run.mkdir(parents=True)
    corpus=run/'corpus';raw=run/'aligned'
    jobs=prepare_corpus(json.loads(args.jobs.read_text(encoding='utf8')),corpus)
    words={line.split()[0] for line in args.dictionary.read_text(encoding='utf8').splitlines() if line.strip()}
    missing=sorted({label for job in jobs for label in job['labels'] if label not in words})
    if missing: raise ValueError('Missing acoustic lexicon labels: '+','.join(missing))
    os.environ.update(OMP_NUM_THREADS='2',OPENBLAS_NUM_THREADS='2',MKL_NUM_THREADS='2',NUMBA_NUM_THREADS='2')
    config=run/'config.yaml';config.write_text('uses_speaker_adaptation: false\nbeam: 100\nretry_beam: 400\n',encoding='utf8')
    started=time.monotonic()
    timer=threading.Timer(args.deadline,lambda:os._exit(124));timer.daemon=True;timer.start()
    try:
        from montreal_forced_aligner.command_line.mfa import mfa_cli
        mfa_cli(['align',str(corpus.resolve()),str(args.dictionary.resolve()),str(args.model.resolve()),
            str(raw.resolve()),'--config_path',str(config.resolve()),'--num_jobs','1','--no_use_mp',
            '--no_use_postgres','--no_textgrid_cleanup','--no_clean','--no_tokenization',
            '--temporary_directory',str((run/'work').resolve()),'--output_format','json','--verbose'],
            standalone_mode=False)
        if (file_hash(args.dictionary)!=args.dictionary_sha256 or file_hash(args.model)!=args.model_sha256):
            raise ValueError('Native acoustic model/dictionary changed during alignment')
        for job in jobs:
            if file_hash(corpus/'original'/(job['id']+'.wav'))!=job['wavSha256']:
                raise ValueError('Native corpus changed during alignment')
        provenance={'method':'native-MFA-3.4.2','dictionarySha256':args.dictionary_sha256,
            'modelSha256':args.model_sha256,'workerSha256':file_hash(Path(__file__)),
            'mapperSha256':file_hash(Path(__file__).with_name('acoustic_alignment.py')),
            'sourceMapperSha256':file_hash(Path(__file__).with_name('alignment.py')),
            'configurationSha256':file_hash(config),'rawFolder':str(raw.resolve())}
        results=convert_results(jobs,raw,args.output,provenance)
        write_json(args.output/'report.json',{'nativeExit':0,'seconds':time.monotonic()-started,'jobs':results})
        print(json.dumps({'nativeExit':0,'jobs':len(results),'seconds':time.monotonic()-started}),flush=True)
    finally: timer.cancel()
    return 0


if __name__=='__main__': raise SystemExit(main())
