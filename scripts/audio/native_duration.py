"""Generate PCM and exact timing evidence in the same native model pass."""
from pathlib import Path
import hashlib
import json
import os
import wave

import numpy as np
import onnx
import onnxruntime as ort
import sherpa_onnx
from onnx import helper, TensorProto

from .alignment import source_units, speech_phones, melo_speech_phones, phone_boundaries, utf16_offset
from .timing import compress_silence, normalize_pcm, SampleTimeline


def digest(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()


def aligned_tokens(evidence):
    prefixes, timelines, offsets, offset = [], [], [], 0
    for batch in evidence['batches']:
        durations=np.asarray(batch['durations'],dtype=np.int64)
        if (not durations.size or durations.ndim!=1 or np.any(durations<0)
                or durations.size!=len(batch['ids']) or batch['hop'] not in (256,512,600)):
            raise ValueError('Invalid native durations')
        prefix=np.concatenate([[0],np.cumsum(durations)])*batch['hop']
        if int(prefix[-1])!=batch['rawFrames']: raise ValueError('Duration/frame mismatch')
        cuts=tuple(tuple(cut) for cut in batch['cuts']);removed=[0];end=0
        for start,right in cuts:
            if not (end<=start<right<=batch['rawFrames']):raise ValueError('Invalid PCM edits')
            removed.append(removed[-1]+right-start);end=right
        timeline=SampleTimeline(batch['rawFrames'],cuts,tuple(right for _,right in cuts),tuple(removed))
        if timeline.map(batch['rawFrames'])!=batch['frames']:raise ValueError('PCM/timing mismatch')
        prefixes.append(prefix);timelines.append(timeline);offsets.append(offset);offset+=batch['frames']
    rate=evidence['sampleRate'];projected={};output_offset=0;next_batch=0
    for segment in evidence['segments']:
        first,end=segment['firstBatch'],segment['endBatch'];source_rate=segment['sampleRate']
        if not(first==next_batch and first<end<=len(prefixes) and source_rate in (22050,24000,44100)):
            raise ValueError('Invalid native segment')
        frames=sum(evidence['batches'][i]['frames'] for i in range(first,end))
        if frames!=segment['frames'] or round(frames*rate/source_rate)!=segment['outputFrames']:
            raise ValueError('Resampled PCM/segment mismatch')
        source_offset=0
        for index in range(first,end):
            projected[index]=(output_offset,source_offset,source_rate)
            source_offset+=evidence['batches'][index]['frames']
        output_offset+=segment['outputFrames'];next_batch=end
    if rate not in (22050,24000,44100) or output_offset!=evidence['frames'] or next_batch!=len(prefixes):
        raise ValueError('Invalid aligned PCM rate/length')
    tokens=[]
    for start,end,first,left,last,right in evidence['units']:
        if not (0<=first<=last<len(prefixes) and 0<=left<len(prefixes[first]) and 0<=right<len(prefixes[last])):
            raise ValueError('Invalid native unit edge')
        def project(batch,position):
            output_offset,source_offset,source_rate=projected[batch]
            return output_offset+round((source_offset+timelines[batch].map(int(prefixes[batch][position])))*rate/source_rate)
        start_frame=project(first,left);end_frame=project(last,right)
        if end_frame<=start_frame:raise ValueError('A spoken source unit has no duration')
        tokens.append({'startOffset':start,'endOffset':end,'startSeconds':round(start_frame/rate,6),
                       'endSeconds':round(end_frame/rate,6)})
    return tokens


def verify_alignment(entry,asset,evidence):
    try:
        alignment=asset['alignment'];text=entry['text'];last_offset=0;last_time=0
        if (alignment['schemaVersion']!=1 or alignment['method']!='native-duration-v1'
                or alignment['textSha256']!=hashlib.sha256(text.encode()).hexdigest()
                or alignment['wavSha256']!=asset['sha256'] or evidence['wavSha256']!=asset['sha256']
                or evidence['textSha256']!=alignment['textSha256'] or alignment['evidenceSha256']!=digest(evidence)
                or asset['sampleRate']!=evidence['sampleRate']
                or abs(asset['durationSeconds']-evidence['frames']/evidence['sampleRate'])>.0001
                or alignment['tokens']!=aligned_tokens(evidence)):
            return False
        source=text.encode('utf-16-le')
        for token in alignment['tokens']:
            start,end=token['startOffset'],token['endOffset']
            if not (isinstance(start,int) and isinstance(end,int) and last_offset<=start<end<=len(source)//2
                    and 0<=last_time<=token['startSeconds']<token['endSeconds']<=asset['durationSeconds']+.0001):return False
            if any(c.isalnum() for c in source[last_offset*2:start*2].decode('utf-16-le')):return False
            if not any(c.isalnum() for c in source[start*2:end*2].decode('utf-16-le')):return False
            last_offset,last_time=end,token['endSeconds']
        return bool(alignment['tokens']) and not any(c.isalnum() for c in source[last_offset*2:].decode('utf-16-le'))
    except (KeyError,ValueError,TypeError,IndexError,UnicodeError,OverflowError):
        return False


class AlignedTts:
    def __init__(self,preparation,directory,language,threads,workspace,model_kind=None):
        if (sherpa_onnx.__version__,ort.__version__,onnx.__version__)!=('1.13.8','1.24.4','1.20.1'):
            raise ValueError('Aligned generation requires the pinned native model/runtime versions')
        self.preparation,self.language,self.cache=preparation,language,{}
        self.kind=model_kind or ('piper' if language=='en' else preparation.CONFIG['model'].get('kind','kokoro'))
        workspace.mkdir(parents=True,exist_ok=True)
        original=directory/('model.onnx' if self.kind=='melo' else 'model.int8.onnx' if language=='zh' else preparation.CONFIG['englishModel']['file'])
        graph=onnx.load(str(original));self.model_hash=preparation.file_hash(original)
        header=helper.make_graph([helper.make_node('Cast',[graph.graph.input[0].name],['echo'],to=TensorProto.FLOAT)],
                                 'native-frontend-ids',list(graph.graph.input),
                                 [helper.make_tensor_value_info('echo',TensorProto.FLOAT,[1,None])])
        echo=helper.make_model(header,opset_imports=list(graph.opset_import));echo.ir_version=graph.ir_version
        echo.metadata_props.extend(graph.metadata_props);onnx.checker.check_model(echo)
        if self.kind=='melo':
            del echo.graph.node[:]
            echo.graph.node.extend([
                helper.make_node('Cast',['x'],['ids'],to=TensorProto.FLOAT),
                helper.make_node('Cast',['tones'],['tone_f'],to=TensorProto.FLOAT),
                helper.make_node('Constant',[],['base'],value=helper.make_tensor('base',TensorProto.FLOAT,[1],[1024])),
                helper.make_node('Mul',['tone_f','base'],['high']),helper.make_node('Add',['ids','high'],['echo'])])
            onnx.checker.check_model(echo)
        echo_path=workspace/'frontend.onnx';onnx.save(echo,str(echo_path))
        self.frontend=preparation.create_tts(directory,1,language,model_path=echo_path,silence_scale=1,model_kind=self.kind)
        self.symbols={int(line.rsplit(' ',1)[1]):line.rsplit(' ',1)[0]
                      for line in (directory/'tokens.txt').read_text(encoding='utf8').splitlines()}
        if self.kind=='kokoro':
            self.symbols[0]='<pad>'
            self.styles=np.fromfile(directory/'voices.bin',dtype=np.float32).reshape(103,510,256)
            model_path=original
        else:
            if not any('/Ceil_output_0' in node.output for node in graph.graph.node):
                raise ValueError('Pinned Piper duration tensor is absent')
            graph.graph.output.append(helper.make_tensor_value_info('/Ceil_output_0',TensorProto.FLOAT,[1,1,None]))
            onnx.checker.check_model(graph);model_path=workspace/(self.kind+'-durations.onnx');onnx.save(graph,str(model_path))
        options=ort.SessionOptions();options.intra_op_num_threads=threads;options.inter_op_num_threads=1
        self.session=ort.InferenceSession(str(model_path),sess_options=options,providers=['CPUExecutionProvider'])
        if self.kind=='melo':
            metadata=self.session.get_modelmeta().custom_metadata_map
            if (metadata.get('model_type'),metadata.get('n_speakers'),metadata.get('sample_rate'))!=('melo-vits','1','44100'):
                raise ValueError('Unexpected Melo native model metadata')
            self.native_sid=int(metadata['speaker_id'])

    def native_ids(self,text):
        batches=[]
        def callback(samples,progress):
            batches.append(np.asarray(samples,dtype=np.int64).reshape(1,-1));return 1
        self.frontend.generate(text,sid=3 if self.kind=='kokoro' else 0,speed=.9,callback=callback)
        if not batches:raise ValueError('Native frontend returned no phonemes')
        return batches

    def phones(self,text):
        if text not in self.cache:
            spoken=self.preparation.spoken_text({'language':self.language,'text':text},self.kind)
            batches=self.native_ids(spoken)
            self.cache[text]=(melo_speech_phones(batches,self.symbols) if self.kind=='melo'
                              else speech_phones(batches,self.symbols,self.language))
        return self.cache[text]

    def plan(self,entry):
        text=entry['text'];units=source_units(text)
        batches=self.native_ids(self.preparation.spoken_text(entry,self.kind))
        actual=melo_speech_phones(batches,self.symbols) if self.kind=='melo' else speech_phones(batches,self.symbols,self.language)
        expected=[self.phones(u.text) if not(self.language=='en' and u.text=='a' and len(units)>1)
                  else self.phones('a word')[:1] for u in units]
        separators={(bi,ti) for bi,batch in enumerate(batches) for ti,value in enumerate(batch[0])
                    if self.symbols[int(value)%1024 if self.kind=='melo' else int(value)]==' '}
        linking={i for i,u in enumerate(units[:-1]) if self.language=='en' and u.text.lower().endswith(('r','re'))
                 and any(ph=='ɹ' for ph,_,_ in self.phones(u.text+' '+units[i+1].text))}
        boundaries=phone_boundaries(self.language,units,expected,actual,separators,linking)
        source_spans=[]
        for unit,boundary in zip(units,boundaries):
            first,left,last,right=boundary if len(boundary)==4 else (boundary[0],boundary[1],boundary[0],boundary[2])
            source_spans.append([utf16_offset(text,unit.start),utf16_offset(text,unit.end),first,left,last,right])
        if self.kind=='melo':
            token_ids={symbol:identifier for identifier,symbol in self.symbols.items()}
            for phrase in self.preparation.CONTEXT_PHRASES:
                position=0
                while (position:=text.find(phrase,position))!=-1:
                    target=utf16_offset(text,position+phrase.index('重'))
                    span=next((span for span in source_spans if span[0]==target),None)
                    if span is None or span[2]!=span[4]:raise ValueError('Ambiguous native rereading context')
                    bi,left,last,right=span[2:]
                    indices=[i for i in range(left,right) if int(batches[bi][0,i])%1024]
                    if [self.symbols[int(batches[bi][0,i])%1024] for i in indices] not in (['zh','ong'],['ch','ong']):
                        raise ValueError('Unexpected native rereading phonemes')
                    for i,symbol in zip(indices,['ch','ong']):batches[bi][0,i]=2048+token_ids[symbol]
                    position+=len(phrase)
        return batches,source_spans

    def write_wave(self,entry,voice,path):
        if self.kind=='melo' and voice.get('silenceScale',1)!=1:
            raise ValueError('Melo quiet speech requires silenceScale=1')
        if self.kind=='melo':
            noise_scale=voice.get('noiseScale',0)
            if isinstance(noise_scale,bool) or not isinstance(noise_scale,(int,float)) or not 0<=noise_scale<=1:
                raise ValueError('Melo noiseScale must be a finite number between 0 and 1')
        batches,units=self.plan(entry);samples=[];traces=[]
        for batch in batches:
            if self.kind=='melo':
                ids,tones=batch%1024,batch//1024
                audio,durations=self.session.run(None,{'x':ids,'x_lengths':np.array([ids.shape[1]],dtype=np.int64),
                    'tones':tones,'sid':np.array([self.native_sid],dtype=np.int64),
                    'noise_scale':np.array([noise_scale],dtype=np.float32),'length_scale':np.array([1/voice['speed']],dtype=np.float32),
                    'noise_scale_w':np.array([.8],dtype=np.float32)})
                rate,hop=44100,512
            elif self.language=='zh':
                if not 0<=voice['sid']<103 or not 2<=batch.shape[1]<=511:raise ValueError('Invalid Kokoro speaker/token budget')
                audio,durations=self.session.run(None,{'tokens':batch,'style':self.styles[voice['sid'],batch.shape[1]-2].reshape(1,256),
                    'speed':np.array([voice['speed']],dtype=np.float32)})
                rate,hop=24000,600
            else:
                audio,durations=self.session.run(None,{'input':batch,'input_lengths':np.array([batch.shape[1]],dtype=np.int64),
                    'scales':np.array([.667,1/voice['speed'],.8],dtype=np.float32)})
                rate,hop=22050,256
            audio=audio.reshape(-1);durations=durations.reshape(-1)
            if (not np.all(np.isfinite(audio)) or not np.all(np.isfinite(durations)) or np.any(durations<0)
                    or np.any(durations!=np.floor(durations)) or len(durations)!=batch.shape[1]
                    or int(np.sum(durations,dtype=np.float64))*hop!=len(audio) or rate!=voice['sampleRate']):
                raise ValueError('Native durations do not describe this waveform')
            output,timeline=compress_silence(audio,rate,voice.get('silenceScale',1 if self.kind=='melo' else .2))
            samples.append(output)
            traces.append({'ids':batch.reshape(-1).tolist(),'durations':durations.astype(np.int64).tolist(),
                           'hop':hop,'rawFrames':len(audio),'frames':len(output),'cuts':timeline.cuts})
            if self.kind=='melo':
                traces[-1].update(ids=ids.reshape(-1).tolist(),tones=tones.reshape(-1).tolist(),nativeSid=self.native_sid,
                                  noiseScale=noise_scale,noiseScaleW=.8)
        pcm=np.concatenate(samples);temporary=path.with_name(path.name+'.aligned-tmp')
        evidence={'schemaVersion':1,'modelSha256':self.model_hash,'textSha256':hashlib.sha256(entry['text'].encode()).hexdigest(),
                  'sampleRate':rate,'frames':len(pcm),'batches':traces,'units':units,
                  'segments':[{'firstBatch':0,'endBatch':len(traces),'sampleRate':rate,'frames':len(pcm),'outputFrames':len(pcm)}]}
        if self.kind=='melo':
            pcm,gain=normalize_pcm(pcm)
            evidence['amplitudeNormalization']={'policy':'utterance-peak-0.9-signal-floor-v1','gain':gain}
        try:
            with wave.open(str(temporary),'wb') as wav:
                wav.setparams((1,2,rate,0,'NONE','not compressed'))
                wav.writeframes((np.clip(pcm,-1,1)*32767).astype('<i2').tobytes())
            inspected=self.preparation.inspect_wave(temporary);evidence['wavSha256']=inspected['sha256']
            alignment={'schemaVersion':1,'method':'native-duration-v1','textSha256':evidence['textSha256'],
                       'wavSha256':evidence['wavSha256'],'evidenceSha256':digest(evidence),'tokens':aligned_tokens(evidence)}
            result={**inspected,'alignment':alignment}
            if not verify_alignment(entry,result,evidence):raise ValueError('Generated alignment failed verification')
            self.preparation.write_json(path.with_suffix('.timing.json'),evidence)
            os.replace(temporary,path)
            return result
        finally:
            temporary.unlink(missing_ok=True)

    def close(self):
        self.cache.clear()
