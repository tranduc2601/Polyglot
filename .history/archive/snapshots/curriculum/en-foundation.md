---
status: historical-snapshot
superseded_by: docs/curriculum/README.md
owner: curriculum
last_verified: 2026-12-19
---

# English foundation curriculum

04 October 2026. The original `en-a1` and `en-a2` modules each contain 12 complete units. IDs, positions and difficulty tiers are stable: `en-a1-01`–`en-a1-12` use tier 1; `en-a2-01`–`en-a2-12` use tier 2. They retain the lesson DTO and add the rich learning-unit contract. No existing published lesson is replaced.

Each unit has a contextual reading/dialogue, complete Vietnamese and Chinese reading renditions, two localized objectives, two teaching points with two translated examples each, 12 vocabulary entries, seven questions (six choices and one constructed typing response), two pronunciation tips, separate writing and speaking tasks with worked models and three localized review criteria each, and two review prompts. Across these courses there are 288 vocabulary slots, 168 questions, 48 productive tasks and 48 pronunciation tips. Revisited vocabulary is intentional; 288 is not a count of distinct words.

The measured reading lengths below use whitespace-separated words, including dialogue labels. A1 ranges from 87–112 words; A2 from 132–149. Units allow 20–35 minutes, with 25 minutes normally assigned to A1 and 30 to A2; capstones allow 30 and 35 minutes respectively.

| A1 unit | Communicative purpose and language focus                                                | Words |
| ------- | --------------------------------------------------------------------------------------- | ----: |
| 01      | Introduce people; be statements, negatives and questions                                |    87 |
| 02      | Describe family and ownership; subject pronouns, possessives and name + 's              |    91 |
| 03      | Prepare class materials; a/an/the, this/these and plurals                               |    93 |
| 04      | Read a schedule; numbers, clock times and at/on/in                                      |    95 |
| 05      | Describe daily routines; third-person singular and frequency                            |   100 |
| 06      | Find a study partner; do/does questions and negatives                                   |   102 |
| 07      | Coordinate help; can for abilities, requests and permission                             |   101 |
| 08      | Locate objects; there is/are and spatial prepositions                                   |   101 |
| 09      | Buy lunch supplies; countability, some/any and how much/many                            |    99 |
| 10      | Describe a current scene; present continuous and routine contrast                       |   100 |
| 11      | Ask for and check directions; imperatives and route prepositions                        |   102 |
| 12      | Plan and describe a picnic; integrated schedule, supplies, requests and current actions |   112 |

| A2 unit | Communicative purpose and language focus                                             | Words |
| ------- | ------------------------------------------------------------------------------------ | ----: |
| 01      | Recount a community event; regular/irregular past, be and did                        |   132 |
| 02      | Explain an interruption; past continuous with past simple                            |   133 |
| 03      | Coordinate plans; going to, present continuous arrangements and will offers          |   135 |
| 04      | Compare accommodation against needs; comparatives and superlatives                   |   135 |
| 05      | Separate experience from dated events; present perfect versus past simple            |   135 |
| 06      | Explain requirements and advice; must, have to, optional actions and should          |   133 |
| 07      | Check supplies and space; quantifiers, enough and too much/many                      |   138 |
| 08      | Reschedule and confirm an appointment; timetable arithmetic and practical questions  |   139 |
| 09      | Identify lost property and explain decisions; relative clauses, because and so       |   138 |
| 10      | Request help and recognize an offer; could, would you mind and permission            |   139 |
| 11      | Write a practical email; subject, update, precise requests and closing               |   142 |
| 12      | Improve a book exchange; integrated past evidence, progress, plans, rules and review |   149 |

The readings use recurring fictional learners and community settings to carry language forward. Amounts, travel timetables, venues and appointments belong to the exercises. Questions combine explicit information, bounded inference, quantity/time calculations, grammatical contrasts and typed construction. They do not depend on undocumented personal opinions or external facts. Productive models satisfy their own declared word limits and criteria; a speaking model may demonstrate both turns in a role-play.

Pronunciation coaching emphasizes understandable endings, word stress, contrast and connected speech. The tips allow accent and intonation variation and do not claim that reading the model proves speaking proficiency. Audio references use `en-US`; preparation of the new course audio is a separate integration step. A lesson tagged listening can be used with its reading played aloud, but these questions are not an independent blind listening benchmark.

The authoring reference is the Council of Europe's [CEFR descriptor overview](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors) and [2020 Companion Volume](https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4), especially oral/reading comprehension, oral/written production, practical interaction, correspondence and phonological control. The course sequence and all readings, examples and tasks are original authoring choices; the CEFR is not a prescribed grammar syllabus. Labels are reference-guided course bands, not certification or a validated measurement of a learner's level. No source passages or descriptor tables are reproduced.

Verification on 04 October 2026:

- The focused test file was observed failing before the modules existed; after authoring and the final audit it passes 3/3. It checks actual counts, progression metadata, complete localized fields, reading-length limits, distinct question options and unique keys, stable IDs, trusted source URLs and productive-model limits. It does not automatically assess semantic quality or translation accuracy.
- A strict TypeScript check covering only both modules and this focused test passes with the workspace's installed compiler and Node types.
- A source audit expanded all Vietnamese/Chinese readings from condensed renditions to the complete dialogue/narrative and removed ambiguous inference prompts and an unintroduced past-perfect form.
- No database tests, DB writes, user-runner restarts, full-suite success, public publication or advanced-course completion are claimed here.

Independent teacher review, learner piloting, translation review and listening/speaking assessment validation remain. Productive rubrics support practice and self-review; they do not provide automatic fluency, accent or proficiency scoring.
