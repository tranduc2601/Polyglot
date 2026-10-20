import importlib.util
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
import wave
import weakref
from array import array
from unittest.mock import patch

SCRIPT=Path(__file__).parents[1]/'prepare-qwen-audio.py'

class QwenCatalogTests(unittest.TestCase):
    def test_native_deadline_exit_replaces_only_the_dead_worker_and_advances_the_bounded_candidate(self):
        module=self.module();events=[]
        entry={'id':'source-part-0','language':'zh','text':'在公园门口见。'}
        class Process:
            def poll(self):return 124
        class Dead:
            process=Process()
            def write_wave(self,entry,voice,path,*,start_variant):
                events.append(('dead',start_variant))
                raise ValueError(f"Native audio worker exited while generating {entry['id']} (exit 124): deadline")
            def close(self):events.append(('close',124))
        class Replacement:
            def __init__(self,*args):events.append(('replacement',None))
            def write_wave(self,entry,voice,path,*,start_variant):
                events.append(('fresh',start_variant))
                return {'provenance':{'seed':42},'verified-by-provider':True}
        workers={'zh':Dead(),'en':object()};english=workers['en']
        config={'qwen':{'model':'model','python':'python','quantLibraries':'quant','speaker':'serena'}}
        with patch.object(module.base,'QwenTtsWorker',Replacement):
            result=module.qwen_wave(entry,config,workers,Path('output.wav'))
        self.assertEqual(result['provenance']['seed'],42)
        self.assertIs(workers['en'],english)
        self.assertEqual(events,[('dead',0),('close',124),('replacement',None),('fresh',1)])

    def test_native_recovery_never_retries_signal_errors_live_workers_or_exhausted_candidates(self):
        module=self.module()
        entry={'id':'source-part-0','language':'zh','text':'在公园门口见。'}
        error=f"Native audio worker exited while generating {entry['id']} (exit 124): deadline"
        for message,code,start in [('Invalid native signal',124,0),(error,None,0),(error,124,1)]:
            with self.subTest(message=message,code=code,start=start):
                class Process:
                    def poll(self):return code
                class Worker:
                    process=Process()
                    def write_wave(self,*args,**kwargs):raise ValueError(message)
                    def close(self):raise AssertionError('Do not close a worker without the matching terminal recovery condition')
                workers={'zh':Worker()}
                with patch.object(module.base,'QwenTtsWorker',side_effect=AssertionError('No retry permitted')):
                    with self.assertRaisesRegex(ValueError,'signal|deadline'):
                        module.qwen_wave(entry,{},workers,Path('output.wav'),start_variant=start)

    def test_replacement_failure_is_terminal_instead_of_restarting_indefinitely(self):
        module=self.module();closed=[]
        entry={'id':'source-part-0','language':'zh','text':'在公园门口见。'}
        class Process:
            def poll(self):return 124
        class Dead:
            process=Process()
            def write_wave(self,entry,*args,**kwargs):
                raise ValueError(f"Native audio worker exited while generating {entry['id']} (exit 124): deadline")
            def close(self):closed.append(self)
        original=Dead();replacement=Dead();workers={'zh':original}
        config={'qwen':{'model':'model','python':'python','quantLibraries':'quant','speaker':'serena'}}
        with patch.object(module.base,'QwenTtsWorker',return_value=replacement) as start:
            with self.assertRaisesRegex(ValueError,'exit 124'):
                module.qwen_wave(entry,config,workers,Path('output.wav'))
        self.assertEqual(start.call_count,1)
        self.assertEqual(closed,[original])
        self.assertIs(workers['zh'],replacement)

    def test_completed_source_metadata_is_released_before_final_publication(self):
        module=self.module();base=module.base
        class Wave(dict):pass
        references=[]
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary);output=root/'catalog';model=root/'model';dictionary=root/'dictionary'
            model.write_bytes(b'fixture acoustic model');dictionary.write_text('中 zh ong\n',encoding='utf8')
            config={'modelCache':str(root/'cache'),'qwen':{'speaker':'serena'},
                    'mfa':{'model':str(model),'modelSha256':base.file_hash(model),
                           'dictionary':str(dictionary),'dictionarySha256':base.file_hash(dictionary)}}
            entries=[{'id':word,'language':'en','text':word} for word in ['provided','again']]
            def native(entry,*args):
                file=root/(entry['id']+'.wav')
                with wave.open(str(file),'wb') as wav:
                    wav.setparams((1,2,22050,0,'NONE','not compressed'))
                    wav.writeframes(array('h',[1000]*512).tobytes())
                asset=Wave({**base.inspect_wave(file),'language':'en','text':entry['text'],
                            'alignment':{'schemaVersion':1,'method':'native-duration-v1','tokens':[]}})
                references.append(weakref.ref(asset))
                file.with_suffix('.timing.json').write_text('{}',encoding='utf8')
                return file,asset
            publish=module.publish_manifest
            def finish(*args):
                self.assertIsNone(references[0](),
                    'Completed sources retain native timing payloads while later sources are composed')
                return publish(*args)
            with patch.object(module,'native_fragment',side_effect=native), \
                 patch.object(module,'publish_manifest',side_effect=finish):
                result=module.prepare(entries,output,config)
            self.assertEqual([a['id'] for a in result['assets']],['provided','again'])
            self.assertEqual(json.loads((output/'manifest.json').read_text()),result)

    def test_transcript_failure_retries_once_validates_new_pcm_and_updates_all_aliases(self):
        self.assert_quality_retry('中文',41,'中文。')

    def test_long_transcript_failure_retries_one_secondary_seed_and_updates_all_aliases(self):
        source='免得你多准备。谢谢你理解。'
        self.assert_quality_retry(source,42,source)

    def assert_quality_retry(self,source,accepted_seed,accepted_reading):
        module=self.module();base=module.base
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary);file=root/'sample.wav';key='a'*64
            def write(seconds):
                with wave.open(str(file),'wb') as wav:
                    wav.setparams((1,2,24000,0,'NONE','not compressed'))
                    wav.writeframes(array('h',[1000]*int(seconds*24000)).tobytes())
                return {**base.inspect_wave(file),'provenance':{'seed':41,
                    'spokenSha256':hashlib.sha256(source.encode()).hexdigest()}}
            original=write(2)
            settings={'mfaModelSha256':'1'*64,'dictionarySha256':'2'*64,
                      'mfaWorkerSha256':'3'*64,'mapperSha256':'4'*64,'sourceMapperSha256':'5'*64}
            part={'sourceId':'word','text':source,'file':str(file),'wave':original,
                  'settings':settings,'alignmentPath':root/'sample.alignment.json'}
            aliases=[part,{**part,'sourceId':'other-word'}]
            pending={'2'*64:{'dictionary':Path('dictionary'),'parts':{key:aliases}}}
            calls=[]
            class Worker:
                def write_wave(self,entry,voice,path,*,start_variant):
                    calls.append(start_variant)
                    value=write(1)
                    value['provenance'].update(seed=accepted_seed,
                        spokenSha256=hashlib.sha256(accepted_reading.encode()).hexdigest())
                    return value
            def native(jobs,dictionary,digest,config,output):
                output.mkdir(parents=True,exist_ok=True);folder=output/'raw/original';folder.mkdir(parents=True)
                job=jobs[0];duration=base.inspect_wave(file)['durationSeconds']
                labels=[label for group in module.normalization_plan(source)[1] for label in group['labels']]
                span=.2 if duration==2 else .6
                intervals=[[.1+i*span/len(labels),.1+(i+1)*span/len(labels),label] for i,label in enumerate(labels)]
                raw={'start':0,'end':duration,'tiers':{'words':{'entries':intervals},
                    'phones':{'entries':[[.1,intervals[-1][1],'a˥']]}}}
                rawfile=folder/(job['id']+'.json');rawfile.write_text(json.dumps(raw),encoding='utf8')
                return [{'id':job['id'],'alignment':module.build_fragment_acoustic_alignment(
                    job['text'],job['wavSha256'],duration,raw),'rawSha256':base.file_hash(rawfile),
                    'provenance':{'rawFolder':str(folder.parent),'modelSha256':'1'*64,
                        'dictionarySha256':'2'*64,'workerSha256':'3'*64,'mapperSha256':'4'*64,'sourceMapperSha256':'5'*64}}]
            with patch.object(module,'run_mfa',side_effect=native):
                module.align_pending(pending,{},root,{'zh':Worker()},force=True)
            self.assertEqual(calls,[1])
            self.assertEqual(len(pending['2'*64]['parts']),0)
            self.assertEqual(aliases[0]['wave'],aliases[1]['wave'])
            self.assertEqual(aliases[0]['alignment'],aliases[1]['alignment'])
            self.assertNotEqual(aliases[0]['wave']['sha256'],original['sha256'])
            archived=list((root/'.rejected').glob('*/original.wav'))
            self.assertEqual(len(archived),1)
            self.assertEqual(base.file_hash(archived[0]),original['sha256'])

    def test_acoustic_gate_runs_before_more_than_one_unverified_batch_accumulates(self):
        module=self.module();gate=getattr(module,'align_pending',None)
        self.assertTrue(callable(gate),'Missing acoustic gate during source preparation')
        with tempfile.TemporaryDirectory() as temporary:
            def pending(count):
                return {'1'*64:{'dictionary':Path('dictionary.dict'),'parts':{
                    f'{i:064x}':[{'text':'中文','file':'sample.wav','wave':{'sha256':'2'*64}}] for i in range(count)}}}
            waiting=pending(63)
            with patch.object(module,'run_mfa',side_effect=AssertionError('Partial batch must wait')):
                gate(waiting,{},Path(temporary),{},force=False)
            self.assertEqual(len(waiting['1'*64]['parts']),63)
            full=pending(64)
            with patch.object(module,'run_mfa',side_effect=ValueError('Native batch failed')) as native:
                with self.assertRaisesRegex(ValueError,'Native batch failed'):
                    gate(full,{},Path(temporary),{},force=False)
                self.assertEqual(len(native.call_args.args[0]),64)
            self.assertEqual(len(full['1'*64]['parts']),64)
    def test_qwen_chunks_bound_long_dialogue_without_losing_protected_readings(self):
        module=self.module()
        entry={'id':'dialogue','language':'zh','text':'中'*36+'在家重读了文章'+'文'*77}
        parts=module.plan_entry(entry)
        self.assertEqual(''.join(p['text'] for p in parts),entry['text'])
        self.assertTrue(all(len(module.source_units(p['text']))<=40 for p in parts))
        self.assertTrue(any('在家重读了文章' in p['text'] for p in parts))

    def module(self):
        self.assertTrue(SCRIPT.exists(),'Whole-catalog Qwen orchestrator is missing')
        sys.path.insert(0,str(SCRIPT.parent))
        spec=importlib.util.spec_from_file_location('qwen_catalog',SCRIPT)
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        return module

    def test_plans_keep_punctuation_only_gaps_and_both_language_sources(self):
        module=self.module()
        entry={'id':'mixed','language':'zh','text':'你好，hello。'}
        planned=module.plan_entry(entry)
        self.assertEqual(''.join(p['text'] for p in planned),entry['text'])
        self.assertEqual([p['kind'] for p in planned],['qwen','native','gap'])
        self.assertEqual(planned[0]['spokenText'],'你好，')
        self.assertEqual(planned[1]['text'],'hello')

    def test_all_failed_assets_leave_previous_catalog_intact(self):
        module=self.module()
        with tempfile.TemporaryDirectory() as temporary:
            folder=Path(temporary); manifest=folder/'manifest.json';manifest.write_bytes(b'previous')
            entry={'id':'sample','language':'zh','text':'你好。'}
            for assets in ([],[{'id':'wrong','language':'zh','text':'你好。'}],
                           [{'id':'sample','language':'zh','text':'changed'}]):
                with self.assertRaises(ValueError):module.publish_manifest([entry],assets,folder)
                self.assertEqual(manifest.read_bytes(),b'previous')

    def test_rare_character_dictionary_is_scoped_to_the_authored_context(self):
        module=self.module()
        config={'mfa':{'dictionary':'base.dict','dictionarySha256':'1'*64,
                      'contextDictionary':'jie.dict','contextDictionarySha256':'2'*64}}
        self.assertEqual(module.dictionary_for({'id':'zh-9-09-vocabulary-11','text':'反诘'},config),('jie.dict','2'*64))
        self.assertEqual(module.dictionary_for({'id':'normal','text':'你好'},config),('base.dict','1'*64))
        with self.assertRaises(ValueError):module.dictionary_for({'id':'other','text':'诘问'},config)

    def test_cached_acoustic_timings_reject_wrong_native_model_and_changed_raw_file(self):
        module=self.module()
        raw={'start':0,'end':1,'tiers':{'words':{'entries':[[.1,.3,'你'],[.4,.6,'好']]},
                                     'phones':{'entries':[[.1,.6,'a˥']]}}}
        settings={'mfaModelSha256':'1'*64,'dictionarySha256':'2'*64,
                  'mfaWorkerSha256':'3'*64,'mapperSha256':'4'*64,'sourceMapperSha256':'5'*64}
        provenance={'modelSha256':settings['mfaModelSha256'],'dictionarySha256':settings['dictionarySha256'],
                    'workerSha256':settings['mfaWorkerSha256'],'mapperSha256':settings['mapperSha256'],
                    'sourceMapperSha256':settings['sourceMapperSha256']}
        with tempfile.TemporaryDirectory() as temporary:
            waveform=Path(temporary)/'sample.wav'
            with wave.open(str(waveform),'wb') as output:
                output.setparams((1,2,24000,0,'NONE','not compressed'))
                output.writeframes(array('h',[1000]*24000).tobytes())
            digest=hashlib.sha256(waveform.read_bytes()).hexdigest()
            part={'text':'你好。','file':str(waveform),'wave':{'sha256':digest,'durationSeconds':1}}
            alignment=module.build_fragment_acoustic_alignment(part['text'],digest,1,raw)
            metadata=Path(temporary)/'sample.alignment.json';rawfile=metadata.with_suffix('.raw.json')
            rawfile.write_text(json.dumps(raw),encoding='utf8')
            saved={'settings':settings,'result':{'alignment':alignment,'provenance':provenance,
                   'rawSha256':hashlib.sha256(rawfile.read_bytes()).hexdigest()}}
            metadata.write_text(json.dumps(saved),encoding='utf8')
            self.assertEqual(module.cached_alignment(part,settings,metadata),alignment)
            saved['result']['provenance']={**provenance,'modelSha256':'0'*64}
            metadata.write_text(json.dumps(saved),encoding='utf8')
            self.assertIsNone(module.cached_alignment(part,settings,metadata))
            saved['result']['provenance']=provenance
            metadata.write_text(json.dumps(saved),encoding='utf8');rawfile.write_bytes(b'corrupt')
            self.assertIsNone(module.cached_alignment(part,settings,metadata))

    def test_verify_only_reuses_generated_english_fragment_without_starting_a_model(self):
        module=self.module();base=module.base
        loader=getattr(module,'native_fragment',None)
        self.assertTrue(callable(loader),'Cached generated English fragments cannot be verified')
        from audio.native_duration import digest,aligned_tokens
        import hashlib
        class Worker:
            def write_wave(self,entry,voice,path,*,start_variant=0):
                with wave.open(str(path),'wb') as wav:
                    wav.setparams((1,2,22050,0,'NONE','not compressed'))
                    wav.writeframes(array('h',[1000]*512).tobytes())
                inspected=base.inspect_wave(path)
                evidence={'schemaVersion':1,'modelSha256':'fixture','textSha256':hashlib.sha256(entry['text'].encode()).hexdigest(),
                    'wavSha256':inspected['sha256'],'sampleRate':22050,'frames':512,
                    'batches':[{'ids':[1],'durations':[2],'hop':256,'rawFrames':512,'frames':512,'cuts':[]}],
                    'units':[[0,len(entry['text']),0,0,0,1]],
                    'segments':[{'firstBatch':0,'endBatch':1,'sampleRate':22050,'frames':512,'outputFrames':512}]}
                base.write_json(path.with_suffix('.timing.json'),evidence)
                return {**inspected,'alignment':{'schemaVersion':1,'method':'native-duration-v1',
                    'textSha256':evidence['textSha256'],'wavSha256':evidence['wavSha256'],
                    'evidenceSha256':digest(evidence),'tokens':aligned_tokens(evidence)}}
        entry={'id':'provided','language':'en','text':'provided'}
        with tempfile.TemporaryDirectory() as temporary:
            root=Path(temporary);cache=root/'chunks'
            file,expected=base.cached_native_chunk(Worker(),entry,base.CONFIG['voices']['en'],cache)
            config={'englishDirectory':str(root/'missing'),'modelCache':str(root/'models')}
            with patch.object(base,'NativeTtsWorker',side_effect=AssertionError('No model may start')):
                actual_file,actual=loader(entry,config,cache,{},True)
            self.assertEqual(actual_file,file);self.assertEqual(actual,expected)
            file.write_bytes(file.read_bytes()[:-20])
            with patch.object(base,'NativeTtsWorker',side_effect=AssertionError('No model may start')):
                with self.assertRaises(ValueError):loader(entry,config,cache,{},True)

if __name__=='__main__': unittest.main()
