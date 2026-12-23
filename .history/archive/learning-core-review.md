# Final learning-core branch review

10 October 2026. A single fresh-context reviewer inspected the tracked and
untracked changes against the binding learning-core spec and plan, followed by
inspection of the executor's one fix pass. No remaining Critical, Important or
Minor findings. Implementation is delivered in commit `55e01349bbd097c070b9b611ec5b3eec9b5b8eeb`; the final current-generator verification also passes3,267/3,267 in116.09s.

The two Important findings were genuine future recovery/compatibility defects,
not corruption of the current authored content or prepared assets:

1. Audio cache reuse trusted sidecar source/provenance when only the fingerprint
   and WAV checksum matched. A sidecar and matching public manifest could both
   lie about text, language, voice or context. The preparer now checks source,
   current immutable settings, every inspected WAV field, required/absent
   transforms/context/mixed metadata, synthetic flag and review state; cached
   IDs cannot replace input IDs. Maintained regression was RED on fourteen
   forged fields plus five missing required properties, then GREEN. The adjacent
   non-object JSON recovery issue was RED on null/list/number/string; explicit
   dictionary validation now rejects verification and regenerates in preparation.
2. Language-wide diagnostic IDs could collide across courses, where such IDs
   are legally supported for administrator editions. Only duplicated IDs now
   receive collision-free lesson/question snapshot identities. Normal IDs,
   published administrator content and issued snapshots remain unchanged. A
   real editor-save/placement/grading test was RED on one key instead of two,
   then GREEN on PGlite and native PostgreSQL. Both answers and difficulty bands
   are graded independently; the earlier issued snapshot remains gradeable.

Final maintained tooling:12/12, including nineteen provenance cases and four
non-object recovery cases. Diagnostic suite:7/7. Native duplicate-ID HTTP test:
1/1. Full source:118/118 in51.106s, typecheck passed. Native audio seven tests
passed; a fresh native generation/cache/verification case also passed after
the cache fix. All3,267 published assets were independently compared with the
frozen source, settings, sidecars and actual WAV; repeated default verification
after provenance fixes passed with0generated/3,267reused. Real Identity/gateway/
PostgreSQL WAV playback23/23 and stable build passed, with Web/assets unchanged
by these recovery fixes.

The reviewer checked all fifteen bands' progression metadata and representative
beginning/capstone readings, translations, assessments, tasks, models and
rubrics, as well as ownership/versioning/attempts, daily suggestions, private
history, consented local recordings, input, strokes and audio. English develops
from practical foundations into argument, register and synthesis; Mandarin
develops into evidence qualification, literary interpretation and mediation.
This is independent sampled authoring review, not exhaustive sentence-level
linguistic calibration or an accredited course rating.

Declined certification: native-speaker listening of every synthetic clip;
calibrated CEFR/GF equivalence or diagnostic skill ratings; acoustic speaking or
handwriting proficiency; every upstream stroke's pedagogical correctness beyond
exact source equality; physical Windows/Android/iOS keyboards/touch/microphones;
production capacity, multi-node security/disaster recovery; repaired Docker
host, cloud AI scoring, video/CC translation, age assurance or public-launch
readiness. These limits remain explicit in the delivery and completion audit.
