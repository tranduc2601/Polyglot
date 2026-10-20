"""Stage a complete measured Qwen/Piper catalog without changing public audio."""
import argparse
import hashlib
import importlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
import uuid

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
base=importlib.import_module('prepare-audio')
from audio.acoustic_alignment import normalization_plan,build_fragment_acoustic_alignment
from audio.alignment import source_units,source_chunks
from audio import qwen_worker
from audio.quality import verify_edge_voice


def plan_entry(entry):
    parts=[]
    segments=base.aligned_segments(entry, max_units=40)
    reviews={
        'zh-4-16':('6f39fc8a7b6aff196557e047caf9006f5b8a37d08f9929c76709f50a9e51e30f',{
            '04bccf2d0a963e0c5a8a36dd0de7b17883167a9b9f39eca0522ce8ac5aa08ca0',
            '31b3e07bbb58ba80105bafb0f08cdfbebcadb9beea8480900786cae01feabba3'}),
        'zh-4-16-writing-extended-model':('87f75ca509befe63188d1a05b8deecd434f2328441c841ce47ae5d043fd9cc77',{
            'caa180ff2d297e87048e6443e2414f289864b82172b612be59eb681b68158e23',
            '8e9a0d83ae41256060e442add6caf8b8493d550daf083926e959d65d4c3bf433'}),
        'zh-4-16-speaking-model':('984f531690d1c3086eb9eda20f9961d67fa95ee1a46fdcba09e3bbae542e697a',{
            'f2ab81a2a823fdd4c494a6b955c9cdcf97b06c14f32c470a76bf041444e832c2'}),
    }
    review=reviews.get(entry['id'])
    if (review and entry['language']=='zh' and hashlib.sha256(entry['text'].encode()).hexdigest()==review[0]):
        rejected=review[1]
        if any(sum(hashlib.sha256(s['text'].encode()).hexdigest()==digest for s in segments)!=1 for digest in rejected):
            raise ValueError('Reviewed PDF boundary no longer matches its source plan')
        segments=[{**segment,'text':chunk} for segment in segments
                  for chunk in ([segment['text'][:1],*source_chunks(segment['text'][1:],20,protected_phrases=base.CONTEXT_PHRASES)]
                    if hashlib.sha256(segment['text'].encode()).hexdigest() in rejected else [segment['text']])]
    for segment in segments:
        kind='gap' if not source_units(segment['text']) else 'qwen' if segment['language']=='zh' else 'native'
        part={**segment,'kind':kind}
        if kind=='qwen': part['spokenText']=normalization_plan(segment['text'].strip())[0]
        parts.append(part)
    return parts


def dictionary_for(entry, config):
    mfa=config['mfa']
    if '诘' in entry['text']:
        if entry['id']!='zh-9-09-vocabulary-11' or entry['text']!='反诘':
            raise ValueError('Rare-character dictionary requires the authored 反诘 context')
        if not mfa.get('contextDictionary') or not mfa.get('contextDictionarySha256'):
            raise ValueError('Missing source-scoped 反诘 dictionary')
        return mfa['contextDictionary'],mfa['contextDictionarySha256']
    scopes=mfa.get('sourceDictionaries',{})
    if not isinstance(scopes,dict):raise ValueError('Invalid reviewed source dictionary map')
    if entry['id'] in scopes:
        review=scopes[entry['id']]
        if not isinstance(review,dict) or entry.get('language')!='zh':
            raise ValueError('Reviewed Mandarin dictionary requires a Mandarin source')
        path,digest=review.get('dictionary'),review.get('dictionarySha256')
        if (not isinstance(path,str) or not path.strip() or not isinstance(digest,str)
                or len(digest)!=64 or any(c not in '0123456789abcdef' for c in digest)):
            raise ValueError('Invalid reviewed source dictionary metadata')
        if review.get('textSha256')!=hashlib.sha256(entry['text'].encode('utf8')).hexdigest():
            raise ValueError('Scoped dictionary review does not match source text')
        return path,digest
    return mfa['dictionary'],mfa['dictionarySha256']


def publish_manifest(entries, assets, output):
    if (len(entries)!=len(assets) or any((a.get('id'),a.get('language'),a.get('text'))!=
        (e['id'],e['language'],e['text']) for e,a in zip(entries,assets))):
        raise ValueError('Candidate catalog must cover every exact input in order')
    for asset in assets:
        path=output/asset['language']/(asset['contentHash']+'.wav')
        details=path.with_suffix('.json')
        if (base.file_hash(path)!=asset['sha256'] or path.stat().st_size>20*1024*1024
                or base.file_hash(details)!=asset['alignmentSha256'] or details.stat().st_size>1024*1024):
            raise ValueError('Candidate asset identity or byte budget mismatch')
    manifest={'schemaVersion':1,'assets':assets}
    base.write_json(output/'manifest.json',manifest,compact=True)
    return manifest


def identity(config):
    return {'pipeline':'qwen-piper-native-mfa-chunks40-v2','speaker':config['qwen']['speaker'],
        'model':qwen_worker.MODEL,'revision':qwen_worker.REVISION,
        'inventorySha256':base.file_hash(ROOT/'scripts/audio/qwen-model-inventory.json'),
        'voiceWorkerSha256':base.file_hash(ROOT/'scripts/audio/qwen_worker.py'),
        'sourceMapperSha256':base.file_hash(ROOT/'scripts/audio/alignment.py'),
        'mapperSha256':base.file_hash(ROOT/'scripts/audio/acoustic_alignment.py'),
        'mfaWorkerSha256':base.file_hash(ROOT/'scripts/audio/mfa_worker.py'),
        'transportSha256':base.file_hash(ROOT/'scripts/prepare-audio.py'),
        'contextSha256':base.CONTEXT_SHA256,'mfaModelSha256':config['mfa']['modelSha256']}


def english_fingerprint(entry):
    voice=base.CONFIG['voices']['en'];model=base.CONFIG['englishModel']
    settings={**base.CONFIG['engine'],'model':model['name'],'modelArchiveSha256':model['sha256'],
        'voice':voice['name'],'sid':voice['sid'],'speed':voice['speed'],'pipelineVersion':4,
        'alignment':'native-duration-v1','onnxVersion':'1.20.1','onnxruntimeVersion':'1.24.4',
        'silenceScale':voice.get('silenceScale',.2)}
    return base.content_hash(entry,settings)


def verified_english(entry, config):
    from audio.native_duration import verify_alignment
    directory=Path(config['englishDirectory']);path=directory/(english_fingerprint(entry)+'.wav')
    try:
        asset=json.loads(path.with_suffix('.json').read_text(encoding='utf8'))
        inspected=base.inspect_wave(path)
        evidence=json.loads(path.with_suffix('.timing.json').read_text(encoding='utf8'))
        model=base.download_model(Path(config['modelCache']),True,'en')/base.CONFIG['englishModel']['file']
        if (asset['text']!=entry['text'] or asset['language']!='en'
                or asset['voice']!=base.CONFIG['voices']['en']['name']
                or any(asset.get(k)!=v for k,v in inspected.items())
                or evidence['modelSha256']!=base.file_hash(model) or not verify_alignment(entry,asset,evidence)):
            raise ValueError('Stale English waveform/source/timing')
        return path,asset
    except (OSError,KeyError,TypeError,ValueError) as error:
        raise ValueError('Missing or invalid verified English audio: '+entry['id']) from error


def cached_alignment(part, settings, metadata):
    try:
        saved=json.loads(metadata.read_text(encoding='utf8'))
        raw_path=metadata.with_suffix('.raw.json');raw=raw_path.read_bytes()
        if saved['settings']!=settings or hashlib.sha256(raw).hexdigest()!=saved['result']['rawSha256']:
            return None
        provenance=saved['result']['provenance']
        expected={'modelSha256':settings['mfaModelSha256'],'dictionarySha256':settings['dictionarySha256'],
                  'workerSha256':settings['mfaWorkerSha256'],'mapperSha256':settings['mapperSha256'],
                  'sourceMapperSha256':settings['sourceMapperSha256']}
        if not isinstance(provenance,dict) or any(provenance.get(k)!=v for k,v in expected.items()):
            return None
        result=build_fragment_acoustic_alignment(part['text'],part['wave']['sha256'],
                                                 part['wave']['durationSeconds'],json.loads(raw))
        verify_edge_voice(part['file'],result)
        return result if result==saved['result']['alignment'] else None
    except (OSError,ValueError,TypeError,KeyError): return None


def native_fragment(entry, config, cache, workers, verify_only):
    try: return verified_english(entry,config)
    except ValueError: pass
    class CachedOnly:
        def write_wave(self, entry, voice, path):
            raise ValueError('Missing or corrupt cached English fragment: '+entry['id'])
    try: return base.cached_native_chunk(CachedOnly(),entry,base.CONFIG['voices']['en'],cache)
    except ValueError:
        if verify_only: raise
    if 'en' not in workers:
        workers['en']=base.NativeTtsWorker(base.download_model(Path(config['modelCache']),True,'en'),2,'en',aligned=True)
    return base.cached_native_chunk(workers['en'],entry,base.CONFIG['voices']['en'],cache)


def qwen_wave(entry, config, workers, path, *, start_variant=0):
    def start_worker():
        q=config['qwen']
        return base.QwenTtsWorker(Path(q['model']),Path(q['python']),Path(q['quantLibraries']),q['speaker'])
    if 'zh' not in workers:workers['zh']=start_worker()
    worker=workers['zh']
    try:
        return worker.write_wave(entry,{},path,start_variant=start_variant)
    except ValueError as error:
        if (not str(error).startswith(f"Native audio worker exited while generating {entry['id']} (exit 124):")
                or worker.process.poll()!=124
                or start_variant+1>=len(qwen_worker.generation_candidates(entry))):
            raise
        worker.close()
        del workers['zh']
        print(json.dumps({'event':'native-deadline-retry','sourceId':entry['id'],
                          'exit':124,'nextCandidate':start_variant+1}),file=sys.stderr,flush=True)
        workers['zh']=start_worker()
        return workers['zh'].write_wave(entry,{},path,start_variant=start_variant+1)


def run_mfa(jobs, dictionary, digest, config, folder):
    mfa=config['mfa'];folder.mkdir(parents=True,exist_ok=True)
    base.write_json(folder/'jobs.json',jobs)
    command=[mfa['launcher'],'--no-rc','-r',mfa['mambaRoot'],'run','-p',mfa['environment'],
        'python','-X','utf8',str(ROOT/'scripts/audio/mfa_worker.py'),'--jobs',str(folder/'jobs.json'),
        '--dictionary',str(dictionary),'--dictionary-sha256',digest,'--model',mfa['model'],
        '--model-sha256',mfa['modelSha256'],'--output',str(folder),'--work',mfa['work'],'--deadline','180']
    env={**os.environ,'MFA_ROOT_DIR':mfa['root'],'CONDA_PKGS_DIRS':mfa['work']}
    with (folder/'native.log').open('w',encoding='utf8') as log:
        process=subprocess.Popen(command,cwd=ROOT,env=env,stdout=log,stderr=subprocess.STDOUT,
                                 creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        base.write_json(folder/'owner.json',{'pid':process.pid,'startedAt':time.time(),'command':command})
        try: code=process.wait(timeout=240)
        except subprocess.TimeoutExpired:
            if process.poll() is None:
                if os.name=='nt': subprocess.run(['taskkill','/PID',str(process.pid),'/T','/F'],capture_output=True)
                else: process.kill()
            process.wait();raise ValueError('Native acoustic batch exceeded its deadline')
    base.write_json(folder/'exit.json',{'nativeExit':code})
    if code: raise ValueError('Native acoustic alignment failed; inspect '+str(folder/'native.log'))
    report=json.loads((folder/'report.json').read_text(encoding='utf8'))
    if report['nativeExit']!=0 or len(report['jobs'])!=len(jobs):
        raise ValueError('Incomplete native acoustic batch')
    return report['jobs']


def align_pending(pending, config, output, workers, force=False):
    for digest, group in pending.items():
        remaining=group['parts']
        while len(remaining)>=64 or (force and remaining):
            keys=list(remaining)[:64]
            def job(key):
                part=remaining[key][0]
                return {'id':'c-'+key[:32],'text':part['text'],'file':part['file'],
                        'wavSha256':part['wave']['sha256']}
            batch=output/'.mfa'/digest[:12]/uuid.uuid4().hex[:12]
            results=run_mfa([job(key) for key in keys],group['dictionary'],digest,config,batch)
            for key,result in zip(keys,results):
                parts=remaining[key];part=parts[0]
                while True:
                    if result['id']!='c-'+key[:32]:raise ValueError('Native batch order mismatch')
                    raw=Path(result['provenance']['rawFolder'])/'original'/(result['id']+'.json')
                    if base.file_hash(raw)!=result['rawSha256']:raise ValueError('Native raw alignment changed')
                    try:
                        verify_edge_voice(part['file'],result['alignment'])
                        break
                    except ValueError as error:
                        entry={'id':part['sourceId'],'language':'zh','text':part['text']}
                        if 'Unmatched voiced audio' not in str(error):
                            raise
                        provenance=part['wave']['provenance']
                        spoken=normalization_plan(entry['text'].strip())[0]
                        candidates=qwen_worker.generation_candidates(entry)
                        variant=next((i for i,(seed,suffix) in enumerate(candidates)
                            if provenance['seed']==seed and provenance['spokenSha256']==
                            hashlib.sha256((spoken+suffix).encode()).hexdigest()),None)
                        if variant is None:raise ValueError('Unknown bounded speech candidate provenance') from error
                        if variant==len(candidates)-1:raise ValueError('All bounded speech candidates failed transcript coverage: '+entry['id']) from error
                        archive=output/'.rejected'/(key+'-'+part['wave']['sha256'])
                        archive.mkdir(parents=True,exist_ok=True)
                        shutil.copyfile(part['file'],archive/'original.wav')
                        base.write_json(archive/'wave.json',part['wave'])
                        shutil.copyfile(raw,archive/'alignment.raw.json')
                        wave=qwen_wave(entry,config,workers,Path(part['file']),start_variant=variant+1)
                        for alias in parts:alias['wave']=wave
                        base.write_json(Path(part['file']).with_suffix('.wave.json'),{'settings':part['settings'],'wave':wave})
                        result=run_mfa([job(key)],group['dictionary'],digest,config,
                                       batch/('retry-'+str(variant+1)))[0]
                for alias in parts:
                    shutil.copyfile(raw,alias['alignmentPath'].with_suffix('.raw.json'))
                    base.write_json(alias['alignmentPath'],{'settings':alias['settings'],'result':result})
                    alias['alignment']=cached_alignment(alias,alias['settings'],alias['alignmentPath'])
                    if not alias['alignment']:raise ValueError('Native acoustic cache failed verification')
                del remaining[key]


def prepare(entries, output, config, verify_only=False):
    entries=base.validate_entries(entries);output=Path(output).resolve()
    if output.is_relative_to(ROOT/'apps/web/public'):
        raise ValueError('Candidate preparation must stage outside public assets')
    output.mkdir(parents=True,exist_ok=True)
    if base.file_hash(Path(config['mfa']['model']))!=config['mfa']['modelSha256']:
        raise ValueError('Acoustic model hash mismatch')
    settings=identity(config);plans=[];dictionary_words={}
    for entry in entries:
        dictionary,digest=dictionary_for(entry,config)
        dictionary=Path(dictionary)
        if base.file_hash(dictionary)!=digest: raise ValueError('Acoustic dictionary hash mismatch')
        if digest not in dictionary_words:
            dictionary_words[digest]={line.split()[0] for line in dictionary.read_text(encoding='utf8').splitlines() if line.strip()}
        parts=plan_entry(entry)
        for part in parts:
            if part['kind']=='qwen':
                labels=normalization_plan(part['text'].strip())[1]
                if any(label not in dictionary_words[digest] for group in labels for label in group['labels']):
                    raise ValueError('Missing acoustic character coverage for '+entry['id'])
        plans.append((entry,parts,dictionary,digest))
    workers={};pending={};assets=[]
    try:
        with base.preparation_lock(Path(config['modelCache']),output):
            for entry,parts,dictionary,digest in plans:
                for index,part in enumerate(parts):
                    if part['kind']=='gap':continue
                    fragment={'id':entry['id']+'-part-'+str(index),'language':part['language'],'text':part['text']}
                    if part['kind']=='native':
                        file,asset=native_fragment(fragment,config,output/'.chunks/en',workers,verify_only)
                        part.update(file=str(file),wave=asset,alignment=asset['alignment'])
                        continue
                    chunk_settings={**settings,'dictionarySha256':digest}
                    key=base.content_hash(fragment,chunk_settings)
                    folder=output/'.chunks/zh';folder.mkdir(parents=True,exist_ok=True)
                    file=folder/(key+'.wav');metadata=folder/(key+'.wave.json')
                    checker=object.__new__(base.QwenTtsWorker);checker.speaker=config['qwen']['speaker']
                    asset=None
                    try:
                        saved=json.loads(metadata.read_text(encoding='utf8'))
                        checker.verify_response(fragment,{'ok':True,'provenance':saved['wave']['provenance']},file)
                        if saved['settings']==chunk_settings and all(saved['wave'].get(k)==v for k,v in base.inspect_wave(file).items()):
                            asset=saved['wave']
                    except (OSError,ValueError,KeyError,TypeError):pass
                    if asset is None:
                        if verify_only:raise ValueError('Missing or corrupt Qwen chunk: '+fragment['id'])
                        asset=qwen_wave(fragment,config,workers,file)
                        base.write_json(metadata,{'settings':chunk_settings,'wave':asset})
                    alignment_path=folder/(key+'.alignment.json')
                    part.update(file=str(file),wave=asset,chunkKey=key,settings=chunk_settings,alignmentPath=alignment_path,sourceId=fragment['id'])
                    alignment=cached_alignment(part,chunk_settings,alignment_path)
                    if alignment:part['alignment']=alignment
                    elif verify_only:raise ValueError('Missing or corrupt native acoustic timing: '+fragment['id'])
                    else:
                        pending.setdefault(digest,{'dictionary':dictionary,'parts':{}})['parts'].setdefault(key,[]).append(part)
                        align_pending(pending,config,output,workers)
                base.write_json(output/'progress.json',{'preparedSourceId':entry['id'],'totalEntries':len(entries),
                    'pendingAcousticChunks':sum(len(group['parts']) for group in pending.values()),'manifestPublished':False})
            align_pending(pending,config,output,workers,force=True)
            for worker in workers.values():worker.close()
            workers.clear()
            for entry,parts,dictionary,digest in plans:
                if entry['language']=='en':
                    file=Path(parts[0]['file']);native=parts[0]['wave']
                    if 'contentHash' not in native:
                        native={**entry,**native,'contentHash':english_fingerprint(entry),
                            'source':'local-tts','voice':base.CONFIG['voices']['en']['name'],'locale':'en-US',
                            'synthetic':True,'reviewStatus':'pending','src':'/audio/en/'+english_fingerprint(entry)+'.wav'}
                    fingerprint=native['contentHash'];asset={**native,'id':entry['id']}
                    folder=output/'en';folder.mkdir(exist_ok=True);path=folder/(fingerprint+'.wav')
                    if not verify_only:
                        staging=path.with_name(path.name+'.tmp');shutil.copyfile(file,staging)
                        if base.file_hash(staging)!=native['sha256']:raise ValueError('Copied English PCM differs')
                        os.replace(staging,path)
                        shutil.copyfile(file.with_suffix('.timing.json'),path.with_suffix('.timing.json'))
                        base.write_json(path.with_suffix('.json'),{k:v for k,v in asset.items() if k!='id'})
                    elif (base.file_hash(path)!=native['sha256'] or
                          json.loads(path.with_suffix('.json').read_text(encoding='utf8'))!={k:v for k,v in asset.items() if k!='id'}):
                        raise ValueError('Changed staged English PCM or timing metadata')
                else:
                    proof=[{'text':p['text'],'waveSha256':p['wave']['sha256'],'alignment':p['alignment']} if p['kind']!='gap' else {'text':p['text']} for p in parts]
                    fingerprint=base.content_hash(entry,{**settings,'dictionarySha256':digest,'measuredParts':proof})
                    folder=output/'zh';folder.mkdir(exist_ok=True);path=folder/(fingerprint+'.wav')
                    if verify_only:
                        asset={'id':entry['id'],**json.loads(path.with_suffix('.json').read_text(encoding='utf8'))}
                        scratch=output/'.verification';scratch.mkdir(exist_ok=True)
                        measured=scratch/(fingerprint+'.wav')
                        try:
                            composed=base.compose_measured_wave(entry,parts,measured,24000)
                            if (any(asset.get(k)!=v for k,v in {**entry,**composed['wave'],'contentHash':fingerprint}.items())
                                    or asset['alignment']!=composed['alignment']
                                    or asset['provenance']['segments']!=composed['segments']
                                    or base.file_hash(path)!=asset['sha256']):
                                raise ValueError('Candidate source/PCM/timings differ from actual measured chunks')
                        finally: measured.unlink(missing_ok=True)
                    else:
                        composed=base.compose_measured_wave(entry,parts,path,24000)
                        asset={**entry,**composed['wave'],'contentHash':fingerprint,'src':'/audio/zh/'+fingerprint+'.wav',
                            'source':'local-tts','voice':'qwen-'+config['qwen']['speaker'],'locale':'zh-CN',
                            'synthetic':True,'reviewStatus':'pending','alignment':composed['alignment'],
                            'provenance':{'pipeline':settings,'dictionarySha256':digest,'segments':composed['segments']}}
                        base.write_json(path.with_suffix('.json'),{k:v for k,v in asset.items() if k!='id'})
                if path.stat().st_size>20*1024*1024 or path.with_suffix('.json').stat().st_size>1024*1024:
                    raise ValueError('Candidate exceeds the playback byte budget: '+entry['id'])
                asset={**asset,'src':'/audio/'+entry['language']+'/'+fingerprint+'.wav'}
                summary={k:v for k,v in asset.items() if k!='alignment'}
                summary.update(alignmentSrc=summary['src'].removesuffix('.wav')+'.json',alignmentSha256=base.file_hash(path.with_suffix('.json')))
                assets.append(summary)
                parts.clear()
            if verify_only:
                expected={'schemaVersion':1,'assets':assets}
                if json.loads((output/'manifest.json').read_text(encoding='utf8'))!=expected:
                    raise ValueError('Candidate manifest differs from the verified complete source')
                return expected
            return publish_manifest(entries,assets,output)
    finally:
        for worker in workers.values():worker.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config',type=Path,required=True)
    parser.add_argument('--input',type=Path,default=ROOT/'scripts/audio-input.json')
    parser.add_argument('--output',type=Path,default=ROOT/'.data/qwen-catalog')
    parser.add_argument('--verify-only',action='store_true')
    args=parser.parse_args();config=json.loads(args.config.read_text(encoding='utf8'))
    start=time.monotonic()
    result=prepare(json.loads(args.input.read_text(encoding='utf-8-sig')),args.output,config,args.verify_only)
    print(json.dumps({'entries':len(result['assets']),'seconds':time.monotonic()-start,'verifiedOnly':args.verify_only}))


if __name__=='__main__':main()
