"""Verify a complete staged catalog, then atomically switch local asset references."""
import argparse
import hashlib
import importlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import sys
import uuid

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
base=importlib.import_module('prepare-audio')
from audio.alignment import source_units,utf16_offset


def staged_files(entries, stage):
    try:
        raw=(stage/'manifest.json').read_bytes();manifest=json.loads(raw)
        assets=manifest['assets']
        if manifest['schemaVersion']!=1 or not isinstance(assets,list) or len(assets)!=len(entries):
            raise ValueError('Candidate must cover the complete expected catalog')
        files={}
        for entry,asset in zip(entries,assets):
            if any(asset.get(key)!=entry[key] for key in ('id','language','text')):
                raise ValueError('Candidate source/order differs from current input')
            language=entry['language'];fingerprint=asset['contentHash']
            if (not isinstance(fingerprint,str) or not re.fullmatch('[a-f0-9]{64}',fingerprint)
                    or asset['src']!=f'/audio/{language}/{fingerprint}.wav'
                    or asset['alignmentSrc']!=f'/audio/{language}/{fingerprint}.json'):
                raise ValueError('Invalid content-addressed candidate path')
            relative=Path(language)/(fingerprint+'.wav');wave_file=stage/relative;metadata=wave_file.with_suffix('.json')
            if any(not path.resolve().is_relative_to(stage.resolve()) for path in (wave_file,metadata)):
                raise ValueError('Candidate path escapes the staging directory')
            inspected=base.inspect_wave(wave_file)
            if (any(asset.get(key)!=value for key,value in inspected.items())
                    or wave_file.stat().st_size>20*1024*1024 or metadata.stat().st_size>1024*1024
                    or base.file_hash(metadata)!=asset['alignmentSha256']):
                raise ValueError('Candidate PCM/metadata identity or budget mismatch')
            details=json.loads(metadata.read_text(encoding='utf8'));alignment=details['alignment']
            if (any(details.get(key)!=asset[key] for key in ('language','text','sha256','contentHash','durationSeconds','sampleRate','channels','voice','source','synthetic'))
                    or asset['source']!='local-tts' or asset['synthetic'] is not True
                    or alignment['schemaVersion']!=1
                    or alignment['method'] not in ('native-duration-v1','acoustic-forced-v1','measured-composite-v1')
                    or alignment['textSha256']!=hashlib.sha256(entry['text'].encode()).hexdigest()
                    or alignment['wavSha256']!=asset['sha256']):
                raise ValueError('Candidate alignment source/WAV identity mismatch')
            tokens=alignment['tokens'];units=source_units(entry['text'])
            if [(t['startOffset'],t['endOffset']) for t in tokens]!=[
                    (utf16_offset(entry['text'],u.start),utf16_offset(entry['text'],u.end)) for u in units]:
                raise ValueError('Incomplete or split source units in candidate timing')
            previous=0
            for token in tokens:
                start,end=token['startSeconds'],token['endSeconds']
                if (any(isinstance(token[key],bool) or not isinstance(token[key],int) for key in ('startOffset','endOffset'))
                        or any(isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) for value in (start,end))
                        or not previous<=start<end<=asset['durationSeconds']+.001):
                    raise ValueError('Invalid candidate timing order/duration')
                previous=end
            for path,digest in ((relative,asset['sha256']),(relative.with_suffix('.json'),asset['alignmentSha256'])):
                if path in files and files[path]!=digest:raise ValueError('Conflicting content-addressed files')
                files[path]=digest
        return raw,files,len(assets)
    except (OSError,KeyError,TypeError,IndexError) as error:
        raise ValueError('Missing or malformed staged catalog') from error


def publish_catalog(entries, stage, public, backups):
    entries=base.validate_entries(entries);stage=Path(stage).resolve();public=Path(public).resolve();backups=Path(backups).resolve()
    if stage.is_relative_to(public) or public.is_relative_to(stage):
        raise ValueError('Staged and published catalogs must use separate directories')
    raw,files,count=staged_files(entries,stage)
    public.mkdir(parents=True,exist_ok=True)
    old_path=public/'manifest.json';old=old_path.read_bytes() if old_path.exists() else None
    for relative,digest in files.items():
        source=stage/relative;target=public/relative
        if not target.resolve().is_relative_to(public):raise ValueError('Publication path escapes its directory')
        if target.exists():
            if base.file_hash(target)!=digest:raise ValueError('Existing content-addressed asset differs; preserving old data')
            continue
        target.parent.mkdir(parents=True,exist_ok=True)
        temporary=target.with_name(target.name+'.publish-'+uuid.uuid4().hex)
        try:
            shutil.copyfile(source,temporary)
            if base.file_hash(temporary)!=digest:raise ValueError('Candidate changed during asset copy')
            os.replace(temporary,target)
        finally:temporary.unlink(missing_ok=True)
    if (stage/'manifest.json').read_bytes()!=raw:
        raise ValueError('Staged manifest changed during publication')
    if (old_path.read_bytes() if old_path.exists() else None)!=old:
        raise ValueError('Published manifest changed concurrently')
    if old is not None:
        backups.mkdir(parents=True,exist_ok=True)
        backup=backups/(hashlib.sha256(old).hexdigest()+'.json')
        if backup.exists() and backup.read_bytes()!=old:raise ValueError('Existing manifest backup differs')
        if not backup.exists():backup.write_bytes(old)
    temporary=public/('manifest.json.publish-'+uuid.uuid4().hex)
    try:
        temporary.write_bytes(raw)
        os.replace(temporary,old_path)
    finally:temporary.unlink(missing_ok=True)
    return {'assets':count,'files':len(files),'manifestSha256':hashlib.sha256(raw).hexdigest(),
            'previousManifestSha256':hashlib.sha256(old).hexdigest() if old else None}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config',type=Path,required=True)
    parser.add_argument('--stage',type=Path,required=True)
    parser.add_argument('--public',type=Path,default=ROOT/'apps/web/public/audio')
    parser.add_argument('--backups',type=Path,default=ROOT/'backups/audio-manifests')
    args=parser.parse_args();config=json.loads(args.config.read_text(encoding='utf8'))
    entries=base.validate_entries(json.loads((ROOT/'scripts/audio-input.json').read_text(encoding='utf-8-sig')))
    catalog=importlib.import_module('prepare-qwen-audio')
    with base.preparation_lock(Path(config['modelCache']),args.public.resolve()):
        catalog.prepare(entries,args.stage,config,verify_only=True)
        print(json.dumps(publish_catalog(entries,args.stage,args.public,args.backups)))


if __name__=='__main__':main()
