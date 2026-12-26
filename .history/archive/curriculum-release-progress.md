# P07: source integration verified; media publication pending

Current source:17courses,340lessons,20each. All171additions authored; fullNode264/264source tests passed atbc24a5ba. Nativepublishedcurriculumstill169versions. Single5751-sourceaudioinputexportretains3267old sources;11missingMFAcharacterlabelsnowhave11reviewedentries/24exactsource scopes. Oneownedproducerisrunning,attempt1 PID19700/nativebirth2026-10-20T01:13:57.437635Z,log.data/task5-probes/p07-qwen-catalog-attempt1.log. Newpublicaudioandnative340publicationremainpending. Independentpedagogy/examcalibrationunestablished. Latestdatedcheckpointsbelowareauthoritative;oldnotesarehistorical.

# Historical P07 notes (baseline 2026-10-18)

P07 is not complete. The authoritative baseline on 2026-10-18 is 17 source
courses and 169 lessons; native PostgreSQL agrees. Its retained data includes
718 enrollments, 537 lesson revisions, and 653 results. Counts are evidence of
the current baseline, not the >=340-lesson completion gate.

## Implemented foundation, not yet applied to native QA

`learning-008` is committed; learning-009 adds explicit owner upgrades. Both were
applied to owned isolated native PostgreSQL test databases and their SQL hashes
were checked against the applied ledger. The main six-service QA database still
has007 and has not been restarted for P07. Do not describe that database as migrated. Before any seed
additions, existing published courses and enrollments receive frozen release
snapshots. Fresh installs snapshot their initial seed after historical revision
reconciliation. Enrollments select their snapshot; anonymous previews select the
published head. Both reads are private/no-store. The Gateway validates and forwards
the cookie owner for course/lesson GETs.

Released lesson references, release records and referenced lesson revisions reject
updates/deletes in SQL; sealed releases also reject additional lesson references.
Editor saves create drafts and cannot change public or enrolled content. Lesson,
placement, study-plan and new productive-work selection follow published/pinned
revisions. Existing owned productive-work snapshots remain available for continued
work after later publication. This does not bypass placement or account authority.

Publishing requires admin authority, >=20 required complete units, distinct IDs and
passages, localized objectives/instructions/translations, answer keys, productive
modalities, source phonetics, provenance and actual WAV/timing verification. The
validator is a structural gate, not independent pedagogical or exam calibration.
Requests pin lesson versions and head revision. A final course lock and version
recheck reject edits made while media is verified. Published JSON and references
are sealed before the head changes in the same transaction. Request UUIDs are
bound to actor and canonical payload; matching retries replay one receipt. A lost
acknowledgement does not require another publication. SQL actor locks serialize
cross-course duplicate commands on PostgreSQL. Rollback changes the head with a
new revision, audit entry and replay receipt, without repinning enrollments.

Media verification permits one active publication check per Database instance in
a service process, with at most32 pending command handles; unrelated work receives
429 instead of an unbounded queue. This is not a distributed filesystem I/O cap.
It checks files sequentially and deduplicates source checks, with32MiB manifest,
20MiB WAV and1MiB timing limits. WAV/timing bytes are hashed; timing metadata and
text alignment must agree. No model is invoked. <=300 selected units per request.
Admin release history currently exposes the latest100 releases and declares that
limit; the current head is returned separately. Further pagination is not claimed.

## Current findings and remaining gates

- Eight official reference records are in `curriculum-frameworks.json`. HSK was
  obtained from the exact PDF link in the official syllabus page, not a guessed
  URL. Its cover says publication2025-11, implementation2026-07; that is document
  metadata, not proof of live regional exam rollout. CEFR2020 was readable via the
  official web PDF viewer but local download returned403; no PDF hash is invented.
- A real media audit caught missing short writing samples introduced after the
  original audio catalog. For English,16 lessons have at least one such missing
  sample. Existing catalog integrity is unchanged. This is a publication blocker
  for a new release, not grounds to weaken the media check. Preserve legacy
  snapshots while authoring and include these samples in the single later export.
- Test success uses twenty existing fully recorded units of mixed bands in an
  explicitly named fixture collection. It validates publication mechanics and
  actual media reuse; it does not claim that mixed material is an A1 course.
- Original voice/model configuration, generator inputs, manifest and WAV/timing
  assets remain unchanged. No producer or export has been started for P07.
- Owner upgrade preview, explicit command, server credit mapping, immutable prior
  progress records and private paginated history are implemented. Source208/208 and
  native2/2 pass, including three controlled PostgreSQL lock orders and real prior
  grade/activity/streak preservation. Browser consent/account switching now passes native Playwright in all three locales. See `curriculum-upgrade-design.md` and `curriculum-upgrade-evidence.json`.
- Admin release UI and lossless native migration are implemented and verified.
  Formal release UUID context and safe historical lesson access are implemented; see assistant-curriculum-design.md. Existing admin-created language publication
  now requires validated >=20-lesson releases instead of readiness checkboxes.
- Author >=171 substantive additions across all17 active courses, record original
  provenance, complete coverage matrix, phonetics and translations; do not drop
  either foundation course. Only then export once, retain historical audio needed
  by old releases, reuse exact hashes, run ONE producer, validate all assets and
  publish atomically. New/changed sample IDs must not overwrite unrelated old ones.
- P08-P11 and the one final whole-follow-up review remain authorized and pending.
  No score equivalence is certified without independent calibration.

## Verification record so far

Observed RED to GREEN: snapshot pinning; SQL immutability; authenticated HTTP/Gateway
selection; study-plan draft exclusion; productive-work draft exclusion; structural
coverage; real media file tampering; duplicate publication/stale versions; audited
rollback; HTTP roles/provenance schema. Both main and web TypeScript checks pass at the current checkpoint.
Focused suites pass. The first broader affected run exposed historical fixture
assumptions (unpublished old versions and direct changes to released lesson rows),
which were aligned to explicit trusted snapshots, not bypassed in production.
Historical migration/diagnostic/writing fixtures passed27/27, then the full source
suite passed206/206 with0failures and0skips in252436.6899ms. Native/browser/build
acceptance for P07 has not yet been claimed. Native baseline was rechecked at
2026-10-18T12:41:48.547Z: pre-release schema and0current/archive inconsistencies.
See this plan's ignored task-7 logs for exact results.

Upgrade core checkpoint: current full source208/208,0failure/skip,276152.5344ms;
native2/2,0failure/skip,9219.2417ms. Both main/web types0. No audio inputs/assets
changed and no generator/export started. The native race RED reproduced a false
ENROLLMENT_REQUIRED after waiting on a joined release row; separating the enrollment
lock from release hydration fixed it in the common issue/placement/submit helper.

Admin/UI checkpoint: source209/209, zero failures/skips,182124.3004ms. Main/web
TypeScript checks passed. Native browser regression5/5 in1.1minutes, including
actual publication with interrupted acknowledgement, identical-command replay,
required-count validation, confirmed rollback without repinning enrolled learners,
editor read/check permissions and three-locale mobile layouts. New screenshots
curriculum-admin-{vi,en,zh}-375.png were inspected. The editor preflight endpoint
POST /admin/courses/:id/releases/validate shares structural, version/head and actual
media checks with publication, writes no release/receipt, and cannot publish.
Both operations share the existing one-active-media check per database/process;
this is not a distributed capacity guarantee. No new SQL migration was introduced.
Native QA owner22904, birth2026-10-18T14:25:12.855968+00:00 supersedes17844, after an
exact PID-and-birth-checked restart. Six services and pinned model were reverified.
Original database clusters and audio assets remain unchanged. The first browser
run exposed ambiguous nested-select labels; explicit accessible names fixed them.
A subsequent assertion was scoped to its status text during asynchronous refresh.
The final native regression and source suite are green; P07 is still incomplete.

Assistant checkpoint: full source211/2110fail0skip186837.5295ms; main/webTS0.
Native PostgreSQL2/2 in5277.0295ms, native browser4/4 in47.2s, build16.87s and exact
6535-file audio proof unchanged. Existing53threads68messages and all9old Tutor
tables preserved across005 migration; full private backup retained. Applied Tutor005
SQL is frozen; future Tutor DDL needs006+. Legacy course hashes bind once to a
formal release without rewriting messages/receipts. Speaking/reference context now
uses the same owner+exact-version resolver. Substantive171-lesson expansion and
validated audio publication are still pending; no export/producer started.

Foundation authoring checkpoint:16 English foundation candidates are complete in
apps/learning/curriculum/expansion/en-everyday.ts (planned05–20). Together with the
four original units they pass structural validation for20 required lessons. The
new candidates contain32 objectives,32 productive tasks,64 questions and16 aligned
IPA pronunciation models; each original contextual reading has47–55 words and full
vi/en/zh renditions. Content is AI-SYNTHESIZED and checked by its author; no independent
pedagogical or examination calibration is claimed. All16 readings still lack their
new recordings, and real media verification refuses their publication readiness.
The production catalog still imports17 courses/169 lessons; candidates are outside
its exports and cannot silently alter existing releases or progress. Of171 planned
additions,16 are authored candidates and155 remain unauthored. The expansion
blueprint and curriculum-foundation-expansion.json now record that distinction.
Focused affected tests28/28 passed with0 failures/skips in48939.4485ms; main/web
TypeScript passed. The prior complete-runtime211-test result belongs to the
assistant checkpoint; no new full-suite result is claimed for this content batch.
No runtime restart, audio export, producer or catalog publication was performed.
Next: author the eight planned EnglishA1 additions, then remaining courses; integrate
all accepted units and preserve their explicit phonetics before the one final audio
export/full validation and atomic release publication. P07/N10 remain incomplete.

A1 authoring checkpoint: eight candidates en-a1-13..20 are now authored, with16
objectives,40 questions,16 productive tasks and full trilingual readings of99–110
words. Together with the original12 units they form a structurally valid20-unit
candidate. The two English batches total24 authored additions;147 remain unauthored.
A pure shared builder now handles IDs, short writing, speaking rubrics and explicit
source-bound IPA for both candidate files. Extraction initially preserved the16
foundation outputs byte-for-byte (JSON SHA9c9103daa8b205764ad2d709aeee7c84c387aede28c1003583a6999e4bb1d6ed).
An actual administrator-schema probe then exposed a real gap: structural coverage
allowed two speaking criteria and one review item, while the authoring contract
requires at least three criteria and two review items. All24 candidates now include
those requirements; no schema or publication gate was weakened. This deliberate
content correction changes the earlier candidate hash, recorded per batch in the
updated matrices. Earlier structural checks alone did not prove authoring-schema
compatibility. All24 now pass the actual administrator schema as well as structural
release checks. Focused affected tests17/17 passed, zero failures/skips,19439.4259ms;
main/web types passed. Original live source exports remain17courses/169lessons.
No new audio, export, producer, service restart or publication. The media gate still
refuses the unrecorded24 additions. Next: the eight EnglishA2 candidates, then the
remaining courses, complete coverage and one fully validated audio publication.

A2 authoring checkpoint: eight en-a2-13..20 candidates now cover delivery updates,
past habits, device instructions, train connections, precise help requests,
conditional promises, qualified service reviews and a two-source travel email.
The batch adds16 objectives,48 questions,8 aligned IPA models and17 productive
tasks. Implementation choice: the late-A2 email has optional free paragraph writing
in addition to the required short sentence; no paragraph is required. Actual work
feedback accepts a valid alternative without a copy-accuracy percentage. This is
practice, not a calibrated essay score or a claim of official A2 equivalence.
The builder uses actual A2 level2 metadata. Its initial extension preserved all24
prior outputs; a subsequent quality check exposed that each lesson's authored
choices used one repeated correct position. New candidates now order options by a
stable per-question hash, with a minimal fallback preventing one repeated correct
letter throughout a unit. Answers remain bound to values; IDs and loads stay
reproducible. This change affects unexported candidates only, never old published
questions. All three matrices now record the new candidate hashes. This improves
practice validity; it is not an anti-cheating or proctoring guarantee.
Strict administrator-schema validation uses removeAdditional:false, matching the
service, and covers all32 candidates. Focused affected21/21 passed, zero failures/
skips,20444.3337ms; main/web TypeScript passed. The exact-source-load reproducibility
check and optional capstone feedback check both passed. Combined draft courses
foundation/A1/A2 each reach20, while live source still17courses/169lessons. The
blueprint now records32 authored candidates and139 unauthored additions. All new
recordings remain pending and the actual media gate refuses publication. No audio
export/producer/config/manifest change, runtime restart or public publication.
Next: eight EnglishB1 candidates, then remaining courses and the final integration/
phonetics/media gates. P07/N10 and P08-P11 remain incomplete and authorized.

B1 authoring checkpoint: eight en-b1-13..20 units now add16 objectives,56 questions,
8 aligned IPA models and24 productive tasks. Readings239–258 words match the
substantial earlier B1 range; speaking models use70–130 words and level3 metadata.
Each unit retains required short-sentence practice and offers optional actual
extended writing: inquiry, action notes, application, process report, conversation
repair, conditions comparison, talk summary or qualified opinion. Notes use
60–130 words, with longer genres90–170. Primary modality follows the authored
activity: workplace briefing14 and educational talk19 are listening-focused.
The strict admin schema and structural20-unit course gate pass for all40 candidates.
Existing foundation/A1/A2 output settings remain covered. Several gap-fill prompts
now explicitly request the source word or a number in words, avoiding an unstated
format choice for otherwise valid alternatives. Only unexported candidates changed;
no existing published question, credit or source release was edited. All four
candidate matrices were regenerated with their current hashes and modalities.
Affected tests20/20 passed with0failures/skips in3441.8386ms; after the final prompt
clarity edits, all new-candidate tests11/11 passed in1248.0693ms and main/web types
passed. The new original readings still fail actual media readiness as expected.
No generated audio, export, producer, service restart or catalog publication.
The blueprint records40 authored candidates and131 unauthored additions. Four
course candidates reach20; the live source remains17courses/169lessons. These are
AI-authored, author-checked learning materials with independent calibration pending.
Next authoring order: Chinese foundations before the remaining English advanced
units, so both priority languages gain complete beginner candidates. The same
remaining scope is preserved:24English additions plus107Chinese additions, then
full integration, historical-source-safe audio export and actual340+publication.
P07/N10 and P08-P11 remain incomplete. No public deployment or push is authorized.


P07 release gate checkpoint 2026-10-19T09:48:43.539088+00:00: new curriculum-v1 publication now requires
explicit nonempty annotations on every pronunciation item; the legacy optional
annotation helper remains compatible. A deletion-based regression failed before
the one-line gate fix and passes after it. Focused coverage/preflight/publication
6/6 passed with0failures/skips in10523.4892ms. Fresh complete source223/223 passed
with0failures/skips in179999.8732ms; main/web types passed. Native PostgreSQL/API/
UI integration1/1 passed in18.2s, including a real incomplete editor draft refused
by preflight, full valid publication, owner upgrade/history and lost-ACK replay.
The initial native test setup duplicated question IDs and was corrected with
unique synthetic IDs; production validation was preserved. Screenshot refreshed
and visually checked. No SQL/migration, old release, credits, manifest or audio
changed. QA processes from the prior owner were already stopped; PostgreSQL18
recovered its existing pg-core cluster on127.0.0.1:5449. A first start omitted the
port override and failed binding default5432; explicit5449 then started safely.
Current QA owner19452 birth2026-10-19T09:46:30.610607+00:00, sixHTTP200 and pinned
model verified. No unrelated PostgreSQL process was stopped. Candidate counts
remain40 authored/131 remaining, live17courses169lessons. P07/N10 still incomplete.
Next:17Chinese foundation additions, then remaining authoring/integration/media.


P07 Chinese foundation authoring checkpoint 2026-10-19T10:01:34.536660+00:00: seventeen additional units
zh-foundations-04..20 now form a twenty-unit candidate with the original three.
New original readings74–92Han characters add34objectives,68questions,53productive
tasks and17source-bound per-character pinyin models. Units cover citation tones,
neutral tone, two-third-tone changes, b/p-d/t aspiration, n/l, zcs/zhchsh, j/q/x+ü,
n/ng, numbers1–10, dates, labels, name cards, two-step directions, person/mouth
components, enclosure distinctions, appointments, repetition and a short message.
Required practice progresses glyph choices04–10, words11–14, short sentences15–20;
no required paragraph or combined keyboard+handwriting requirement. All selected
Han writing targets have actual strokes/medians in installed hanzi-writer-data.
回/国 final closing stroke inspected. Models sent to Chinese speech use Han text,
not Latin pinyin. Citation annotations retain original tones; localized guides
explicitly explain connected changes and neutral tone without claiming that every
long third-tone sequence follows a mechanical pair rule. Visual mnemonics are
labeled as aids, not invented etymology. Translations/UI/course languages stay separate.
Source tests first failed because the17units did not exist; later checks caught
several typing prompts that included an answer character. These prompts and one
mislocalized guide were corrected, without weakening the checks. Strict real
editor-schema validation and the20-unit structural release gate pass. Actual
unrecorded audio readiness remainsfalse. New tests2/2 passed1101.4102ms; related
candidate/coverage/writing28/28 passed24161.6662ms; actual phonetics/strokes/old
Chinese curriculum17/17 passed16379.8363ms. All0fail/0skip. Main/web types pass.
The runtime gate checkpoint's full223/223 predates these new content files; this
batch has focused evidence, not a new full-suite claim. Candidate SHA
5e06ce3a722bdd6acaca153f3a90981271721c49c54310b86eb8b5e1be3675d2. Four English hashes remainunchanged.
Primary source details/hashes and limits in curriculum-chinese-foundation-phonetics.json:
MOE1958scheme5-page scan visually checked pp4–5, Tsinghua Language Arts Training
second-edition30-page sample and university tone-change explanations read. A
separate image-only GB/T16159-2012 download was NOT reviewed and supplies no claim
of a current orthography edition. Original material remains AI-authored,
author-checked; independent linguistic/pedagogy/calibration review is pending.
The blueprint/matrices now record57authored additions,114remaining (24English+
90Chinese). Live source STILL17courses169lessons; candidates unimported. No audio,
export/producer, DBseed, release, credits or historical revision changed. P07/N10
and P08-P11 remain incomplete and authorized; no final handoff/public push.
QA sixHTTP200+pinnedmodel reverified owner19452. The earlier pg_ctl startup client
was stuck on an inherited stdout pipe; exact native-owned Python1788 with birth
2026-10-19T09:45:23.* alone was stopped. PostgreSQL18908, model and services retained;
use file/DEVNULL output, not PIPE, for future pg_ctl starts. Existing cluster on5449.
Next:remaining EnglishB2/C1/C2 and Chinese1–9 additions, preserve explicit authored
phonetics at integration, retain all historical audio sources for one final export,
full media validation and atomic340+publication. Task7 BASE staysb6dd107.


P07 B2 authoring checkpoint 2026-10-19T10:14:51.634319+00:00: eight en-b2-13..20 additions complete the
candidate with twelve originals. Readings313–354words, level4,45minutes add16
objectives,64questions,24productive tasks and8explicit source-bound IPA models.
Seven choice questions plus an exact-source cloze per unit cover specification
conditions/total cost, message authority, gains vs final gaps, count/rate comparison,
bounded complaint remedies, attributed synthesis, professional register and a
resource-constrained priority decision. Fictional datasets/scenarios are identified;
no legal refund entitlement, actual research result or official score calibration
is asserted. Full VI/EN/ZH renditions and three teaching points per unit are authored.
Every unit retains required short-sentence practice, speaking100–170words and
optional actual paragraph writing140–220words. A different valid response receives
no targetMatch/copy-error score; this verifies practice behavior, not essay validity
or calibrated scoring. New B2 builder settings preserve all57 earlier candidate
JSON hashes. The strict editor-schema and deterministic-choice source-load checks
now cover48English additions; all17Chinese additions remain separately checked.
RED observed before the B2 source existed. During authoring a patch matched the
rubric array footer instead of the draft footer; the source-load error exposed
this immediately and the two added objects were moved into drafts before any
commit/export. A copied English-only Vietnamese explanation was corrected and a
locale regression check added. An initial test import used the wrong workFeedback
module and typecheck rejected it; corrected to existing packages/runtime helper.
No runtime gate was weakened. Focused candidate/coverage/original-B1B2/schema26/26
passed0fail0skip in1562.8367ms, main/web TypeScript passed. Actual new audio readiness
isfalse; candidate never enters live exports. No fresh fullsuite/runtime claim for
this batch; previous full223/223 belongs to d785a304 phonetics checkpoint.
B2 candidate SHAab413bae5eb61310fc9cfaddad38946c04506f87039cf2068a1c8f2797655fbe. Six matrices and
blueprint now65authored additions,106remaining (16English+90Chinese). Live source
still17courses169lessons. No DBseed, history/credit/release changes, audio/export,
producer or config/manifest changes. P07/N10 and P08-P11 remain incomplete.
Next:EnglishC1/C2 and Chinese1–9 additions; preserve authored explicit phonetics,
resolve fresh-seed release gate, retain historical audio catalog and then perform
the single full-content export/media validation/atomic340+publication.


P07 C1 authoring checkpoint 2026-10-19T10:32:06.373026+00:00: all8en-c1-13..20 now form a complete20-unit
candidate with the original12. Readings423–457words atlevel5,
50minutes add16objectives,64questions,24productive tasks and8source-bound IPA
models. Each has12vocabulary entries,3teachingpoints with2examples, full VI/EN/ZH
renditions, required short-sentence practice, speaking100–210words and optional
actual writing160–240. Topics:abstract mediation, conditionalhandover, translation
claim evaluation, compatiblefictionaleconomic explanations,valuesvsobservations,
concession/counterargument,personalstatement editing,and3-source tool-lending
synthesis. The source-based speaking rubric is specific to attribution,certainty,
evidence,conditions and audience; earlier65candidate outputs staybyte-identical.
Fictional papers/logs/scenarios are named as such, not real research or provider
benchmarks. No statistics, impact claims, independent calibration or achievements
are invented outside the authored scenarios. Translation sample preserves the
important distinction between sending and receiving; randomallocation is kept
distinct from representative sampling. Grandpersonalclaim is edited towardactual
shared contribution; this lesson never manufactures an applicant biography.
RED observed before the file existed; partial1–7draft status remained explicitly
incomplete and was not counted as a finished batch. All8now pass finalcandidate
structural20-unitgate; strict actualeditor schema covers56English additions;
Chinese17remain separatelychecked. Focusednew/previous/oldC1C2/schema/coverage28/28
passed0fail0skip1954.8216ms; main/web TypeScript passed. Actualaudiofornewtexts
remainsunready. C1 SHAbf3e293e7ee56f5106469fdb60d523f58885fdf4c7c2204b7a67be9678080cce.
Seven matrices/blueprint now73authored additions98remaining (8EnglishC2+90Chinese).
Sourceexportsstill17courses169lessons, allcandidates unimported. NoDBseed,
release,history,credit,audio/export/producer,manifest/config,or runtime change.
P07/N10 andP08-P11 remain incomplete; Task7BASEb6dd107 unchanged; no finalhandoff.
The full223/223 result belongs to earlier d785a304 runtime-gate checkpoint and is
not a freshfullsuite claim for this batch. Next8C2 additions, then Chinese1–9,
then explicitphonetics-preserving integration, fresh-seed publicationgate and
historical-audio-safe oneexport/fullmedia validation/atomic340+release.


P07 C2 authoring checkpoint 2026-10-19T13:35:29.380830+00:00: all8en-c2-13..20 now form a20-unit candidate
with the12originals. Readings568–592words,level6,50minutes add16objectives,
64questions,24productive tasks and8source-bound IPA models. Each has12vocabulary
entries,3teachingpoints2examples,fullVI/EN/ZH renditions,requiredshortsentence,
speaking150–250words andoptionalactualwriting210–300words. Units treat fictional
reviewvoice,3-registerpragmaticforce,ambiguousvignettetranslation,causalstory,
technicalaudiencerecast,false-dilemmawithscarcity,quotationvsendorsement reply,
andliterary+analytical synthesis. Examples are originalfictional teachingtexts,
not actual research/product/vendor results. No privateintent,aggregateimpact,
certainty or funding is invented beyond the authored evidence. Earlier73candidate
JSON hashes remainunchanged. The shared source-speaking rubric coversC1/C2.
RED beforefileexistence,partial1–7 keptincomplete. InitialC2readings below550 were
caught; substantive alignedparagraphs on reception,clarification,translationchoice,
readerbackcheck andlast-offerverification were added, not a lower wordgate. All8
nowpassactualstricteditor-schema,phonetics,tasklength andtypingprompt-key guards
(private repeatablep07-c2-check.mts). Combinedschema/source-load choice testscover
64English additions; Chinese17separate. Focusedaffected30/30 passed0fail0skip
1851.4835ms. FRESHFULLSOURCE232/232 passed0fail0skip160625.5022ms, log
.superpowers/sdd/2026-10-15-pending-follow-up-plan/task-7-c2-fullsource.log.
Main/webTypeScript passed. Newaudioactualreadinessstillfalse; sourcecandidates
unimported. C2SHA989254884d7d3154adf53d33ac00f089b3db31ce4d3b0ed202ec84c71026a8f1.
Eight matrices/blueprint now81authored additions90remaining, allremainingare10
for eachChinese1–9. All7Englishcoursecandidates reach20 andChineseFoundation20.
Livecanonicalsource STILL17courses169lessons. NoDBseed,release/history/credit,
audio/export/producer,manifest/config,or runtime change. Native6HTTP200+pinned
model reverifiedowner19452; no processrestartthisbatch. Task7BASEb6dd107. P07/N10
andP08-P11 stillincomplete; goalactive, nofinalhandoff or publicpush.
NextChinese1–9. Existing authoringboundsread:Han1 80–140,2 140–220,3 220–320,
4 320–420,5 420–550,6 550–700,7 700–850,8 850–1000,9 1000–1200 (verify4/7/8
ifneededbeforetheirbatch). Originalspeakingmin/max1 20–140,2 35–200,3 50–280,
4 100–400,5 140–550,6 180–700,7 220–500,8 280–600,9 350–700. Minutes25/30/35/
35/40/45/50/55/60. ReuseChineseCandidatebuilder with foundationwrapper preserving
all17foundationoutputs; no duplicate builder. Shortwriting independentlyrequired,
paragraphs optionalonlyadvanced. Explicitpinyin citation/source spans retained.
After90authoring:phonetics-preservingintegration,freshseedactualreleasegate,
historicalaudio-source-safe singleexport/fullmedia validation/atomic340+publication,
thenP08–P11. Do not skipfoundations or substituteTaiLieu countsforapp lessons.


P07 Chinese1 authoring checkpoint 2026-10-19T13:49:23.178340+00:00:10newzh-1-11..20 combine with10originals
into20-unitcandidate. Readings85–100Hancharacters add20objectives,70questions,
30productive tasks and10source-boundper-characterpinyinmodels. Everyunit has12
vocabulary entries,pinyin/trilingual meanings,2teachingpoints2examples,fullVI/EN/ZH
renditions,2shortsentencetargets andspokenmodel20–140characters(actual28–37).
Contexts:weather/alternativeactivity,practicephonedigitcorrection,politerepetition,
foodpreference/order,classifiers,coatcolour+size,morningsequence,noticeactions,
required/existing/missingquantity,visitorintroduction,anddatedoutingmessage.
Choiceshave4distinctoptions withvariedpositions; typingkeysnotgiveninquestion.
AllselectedHanziwritingtargets haveactualstrokes/medians ininstalledlicenseddata.
No paragraph orbothinputmodesrequired. LocaleguideclauseswerepolishedtoclearVI
whilepreservingquotedChineselearningmaterial. Citationtone vsnaturalconnected
pronunciationstaysseparate; notmechanicalrewritingoflongthirdtonesequences.
ChineseCandidatebuilder nowreusedforFoundationandChinese1 viaexistingfoundation
wrapper. ALL17earlierfoundationJSONoutputsbyte-identical SHA5e06ce3a722bdd6acaca153f3a90981271721c49c54310b86eb8b5e1be3675d2.
English81-earliercandidatecountactually64EN+17ZHfoundation=81; all8previous
batchhashesunchanged. Newbuilderlevel1uses25minutes,20–140speakingbounds and
pinnedofficialHSKreference; Foundationkeeps20minutes,1–100andoriginalsources.
REDobservedbeforefileexistence. Actualstricteditor-schema/structural20-unitgate
andphonetics/length/stroke/oldcurriculumchecks21/21passed0fail0skip16623.8131ms.
Main/webTypeScriptpassed. Newaudioactualreadinessfalse; noexport/import/release.
PreviousFRESHFULL232/232160625.5022msbelongs toC2checkpoint961efc17 andpredates
thisnew2-testfile; no234/fullsuiteclaimforthisbatch. NewSHA83131e62c2c76351cd6f96a7c9a120e46e469b650a02aafd5e46c0775e57fa7a.
Nine matrices/blueprint now91authored additions80remaining (Chinese2–9,10each).
Live source STILL17courses169lessons. NoDBseed,release/history/credit,audio,
producer,export,manifest/config,orruntimechange. Task7BASEb6dd107. P07/N10andP08–P11
remainincomplete,goalactive,nohandoff/publicpush. MaterialsAI-authored andauthor-
checked, independentlinguistic/pedagogy/calibrationnotestablished.
NextChinese2extendexistingbuilderonlyasneeded (level2,30minutes,speaking35–200,
reading140–220Han). Tenobjectivesinblueprintpreviouslyread:latearrival+reason,
roomchangeproblem,routecomparison,invitationtime,difficultylearningexample,
以前/现在change,deliveryclarification,applianceinstructions,hobbyexperience,
groupoutingroles. Keeprequiredshortwriting; advancedparagraphstaysoptionalwhen
thosebandsareauthored. After80remainingauthoring:explicitphonetics-preserving
integration,freshseedgate,historicalaudiosource-retainingoneexport/fullmedia
validation/atomic340+release,thenP08–P11. Do notmark171doneoruseTaiLieucounts.


P07 learner-copy regression fix 2026-10-19T14:00:37.939744+00:00: source-list UI printed original authoring
notes verbatim and headingAuthoring references. This contradicted the user's
no-developer-notes goal and was found while reviewing newChinese2references.
NativeEN/ZH RED reproduced the old link text, then caught the remaining heading
after link-onlyfix. The final presentation uses concise localizednames for4exact
primarysourceURLs and References/Nguồn tham khảo/参考资料; allunknown titlesretain
their attribution. Existing frozenAPI sourcearrays/versions/texts/hrefs remain
unchanged; no release/content rewrite or language-semantic change. Evidence in
lesson-source-labels-evidence.json. Source2/2passed435.4554ms; native2/2passed16.2s,
eachtestingall3UIlocales375x812,0fail0skip. All6screenshots visuallyinspected. Main
andwebTypeScriptpassed. Build22.20s,JS539.95KB/171.15KBgzip; audiointegrityproof
3267sources/6535public-dist-Gitfiles/1,912,998,125bytes/108otherfiles allmatched
pinnedmanifestc069bd3a; noaudiochanged/noprivatedatatracked. Frontendchunkwarning
remainsinformational, no speculativebundlesplitting. PrimaryGF0025name verified
fromMOE page title withdirecturllib afterwebviewerredirectfailure.
P07authoredacceptedcountsSTILL91/80. Chinese2isinprogress: factoryextendedtolevel2
(30minutes,35–200spokenchars) preservingall27priorChineseoutputsbyte-identically;
newtestchinese-level2-expansion.test.ts RED; zh-2.ts ONLYfirstdraft11iswritten,
156Han/55spokenchars/14vocab/7questions/3tasks. Itresolvesmoduleimportsformain
TypeScript; nine drafts12–20remain. BothChinese2filesandfactoryedit
areuncommitted andmustNOTbe includedintheUIsource-labelcommit. Whole232source
passfromC2predatesthisUIandChinese1/2; no newfullsuiteclaimwhileChinese2gateRED.
Noaudio/export/producer/config/manifest/DBseed/migration/runtime restart/publicpush.
Goalactive,P07/N10/P08-P11 incomplete. NextcontinueChinese2remaining9thenall80
remainingauthoring,fullintegration/phonetics/historicalmedia/freshseed/releasegates.


## P07 Chinese 2 authoring checkpoint — 2026-10-19T14:16:24.700611+00:00

Ten additions zh-2-11..20 now form a 20-unit candidate with the ten original
Chinese 2 lessons. New readings contain 140–181 Han characters. They add 20
objectives, 70 questions and 30 required productive tasks: two short sentences
and one speaking task per unit (51–71 Han characters; declared bounds35–200).
All units have >=12 vocabulary entries with pinyin and three locale meanings,
two teaching points with two examples each, full VI/EN/ZH renditions and
source-bound per-character pronunciation. Topics cover late arrival, room change,
route comparison, invitation times, learning difficulty, before/now, delivery,
appliance instructions, hobby progress and group roles. No optional paragraph
or forced combined typing/handwriting was added to this band.

The existing candidate builder now supports band2, 30minutes and35–200 speaking
characters. All nine earlier candidate JSON hashes remain unchanged, including
Foundation and Chinese1. Source loading confirms explicit pinyin span alignment.
RED existed before authoring; the complete content gate then caught two typing
prompts exposing their answer character in explanatory wording (units13/15).
Those prompts were rewritten without weakening validation. New gate2/2passed
0fail/skip1140.4903ms. Affected source suites27/27passed0fail/skip18037.9742ms,
including prior Chinese curricula, phonetics, real Hanzi stroke data, structural
release validation and strict editor schema. Main/web TypeScript passed.
New audio readiness remains false, correctly preventing publication.

Ten matrices and blueprint now record101 accepted authored additions and70
remaining (Chinese3–9 ten each). Chinese2 candidate JSON SHA256:
38b5b1dfa52c31de0a81c8ebd514786de250f83f1ae09dc6dbae93a9106cdffb.
Canonical live source remains17courses/169lessons. These candidates are not
imported or seeded. Independent linguistic/pedagogical and exam calibration
is still unestablished; author checks are not expert certification. Latest
full-source232/232 evidence predates Chinese1/2 and the source-label fix; no
new full-suite claim here. Native observer freshly verifies sixHTTP200 and
pinned model under owner19452. No runtime restart, migration, audio export,
producer/config/manifest change, public deployment or push. Task7BASEb6dd107
unchanged. P07/N10 andP08–P11 incomplete; goal remains active.

Next: Chinese3 (220–320Han,35minutes,speaking50–280) then remaining bands.
Preserve explicit phonetics during canonical integration, validate fresh seeds,
retain historical published audio sources in the single later export, verify
full media and publish atomically before P08–P11.


## P07 Chinese 3 authoring checkpoint — 2026-10-19T14:27:39.433977+00:00

Ten additions zh-3-11..20 form a20-unit candidate with the ten originals.
New readings241–296Han add20objectives,70questions and30required productive
tasks, including two short sentence choices and spoken models76–83Han
(declared50–280). Every unit has12vocabulary entries, pinyin, full VI/EN/ZH
renditions, two teaching points with two examples, review and explicit source-
bound per-character pronunciation. Topics match the blueprint: rental omissions,
failed outcomes, advertisement/customer perspectives, opinion exceptions, fact
versus guess, an absent classmate's summary, a missing service step, conditional
commitments, a practical complaint and an action summary from two notices.
Fictional shop/notice scenarios are labeled in the actual readings. No paragraph
or both input modes is mandatory at this band.

Builder extended to band3,35minutes,50–280spoken characters, preserving all ten
previous candidate JSON hashes. RED existed before module creation; author
review and the content guard caught typing clues containing answer characters.
Final affected suites22/22passed0fail0skip19144.3096ms, including new2/2, prior
Chinese additions, all original Chinese1–3 units, publication coverage, real
Hanzi stroke assets and phonetic invariants. Main and web TypeScript passed.
New unrecorded models correctly remain audio-not-ready. No full-suite claim
replaces the older232source checkpoint.

Eleven matrices and blueprint:111authored additions,60remaining (Chinese4–9).
Chinese3 candidate SHA256c86204d6b028c3a6cc2ccfdf711f86566803ae80a9b34010a055408556e0cd4c.
Canonical source still17courses169lessons; candidates unimported and unseeded.
No migration/runtime restart, generator/config change, export, model run, audio
manifest/publication, public deployment or push. Independent linguistic,
pedagogical and exam calibration remains pending. Task7BASEb6dd107 retained;
P07/N10andP08–P11 incomplete, active goal continues.

Next: Chinese4,320–420Han,35minutes,speaking100–400. Existing Chinese4 baseline
was read:14+vocab, full translations, two pronunciation models and advanced
productive work. New short writing remains required and long paragraph work
will be optional, preserving the P02 rule. Author actual prompts/models before
claiming this gate. Then Chinese5–9 and final integration, preserving authored
phonetics, historical releases/audio, fresh-seed validation and one full-media
atomic publication before P08–P11.


## P07 Chinese 4 authoring checkpoint — 2026-10-19T14:48:15.458430+00:00

Ten additions zh-4-11..20 plus ten originals form a20-unit candidate. New
readings338–391Han, full VI176–207words/EN183–192words renditions,14vocabulary
entries each,20objectives,70questions,20source-bound pronunciation models and
40productive tasks. Required work is20short sentence targets and10speaking tasks
(100–113Han; declared100–400). Ten distinct extended paragraphs105–126Han are
optional and excluded from required completion, with100–400declared bounds.
Topics follow the blueprint: survey population, 就/才 conditions, research
introduction versus conclusion, competing delay explanations, evidence-based
character inference, technical mediation, learning recommendation fit, 未必/
不见得, a negotiated handover and a small pilot review. Invented data/shops/
software are labeled as classroom fiction in readings, not presented as real
external findings.

The reused candidate builder now has one small band settings table and supports
a second explicit sound and optional paragraph, not another parallel factory.
All111earlier addition JSON outputs remain byte-identical (all eleven prior
SHA256values unchanged). Each sound validates per-character pinyin/source spans.
Observed RED before the new module; the content guard and author review caught
answer-character leaks in typing prompts, fixed in the source without lowering
that guard. Real Hanzi stroke data checks cover all required writing targets.
Affected21/21passed0fail0skip18594.3004ms; main/web TypeScript passed.
FRESH FULL SOURCE242/242passed0fail0skip183267.8604ms after all changes, log
.superpowers/sdd/2026-10-15-pending-follow-up-plan/task-7-zh4-fullsource.log.
This supersedes the old232source checkpoint. It does not establish independent
linguistic/pedagogical review, exam calibration or new-audio readiness. Actual
media verification correctly reports new candidates not ready.

Twelve matrices and blueprint now121authored additions,50remaining (Chinese5–9).
Chinese4 candidate SHA256595645db0423ee3011b9cb4340139d521bb91d32776f73645b3f55c8482715b3.
Canonical source still17courses169lessons; candidates are unimported/unseeded.
Fresh observer confirms sixHTTP200 and pinned model under owner19452. No runtime
restart/migration, generator/config change, export/model run, audio publication,
public deployment or push. P07/N10andP08–P11 incomplete; goal active.

Next Chinese5:420–550Han,40minutes,speaking and optional paragraph140–550,
>=14vocab/two sounds; keep full EN>=200words/VI>=250words and paragraph alignment.
Its blueprint objectives: fictional agreement scope, news/report comparison,
narrator stance, lecture notes, language technology limits, formal request,
rhetorical concession, audience adaptation, cultural translation, conditional
recommendation with a review point. Chinese6–9 follow.

Final integration remains mandatory: preserve explicitly authored annotations
in withPhoneticAnnotations rather than overwrite with the legacy lexicon; only
legacy data may receive preserveExistingCurricula exemptions, while fresh340+
seeds must pass the real structural/media release gate. Candidate tests that
currently assert169/unimported status must deliberately transition to actual
canonical membership and real readiness, retaining original169preservation
checks rather than deleting their coverage. Keep old released audio sources in
one final export, stage/validate all assets and publish atomically.


## P07 Chinese 5 in progress — 2026-10-19T14:57:56.433541+00:00

Accepted counts remain121authored/50remaining. Chinese4 committed00c65629 after
fresh full242/242source pass0fail0skip183267.8604ms and main/web TypeScript.
Chinese5 is now in progress, not accepted or integrated: uncommitted new
zh-5.ts currently has ONLY drafts11–15, five of ten. New test
chinese-level5-expansion.test.ts observed RED before module creation; it still
requires all ten and must not be reported green. Builder adds only band5
[40minutes,140min,550max] using existing settings table. Prior twelve candidate
JSON hashes stay unchanged. Private report script still includes only twelve
accepted batches; do not add partial Chinese5 or change121/50.

Drafts11–15: fictional work agreement, news/report contrast, narrator stance,
lecture-outline notes, language technology limits. Each has two aligned
paragraphs,420–550Han(actual433–483), VI>=250words/EN>=200words,16vocab, two
explicit sound models, two required short sentences, one optional paragraph
140–550 and one spoken model140–550. Authoring diagnostics caught short spoken
models and typing-answer characters in instructions; sources were corrected,
including writing-key写 colliding with 只写汉字. These are source checks, not
independent expert review or a complete gate. Main/web types passed after
draft11 (not a fresh post15claim). No canonical import,seed,migration,runtime
restart,export,producer/config/audio/manifest/public deployment or push.

Next finish Chinese5 units16–20: formal request with workable alternative;
rhetorical concession versus factual agreement; adapt public information to
specific audience; cultural translation without universalizing one example;
conditional recommendation with explicit review point. Run actual complete
new gate/schema/phonetics/strokes/coverage and types, extend report tothirteen
batches only after allten pass (then131authored/40remaining), persist/commit.
Then Chinese6–9 and all final integration/media/publication/P08–P11 gates.
Current active goal remains incomplete; Task7BASEb6dd107 unchanged.


## P07 Chinese 5 authoring checkpoint — 2026-10-19T15:08:06.993125+00:00

Ten additions zh-5-11..20 now form a20-unit candidate with ten originals.
Readings433–497Han in two aligned paragraphs; full VI274–297words and
EN215–242words. Each unit has16vocab, two teaching points/two examples each,
two source-bound pronunciation models, two required short sentence targets,
one speaking model141–153Han and an optional extended paragraph141–153Han
(declared140–550). Total20objectives,70questions,20pronunciation models,
40productive tasks (30required,10optional). Topics match all ten blueprint
objectives: fictional agreement scope, news versus report, narrator stance,
lecture-outline hierarchy, language-tool limits, formal request, rhetorical
concession, audience adaptation, cultural translation and conditional review.
Fictional scenarios are marked in readings; no real-world legal rule, provider
benchmark or exam equivalence is invented.

Builder adds only band5[40minutes,140min,550max]. All twelve previous candidate
JSON hashes unchanged. RED preceded new module creation. Per-draft diagnostics
caught short spoken models, untranslated instruction fragments and answer
characters appearing in typing instructions (including写 in 只写汉字); source
wording/models corrected, not the guard. Complete new gate2/2passed0fail0skip
1374.3293ms before final VI guide polish. Final affected suites29/29passed
0fail0skip21870.7421ms after polish, checking all Chinese candidates, original
intermediate curricula, real stroke assets, strict editor schema, source-bound
phonetics and structural publication. Main/web TypeScript passed. Actual new
media readiness stays false. Latestfull242/242183267.8604ms is the Chinese4
checkpoint00c65629 and predates these two tests; no new244/full claim.

Thirteen matrices and blueprint now131authored additions40remaining (Chinese6–9).
Chinese5 candidate SHA256521ddeb6ef285d009861ac4c6fd9ac8c593cb200af38d8f3154310916800b8de.
Canonical source still17courses169lessons; no candidate import/seed. Native
observer rechecked sixHTTP200 and pinned model owner19452. No process restart,
migration, export,producer/config/model/audio/manifest change,public deployment
or push. Independent linguistic/pedagogical and exam calibration remain pending.
P07/N10andP08–P11 incomplete; active goal and Task7BASEb6dd107 retained.

Next Chinese6:550–700Han,45minutes,speaking/optional paragraph180–700,>=14vocab
and two explicit sounds. Full EN>=250words/VI>=320words, aligned paragraphs.
Objectives read from blueprint: shifting meanings of a term; competing research
explanations; professional process exceptions; literary viewpoints; editorial
negotiation; practical translation and responsibility; structured critique;
policy versus motivating example; feasibility/fairness response; decision brief.
Then Chinese7–9 and the phonetics-preserving canonical integration, fresh-seed
real release gate, historical-source-retaining one export/full-media atomic
publication and P08–P11. Never count candidate or TaiLieu totals as live courses.


## P07 Chinese 6 partial authoring — 2026-10-19T15:14:50.386274+00:00

Chinese5 accepted at ec7d77aa after29/29affected source checks21870.7421ms and
main/web TypeScript. Accepted counts remain131/40. Current uncommitted work:
ChineseCandidate bands adds6:[45,180,700]; newchinese-level6-expansion.test.ts
observed RED before new module; zh-6.ts has ONLYdrafts11–13, three of ten.
Reading bounds550–700Han(actual594–622); full aligned two-paragraphVI357–377words
andEN257–270words,16vocab, two sounds, short required writing, optional paragraph
and spoken models180–700. Firstthree models182–189Han; explicit pinyin span
alignment holds on source load, typing keys absent from prompts. Main/web
TypeScript freshly passed postdraft13. All thirteen earlier candidate JSON
hashes unchanged. Complete ten-unit Chinese6schema/media/stroke gate is still
RED/incomplete; do not count these drafts or claim a fullsuite pass. Report
script deliberately still lists only13accepted batches. Lastfull242source
checkpoint00c65629 predatesChinese5/6. Canonical source still17/169.

Draft11 detects shift in 自主 from learner choice to no outside help; draft12
summarizes a fictional self-selected study with competing method/selection/
time/familiarity explanations; draft13 explains a fictional editorial process
with a bounded parallel-work exception and retained prepublication checks.
VI wording fragments and short models corrected during author review. These
are not independent linguistic/pedagogical or exam calibration. No canonical
import/seed,migration,runtime restart,export,producer/config/model/audio manifest
change,public deploy or push.

Next finishzh-6-14..20: two literary perspectives on oneevent; negotiate edits
without unsupported claims; practical translation with responsibility bounds;
structured critique with explicit evidence standard; policy rule versus example;
extended feasibility/fairness response; concise source-based decision briefing.
Then actualcomplete gate+affected+types, add14threport (only then141/30),
persist/commit andcontinueChinese7–9. FinalP07integration/media/publication and
P08–P11 remainmandatory. Goalactive,Task7BASEb6dd107 retained.


## P07 Chinese 6 partial six drafts — 2026-10-19T15:22:21.181793+00:00

Still131accepted additions/40remaining, HEADec7d77aa. Uncommitted zh-6.ts now
contains SIXdrafts11–16, not three:11meaning-shift,12competing research causes,
13bounded editorial-process exception,14two literary viewpoints,15editorial
negotiation without invented numbers,16translation responsibility bounds.
New6band[45,180,700] andchinese-level6-expansion.test.ts remain uncommitted.
Complete10-unitgate stillRED/incomplete, so these six are not accepted,
integrated,seeded or published. Lastfull242sourcecheckpoint00c65629 predates
Chinese5/6; current acceptedChinese5affected29/29/types evidence inpriornote.

Per-draftsource diagnostics: reading564–622Han, two aligned paragraphs,
VI337–377words,EN252–270words,16vocab,two explicitpinyin sounds, requiredshort
writing,optionalparagraph180–700,spokenmodel180–700. Shortmodels and a short
ENrendition were expanded faithfully with missing source details and explicit
limits; VIinstruction fragments and B's acceptance typo corrected. Paragraphs
now182–197Han, spoken180–189Han. Main/webTypeScript freshpostdraft16 passedexit0.
This is not a complete schema/stroke/media gate or independent pedagogy review.
Report helper still13accepted batches; do not markChinese6complete or bumpcounts.

Next finish17structured critique with explicit evidence standard;18policy rule
versus motivating example;19extendedfeasibility/fairness response;20source-based
concise decision briefing. Afterall10:completegate,affected,types,extendreport
to14batches (then141/30),record/commit,continueChinese7–9. AllP07finalintegration
(phonetics preservation,fresh-seedrealvalidation,historicalaudio oneexport/full
validation/atomicpublish),P08–P11 remainauthorized. Noaudio/config/export/producer/
migration/runtime/publicpush changes; activegoalcontinues,Task7BASEb6dd107.


## P07 Chinese 6 authoring checkpoint — 2026-10-19T15:43:21.199625+00:00

Alltenzh-6-11..20 now complete a20-unitcandidate with ten originals. New
readings564–622Han in two aligned paragraphs; fullVI337–377words/EN252–270words,
16vocab perunit,20objectives,70questions,20explicit pronunciation models and
40productive tasks (20shortwriting+10speakingrequired,10extendedparagraphoptional).
Speaking180–189Han; paragraphs182–197Han; declared180–700. Topics follow allten
blueprint objectives, including bounded process/policy exceptions, competing
research explanations, literary perspectives, translation responsibility and
feasibility/fairness. Fictionaldata/processes explicitlylabeled inreadings.

Builder adds only band6[45,180,700]. Allthirteen previous candidateJSONhashes
unchanged. REDbeforemodule; completegate initiallycaughtlastspokenmodel172Han.
Added the source-based point that readers must know which confirmations remain,
notloweredmin. Finalaffected31/31passed0fail0skip21699.1108ms, including newgate,
allChinese additions,originalintermediateunits,strictschema,actualstrokeassets,
phonetics andcoverage. Main/webTypeScriptpassed. Latestfull242/242 checkpoint
00c65629 predatesChinese5/6; no248/fullclaimhere. Mediareadinessfornewmodels
correctlyfalse. Independentlinguistic/pedagogical/examcalibrationunestablished.

Fourteen matrices/blueprint141authored additions30remaining(Chinese7–9).
Chinese6SHA7e3940d3495c2adfb4d75853c30f2b71fe501bc8ad814a3dd83159c474143376.
Canonicalsource STILL17courses169lessons,candidatesunimported/unseeded. Native
observerfreshsixHTTP200andpinnedmodelowner19452. Norestart/migration,export,
producer/model/config/audio/manifest/publicdeployorpush. Task7BASEb6dd107,
P07/N10andP08–P11incomplete,activegoalcontinues.

NextChinese7tenadditions:700–850Han,50minutes,speaking220–500; verifyexisting
bounds/renditionsbeforebatch. Keeprequiredshortwriting,optionalparagraphs,
twosource-boundsounds. ThenChinese8–9 andfinalcanonicalphonetics-preserving
integration,freshseedactualreleasegate,historicalaudio-retainingsingleexport/
fullvalidation/atomicpublication,thenP08–P11. Candidate/unimportedtests must
transitiondeliberatelyatintegrationwhilepreservingoriginal169historychecks.


## P07 Chinese 7 authoring checkpoint — 2026-10-19T16:03:57.089344+00:00

Ten additionszh-7-11..20 plus ten originals form20-unitcandidate. Newreadings
745–820Han, threealignedparagraphs, fullVI450–481words/EN351–361words. Each
has16vocab, two teachingpoints withtwoexamples, twosource-boundpronunciation
models, tworequiredshortsentences, one speakingmodel225–244Han andoneoptional
paragraph222–255Han (declared220–500). Total20objectives70questions20sounds
40tasks(30required10optional). Allfictional/readingslabel来源甲/乙. Topicsfollow
blueprint:poem/paraphrase,impliedcriticism,technicalmediation,conflictingmemories,
metaphorlimits,proceduralappeal,culturalpreservation,uncertainnarrativetranslation,
loadedquestion,andinterview/documentintroduction. Originalpoemwrittenforthis
lesson,noexternalpoetrycopied. Appeal/policyscenariosfictional,nolegaladvice.

Builderaddsband7[50,220,500]; allfourteenpreviouscandidateJSONhashesunchanged.
REDbeforemodule. Perdraftchecks+authorreviewcaughtshorttranslations/models,
typingkeyleaksandunnatural隐意cloze(replacedwith隐含). Reviewed关系pinyinneutral
xiagainstguidewithsourcealignment. CompletegatecaughtlastENrenditionbelow350;
restoredsource-detailratherthanloweringgate. Finalnew2/2passed1305.7967ms,
affected28/28passed0fail0skip23342.1181ms; main/webTypeScriptpassed. Allshort
writingtargetsbackedbyactualHanzistrokedata,strictschema+releasecoverage+
phoneticschecked. Realmedia readinessfalse. Thisisnotindependentlinguistic,
pedagogical/examcalibration. Lastfull242/242checkpoint00c65629predates5/6/7;
no250/fullclaimhere.

Fifteenmatrices/blueprint151authoredadditions20remaining(Chinese8–9teneach).
Chinese7SHA b7527144611e1a27f6003293b4bfb76728f843a4516b1078188b45adc054e15f.
Canonical17courses169lessonsstillunmodified,candidatesunimported/unseeded.
NoDBmigration,restart,export,producer/model/config/audio/manifest/publicdeploy
orpush. P07/N10andP08–P11incomplete,goalactive,Task7BASEb6dd107.

NextChinese8(850–1000Han,55minutes,speaking/optionalparagraph280–600,full
VI>=500/EN>=400words,alignedparagraphs,>=14vocab/twosounds),thenChinese9.
Chinese8blueprintobjectivesread:unreliablenarrator;competingtranslations;
argumentassumptions/cohesion;twoconceptaudiences;changingconditionsrecommendation;
reported/freeindirectspeech;publicexplanationofdisputeddecision;language-based
criticalreview;contextualhumor;synthesispreservingdisagreement.
Afterall171authoring,explicitphonetics-preservingintegration,freshseedrealgate,
historicalaudio-source-retainingoneexport/fullmediavalidation/atomicpublication
thenP08–P11remainmandatory. Transitioncandidateunimportedtestsdeliberately;
preserveoriginal169history/editorrevisions/credits,notTaiLieucounts.


## P07 Chinese8 partial first draft — 2026-10-19T16:06:43.619602+00:00

Acceptedcounts151/20,HEADd375a787Chinese7. LatestChinese7new2/2passed1305.7967ms;
affected28/28passed0fail0skip23342.1181ms/main+webtypes. ItsSHA
b7527144611e1a27f6003293b4bfb76728f843a4516b1078188b45adc054e15f.
Chinese8isnowinprogress:builderadds8:[55minutes,280min,600max],uncommitted
newtests/chinese-level8-expansion.test.ts REDbeforemodulecreation,newzh-8.ts
currentlyONLYdraft11. DoNOTcountitacceptedorextend15batchreportyet.
Draft11unreliablenarrator:883Han,3alignedparagraphs,VI568words,EN403words,
16vocab/twosounds/sevenquestions/tworequiredshortsentences/optionallongwriting
292Han/spoken298Han(declared280–600).Sourceboundpinyinsourceloadworks,typingkey
absentfromprompt. Main/webtypesfreshpostdraft11passed. Completenewtenunitgate
isstillRED/incomplete. Lastfull242source00c65629predatesChinese5/6/7/8.

NextChinese8remaining12–20:competingtranslationsoforiginalpassage;argument
implicitassumptions/cohesion;conceptfortwoaudiences;changingconditionsrecommendation;
reported/freeindirectspeech;publicexplanationdisputeddecision;language-based
criticalreview;culturallymarkedhumor;debateoptionspreservingdisagreement.
Bounds850–1000Han/VI>=500words/EN>=400words/alignedparagraphs/speakingandoptional
paragraph280–600,55minutes,>=14vocab/twosource-boundsounds. Existingzh-level8-
curriculum.test.tsreadandconfirmed. Full10testbeforeacceptance,then16batch
reportand161/10counts,commit. Chinese9thenfinalintegrationandalllatergates.
Canonicalstill17courses169lessons; noseed/import,migration/restart,audioexport/
producer/config/model/manifest/publicdeployorpush. CurrentTask7BASEb6dd107.
Independentlinguistic/pedagogy/calibrationnotproven,P07/N10/P08–P11incomplete,
goalactive. Onefinalfreshwhole-followupreviewonlyP11,noagentsnow.


## P07 Chinese8 partial two drafts — 2026-10-19T16:09:09.876574+00:00

Still151accepted/20remaining,HEADd375a787. Uncommittedzh-8.ts nowhas ONLYtwo
drafts11–12,notone.11unreliablenarrator883Han/VI568/EN403/optional292Han/
spoken298Han.12competingtranslationsoforiginalpassage856Han/VI531/EN402/
optional316Han/spoken290Han.3alignedparagraphs,16vocab/twosounds/sevenquestions
/tworequiredshortsentencechoiceseach. Newtestchinese-level8-expansion.test.ts
REDbeforemodule,full10gate remainsRED/incomplete. Builderband8[55,280,600].
Sourceloadvalidatesexplicitpinyinalignment,typingkeysnotinprompts(postfix12
changed只写汉字to答案限一个汉字becausekey译leakedvia翻译too,nowpromptuses处理).
Main/webtypesfreshpostdraft12passed. Nochinese8reportyet(privatehelperstill15
acceptedbatches); donotcountpartialdrafts. Lastfull242source00c65629predates
Chinese5/6/7/8. CanonicalSTILL17/169,nocandidateimports.

Nextdrafts13argumentassumptions/cohesion;14complexconceptfortwoaudiences;
15recommendationunderchange/incompleteevidence;16reported/freeindirectspeech;
17publicexplanationdisputeddecision;18language-basedcriticalreview;19contextual
humor;20debateoptionspreservingdisagreement. Bounds850–1000Han/VI>=500/EN>=400
words,alignedparagraphs,requiredshortwriting,optionalparagraph+speaking280–600,
55minutes,twosource-boundsounds. Correctsource-derivedmodelsratherthanlower
limits. Completegate/affected/typesbefore16threport(161/10)andcommit.
ThenChinese9andallP07integration/media/freshseed/historygates,P08–P11.
Goalactive,Task7BASEb6dd107. Noaudioexport/producer/config/model/manifest,seed/
migration/restart/publicdeployorpush. Independentpedagogy/calibrationpending.


## P07 Chinese8 partial three drafts — 2026-10-19T16:11:49.841114+00:00

Still151accepted/20remaining,HEADd375a787. Currentuncommittedzh-8.ts ONLYthree
drafts11–13;notaccepted,published,seeded,orimported. Builder8:[55,280,600],
newtestchinese-level8-expansion.test.ts REDbeforemodule/full10gatestillRED.
11unreliablenarrator883Han,VI568/EN403,paragraph292/spoken298Han.
12originalshortpassage+competingtranslations856Han,VI531/EN402,paragraph316/
spoken290Han.13argumentpremises/cohesion866Han,VI531/EN400,paragraph~285/
spoken284Han. Allthree3alignedparagraphs,16vocab,twoexplicitpinyinmodels,
7questions,tworequiredshortsentencechoices,optionalparagraph+spoken280–600.
Lasttypedkeyleak衔接promptfixed(removes连接);写/译answersavoid只写汉字where
needed. FixeduntranslatedVIunknownfragment andrestoredsource-detailtranslations
ratherthanloweringgates. Sourcepinyinspanloadworks. Freshmain/webtypespost13
passedexit0. Nogreencompletecourseclaim. Privatehelperstill15acceptedbatches,
allpriorhashesunchanged;docsblueprint151/20unchanged. Lastfull242sourceat
00c65629predatesChinese5/6/7/8.

Nextunits14conceptfortwoaudiences;15conditionalrecommendationwithchanging
evidence;16reported/freeindirectspeech;17publicexplanationdisputeddecision;
18criticalreviewwithspecificlanguage;19contextualhumor;20debatesynthesis
preservingmaterialdisagreement. Bounds850–1000Han,VI>=500/EN>=400words,3aligned
paragraphsrecommended,16vocab,twoexplicit-sourcepinyinsounds,requiredshortwriting,
optionalparagraph+speaking280–600,55minutes. Finish10,actualnewgate/affected/types,
then16threport161/10onlyafteracceptanceandcommit. Chinese9thenP07finalgates
(explicitphonetics-preservingintegration,freshseedrealreleasegate,historical
audiosource-safeoneexport/fullvalidation/atomicpublish),P08–P11mandatory.
Noaudioexport/producer/config/model/manifest,DBseed/migration/restart/publicdeploy
orpush. Goalactive,Task7BASEb6dd107. Independentpedagogy/calibrationpending.


## P07 Chinese8 partial four drafts — 2026-10-19T16:14:06.986323+00:00

HEADd375a787,accepted151/20unchanged. Uncommittedzh-8.ts NOWONLYfourunits11–14.
11unreliablenarrator883Han/VI568/EN403/optional292/spoken298.12translations856Han/
VI531/EN402/optional316/spoken290.13argument866Han/VI531/EN400/optional~285/
spoken284.14concepttwolisteneraudiences880Han/VI529/EN405/optional309/spoken288.
Allfour3alignedparagraphs,16vocab,twosounds,7questions,twoshortrequiredwriting
targets,optionalparagraph+speaking280–600.14explainsfictionalqueue-reference
deduplication,notaproductclaim;technicaltestcasesareclassroomcontent,noactual
backendchanges. CorrectedshortmodelsusingoriginaldetailsandENrenditionwith
missingretellingcontext. Main/webtypesfreshpost14passed. Sourcepinyinspanload
works,typingkeyleaksnoneinlatestdiagnostics. Full10newgatestillRED/incomplete,
noacceptedcounts/reportchange(privatehelper15batches).

Next15changingconditionsrecommendation;16reported/freeindirectspeech;17public
explanationofdisputeddecision;18language-linkedcriticalreview;19culturalhumor;
20debateoptionsthatpreservematerialdisagreements. Same850–1000Han,VI>=500/
EN>=400words,alignedparagraphs,55minutes,requiredshortwriting/optionalparagraph
andspoken280–600,>=14vocab/twosourceboundsounds. Thenactual10gate+affected+types,
16threport161/10onlyafteracceptance,commit,Chinese9.
AllP07finalcanonicalphoneticspreservation,freshseedrealgate,historicalaudio
oneexport/fullvalidation/atomicpublishandP08–P11remainauthorized/incomplete.
Noaudio/config/export/producer/model/manifest,DBseed/migration/restart/public
deployorpush. Goalactive,Task7BASEb6dd107,lastfull242source00c65629predates5–8.


## P07 Chinese8 partial five drafts — 2026-10-19T16:16:31.265796+00:00

HEADd375a787,accepted151/20unchanged. zh-8.ts NOWONLYfive units11–15
uncommittedwithbuilderband8[55,280,600]/newtestchinese-level8-expansion.test.ts.
15changingconditionsrecommendation873Han/VI539/EN402/optional312/spoken285Han;
11–14metricsinpriornotes. Allfive3alignedparagraphs/16vocab/twosounds/7questions/
tworequiredshortwritingtargets+optionalparagraph+speaking280–600. Sourcebound
pinyinsourceloadworks. Fixedtypingkey备clue备选andrestoredfullENconfirmation
assignmentdetails,expandedworkedmodelswithsourceconditionsnarrowedverification.
Main/webtypesfreshpost15passed. Full10newgatestillRED/incomplete,notaccepted.
Privatehelperstill15acceptedbatches/blueprint151/20. Noaudioexportorproducer.

Next16reported/freeindirectspeechvswriterstance;17publicexplanationdisputed
decision;18criticalreviewwithspecificlanguage;19contextualhumor;20debateoptions
preservingmaterialdisagreement. Same850–1000Han,VI>=500/EN>=400words,aligned
paragraphs,55min,16vocab/twosounds,requiredshortsentences,optionalparagraphand
spoken280–600. Finish10thenactualgate/affected/types,16threport161/10onlyafter
accepted/commit,Chinese9. Lastfull242source00c65629predates5–8.
Canonical17/169unchanged;P07finalexplicitphonetics-preservingintegration,
freshseedrealreleasegate,historicalaudiooneexport/fullvalidate/atomicpublish,
P08–P11remainincomplete. NoDBseed/import/migration/restart,config/model/audio/
manifest/publicdeployorpush. GoalactiveTask7BASEb6dd107,independentcalibration
unestablished. Do notsubstituteTaiLieucountsorcountunfinishedcandidatesaslive.


## P07 Chinese8 partial six drafts — 2026-10-19T16:18:59.103158+00:00

Accepted151/20unchanged,HEADd375a787. Currentuncommittedzh-8.ts NOWONLYsix
drafts11–16;builder8:[55,280,600]/newtestchinese-level8-expansion.test.tsRED.
16reported/freeindirectspeech895Han/VI563/EN415/optional288/spoken299Han.
15changingconditions873Han/VI539/EN402/optional312/spoken285.11–14metrics
previousnotes. Allsix3alignedparagraphs/16vocab/twosounds/7questions/2required
shortsentencechoices+optionalparagraph+spoken280–600. Source-loadpinyinspans
match,typingkeysnotinprompts. Modelswereexpandedwithsource-basedknowledge/
subject/distancelimits,ratherthanminlowered. Freshmain/webtypespost16passed.
Complete10newgatestillRED/incomplete,notaccepted/imported/seeded/published;
privatehelperstill15acceptedbatches/blueprint151/20.

Next17publicexplanationdisputeddecision;18criticallanguage-basedreview;
19contextualhumor;20debateoptionsthatpreservematerialdisagreement. Same850–1000
Han/fullVI>=500words/EN>=400words/alignedparagraphs/55minutes/twosourcepinyin
models/requiredshortwriting/optionalparagraph+speaking280–600. Finish10then
actualnewgate/affected/types,16threport161/10onlyafteraccepted/commit.
Chinese9thenallP07integration/media/history/freshseed/fullpublicationgates
andP08–P11mandatory. Lastfull242source00c65629predatesChinese5–8.
Noaudio/export/producer/config/model/manifest,DBseed/import/migration/restart/
publicdeployorpush. GoalactiveTask7BASEb6dd107,independentpedagogy/calibration
unestablished. Onefreshwhole-followupreviewonlyP11,noagentsnow.


P07 Chinese8 accepted authoring checkpoint 2026-10-19T16:32:33.880997+00:00: ten zh-8-11..20 candidates, 856–941 Han,55minutes,20objectives/70questions/40tasks/20explicit-pinyin models. Each retains required short-sentence choices plus optional paragraph and speaking280–600characters. Full aligned VI/EN/ZH readings; fictional sources clearly marked. Final test caught short English rendition and productive models in unit20; restored source-based detail and clarified synthesis/authority, not lower gates. New gate2/2 passed1322.804ms; affected Chinese expansion/original8/coverage/phonetics24/24 passed7069.3179ms; main/web TypeScript passed. Candidate SHA a978481f946274608ddd6260bce523a58f94ed1b52e5254d2a782c831c58298a. All prior151candidate hashes unchanged. Matrices now161authored/10remaining,16courses reach20 in draft only. Canonical17/169 unchanged; new audio readiness remains false. No seed/import/audio/export/producer/model/config/manifest/restart/publicpush. Independent language/pedagogical calibration remains unestablished. Task7BASE b6dd107 unchanged. Next ten Chinese9 additions, then explicit-phonetics-preserving integration, fresh-seed real publication gate, historical audio retention/single export/full validation/atomic publication; P08–P11 remain authorized and incomplete.


P07 Chinese9 partial checkpoint 2026-10-19T16:51:11.155442+00:00: HEAD deefccb6 (Chinese8 accepted). Accepted matrices161/10 remain unchanged; live17/169 unchanged. Uncommitted zh-9.ts has ONLY7drafts11–17. New chinese-level9-expansion.test.ts RED observed before source existed, expects10 and is not green. Builder adds9:[60,350,700]; previous bands unchanged. Private .data/task5-probes/p07-zh9-partial-check.mts checks only present drafts against strict editor schema, pinyin, strokes, alignment, reading/model bounds and exposed typing keys. All7present drafts pass; main/web types pass. Units11allegory/literal1033Han VI893 EN627 models376/373;12selectedevidence1000/855/504 360/361;13registerpragmaticforce1012/807/524 376/361;14reportvsrecollection1008/820/527 370/362;15faircritique1015/775/506 358/365;16professionalmediation1004/782/505 367/365;17literaryintro1027/806/550 388/375. Each has16vocab,2source-bound sounds,7questions (6choices4options+typing),2requiredshortsentences plus optionalparagraph+speaking350–700. All3aligned full translations. Fixed key leaks意/准/补/责 in prompts and short models with source details, not lower gates. Partial helper is NOT a course/publication gate. No new report yet; helper still16acceptedbatches.
Next18cross-cultural analogy limits for2audiences;19synthesis separating causes/criteria/choices;20revise nuanced position after substantive objection. Need1000–1200Han,VI>=600words/EN>=500,60minutes,16vocab,2pinyin models, requiredsentencechoices/optionalparagraph+spoken350–700. Finish10 then real new test/affected/types/reports171/0/commit. Then mandatory P07 phonetics-preserving canonical integration, real freshseed release gate, historical audio retention/single export/full quality/atomic publication and P08–P11. No process/restart/DBseed/audio/config/producer/manifest/publicpush changes. Task7BASE b6dd107 unchanged. No finalhandoff, independent pedagogy/calibration still unestablished.


P07 Chinese9 accepted authoring checkpoint 2026-10-19T17:02:04.912589+00:00: all10zh-9-11..20 combine with10originals into20-unitcandidate. Readings1000–1064Han,60minutes,VI731–893words/EN504–627words/3alignedparagraphs.20objectives/70questions/40productive tasks/20explicit-source pinyin models.16vocab each,2requiredshortsentences,optionalparagraph+speaking350–700Han. Topics follow blueprint:allegory,selectedevidence,register-force,report/memory,faircritique,professionalmediation,literaryintro,cross-culturalanalogy,causes/criteria/choices,andreasonedrevision. Allsource scenarios fictional, noactual legal research/product rules asserted. RED before source existed; partial1–9 never accepted as complete. Gates caught exposed keys and short models/renditions; source-based details restored. Copied test speaking bound erroneously280–600 was corrected to the pre-existing Chinese9 requirement350–700, not a lowered gate. Newtest2/2 passed1250.0792ms. Main/webtypes passed. FRESHFULLSOURCE252/252 passed0fail0skip188613.8709ms, log.superpowers/sdd/2026-10-15-pending-follow-up-plan/task-7-zh9-fullsource.log. Private partialchecker now10/10 strictschema/pinyin/strokes/tasklength/typing checks, not publicationproof.
CandidateSHA ecded1dcb4976ff8501de5a791892be010034367d509e97ee78359ea9dbcb920. Prior161candidate hashes unchanged.17matrices/blueprint now171authored/0remaining; all17courses have20-unitcandidate. Canonical still17/169; newaudioactualreadinessfalse. Independent pedagogical/language/examcalibration unestablished. Preintegration source snapshot.data/task5-probes/p07-preintegration-canonical.json saves169lesson/writing objects and17courses:lessonSHA523683e9e6e7821478f3362bd62b7408dc3a7f55e4b9b073aea5245ce62f5519;courseSHA78cc399296c39dc80854ad1de6cf946a7de2dd57dab58670dad1245dae5995b3. Native6HTTP200+pinnedmodel reverifiedowner19452, no restart.
Nextmandatory P07 integration: preserve authored explicit annotations rather than overwrite via oldlookup; retain169IDs/history/credits and actor-edited revisions; add missing provenance as metadata revisions with history; fix freshseed legacy exemption via real content/media gate; preserve historical source catalog in singleexport, fullmedia validation/atomicpublish and realnative340+course/locales/admin/easyhard verification. AppliedSQL Learning008/009/Tutor005 frozen. P08–P11 remain authorized/incomplete; Task7BASE b6dd107 unchanged. No DBseed, migration/restart, audio/export/producer/config/model/manifest/publicpush this batch. Goalactive; authoring complete is not P07 completion or finalhandoff.


P07 authored phonetics preservation 2026-10-19T17:03:24.608492+00:00:3new regression cases RED before fix. withPhoneticAnnotations now validates supplied spans/hash/notation first, returns fully annotated lesson without revision churn, preserves valid authored items in a mixed lesson, and enriches only missing items. Stale/empty supplied data fail closed, not guessed/replaced through the legacy dictionary. Cases cover new EN C2 and ZH9 source models, valid alternative student IPA, mixed/legacy output, invalid coverage and changed source. Focused15/15 passed0fail0skip18743.8601ms, main/webtypes passed. Preintegration17/169 source hashes unchanged (lesson523683e9...,course78cc3992...). FRESHFULL252/252 belongs to prior dc63baa0 authoring checkpoint, before this9-line behavior fix; do not report255full. No canonical expansion import, source/audio export, DBseed/migration/restart/config/model/producer/manifest changes. All171candidate units authored/unpublished. Next real fresh-seed gate and complete canonical/provenance/history integration, single historical-catalog-safe audio export/full quality/atomicpublish, native340+verification, thenP08–P11. Goalactive, Task7BASEb6dd107 unchanged.


P07 canonical integration IN PROGRESS 2026-10-20T00:43:15.436898+00:00: HEADc5b6a4a1; uncommitted content.ts now exports340lessons/17courses20each. New expansion/index.ts aggregates171authored units. annotatedLessons preserves original169post-phonetic source; provenance.ts adds truthful AI-SYNTHESIZED author-check metadata as +1revision only to these169; new candidates unchanged. seed-revisions.ts adds oldannotated→metadata enriched pairs to preserve history, actor edits still protected by existing CAS. New canonical2tests RED thenGREEN649.8741ms prove340unique IDs/20distincttexts each/actual structuralrelease gate(allmedia stubtrue explicitly structural only), full original learning content unchanged except version/provenance and exactseedhistory pairs. This does NOT prove audio/runtime/publication.
Freshseed regression RED showed17unverified courses incorrectly receivinglegacy exemption. Minimal fix: courses inserted published=false and preserveExistingCurricula ONLY before seeds; removed postseedpreservation. New freshbootstrap test3combinedGREEN6003.9104ms proves0legacy exemptions/catalog0withunreadyaudio/all340editable drafts. Ruling: freshseed never auto-publishes; administrator must use existing real content+byte-media publicationgate. Existing published courses are preserved BEFORE seeds and no appliedSQL is edited. Positive freshpublication and trueexisting-DB preservation tests still needed. Main/webtypes freshpostintegration status in task-7-canonical-types.log; inspectactual exit before claim.
IMPORTANT: integration intentionally makes old authoring-stage tests stale. Need adapt17expansion testfiles: exclude currentbatch IDs from seen-set baseline, compare originals by positions<=4ENFoundation/3ZHFoundation/12English/10Chinese, assert canonical membership rather than absence. Preserve all content gates; missing-media tests should use explicit emptytemp publicRoot rather than assume deployment's audio alwaysunready. Remove original-provenance fixture overrides now realmetadata exists. Phonetics tests compare oldannotatedLessons, not newlymetadata canonical; all340 pron items stillvalidated. Lastfull252 belongs dc63baa0 beforephonetics+integration, notcurrenttree. No fullsuite greenclaim now.
Next testcompatibility: ~82createLearningApp/Repository references across source tests. Do NOT weaken production freshgate just to pass old12/10lesson fixtures. Proposed explicit test-only legacyfixture wrappers can install source169legacy-sized snapshots to exercise old behavior while direct production bootstrap tests exercise realnew20publication. Auditallcallers first; no runtime auto-test mode/envbypass or guessed audio readiness. Testfixtures must stay testonly and preserve semantic coverage. Need positive actualfreshpublish/unready/corruptmedia and oldexistinghead/enrollment continuity, then source/native tests.
NativeQA remains lastloaded169(no hot learning restart),owner19452,6HTTP200+pinnedmodel recentlyverified. NO DBseed/native restart/migration/audioexport/config/model/producer/manifest/publicpush performed. Private p07-report-english-candidates.ts and p07-snapshot-canonical.mts assume169baseline; do not blindlyrerun now. Savedpreintegration JSON still authoritative full169/17snapshot, SHA523683e9.../78cc3992.... All171 authored, reports171/0 frompreviouscommit; source340uncommitted NOT published. Singleexportmustretainoldhistoricalaudiocatalog; old169versionedphonetics/provenance+adminedits/credits/history must survive; realmedia/fullquality/atomicpublication/native340all17/locales/easyhard/admin andP08–P11 remain incomplete. Task7BASEb6dd107; goalactive, no finalhandoff.


P07 integration follow-on 2026-10-20T00:51:32.394540+00:00: uncommitted canonical340/17x20, sourcelegacy169 metadata revisionchain proof remainsGREEN. Fresh courses nowseedpublishedfalse; only preexistingpublished data grandfatheredbeforeseed. Rulingfreshinstall requires actualadmin publish through existing realgate, no automatic syntheticadmin/system identity. Direct production bootstraptests prove0legacy/catalog0/all340drafts; real pre007fixture migrationtest proves completed/goals/explanationlocale/placement/pinyin preserved, frozen2oldunits unchanged includingversion10actor edit, only1oldhead and no newcourse exemptions acrossrestart. Combinedbootstrap+actualrecorded20adminpublication3/3 passed11316.2944ms, actualbyte verifier used, policycurriculum-v1, onlyexplicitlypublishedcustomcourse public. No canonical realcoursepublication claim.
Updated17expansiontests forintegration: excludeownIDsfromuniquenessbaseline, retainoriginalpositionbound4/3/12/10, realcanonicalmembership, remove17mockedprovenanceoverrides, missing-media check usesemptytemporarydirectory via tests/helpers/curriculum-media.ts, rmdir nonrecursive. All38expansion+canonicaltests passed7971.2466ms. Test-onlyexisting publishFixtureCurriculum nowexplicitly setscoursepublishedtrue; new tests/fixtures/legacy-curriculum.ts wrappers installonlyoriginal169IDsastrustedtinyheads for unrelated legacyworkflow tests, skippingexistingheads. No production test-mode/env/media bypass. 14testfiles nowexplicitlegacyfixtureimports(including diagnostic afterfullrun failures); tests originally using directcustomrecorded20publication remainproductiondirect. learning.test.ts hasdynamicimports:5nowlegacyfixture, readinesscheckbox case remainsproductiondirect. All6learningtests passed23530.9154ms afterfix. Authoredphonetics tests compareannotatedLessons insteadcanonicalmetadata; full340phonetics compareoriginalversion+2 vsnewversionunchanged. Main/webtypes lastpassed.
CURRENTFULLSOURCE running handle81828, log.superpowers/sdd/2026-10-15-pending-follow-up-plan/task-7-canonical-fullsource.log, began before2latesttestfixes. KnownfailedHTTPpublication expectedincompletebutsource20nowcomplete: fixedpayloadrequired19(not weaken gate); diagnostic6scenarios lackedfixtureheads: fixedimporttol egacywrapper (actualpathlegacy-curriculum.js). Letcurrentrunfinishandinspectallerrors; then appropriatefocusedrerunandfullsourceagainonceallfixesdone. LastfullGREEN252 belongsdc63baa0 beforethesechanges. Earlieraffectedhandle11320finished1beforelearningdynamicfix;handle53347learningfinished0;16334bootstrap/publicationfinished0. No currentotherPTYjobs. Needupdaterecordwithfinalactualcounts.
AudioexportNEXTaftercurrentgates. scripts/export-audio.ts currentlyonlycurrentlessons, overwritesinput and dedups bylanguage:text(last wins). Mustretain allhistoricalpublished3267inputtuples/IDs, merge current340 and frozen-sourcehistories, assignnewdeterministicIDif sameoldIDhaschangedtext (do notretarget). Suggestminimalpure scripts/audio-catalog.ts+TDDcases forretention/collision/sourcecoverage/malformedinput, CLIretain/history flags. NO exportyet. Generator .data/task5-probes/watch-full-qwen.py uses .data/tools/audio-python/python.exe scripts/prepare-qwen-audio.py --config .data/task5-probes/qwen-catalog-native-config.json --input scripts/audio-input.json --output .data/qwen-catalog. Oldwatcherhasbroadtaskkill timeout; do NOT blindlyrerun it; ownnewboundednativeprocesswithbirthchecks. StableconfigsectionsmodelCache/englishDirectory/qwen/mfa; qwenlocal1.7bcustomvoice speaker serena, MFA pinnedmandarinv3. Do noteditmodel/configorstartduplicateproducer. Existingoldattempt15exit1073807364ishistoricalnotcurrentfailure; priorfullaudioactuallypublished c069... proofalreadyexists. Needrevalidatecurrentliveness beforeproducer, safeGCnoPIDreusekills.
NativeQA remains169/owner19452(no learningrestart),source340uncommitted notpublished. No DBseed/native restart/migration/export/audio/config/producer/model/manifest/publicpush. AppliedSQL008/009/Tutor005 frozen. Stillneed singlehistorical-safeexport/fullstagedquality/atomicpublication/native340+17course/locales/easyhard/admin/historychecks, thenP08–P11 andonefreshreview. Task7BASEb6dd107;goalactive/no finalhandoff.


P07 canonical integration VERIFIED SOURCE checkpoint 2026-10-20T01:00:19.781140+00:00: all340canonical lessons/17courses20each, original169learningcontent byte-equivalent except +1provenance revision, exact169historypairs retained;171authoredexplicitphonetics unchanged. Freshseed nolegacy exemption, published=false drafts; preexistingpublished heads/enrollments frozen BEFORE seed. Realpre007migrationtest preservescompleted/goals/locale/placement/pinyin,old2unitversions andversion10actor edit, only1oldhead acrossrestart. Actualrecorded20publicationtest showsadminrealcontent+WAV/timing/hashgate,curriculum-v1,onlyexplicitcoursepublished; no checkbox/media bypass. Test-onlylegacyfixtures preserveoldworkflow coverage, notproductionactivation.
Firstfull259run had250pass9fail213953.2999ms: HTTPtest nowhad20complete so expectedstructuralerrorwrong(fixedexplicit19);6diagnosticcasesneededexplicitlegacyheads;2versionhistorycasesneededretainandassertnewmetadatarevision4/5. Focusedall22passed49574.3907ms. SeconddeliberateFRESHFULL264/264 passed0fail0skip217961.3111ms, log.superpowers/sdd/2026-10-15-pending-follow-up-plan/task-7-canonical-fullsource-final.log;main/webtypes passed. Includes5newaudio-cataloghistory cases. Scope is source/isolatedtestDBs, notnewnativecoursepublication.
Audioexport tooling now purebuildAudioCatalog+CLI: retainoldtupleorder/IDs, dedup exactlanguage:text, deterministicsha256suffix forchangedtextcollidingID, optional frozenhistorical lessons, validatebeforewrite, bounded32MiBinput, exclusiveownedtempfile+atomicrename. PrivateCLItest provesretained/history/currentmerge andrealproducerinputunchanged. Noactualexport/producer/config/model/manifest changes.
ReadonlyownedPGaudit2026-10-20T00:56:27.532Z exports169frozenlessonversionsonlyfrom17canonicalcoursepublishedheads; excludesfixturecourses/drafts. History.data/task5-probes/p07-publication-source-history.json SHA84b96f07c71af2d0e6436ee2d975f03fe85e009ff3515d103e5dd89d6f6e275b. Existing3267inputSHA6daaa5ff60eff83a180aec61d0b90a01de844461c27f69b043f415ac13814fab retained, planned5751(+2484)new, plannedinputSHAdb2be7d1e5f5a48273c209a1f1dc62ec9a3466dfe37782447ecdda4e05a6f0f7. PublicmanifestSTILLc069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546. Nativeaggregate760enrollments703results46sealedreleases reflectsownQAadditions sinceold718/653, notdataloss; canonicalfrozen169 scope separate.6HTTP200+modelpinverifiedowner19452,no restart or mainDBmutation.
NEWACTUALPREPRODUCTIONGATE: read-onlylexiconplan5751entries(en2131/zh3620),7749Qwenchunks2142nativechunks,24sources lack11acousticcharacterlabels:匙咨惩抚摧洇浆盲衍逻钥. (Earliercommentarysaid12;actualunique count11.) Plan.data/task5-probes/p07-audio-lexicon-plan.json;noTTSlaunched. StablebaseconfigSHA0050d3b9725be3ac222a5a2d22ed5338f8d9be26aa5c53da1c27e13842f838da. BaseMFAexpandedchar dictSHAdecc806248c1ff59f87ad103c84794a68f5621ce2c8d4197010e3733c71b864e,originalnativeofficialdictSHA0881d4e338e26509d022992cb5b897ead24a176448f534481238cb3a7fe949f0. Existingderive-mfa-character-pronunciations.py canextractexactnativewordphonepartitions, but don'toverwriteoldproof/config/dict. Needverifycorrectreadings especially钥匙neutral匙,惩chéng,洇yīn;source-scoped newdictionary onlyfor24newtexts keepsold3267cacheidentities. Currentdictionary_for onlyspecialcase诘 originalsingleterm IDzh-9-09-vocabulary-11, noneofnewexpansiontextscontain诘. identity(config) hashesworkers/mapper/transport/context/model butnotprepare-qwenmainorentireconfig,so newexplicitper-sourcelexiconmapping neednotinvalidateoldcache. Don'tglobalreplacebaselexicon/hash andforceoldresynthesis. AddRED→GREENguardtestsfornewscopedlexiconselection/hashsourcebinding, retainoldspecialcase. Pinnewconfigcopy, nevermodifyoldconfig/model. Needactualforcedalignment+voicequality proof, notmerelylexiconcoverage.
Next11-labelphoneticreview/derivation/scopedgate,thenSINGLEactualretainedinputexport(afterprovefreeze source+config/processownership),oneproducerreuseoldcache,fullstagedqualityverification/atomicpublicmanifest,ownednativeDBbackup+safeupdate/real340+17courses/easyhard3locales/admin/historyverification. P08–P11 remainauthorized/incomplete;Task7BASEb6dd107;no finalhandoff.


P07 audio source checkpoint 2026-10-20T01:13:03.435756+00:00, HEAD9ea197f2. Single ACTUAL5751-source inputexport completed underexclusivepreparationlocks; retained3267tuples/IDsunchanged,2484new. InputSHAdb2be7d1e5f5a48273c209a1f1dc62ec9a3466dfe37782447ecdda4e05a6f0f7; publicmanifestSTILLc069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546. Backup.data/backups/audio-input-pre-p07-20261020T010502Z.json SHA6daaa5ff60eff83a180aec61d0b90a01de844461c27f69b043f415ac13814fab.
11missinglabels nowcoveredbyreviewed11phoneticentries/24exactsourcehashes, primaryMOE鑰匙yàoshi/懲罰chéngfáandpinnedUnicode17Unihan corroboration(notnationalstandard/latestclaim), exactpinnednativeMFAwordslices;洇yīnderivedfromhomophone因explicitly. Reviewfile scripts/audio/curriculum-lexicon-review.json SHA0055fd4b0d19f52fc087db4fdce9e200a0b92e5088f7149afaed913c4c2739b0. Compiler scripts/compile-curriculum-dictionary.py checksbase/nativepins,derivations,ID/hashscopeandwritesnewimmutableoutputs;source dictionary selectorfailsstale/malformed/foreignlanguage andkeepsoriginal反诘restriction. Node5catalogtests postexport pass1025.64ms;Python76run0fail7skip2.046s;9scopedselector/compilercasespass. FullNode264/264sourcepass belongsbc24a5ba(beforeinputexport),notfullnewmediareadiness.
Compileddict.data/task5-probes/p07-mfa-expanded-character.dict SHA1c3377e58d4102b2598899efbb5a3ebd161bd6de7c6989d2642ccb7ce4a73c83;newconfig.data/task5-probes/p07-qwen-catalog-config.json SHAee350999bab8a5e8e2617dced4328c2111ac298ba641cd586479e9dc0402740f;oldconfigSHA0050d3b9725be3ac222a5a2d22ed5338f8d9be26aa5c53da1c27e13842f838da unchanged. All3267olddictionarychoicesandvoicepipelineidentityunchangedproofp07-dictionary-reuse-proof.json. Full5751planning0fail7943Qwen/2142nativechunks0gaps(p07-audio-lexicon-plan.json). docs/curriculum-audio-scope-evidence.jsonrecordsproof. No actualsynthesis/acoustic/voicequality ornewpublicpublicationclaim.
ResourcepreflightRTX3050Ti4GiB3555MiBfree,15.36GiBRAM5.32free,D93.68GiBfree. NoactiveQwenproducer/workerinverifiedCIMsnapshot. NativeQAowner19452/6HTTP200+pinnedmodelrecentlyverified;mainDB760enrollments703results46sealedreleasesincludesownQAfixtures,canonicalhistory169scopedversionssaved. No mainDBseed/restart/migration/publicpush. NEXTlaunchONEbirth-checkedproducerusingnewconfig5751inputtoexisting.data/qwen-catalogwitholdcache;neverblindlyreuseoldwatcherbroadtaskkill. Needfullstagedtranscript/PCM/edge/acousticvalidate/atomicpublish,thenlosslessnative340+17course/easyhard3locale/admin/historychecks;P08–P11stillauthorized/incomplete. Task7BASEb6dd107;goalactive.


P07 actualaudio producer STARTED 2026-10-20T01:14:46.171502+00:00. Unifiedsession36082; attempt1 nativeproducerPID19700 birth2026-10-20T01:13:57.437635+00:00; managerPID11228 birth2026-10-20T01:13:57.345129+00:00. Owner.data/task5-probes/p07-qwen-catalog-owner.json, log.data/task5-probes/p07-qwen-catalog-attempt1.log. Frozen5751inputdb2be7d1...andnew24sourceconfigee350999...,output.data/qwen-catalog,originalcachepreserved. Parentwaiterusesactualnativeexit,recordscompletion; no broadkillor timeoutrestart. Pollsamehandle/session/nativebirth; timeout isnotdeath. No otherproducerwasliveinCIMpreflight.
Publicmanifeststillc069... (stageguardoutsidepublic). No newmanifestpublished, no mainDBseed/restart/migration. Source17/340 integrated,authoring171/0;nativecanonicalheadsstill169. Actualsourceinputexport5751/3267retained/2484newdone,11lexiconlabelsresolved(scope24exacthashes). Fullplanning5751zeroerrors7943Qwen2142nativechunks;9compiler/selectorcasesandPython76run0fail7nativeoptinskips,Node5postexportpass;lastfullNode264/264bc24a5ba. Humanindependentlanguage/pedagogy/calibrationunestablished.
Nextwaitandobserveactualproducer; iffailureinspectexactnativeexit/log/resumeonlyafterrealterminalproof,keepoldassets/config. Needfullstagedsource/transcript/PCM/edge/acousticverification thenatomicpublicaudio+build/integrity,losslessnative340+17coursesalllocales/easyhard/admin/history;P08–P11stillauthorizedpending. GoalactiveTask7BASEb6dd107. Do notmarkcompleteorfinalhandoff.


P07 post-publication gate preparation CHECKPOINT 2026-10-20T01:39:15.494359+00:00. Producer attempt1 PID19700 birth2026-10-20T01:13:57.437635+00:00 remains live; manager11228/session36082 unchanged. Latest completed-source position3983/5751, last en-c2-20-writing-extended-model; next Mandarin generation is active (owned Qwen native child14508, GPU utilization observed27%, bounded log now438bytes). Source-position counts do not establish final alignment/publication. Public manifest stillc069bd3ab47024c88aff441357412f5e4cb33ba93ccdfb7395123c7707d7a546. No frozen source input/config/generator/model changed, no duplicate producer/restart/native seed/publication.
Prepared private read-only p07-verify-retained-audio.py: refuses a matching live owner, requires same-attempt successful native exit, exact5751source order, unchanged3267asset DTOs and real staged/public retained file hashes. Python compile passes and real live-owner refusal observed; actual retention verification has NOT run. p07-canonical-preservation.mts snapshots22Learning tables, native databaseOID/postmaster/host/port and row hashes; before/after no-change trial passed. Actual native totals760enrollments703results468lessons856revisions include owned QA additions, not canonical course count. Restricted application role cannot read data_directory; did not escalate permissions. Replaced that probe with permitted host/port/postmaster-start plus exact local pg-core PID-file verification; inet host() strips /32. New before1792460204829/after1792460324632 JSON proof files kept private. This is a tool trial, not proof of a future seed/update; take a fresh baseline/backup at actual integration. Old p07-core-learning-before/after migration proofs NOT overwritten.
Actual native catalog test RED: previous assertion3267 failed against frozen5751input. Updated native-only test checks exact5751orderedtuples/inputSHA,3620Mandarin items and24exact reviewed ID/text hashes + scoped dictionary provenance, preserving oldrare反诘 rule. Playback boundaries now both first/last across ALL17courses, including2foundations; retain percentage/mixed/rare original regressions and actual WAV HTTP200 proof before metadata checks. Removed duplicate zh-6-01 case generated by overlap. Updated catalog test remains intentionally RED at the REAL publication gate: public3267 != expected5751, not bypassed or called green. Types, formatting and git diff checks pass. No playback/browser acceptance claim until staged/fullpublication/native refresh. P07 active; Task7BASEb6dd107; P08–P11 authorized/pending. P08 contract preflight remains preparation only; noTask8BASE or feature implementation. Independent pedagogy/calibration unestablished; no finalhandoff/publicpush.
