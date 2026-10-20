# Independent assessment validation — P08/N05

Status: **protocol prepared; independent score calibration pending_validation**. Updated20October2026. This document records an actual metadata audit and proposed evaluation procedures. No corpus audio was downloaded, no scorer was benchmarked, no learner data was collected, and no external score mapping is approved by this document.

## Distinguish the three decisions

1. Course readiness: the versioned reading/listening checkpoint may grant access to the next course after its internal threshold. Required-lesson completion only opens the checkpoint. Neither decision certifies productive skills.
2. Pronunciation coaching: the current local speech path recognizes an explicitly recorded clip and supports transcript-based coaching. ASR transcription success, alignment confidence and text overlap do not establish articulation, lexical-tone correctness or tongue placement. Unavailable pronunciation evidence stays unassessed.
3. External proficiency: an IELTS/TOEIC/HSK or CEFR estimate needs a separately validated linking study. Public pronunciation corpora have different labels and cannot supply that linkage. The official [IELTS/CEFR explanation](https://ielts.org/organisations/ielts-for-organisations/compare-ielts/ielts-and-the-cefr) describes the limitations of equating tests; it does not validate this product's assessments.

## Sources actually obtained

Only22metadata/label files were cached. Each cached file was checked against the pinned Git blob identifier, byte count and SHA256. OMPAL's speaker mapping was additionally verified by reconstructing53Git tree objects against the pinned commit's actual root tree. The local reproducible audit is `.data/task5-probes/p08-audit-calibration-metadata.py`; rerun from the implementation repository with `python -X utf8 .data/task5-probes/p08-audit-calibration-metadata.py`. It reads the pinned cache and writes its aggregate report, without network, audio, inference or application database access. The committed [audit evidence](calibration-source-audit.json) preserves the source revisions and measured results. Original metadata caches remain private workspace artifacts, not bundled app content.

| Corpus | Pinned author revision | Independent labels and restricted population |
| --- | --- | --- |
| [speechocean762](https://github.com/jimbozhang/speechocean762/tree/613968e3b0b789fc33936fb5eba1973176ba7d11) / [OpenSLR101](https://www.openslr.org/101/) | `613968e3b0b789fc33936fb5eba1973176ba7d11` |5000English utterances,250Mandarin-L1 speakers, five expert raters; phoneme/word/sentence labels. Author-provided age metadata includes children and adults. |
| [OMPAL](https://github.com/phantomhsieh/OMPAL-corpus/tree/c3aaa9e892e4b1c2a25b637401f52f6e35b53e74) / [author paper](https://www.isca-archive.org/interspeech_2025/hsieh25b_interspeech.pdf) | `c3aaa9e892e4b1c2a25b637401f52f6e35b53e74` |1768Mandarin utterances from46French-L1 learners plus82native reference utterances from3speakers. Segment/tone correctness and sentence accuracy/fluency/prosody labels; beginner/intermediate learner domain. |

The publishers identify these corpora as CC BY4.0. Preserve author/title/source/version/license and document transformations in any future derived artifact. Corpus publication is not permission to upload a product learner's recording. There is no need to copy corpus recordings into the learner-facing catalog or use children's recordings as product voices.

## Findings that affect the experiment

- All five supplied OMPAL folds are disjoint by utterance and speaker within each fold, and their rows match the root annotation files. They test only18distinct learner speakers across the five folds. The folds are overlapping experiments, not five independent populations. Native anchors must be reported separately from learner performance.
- Every OMPAL test utterance uses a normalized prompt seen in its training fold. This supports a held-out-speaker test of familiar prompts; it cannot support an unseen-prompt claim. A second, independently frozen prompt-held-out protocol is required for that claim, with any severe reduction in prompt/speaker coverage reported.
- OMPAL has19405correct/370incorrect consonant labels,19428/347vowel labels and17208/2567tone labels. An always-correct model would look strong under raw accuracy. Report error sensitivity, specificity, balanced accuracy and macro F1 separately for the three labels; compare against the constant baseline.
- Speechocean's provided2500/2500utterance split has125/125speakers and no speaker or utterance overlap. All5000score rows are covered.52test utterances reuse a normalized training prompt; isolate that stratum for an unseen-prompt analysis. Metadata ages imply58/64speakers below18in train/test, so adult and child results must not be conflated.
- Speechocean's README describes completeness on a fractional scale, while the pinned JSON contains values through10, including1.7and8.9. Do not silently apply the prose range or multiply the values again. Record the discrepancy and keep that dimension out of any published normalized score until its representation is resolved against the annotation details/upstream specification.
- OMPAL's abstract/README summarize four experts; the paper's annotation section says each utterance was evaluated by three of that panel. Aggregate files alone cannot establish per-rater agreement. No per-rater reliability claim has been measured here.

Prompt checks use only NFKC, case folding and whitespace normalization. They do not identify paraphrases, translations or shared memorized constructions. No WAV bytes, microphone conditions or recording identities were checked by this metadata audit.

## Proposed pronunciation experiment

Before fetching any model or corpus audio, record the candidate's actual code/model/license/dictionary/rubric versions, intended learners, score dimensions, abstention rules and compute budget. Use the currently integrated ASR as an intelligibility/transcription baseline, alongside constant human-label means/majorities; do not rename ASR word accuracy as pronunciation. A candidate acoustic scorer needs actual acoustic evidence appropriate to each reported dimension.

Freeze training, tuning and final test speaker IDs and exact prompt sets before fitting. Tune thresholds and calibrators only on training/tuning data; never choose them from final test outcomes. Keep provided folds reproducible, and describe a separate unseen-prompt challenge without relabeling the provided split. Do not mix native anchors or synthetic TTS into the headline learner test. Report performance separately by supported L1, learning language, age stratum, recording condition and proficiency range; an absent or undersized group is unsupported, not zero error.

For sentence scores report native-scale MAE/RMSE, normalized MAE with its exact transformation, rank correlation and prediction-versus-label calibration. For segment/tone decisions report error-class precision/recall, balanced accuracy, macro F1, Brier score and calibration bins with counts. Correlation alone is insufficient. Compute confidence intervals by resampling speakers, not individual words as independent learners; retain clustering across overlapping folds. Publish constant-baseline comparisons, missing-label handling, failed recognition, latency/memory and abstention coverage together with the main metrics.

Register numerical release targets and their rationale before opening a final holdout. No target is retrospectively selected to make a candidate pass. Inspect confidently wrong corrections with an independent language specialist; a provider's self-review does not count. A claim of Vietnamese-L1 support requires independent Vietnamese-L1 evidence with the relevant devices and level range. These two public corpora do not provide it. No recruiting, external contact or paid evaluation has been performed.

Low signal quality, uncertain alignment, unsupported language/level or missing models must return an actionable unassessed result. Retain earlier valid evidence and allow a new recording. Do not infer the learner's actual tongue position from a microphone; any articulatory example is instructional guidance rather than an observed physical diagnosis. Explicit assistance and retries remain attached to evidence.

## External examination linking gate

A separate report must identify the construct, target test/version, consented cohort, independently verified reference scores and dates, rubric, scorer/model version, sampling/power rationale, disjoint holdout, method, uncertainty, fairness analysis and a named independent reviewer. Fit a monotonic linking/calibration model only if the collected evidence supports it; evaluate error and boundary decisions on the untouched holdout. Course labels, lesson completion, choice scores, ASR accuracy and human pronunciation labels are not substitute reference examination scores. A cohort that covers one skill cannot establish a four-skill or overall score.

Until that gate passes, the product may display the learner's chosen examination goal and the actual dated internal skill evidence. It must not emit an estimated external band, guaranteed level or fabricated productive-skill percentage. N05 remains pending_validation without blocking implementation of unrelated modules.

## Evidence persistence and release

Persist owner, learning language/course/release, attempt and source versions, measured skill, assisted status, assessment time, rubric/model/policy revisions and calibration-report identifier when one exists. Keep formal and assisted evidence separate. Curriculum changes never delete or silently regrade old evidence. An invalidated scorer revision affects future availability and displays its scope; it does not rewrite old results without an explicit, auditable migration.

An evaluation artifact must pin dataset manifests and lawful provenance, exact split IDs/digests, candidate and baseline predictions, transformation code, metrics/confidence intervals, rejection analysis, resource measurements and independent review. Strip credentials and unnecessary individual metadata from shared reports. Any model activation must retain the prior working revision for rollback and run the application/native/browser acceptance gates. Metadata audit completion alone satisfies none of these model-release gates.
