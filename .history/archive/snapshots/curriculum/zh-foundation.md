---
status: historical-snapshot
superseded_by: docs/curriculum/README.md
owner: curriculum
last_verified: 2026-12-19
---

# Mandarin foundation authoring

Original simplified Chinese material for courses zh-1, zh-2, zh-3.
Each module exports course and lessons; lesson IDs zh-N-01 through
zh-N-10, positions 1–10 and version 1 are stable. Numeric difficulty is
the global tier 1, 2 or 3. All readings request zh-CN audio.

The Ministry of Education's
[GF0025-2021 announcement](https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html)
is the framework reference. The authoring sequence uses communicative tasks,
characters, vocabulary and grammar together. These thirty units do not claim
to exhaust the standard's lexical inventories or establish proficiency,
exam equivalence or certification.

| Position | Chinese 1                                                    | Chinese 2                                                  | Chinese 3                                                           |
| -------- | ------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------- |
| 01       | Initials, finals, aspiration, tones, neutral tone, greetings | Completed events and changed situations: 了                | Result complements and deadline clarification                       |
| 02       | Strokes, components, radicals, 这/那/什么                    | Experience versus a particular event: 过                   | Directional complements and speaker reference point                 |
| 03       | Pronouns, 是/不是/吗, 也/都                                  | Ongoing activity versus maintained state: 在/正在/着       | Potential complements, audibility versus understanding              |
| 04       | Family, ownership 的, 没有, topic 呢                         | 比, measured differences, 没有 comparison                  | 把 with identified objects, outcomes and locations                  |
| 05       | Numbers, dates, time, 两/二, 几/多少                         | 会/能/可以, intention and future arrangements              | 被, optional agent, observation versus blame                        |
| 06       | 有 versus 在, location words, 张/把 classifiers              | Travel, serial verbs, estimates and route labels           | 因为/所以, 虽然/但是 and limited evidence                           |
| 07       | 不 versus 没, information questions and 还是                 | Shopping, 有点/一点, short actions and exchange conditions | 如果/就 versus 只有/才 and revising a backup plan                   |
| 08       | Food orders, serving classifiers and payments                | Health communication, onset and seeking help               | Invitations, needs, polite refusals and diverse household practices |
| 09       | Directions, sequence and location versus movement            | Degree 得, repeated verbs and requests for repetition      | Workplace audience, language, deadline and source clarification     |
| 10       | Routine capstone, frequency and 或者                         | Day-trip planning with aspect, comparison and conditions   | Integrated event report, recovery and a bounded next trial          |

10 October correction: all thirty units now have full VI/EN reading translations
and source-exact Chinese renditions, published additively at source version 2.
[Release and data-preservation evidence](foundation-renditions.md) supersedes
the earlier condensed-support description. Original target readings and audio
remain unchanged; old revisions and learner work are retained.

Each unit has an original contextual reading, full VI/EN translations and the
original Chinese passage, at least two objectives, explanatory teaching points
with Pinyin examples, 12–14 vocabulary entries with Pinyin and all three
meaning locales, seven questions, two pronunciation guides, writing and
speaking tasks with models and three self-review criteria, and delayed
review prompts. Reading translations retain all turns, narration and conditions.

Measured material: 30 readings; 380 vocabulary entries, 375 distinct terms;
210 questions (180 choice, 30 typing); 61 teaching points; 122 translated
Pinyin examples; 60 pronunciation guides; 60 productive tasks. Readings
contain 84–112, 142–188 and 222–297 Han characters respectively. Choice
answer positions are distributed 21/19/20, 20/19/21 and 20/20/20 within
the three courses. Distractors include alternatives in the story,
common word-order/particle mistakes, scope errors and unsupported conclusions.

Pronunciation notes distinguish citation spellings from common connected
speech, including nǐ hǎo versus ní hǎo, third-tone sandhi, 一/不 sandhi
and context-dependent neutral tones. Articulation is described as a practice
aid, without fixed tongue-position absolutes or acoustic scores. Health
material teaches reporting concerns and consulting a clinician; it gives
no diagnosis, dosage or treatment protocol.

Verification:

- The missing curriculum made the focused coverage tests fail before authoring.
- A later meaningful RED check rejected concentration of correct answers in
  the first option. Stable rotation changed the published option order while
  preserving IDs and answer text; the check then passed.
- Focused tests check all thirty units, reading bounds, meaningful structured
  material, task model bounds, localized fields, source links, answer keys,
  answer-position variation and selected comprehension distinctions.
- Root and web TypeScript configurations pass at authoring handoff.

The checks validate structure and selected semantic anchors, not complete
linguistic correctness or learner outcomes. Remaining evidence needs include
qualified Mandarin/VI/EN review, listening to generated audio, pilot pacing,
and evaluation of productive work. The 25/30/35-minute estimates are planning
values. Phonetics and radicals are introduced with examples, not an exhaustive
sound or radical course. Speaking tasks use textual models and self-review;
they do not award a machine pronunciation score. Audio generation, catalog
integration, rich-unit rendering and backend work persistence belong to the
parent integration task and are not verified by these content tests.
