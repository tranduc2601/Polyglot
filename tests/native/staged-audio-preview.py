"""Bind selected real curriculum sources to already prepared candidate WAVs."""
from pathlib import Path
import argparse
import hashlib
import importlib
import json
import sys

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
preparation=importlib.import_module('prepare-audio')
from audio.native_duration import verify_alignment


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--audio',type=Path,required=True)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--ids',nargs='+',default=['en-a1-01','zh-greetings'])
    parser.add_argument('--normalized-melo',action='store_true',help='Preview only the untrimmed normalized Melo candidate')
    args=parser.parse_args()
    inputs=json.loads((ROOT/'scripts/audio-input.json').read_text(encoding='utf8'))
    assets=[]
    for identifier in args.ids:
        entry=next(e for e in inputs if e['id']==identifier)
        for path in (args.audio/entry['language']).glob('*.json'):
            if len(path.stem)!=64:continue
            asset=json.loads(path.read_text(encoding='utf8'))
            if asset.get('text')!=entry['text'] or asset.get('language')!=entry['language']:continue
            evidence=json.loads(path.with_suffix('.timing.json').read_text(encoding='utf8'))
            if args.normalized_melo and entry['language']=='zh':
                if asset.get('voice')!='melo-zh' or evidence.get('amplitudeNormalization',{}).get('policy')!='utterance-peak-0.9-signal-floor-v1':
                    continue
            wav=path.with_suffix('.wav')
            if preparation.file_hash(wav)!=asset['sha256'] or not verify_alignment(entry,asset,evidence):
                raise ValueError(f'Invalid candidate evidence for {identifier}')
            assets.append({'file':str(wav.resolve()),'asset':{**asset,'id':identifier}})
            break
        else:raise ValueError(f'Candidate audio has not been prepared for {identifier}')
    preparation.write_json(args.output,assets)
    print(json.dumps({'samples':len(assets),'voices':[f['asset']['voice'] for f in assets]}))


if __name__=='__main__':main()
