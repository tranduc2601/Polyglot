import { GRAMMAR_POINTS } from "../apps/learning/grammar/index.js";
import type { GrammarPoint } from "../packages/contracts/grammar.js";

export interface SsrHubPageSpec {
  path: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
  imageAlt: string;
  courseName: string;
  courseLanguage: string | readonly string[];
  educationalLevel: string;
  isContact?: boolean;
  routineTitle: string;
  routineLead: string;
  routineSteps: readonly string[];
  tableLead: string;
  sections: ReadonlyArray<{ heading: string; paragraphs: readonly string[]; bullets?: readonly string[] }>;
  rows: ReadonlyArray<readonly [string, string, string]>;
  faqs: ReadonlyArray<readonly [string, string]>;
}

const UPDATED_ISO = "2026-12-30";
const BRAND_NAME = "Polyglot — Trilingual English–Chinese–Vietnamese Learning Platform";
const AUTHOR_NAME = "Tran Minh Duc";
const CEFR_REF_URL =
  "https://www.coe.int/en/web/common-european-framework-reference-languages";
const GITHUB_REPO_URL = "https://github.com/tranduc2601/Polyglot";
const GITHUB_ISSUES_URL = "https://github.com/tranduc2601/Polyglot/issues";
const GITHUB_DISCUSSIONS_URL = "https://github.com/tranduc2601/Polyglot/discussions";
const FOUNDER_URL = "https://github.com/tranduc2601";

function summarizeGrammarByLevels(
  points: readonly GrammarPoint[],
  levels: readonly string[],
): ReadonlyArray<readonly [string, string, string]> {
  return levels.map((lvl) => {
    const group = points.filter((p) => p.level === lvl);
    const titles = group.map((p) => p.pattern.replace(/\s*\([^)]*\)/g, "")).join("; ");
    const sampleFormula = group[0]?.formula ?? "";
    return [`${lvl} (${group.length})`, titles, sampleFormula] as const;
  });
}

const EN_GRAMMAR = GRAMMAR_POINTS.filter((p) => p.language === "en");
const ZH_GRAMMAR = GRAMMAR_POINTS.filter((p) => p.language === "zh");

const EN_GRAMMAR_ROWS = summarizeGrammarByLevels(EN_GRAMMAR, [
  "A0",
  "A1",
  "A2",
  "B1",
  "B2",
]);
const ZH_GRAMMAR_ROWS = summarizeGrammarByLevels(ZH_GRAMMAR, [
  "HSK1",
  "HSK2",
  "HSK3",
  "HSK4",
  "HSK5",
  "HSK6",
]);

export const SSR_HUB_PAGES: readonly SsrHubPageSpec[] = [
  {
    path: "/about",
    title: "About Polyglot — English, Chinese & Vietnamese Study App",
    description:
      "About Polyglot: free zero-ad platform for English CEFR A0–C2 and Mandarin HSK 0–9 with 6,103 Opus clips, 72 grammar points, 340 lessons, and FSRS-5.",
    h1: "About Polyglot — Trilingual Study Platform",
    lead: "Polyglot is a free, zero-ad study app for English (CEFR A0–C2), Mandarin Chinese (HSK 0–9), and Vietnamese notes. It ships 6,103 Opus audio clips, 72 grammar points, 340 lessons, and 58,923 exam questions inside one fast web workspace.",
    imageAlt:
      "Polyglot trilingual learning platform overview for English CEFR A0-C2 and Mandarin Chinese HSK 0-9",
    courseName: "Polyglot Trilingual Self-Study Ecosystem",
    courseLanguage: ["vi", "en", "zh"],
    educationalLevel: "CEFR A0–C2 & HSK 0–9",
    routineTitle: "How do learners use Polyglot each day?",
    routineLead: "Most learners run a short daily loop that pairs audio, grammar, writing, and memory review.",
    routineSteps: [
      "Play short native-speed clips from the 6,103 Opus set and turn on IPA or Pinyin help.",
      "Read one rule from the 72 grammar cards and pass its quick three-item check.",
      "Write Hanzi strokes on the SVG board, then drill typing with your system IME.",
      "Clear due FSRS-5 review cards so hard items stay fresh near 90 percent recall.",
    ],
    tableLead: "This table sums up the core learning tools, scale, and daily use inside Polyglot.",
    sections: [
      {
        heading: "What makes Polyglot clear to use?",
        paragraphs: [
          "Polyglot separates app menu language, note language, and target course into three switches. A learner can read Vietnamese tips while studying English or Mandarin.",
          "Typing and drawing stay in two separate skill tracks. That way Pinyin IME drills do not replace real Hanzi stroke practice.",
        ],
        bullets: [
          "340 course lessons plus 36 compiled Smart Topic Vault dossiers.",
          "4,941 playable testbank forms holding 58,923 timed exam questions.",
          "Free $0 access with zero ads and zero third-party ad trackers.",
        ],
      },
      {
        heading: "Who built the lessons and code?",
        paragraphs: [
          "Tran Minh Duc built and maintains Polyglot as an open web project on GitHub. Every lesson ties grammar rules, Opus audio, and timed exam forms back to CEFR and HSK 3.0 benchmarks.",
          "Stroke grading checks each Hanzi vector path locally in your browser. FSRS-5 runs a 19-parameter DSR memory model tuned on 1.7 billion Anki reviews.",
        ],
      },
      {
        heading: "How do Basic 2D and 3D views stay fast?",
        paragraphs: [
          "You can switch between Basic 2D and Cinematic 3D Earth views at any time. Active drafts and saved scores stay safe during every switch.",
          "Light, Dark, and System themes work across desktop and small phones down to 320px wide. Low-power phones stay on Basic 2D so pages load fast.",
        ],
      },
    ],
    rows: [
      ["Audio Set", "6,103 compressed Opus clips in EN and ZH", "Fast listening, dictation, and shadowing"],
      ["Grammar Hub", "72 rules (36 EN A0–B2, 36 ZH HSK 1–6)", "Formula, error fix, and quick check"],
      ["Memory Model", "FSRS-5 DSR model (19 weights, 0.90 target)", "Reviews due cards right before decay"],
      ["Exam Bank", "4,941 forms and 58,923 timed questions", "IELTS, VSTEP, Cambridge, and HSK practice"],
    ],
    faqs: [
      [
        "Is Polyglot free on desktop and mobile?",
        "Polyglot costs $0 with zero ads in modern desktop and mobile browsers down to 320px wide. Every learner gets full access to 6,103 Opus clips, 72 grammar points, 340 lessons, 58,923 exam questions, and FSRS-5 scheduling without paywalls.",
      ],
      [
        "Can I keep Vietnamese notes while learning English or Chinese?",
        "Learners can keep Vietnamese notes turned on while using an English or Chinese app menu. Menu language, note language, and target course track work as three separate settings so you never lose helpful tips when you switch courses.",
      ],
      [
        "How does Polyglot protect privacy on public rankings?",
        "Public standings stay opt-in only and use a short random alias by default. Real names stay hidden unless a learner picks named mode. Repeat-match Elo decay also blocks score farming against the same opponent within 24 hours.",
      ],
      [
        "Where can teachers inspect open code and contact the creator?",
        "Teachers and learners can inspect source code, tests, and audit notes inside the official GitHub repo at tranduc2601/Polyglot. Bug reports, feature ideas, and curriculum notes belong on GitHub Issues or inside our Contact page.",
      ],
    ],
  },
  {
    path: "/contact",
    title: "Contact Polyglot — Official Support & Feedback Channels",
    description:
      "Reach Polyglot creator Tran Minh Duc via verified $0 channels: GitHub Issues, GitHub Discussions, and the built-in in-app feedback portal inside Settings.",
    h1: "Contact Polyglot — Support & Feedback",
    lead: "Polyglot is a free, zero-ad project maintained by Tran Minh Duc. We do not list fake phone lines or paid call desks. Reach the team directly through GitHub Issues, GitHub Discussions, or the built-in feedback form inside the app.",
    imageAlt:
      "Polyglot contact page showing verified GitHub Issues, Discussions, and in-app feedback portal",
    courseName: "Polyglot Community Support & Feedback",
    courseLanguage: ["en", "vi", "zh"],
    educationalLevel: "Public Support",
    isContact: true,
    routineTitle: "How can you get the fastest reply?",
    routineLead: "Include a few short facts so bugs or lesson notes get fixed on the first pass.",
    routineSteps: [
      "Name the exact page, lesson ID, or grammar rule you want checked.",
      "List your browser, screen width, theme, and active UI or note language.",
      "Share exact error text or steps that repeat the bug on your device.",
      "Leave out passwords, cookies, tokens, and private account data before posting.",
    ],
    tableLead: "This table lists every verified free channel to contact Polyglot and what to send there.",
    sections: [
      {
        heading: "Where should you report bugs or content fixes?",
        paragraphs: [
          "Open a ticket on GitHub Issues at github.com/tranduc2601/Polyglot/issues for bugs, broken audio, or grammar typos. Public issues let other learners see the fix and track progress.",
          "Before posting a new issue, search open items to avoid duplicates. Clear steps make review faster and keep the 6,103 Opus clips, 72 rules, and 58,923 exam items accurate.",
        ],
        bullets: [
          "Creator and maintainer: Tran Minh Duc (github.com/tranduc2601).",
          "Official source repo: https://github.com/tranduc2601/Polyglot.",
          "Public bug tracker: https://github.com/tranduc2601/Polyglot/issues.",
        ],
      },
      {
        heading: "Where can you ask study or feature questions?",
        paragraphs: [
          "Use GitHub Discussions at github.com/tranduc2601/Polyglot/discussions for study tips, roadmap ideas, and classroom use. Teachers can ask how 340 lessons map to CEFR or HSK 3.0.",
          "Community threads stay open and searchable with zero login tracking pixels or ad cookies. Anyone can read past answers free of charge.",
        ],
      },
      {
        heading: "How do you send private feedback inside the app?",
        paragraphs: [
          "Signed-in learners can open Settings at /#settings and submit a private note through the built-in feedback portal. Use that form for account issues, safety reports, or private notes you prefer not to post on GitHub.",
          "Polyglot runs on a $0 zero-ad budget with no commercial email inbox listed here. GitHub and the in-app portal are our only verified contact routes.",
        ],
      },
    ],
    rows: [
      ["GitHub Issues", "Bug reports, audio errors, grammar fixes", "Public tracker at github.com/tranduc2601/Polyglot/issues"],
      ["GitHub Discussions", "Study questions, feature ideas, teacher notes", "Open threads at github.com/tranduc2601/Polyglot/discussions"],
      ["In-App Portal", "Private feedback, account or safety notes", "Open /#settings inside Polyglot after sign-in"],
    ],
    faqs: [
      [
        "Does Polyglot have a support email or phone number?",
        "Polyglot runs as a $0 open project without a paid call desk or public inbox. Learners reach creator Tran Minh Duc through GitHub Issues, GitHub Discussions, or the private in-app feedback portal located inside Settings at /#settings.",
      ],
      [
        "Where should I report a typo in a lesson or audio clip?",
        "Report lesson typos, broken Opus clips, or wrong exam keys inside GitHub Issues at tranduc2601/Polyglot. Include the lesson ID, grammar level, and exact line so we can check all 340 lessons and 58,923 questions fast.",
      ],
      [
        "How do I send private safety or account feedback?",
        "Sign in and open the feedback portal inside Settings at /#settings to send a private note straight to the project database. Do not post passwords, session cookies, or personal contact details inside public GitHub issues.",
      ],
      [
        "Can teachers request new CEFR or HSK study packs?",
        "Teachers can propose new CEFR A0–C2 or HSK 0–9 packs inside GitHub Discussions at tranduc2601/Polyglot. Explain the target level, word count, and skill gap so contributors can align packs with official HSK 3.0 and CEFR goals.",
      ],
    ],
  },
  {
    path: "/guides/english-cefr",
    title: "English CEFR A0–C2 Self-Study Guide — Polyglot",
    description:
      "Self-study guide for English CEFR A0–C2 with 36 grammar rules, 6,103 Opus clips, IPA cues, FSRS-5 review, and timed IELTS, VSTEP, and Cambridge mock tests.",
    h1: "English Self-Study Guide (CEFR A0–C2)",
    lead: "CEFR breaks English into six clear bands from A1 to C2, plus pre-A1 starter steps. Polyglot maps 340 lessons, 36 English grammar rules (A0–B2), IPA sound cues, 6,103 Opus audio clips, and 4,941 exam forms to help you climb one steady step each day.",
    imageAlt:
      "Polyglot English CEFR A0 to C2 curriculum roadmap with IPA phonetics and IELTS mock exams",
    courseName: "English Self-Study Track (CEFR A0–C2)",
    courseLanguage: "en",
    educationalLevel: "CEFR A0–C2",
    routineTitle: "What daily English loop builds steady CEFR gains?",
    routineLead: "Use this 15-minute English routine each day to link sound, grammar, and timed recall.",
    routineSteps: [
      "Shadow five short clips from the 6,103 Opus audio set with IPA stress marks on.",
      "Open one of the 36 A0–B2 grammar cards and fix its Wrong-vs-Right pair.",
      "Type three short replies in your own words without looking at the hint box.",
      "Finish due FSRS-5 cards tuned for 90 percent recall before closing the tab.",
    ],
    tableLead: "This table maps each English CEFR band to its grammar rules, drills, and target exams.",
    sections: [
      {
        heading: "How do beginners clear A0 to A2 fast?",
        paragraphs: [
          "Start with the four-skill placement check so you skip words you already know. Next, follow one short lesson per day covering core sounds, daily verbs, and clean word order.",
          "The 18 starter grammar rules cover A0, A1, and A2 basics. Each rule flags common Vietnamese word-order traps before they turn into habits.",
        ],
        bullets: [
          "Focus on final sounds like /s/, /t/, /d/, and /k/ with IPA toggles.",
          "Build 15 minutes of Opus listening before long grammar charts.",
          "Track missed prompts inside Mistake Clinic after each lesson check.",
        ],
      },
      {
        heading: "How do B1 and B2 learners push toward C1?",
        paragraphs: [
          "Many learners stall between B1 and B2 on verb tenses, passive voice, and clause links. Polyglot groups 18 B1–B2 rules with real examples and three-item checks so usage clicks.",
          "Add two timed mock tests each week from our 4,941 testbank forms and 58,923 questions. Timed practice builds reading speed for VSTEP, Cambridge, and IELTS.",
        ],
      },
      {
        heading: "Why does FSRS-5 keep new English words active?",
        paragraphs: [
          "Old flashcard apps repeat easy words too often and forget hard words too late. FSRS-5 uses a 19-parameter DSR model tested on 1.7 billion Anki reviews to pick each next date.",
          "Polyglot defaults to a 0.90 target recall rate, and you can tune it from 0.80 to 0.97. Same-day review steps also catch new words you miss twice.",
        ],
      },
      {
        heading: "How do the 340 lessons and Vault dossiers work together?",
        paragraphs: [
          "Polyglot keeps short daily lessons linked to real world reading packs. Once a learner clears an A2 or B1 block, they can open work, tech, and science dossiers inside the Smart Topic Vault.",
          "Each lesson pairs short text with native Opus clips and a three-item check. Learners move forward only when their score shows real grasp, not guesswork.",
        ],
        bullets: [
          "340 lessons cover daily talk, school tasks, work mail, and news text.",
          "36 Vault dossiers bring rich topics for B1 through C2 reading speed.",
          "Zero ads and 320px phone layouts let you study anywhere at $0 cost.",
        ],
      },
      {
        heading: "How can you track real CEFR growth each month?",
        paragraphs: [
          "Skip streak tricks that count empty clicks. Check three clear signals once a month: timed mock score, Mistake Clinic count, and FSRS-5 recall rate across due cards.",
          "When your timed mock score climbs and repeat errors drop, you know the next CEFR band is ready. Keep daily steps short so habits stay fun and firm.",
        ],
      },
    ],
    rows: [
      ["A0–A2 Starter", "18 grammar rules, core sounds, daily nouns", "Opus shadowing, typing drills, placement test"],
      ["B1–B2 Core", "18 grammar rules, modals, passive, clauses", "Timed VSTEP and Cambridge mocks, FSRS-5 deck"],
      ["C1–C2 Fluent", "36 Vault dossiers, formal essays, nuance", "Timed IELTS mocks and Mistake Clinic review"],
    ],
    faqs: [
      [
        "How does Polyglot place my English CEFR level?",
        "Polyglot runs a four-skill check across reading, listening, typing, and speaking cues. It maps your score to CEFR A0 through C2 so you jump straight to the right lesson block instead of repeating easy starter units you already know.",
      ],
      [
        "Which English mock exams can I practice for free?",
        "Learners can take server-timed IELTS, VSTEP, and Cambridge practice sets drawn from 4,941 playable forms and 58,923 questions. Every missed item saves inside Mistake Clinic with its full passage so you fix weak spots with context intact.",
      ],
      [
        "How many English grammar rules live in Grammar Hub?",
        "Grammar Hub ships 36 English grammar rules from CEFR A0 to B2, half of the 72 total English and Chinese rules. Each card shows a clear formula, bilingual notes, Wrong-vs-Right fixes, and a short quiz tied to real course lessons.",
      ],
      [
        "Can I study English with Vietnamese help notes?",
        "Learners can show Vietnamese notes alongside English prompts and an English or Vietnamese menu. All three language settings work separately, so beginners get clear guidance early and fade notes out later as their CEFR reading speed grows.",
      ],
    ],
  },
  {
    path: "/guides/chinese-hsk",
    title: "Mandarin Chinese HSK 0–9 Self-Study Guide — Polyglot",
    description:
      "Self-study guide for Mandarin HSK 0–9 (HSK 3.0 GF0025-2021, 11,000 words) with tones, Pinyin, Hanzi strokes, 36 ZH rules, 6,103 Opus clips, and mock exams.",
    h1: "Mandarin Chinese Self-Study Guide (HSK 0–9)",
    lead: "HSK 3.0 (GF0025-2021) sets nine Mandarin levels in three stages across 11,000 official words. Polyglot guides you from HSK 0 tones to HSK 9 reading using 36 grammar rules, Hán-Việt links, SVG Hanzi stroke writing, Pinyin IME drills, and 6,103 Opus audio clips.",
    imageAlt:
      "Polyglot Mandarin Chinese HSK 0 to 9 guide featuring Pinyin tones, Hanzi strokes, and grammar",
    courseName: "Mandarin Chinese Self-Study Track (HSK 0–9)",
    courseLanguage: "zh",
    educationalLevel: "HSK 0–9",
    routineTitle: "What 20-minute Mandarin loop builds tone and reading speed?",
    routineLead: "Follow these four short steps each day to keep tones, strokes, and words in sync.",
    routineSteps: [
      "Listen to Mandarin tone pairs from the 6,103 Opus clips and copy pitch shapes.",
      "Read one of the 36 HSK 1–6 grammar cards with Pinyin and Hán-Việt cues.",
      "Draw five new Hanzi on the SVG canvas, then type full lines with Pinyin IME.",
      "Clear due FSRS-5 cards so HSK 3.0 words stay near 90 percent recall.",
    ],
    tableLead: "This table breaks down the official HSK 3.0 word counts and how Polyglot trains each stage.",
    sections: [
      {
        heading: "How is HSK 3.0 structured across 9 levels?",
        paragraphs: [
          "The official HSK 3.0 standard (GF0025-2021) splits Mandarin into three stages and nine levels holding 11,000 words total. Levels 1 to 3 teach 300, 200, and 500 new words each.",
          "Levels 4 to 6 add 1,000, 1,600, and 1,800 words each, bringing Levels 1–6 to 5,400 words. Advanced Levels 7–9 add 5,600 formal words for news, law, and academic study.",
        ],
        bullets: [
          "Elementary (HSK 1–3): 1,000 base words for daily speech.",
          "Intermediate (HSK 4–6): 4,400 more words for work and study.",
          "Advanced (HSK 7–9): 5,600 formal words totaling 11,000.",
        ],
      },
      {
        heading: "Why start with four tones before big word lists?",
        paragraphs: [
          "In Mandarin, pitch changes the whole meaning of a word. Polyglot shows mouth guides, pitch lines, and real Opus clips so your ear learns tone pairs right away.",
          "Strong tone habits prevent slow re-learning later. Shadowing short phrases for five minutes beats silent reading at every HSK level.",
        ],
      },
      {
        heading: "How do Hán-Việt roots speed up HSK 3–9 study?",
        paragraphs: [
          "Vietnamese shares thousands of roots with Mandarin words. Polyglot surfaces Hán-Việt cues beside Simplified and Traditional forms so terms stick in half the time.",
          "Pairing Hán-Việt with 36 HSK 1–6 grammar rules helps you read dense sentences in our 36 Smart Topic Vault dossiers.",
        ],
      },
      {
        heading: "How do listening, reading, and typing fit in one track?",
        paragraphs: [
          "Every HSK lesson links sound, shape, and word order inside one calm screen. Learners hear native clips from the 6,103 Opus set first, then read Hanzi with Pinyin on tap.",
          "Next, learners test recall with Pinyin IME typing and SVG stroke drawing. Keeping both scores apart shows which skill needs five extra minutes tomorrow.",
        ],
        bullets: [
          "4,941 exam forms and 58,923 questions keep mock drills fresh every week.",
          "FSRS-5 targets 0.90 recall (0.80–0.97) using 19 weights tuned on 1.7B reviews.",
          "Zero ads, local fonts, and 320px phone layouts run free at $0 cost.",
        ],
      },
      {
        heading: "What errors slow Mandarin learners down the most?",
        paragraphs: [
          "Skipping tone pairs early and leaning on Pinyin too long slow learners at HSK 3 and HSK 4. Fix both habits by shadowing short audio phrases and hiding Pinyin during quick checks.",
          "When you miss a word or tone trap, Mistake Clinic saves the exact line. Clear that small list once a day so hard points turn into easy wins.",
        ],
      },
    ],
    rows: [
      ["HSK 1–3 (1,000 w)", "300 / 200 / 500 words, tones, basic SVO", "Opus tone pairs, SVG strokes, Pinyin IME"],
      ["HSK 4–6 (4,400 w)", "1,000 / 1,600 / 1,800 words, 把/被 rules", "Hán-Việt links, FSRS-5 deck, HSK mocks"],
      ["HSK 7–9 (5,600 w)", "5,600 formal words, idioms, essays", "Vault dossiers, news reading, Elo arena"],
    ],
    faqs: [
      [
        "Does Polyglot cover Simplified and Traditional Hanzi forms?",
        "Polyglot teaches core Simplified forms as the main track while showing Traditional script notes and Hán-Việt word roots side by side. This helps Vietnamese and English learners recognize signs, books, and Taiwan or Hong Kong text without extra apps.",
      ],
      [
        "How many words are in the official HSK 3.0 standard?",
        "The official HSK 3.0 standard (GF0025-2021) lists 11,000 words across nine levels in three stages. Levels 1 through 6 add 300, 200, 500, 1,000, 1,600, and 1,800 words, while Advanced Levels 7 through 9 add the final 5,600 words.",
      ],
      [
        "How many Chinese grammar rules are in Grammar Hub?",
        "Grammar Hub includes 36 Mandarin grammar rules across HSK 1 to 6, making up half of our 72 total rules. Each card shows Hanzi, Pinyin, a clear formula, common error fixes, and a short quiz linked straight to course lessons.",
      ],
      [
        "Are Hanzi writing and Pinyin typing scored apart?",
        "Handwriting and typing stay on two separate tracks inside Polyglot. Handwriting checks exact stroke order and path direction on the SVG canvas, while typing scores committed Pinyin-to-Hanzi choices from your system IME so both skills grow clearly.",
      ],
    ],
  },
  {
    path: "/guides/hanzi-writing",
    title: "Hanzi Stroke-Order Writing & Pinyin IME Guide — Polyglot",
    description:
      "Learn how Polyglot separates SVG Hanzi stroke-order writing from Pinyin system IME typing drills with FSRS-5 scheduling and 6,103 Opus audio clips.",
    h1: "Hanzi Stroke-Order Writing & Pinyin IME Guide",
    lead: "Writing Hanzi by hand and typing Pinyin on a keyboard train two very different brain skills. Polyglot separates SVG stroke-order drawing from system IME typing drills so learners master real character shape while typing fast across desktop and 320px mobile screens.",
    imageAlt:
      "Polyglot interactive Hanzi stroke-order handwriting canvas and Pinyin IME typing guide",
    courseName: "Hanzi Stroke-Order & Pinyin IME Studio",
    courseLanguage: ["zh", "en", "vi"],
    educationalLevel: "HSK 0–9",
    routineTitle: "How should you split writing and typing each day?",
    routineLead: "Run short back-to-back blocks so hand shape and typing speed reinforce each other.",
    routineSteps: [
      "Watch the guided SVG stroke hint once and note top-to-bottom order.",
      "Trace five new characters by hand on touch, pen, or mouse, then try blind.",
      "Switch to the IME box and type three full phrases from Opus audio alone.",
      "Send missed radicals straight to FSRS-5 and Mistake Clinic for next-day review.",
    ],
    tableLead: "This table compares the two Chinese input tracks inside Polyglot and what each skill tests.",
    sections: [
      {
        heading: "Why keep handwriting separate from Pinyin typing?",
        paragraphs: [
          "System IME typing tests whether you know the sound and can spot the right character in a list. It does not prove you can build the character from scratch.",
          "Handwriting tests stroke order, balance, and radical memory. Splitting both scores stops strong typists from hiding weak character recall.",
        ],
        bullets: [
          "Typing speed prepares you for chat, email, and work notes.",
          "Stroke writing anchors tricky look-alike characters like 未 and 末.",
          "Separate stats show exact progress in both tracks every week.",
        ],
      },
      {
        heading: "How does SVG stroke checking work in the browser?",
        paragraphs: [
          "Polyglot loads sharded Unicode stroke shapes and ordered median paths straight from local app files. Zero third-party API calls slow down drawing on mobile data.",
          "When you draw a line, the canvas compares start point, direction, and order against the target vector. Wrong strokes snap back with a gentle visual cue so habits stay clean.",
        ],
      },
      {
        heading: "How do missed characters link back to FSRS-5?",
        paragraphs: [
          "Every missed character joins Mistake Clinic alongside its Opus sound clip and grammar note. FSRS-5 schedules the next try using its 19-parameter DSR memory model.",
          "Across the 11,000 HSK 3.0 words, clean stroke rules learned in HSK 1–2 cut new character time in half when you reach HSK 4–6.",
        ],
      },
      {
        heading: "What four stroke rules cover most daily Hanzi?",
        paragraphs: [
          "Start at the top and move down. Write left parts before right parts. Draw flat bars before down strokes. Close a box only after filling its inside strokes.",
          "These four plain rules show up in almost every HSK 1 to HSK 6 word. Once your hand learns them, new shapes look like familiar blocks instead of random lines.",
        ],
        bullets: [
          "Top to bottom keeps tall parts neat inside the square grid.",
          "Left to right matches how your eye scans side-by-side parts.",
          "Outside then inside then bottom line locks box characters fast.",
        ],
      },
      {
        heading: "How do desktop and phone learners practice fast?",
        paragraphs: [
          "On a phone, draw strokes with a thumb or stylus inside the wide 320px+ grid. On a laptop, pair mouse drawing with a real Pinyin keyboard right below.",
          "Five minutes of strokes and five minutes of IME typing beat one long hour once a week. Short daily reps keep both hand speed and tone memory sharp.",
          "You also see exact stroke counts and clear reset buttons on every card. That keeps small-screen drills calm with zero ads or pop-ups at $0 cost.",
        ],
      },
    ],
    rows: [
      ["SVG Canvas", "Checks stroke order, path, and balance", "Mouse, pen, or touch down to 320px wide"],
      ["System IME", "Tests Pinyin recall and word choice", "Uses native desktop or phone keyboard"],
      ["FSRS-5 Loop", "Replays missed radicals before decay", "Links 6,103 Opus clips and 72 rules"],
    ],
    faqs: [
      [
        "Why does Polyglot separate typing and handwriting?",
        "Typing measures Pinyin recall and fast visual choice through your system IME. Handwriting checks true stroke order and spatial balance on canvas. Keeping both apart gives honest scores and builds real skill for both paper notes and digital chat.",
      ],
      [
        "Can I trace Hanzi on a small phone screen?",
        "The SVG stroke board scales smoothly down to 320px mobile screens and supports finger touch, stylus pens, and desktop mice. Controls stay at least 44px tall so tracing and reset taps remain accurate on compact handheld phones.",
      ],
      [
        "Does the stroke canvas call outside servers?",
        "All stroke shapes, median paths, and dictionary lookups load straight from local app files with zero third-party CDN fees. That keeps practice snappy on weak mobile networks and protects learner privacy while drawing characters offline or online.",
      ],
      [
        "Should new learners study stroke order early?",
        "Learning core top-to-bottom and left-to-right rules in HSK 0 and HSK 1 pays off fast. Those rules repeat across thousands of HSK 3.0 words, making new characters easier to read, count, remember, and write under exam time limits.",
      ],
    ],
  },
  {
    path: "/guides/methodology",
    title: "FSRS-5 Spaced Repetition & Active Recall Guide — Polyglot",
    description:
      "How Polyglot runs FSRS-5 19-parameter spaced repetition, four-step active recall, 6,103 Opus audio clips, 72 grammar rules, and 58,923 exam questions.",
    h1: "Polyglot Learning Methodology: FSRS-5 & Active Recall",
    lead: "Polyglot pairs FSRS-5 spaced repetition with a focused four-step active-recall loop for English, Mandarin, and Vietnamese study. Our FSRS-5 engine uses the 19-parameter DSR memory model tuned on 1.7 billion Anki reviews to schedule every card right before recall drops below 90 percent.",
    imageAlt:
      "Polyglot methodology overview covering FSRS-5 19-parameter DSR model and 6,103 Opus audio clips",
    courseName: "FSRS-5 Spaced Repetition & Active Recall Method",
    courseLanguage: ["vi", "en", "zh"],
    educationalLevel: "CEFR A0–C2 & HSK 0–9",
    routineTitle: "What are the four active-recall steps inside every lesson?",
    routineLead: "Every one of our 340 lessons walks learners through the same calm four-step path.",
    routineSteps: [
      "Step 1 — Listen: Play native-speed clips from the 6,103 Opus set with optional IPA or Pinyin.",
      "Step 2 — Focus: Read the paired rule from our 72 grammar points and Wrong-vs-Right fix.",
      "Step 3 — Produce: Drill active typing, speaking shadowing, or SVG Hanzi stroke writing.",
      "Step 4 — Retain: Clear due FSRS-5 cards and Mistake Clinic items before memory fades.",
    ],
    tableLead: "This table summarizes the verified research metrics and platform assets behind Polyglot's method.",
    sections: [
      {
        heading: "How does the FSRS-5 19-parameter model work?",
        paragraphs: [
          "FSRS-5 tracks three plain scores for each card: how hard it feels, how long it sticks, and the odds you recall it now. Fixed-gap apps guess one wait time for all learners. FSRS-5 adapts to you.",
          "Its 19 weights come from about 1.7 billion reviews by 20,000 Anki users (FSRS-Anki-2k). It counts same-day tries and aims for 90 percent recall by default (range 0.80 to 0.97).",
        ],
        bullets: [
          "Less wasted time on easy cards you know cold.",
          "Fast checks for hard rules missed twice in one day.",
          "Direct link from Mistake Clinic into your due queue.",
        ],
      },
      {
        heading: "Why self-host 6,103 Opus audio clips?",
        paragraphs: [
          "Robot browser voices often blur Mandarin tones and flat English stress. Polyglot ships 6,103 crisp Opus .ogg clips straight from local files with smart cache rules.",
          "This setup loads fast on weak mobile links and costs $0 in outside audio fees. Pages carry zero ads and zero ad trackers on screens down to 320px wide.",
        ],
      },
      {
        heading: "How do our builder notes keep quality honest?",
        paragraphs: [
          "Tran Minh Duc built Polyglot with clear checks at every layer. Stroke grading tests each vector path locally. Lesson scripts verify all 340 units and 72 rule cards before release.",
          "Mock tests pull from 4,941 playable forms and 58,923 items with server timers. Every score change can be traced back to real open source code on GitHub.",
          "HSK tracks match the official HSK 3.0 standard (GF0025-2021): 9 levels in 3 stages with 11,000 words total. English tracks match CEFR A0 through C2 so level goals stay clear and honest.",
        ],
        bullets: [
          "HSK 1–6 add 300, 200, 500, 1,000, 1,600, and 1,800 words each.",
          "HSK 7–9 add the final 5,600 formal words for news and work.",
          "Every guide ships a clean Markdown twin for fast AI reading.",
          "All 11 hub pages share clean single-language headings and clear author notes.",
          "Learners switch between Light, Dark, and System themes on 320px+ phones.",
        ],
      },
      {
        heading: "How do rankings protect learner privacy?",
        paragraphs: [
          "Optional 1:1 Elo games pair peers inside the same language track. Repeat-match decay stops score farming inside 24 hours.",
          "Public boards stay opt-in only and use a short random alias by default. Your real name stays off public pages unless you choose to show it.",
        ],
      },
    ],
    rows: [
      ["FSRS-5 DSR", "19 weights, same-day review, 1.7B Anki benchmark", "0.90 default retention (0.80–0.97 range)"],
      ["Audio Set", "6,103 compressed Opus .ogg files hosted locally", "Powers listening, dictation, and shadowing"],
      ["Content Scale", "340 lessons, 72 rules, 36 Vault dossiers", "4,941 exam forms with 58,923 questions"],
    ],
    faqs: [
      [
        "What makes FSRS-5 better than fixed flashcard intervals?",
        "FSRS-5 tracks three memory signals — Difficulty, Stability, and Retrievability — using 19 weights trained on 1.7 billion Anki reviews. It schedules easy words far apart and catches hard words early, keeping recall near 90 percent with less daily study time.",
      ],
      [
        "How many audio clips power Polyglot listening drills?",
        "Polyglot ships 6,103 compressed Opus .ogg clips hosted directly with the app for listening, dictation, and shadowing. Self-hosting keeps sound sharp on English stress and Mandarin tones while avoiding robotic speech synthesis or third-party streaming bills.",
      ],
      [
        "Why does Polyglot separate UI, note, and course languages?",
        "Separating app menus, explanation notes, and target courses lets learners adapt support slowly. A beginner can read Vietnamese tips inside an English UI while studying Mandarin, then switch notes off once reading comfort reaches B1 or HSK 3.",
      ],
      [
        "Can learners hide public leaderboards and study privately?",
        "Public rankings stay strictly opt-in inside Polyglot, and every account defaults to a private random alias. Learners can skip Elo matches completely and still use all 340 lessons, 72 grammar rules, 6,103 Opus clips, and 58,923 timed exam questions.",
      ],
    ],
  },
  {
    path: "/guides/grammar-english",
    title: "36 English Grammar Structures (CEFR A0–B2) — Polyglot",
    description:
      "Full catalog of 36 English grammar rules across CEFR A0–B2 with formulas, Wrong-vs-Right Vietnamese fixes, Opus audio examples, and FSRS-5 drills.",
    h1: "English Grammar Hub: 36 Core Rules (CEFR A0–B2)",
    lead: "Polyglot packs 36 English grammar rules from CEFR A0 to B2 inside one searchable hub. Each rule shows a clear formula, bilingual notes, a Wrong-vs-Right fix, Opus audio examples from our 6,103-clip set, and a short quiz wired straight into FSRS-5.",
    imageAlt:
      "Polyglot English Grammar Hub featuring 36 structured CEFR A0 to B2 grammar modules",
    courseName: "English Grammar Mastery (36 Structures, CEFR A0–B2)",
    courseLanguage: "en",
    educationalLevel: "CEFR A0–B2",
    routineTitle: "How do you lock in one grammar rule in five minutes?",
    routineLead: "Active fixes beat passive chart reading whenever you drill English syntax.",
    routineSteps: [
      "Read the short formula strip and compare one Wrong-vs-Right pair aloud.",
      "Play the paired Opus example clip and mark stressed helper verbs.",
      "Answer the three-item quick check without peeking at the rule card.",
      "Send missed items into Mistake Clinic for FSRS-5 90 percent recall review.",
    ],
    tableLead: "This table lists all 36 English grammar rules grouped from CEFR A0 through B2 with one sample formula per band.",
    sections: [
      {
        heading: "What do the 18 A0–A2 rules teach?",
        paragraphs: [
          "The first 18 rules lock down plain word order: be-verbs, SVO shape, articles, present tenses, past forms, and simple time words.",
          "Each card flags common Vietnamese word-order traps. Reading one right fix beside one wrong line makes clean phrasing stick fast.",
        ],
      },
      {
        heading: "What do the 18 B1–B2 rules teach?",
        paragraphs: [
          "The next 18 rules help with IELTS, VSTEP, and work mail: present perfect, modals, passive voice, if-clauses, and reported speech.",
          "Short three-item checks test real skill before you open timed mocks from our 4,941 exam forms.",
        ],
      },
      {
        heading: "How do grammar cards link to lessons and audio?",
        paragraphs: [
          "Every rule links straight to matching units in our 340 lessons and voice clips in our 6,103 Opus set. Hear how real speakers stress helper words like do, have, and will.",
          "Missed checks feed FSRS-5 (19 weights tuned on 1.7 billion Anki reviews) with 90 percent target recall. Hard rules come back right before they fade.",
        ],
        bullets: [
          "Study one rule a day to finish all 36 English cards in six weeks.",
          "Flip between English and Vietnamese notes with one clean tap.",
          "Use Mistake Clinic to drill only the exact rules you missed.",
          "Open full timed practice inside our 4,941 forms and 58,923 items.",
        ],
      },
      {
        heading: "Why practice grammar with short active drills?",
        paragraphs: [
          "Reading a chart feels easy until you write your own line under exam time. Short drills force your brain to build real clauses fast and catch weak habits right away.",
        ],
      },
    ],
    rows: EN_GRAMMAR_ROWS,
    faqs: [
      [
        "How many English grammar rules are inside Polyglot?",
        "Polyglot ships 36 English grammar rules across CEFR A0, A1, A2, B1, and B2. Together with 36 Mandarin Chinese rules across HSK 1 to 6, Grammar Hub delivers 72 complete rule cards with formulas, examples, and quick checks.",
      ],
      [
        "Are English grammar rules linked straight to lessons?",
        "Every grammar card maps to matching lesson IDs across our 340 course lessons. When you open a lesson, Grammar Spotlight displays the exact rule right beside the reading and audio prompt so you never hunt through outside books.",
      ],
      [
        "Do cards fix common Vietnamese learner errors?",
        "Each card shows clear Wrong-vs-Right pairs targeting frequent Vietnamese-to-English traps like missing be-verbs, dropped tense marks, and article errors. Reading the contrast aloud helps replace literal translation with natural English word order much faster.",
      ],
      [
        "Can I filter grammar rules by CEFR level?",
        "Learners can switch between English and Chinese inside Grammar Hub, filter rules by A0 to B2 or HSK1 to HSK6, and search by keyword or formula. Missed items route straight into Mistake Clinic and FSRS-5 daily reviews.",
      ],
    ],
  },
  {
    path: "/guides/grammar-chinese",
    title: "36 Mandarin Chinese Grammar Structures (HSK 1–6) — Polyglot",
    description:
      "Full catalog of 36 Mandarin grammar rules across HSK 1–6 with Hanzi, Pinyin, formulas, Wrong-vs-Right fixes, Opus audio, and FSRS-5 quick checks.",
    h1: "Mandarin Grammar Hub: 36 Core Rules (HSK 1–6)",
    lead: "Polyglot packs 36 Mandarin Chinese grammar rules across HSK 1 through HSK 6 inside Grammar Hub. Each card pairs Hanzi and Pinyin with a clear formula, bilingual notes, a Wrong-vs-Right fix, Opus listening clips, and quick checks wired into FSRS-5 review.",
    imageAlt:
      "Polyglot Mandarin Chinese Grammar Hub covering 36 structured HSK 1 to HSK 6 patterns",
    courseName: "Mandarin Chinese Grammar Mastery (36 Structures, HSK 1–6)",
    courseLanguage: "zh",
    educationalLevel: "HSK 1–6",
    routineTitle: "How do you drill Mandarin syntax and Hanzi together?",
    routineLead: "Combine one rule card with voice shadowing and short writing so word order sticks.",
    routineSteps: [
      "Read the Hanzi formula strip aloud with Pinyin tones turned on.",
      "Spot the Wrong-vs-Right word-order trap before checking the note.",
      "Write key particles like 把, 被, 了, or 得 on the SVG stroke board.",
      "Type one fresh example via Pinyin IME and send errors to FSRS-5.",
    ],
    tableLead: "This table lists all 36 Mandarin grammar rules grouped from HSK 1 through HSK 6 with one sample formula per band.",
    sections: [
      {
        heading: "What do the 18 HSK 1–3 rules cover?",
        paragraphs: [
          "The first 18 rules teach core Mandarin order: 是, 有, and 在 lines, count words, time before verb, 了, 着, 过, 比, and early 把 and 被 forms.",
          "Short notes stop learners from putting time and place words at the end like English or Vietnamese.",
        ],
      },
      {
        heading: "What do the 18 HSK 4–6 rules cover?",
        paragraphs: [
          "The next 18 rules unlock HSK 3.0 news and essays: paired links like 不但…而且…, verb endings, 连…都… focus, and formal words.",
          "Each card links straight to timed HSK sets inside our 4,941 forms and 58,923 exam items.",
        ],
      },
      {
        heading: "How do audio, strokes, and FSRS-5 help rules stick?",
        paragraphs: [
          "Read each rule aloud beside its clip from the 6,103 Opus set. Hear where tones drop or shift inside real fast lines.",
          "Missed checks go into Mistake Clinic and follow our 19-weight FSRS-5 plan (1.7 billion Anki reviews) set to 90 percent recall by default.",
        ],
        bullets: [
          "Finish one card a day to clear all 36 Mandarin rules in six weeks.",
          "Show or hide Pinyin anytime to test true Hanzi reading speed.",
          "Spot Hán-Việt roots fast when building HSK 4 to HSK 6 vocabulary.",
          "Pair rules with 36 compiled Vault dossiers for real reading practice.",
        ],
      },
      {
        heading: "Why pair Mandarin rules with HSK 3.0 word goals?",
        paragraphs: [
          "Grammar feels abstract without words you know. HSK 3.0 (GF0025-2021) lists 11,000 words across 9 levels, starting with 300 words at HSK 1 and 1,000 by HSK 3.",
          "Polyglot teaches each rule using words from your current level so every sentence makes clear sense on the first try.",
        ],
      },
    ],
    rows: ZH_GRAMMAR_ROWS,
    faqs: [
      [
        "How many Mandarin grammar rules live in Polyglot?",
        "Polyglot ships 36 Mandarin Chinese grammar rules across HSK 1, HSK 2, HSK 3, HSK 4, HSK 5, and HSK 6. Paired with 36 English rules across CEFR A0 to B2, the hub offers 72 complete rule cards in one place.",
      ],
      [
        "Do Mandarin cards include Pinyin and Vietnamese notes?",
        "Every Chinese grammar card shows Hanzi, tone-marked Pinyin, and selectable Vietnamese, English, or Chinese notes. Learners can hide Pinyin as reading grows stronger while keeping Hán-Việt roots and Wrong-vs-Right examples visible on tap.",
      ],
      [
        "Does Polyglot explain tricky 把 and 被 sentence frames?",
        "Both disposal 把 and passive 被 frames appear with explicit object-order formulas, Wrong-vs-Right error pairs, and short quiz items. Comparing what moves before the verb stops word-order mistakes across HSK 3 through HSK 6 reading tests.",
      ],
      [
        "How do I review missed HSK grammar items later?",
        "Every missed quick-check or mock exam item saves inside Mistake Clinic with its original sentence intact. FSRS-5 then schedules each weak rule right before memory drops below 90 percent so review time stays focused and fast.",
      ],
    ],
  },
  {
    path: "/guides/english-from-zero",
    title: "Learn English from Zero (A0 to B1 Roadmap) — Polyglot",
    description:
      "Clear beginner plan to learn English from zero (CEFR A0 to B1) with 15-minute daily FSRS-5 loops, 6,103 Opus clips, 36 EN rules, and free mock tests.",
    h1: "Learn English from Zero: A0 to B1 Roadmap",
    lead: "Starting English from zero feels simple when you cut clutter and follow one clear daily step. Polyglot guides true beginners from CEFR A0 to B1 in 15 minutes a day using 6,103 Opus clips, 36 English grammar rules, Vietnamese notes, and FSRS-5 review.",
    imageAlt:
      "Polyglot Learn English from Zero A0 to B1 beginner daily self-study roadmap",
    courseName: "English from Zero (CEFR A0–B1 Beginner Track)",
    courseLanguage: ["en", "vi"],
    educationalLevel: "CEFR A0–B1",
    routineTitle: "What should a beginner do in 15 minutes each day?",
    routineLead: "Short daily habits beat long weekend cramming for every A0 to B1 learner.",
    routineSteps: [
      "Minutes 1–5: Listen and repeat short A0–A1 Opus sentences with IPA cues.",
      "Minutes 6–10: Finish one linear lesson and its inline Grammar Spotlight card.",
      "Minutes 11–13: Type two short answers to test spelling without hints.",
      "Minutes 14–15: Clear due FSRS-5 flashcards before closing the browser.",
    ],
    tableLead: "This table lays out a six-month beginner plan from CEFR A0 sounds to timed B1 mock exams.",
    sections: [
      {
        heading: "What comes first in Weeks 1 to 4?",
        paragraphs: [
          "Focus on clear sounds and short present-tense sentences first. Turn on IPA marks and shadow short native clips from the 6,103 Opus set every day.",
          "Beginner mode hides extra ranking menus so you see one calm next button. That cuts overwhelm and helps you finish Week 4 with steady momentum.",
        ],
        bullets: [
          "Master clear endings (/s/, /t/, /d/) so listeners understand you.",
          "Learn the first A0–A1 word-order rules with Vietnamese help notes.",
          "Review only 10 new words per day with FSRS-5 tuned to 0.90 recall.",
        ],
      },
      {
        heading: "How do you move from A1 phrases to B1 speech?",
        paragraphs: [
          "In Months 2 and 3, complete the 18 starter English grammar rules and add two short dictation drills per week. Dictation trains your ear to catch weak helper words.",
          "By Months 4 to 6, practice longer B1 clauses, polite work emails, and short audio stories drawn from our 340 lessons and 36 Vault dossiers.",
        ],
      },
      {
        heading: "When are you ready for timed B1 mock tests?",
        paragraphs: [
          "Take a timed VSTEP or Cambridge B1 form from our 4,941 testbank forms once your A2 checks pass 80 percent. Fix every error inside Mistake Clinic before trying a fresh form.",
          "With FSRS-5 running its 19-parameter model (benchmarked on 1.7 billion Anki reviews), 15 steady minutes a day beats sporadic two-hour marathons.",
        ],
      },
      {
        heading: "What simple mistakes trip up A0 and A1 starters?",
        paragraphs: [
          "Many starters chase ten apps at once and quit after week two. Pick one calm track inside Polyglot and finish one small step before adding extra tools.",
          "Skip long word lists with no audio. Hear every new word inside a full short line from the 6,103 Opus set so stress and meaning stick together.",
        ],
        bullets: [
          "Say short lines out loud so your mouth builds real speaking muscle.",
          "Fix one Mistake Clinic item at a time instead of guessing fast.",
          "Check Light or Dark themes on your phone so night study feels easy.",
        ],
      },
      {
        heading: "How much does this full A0 to B1 plan cost?",
        paragraphs: [
          "Every step costs $0 with zero ads and zero locked test forms. Learners get all 340 lessons, 72 grammar cards, 36 Vault dossiers, and 58,923 exam items inside one free browser tab.",
          "Your work saves cleanly across desktop and 320px mobile screens. Switch between Light, Dark, and System themes anytime with zero loss of drafts or quiz scores.",
        ],
      },
    ],
    rows: [
      ["Weeks 1–4 (A0)", "Sounds, IPA cues, greetings, be-verb", "15 min/day: Opus clips and A0 rules"],
      ["Months 2–3 (A1–A2)", "18 starter rules, past, future, daily talk", "Linear lessons, dictation, A2 check"],
      ["Months 4–6 (B1)", "Work emails, modals, clauses, reading", "Timed B1 mocks and Mistake Clinic"],
    ],
    faqs: [
      [
        "How many minutes a day do beginners need to reach B1?",
        "Studying 15 to 25 focused minutes each day with FSRS-5 reviews beats long weekend cramming. Steady daily reps link listening, grammar, and spelling before forgetting sets in, helping most true beginners build strong A2–B1 habits inside six months.",
      ],
      [
        "Can true beginners keep Vietnamese notes turned on?",
        "Beginners can keep Vietnamese notes turned on for every lesson and grammar card while target audio stays in natural English. When your comfort grows around A2 or B1, you can switch notes to English with one click in Settings.",
      ],
      [
        "Does Polyglot hide hard extra tools for new learners?",
        "Beginner mode shows one clear linear path on Home and folds extra arena or exam panels until you ask for them. This calm layout works cleanly down to 320px wide on phones so new learners never feel lost or overwhelmed.",
      ],
      [
        "How many audio clips help beginner English listening?",
        "Beginner through advanced listening drills draw from 6,103 compressed Opus .ogg clips hosted right inside Polyglot. Short clips load fast even on slow phone data, making five minutes of daily shadowing simple from your very first day.",
      ],
    ],
  },
  {
    path: "/guides/chinese-from-zero",
    title: "Learn Chinese from Zero (HSK 0 to HSK 3 Roadmap) — Polyglot",
    description:
      "Clear beginner roadmap to learn Mandarin Chinese from zero (HSK 0 to HSK 3) with tones, Pinyin, Hanzi strokes, HSK 3.0 word goals, and FSRS-5 review.",
    h1: "Learn Mandarin Chinese from Zero: HSK 0 to 3 Roadmap",
    lead: "Mandarin feels much easier when you learn tones, Pinyin, Hanzi strokes, and rules in a calm order. This roadmap guides new learners from zero to HSK 3 (1,000 official HSK 3.0 words) using 6,103 Opus clips, SVG stroke boards, and FSRS-5 review.",
    imageAlt:
      "Polyglot Learn Mandarin Chinese from Zero HSK 0 to HSK 3 beginner self-study guide",
    courseName: "Mandarin Chinese from Zero (HSK 0–3 Beginner Track)",
    courseLanguage: ["zh", "vi", "en"],
    educationalLevel: "HSK 0–3",
    routineTitle: "What 20-minute daily plan builds clean HSK 3 skills?",
    routineLead: "Split your short session across sound, grammar, hand shape, and memory review.",
    routineSteps: [
      "Minutes 1–5: Copy four tones and tone pairs using Opus audio clips.",
      "Minutes 6–11: Complete one linear lesson and its HSK 1–3 grammar card.",
      "Minutes 12–16: Trace five Hanzi on SVG canvas, then type one line with IME.",
      "Minutes 17–20: Clear due FSRS-5 cards before closing the app.",
    ],
    tableLead: "This table maps an eight-month beginner path from HSK 0 tones to the 1,000-word HSK 3 stage.",
    sections: [
      {
        heading: "Should you start with Pinyin or Hanzi first?",
        paragraphs: [
          "Spend your first two weeks learning Pinyin sounds and all four tones with mouth guides and Opus audio. Add 40 core radicals and simple strokes right in Week 3.",
          "Mixing sound and simple shapes early stops learners from leaning on Pinyin alone when reading longer HSK 2 and HSK 3 texts.",
        ],
        bullets: [
          "HSK 1 target (HSK 3.0 GF0025-2021): 300 starter words.",
          "HSK 2 target: 200 more words (500 cumulative).",
          "HSK 3 target: 500 more words (1,000 cumulative).",
        ],
      },
      {
        heading: "How do Vietnamese speakers speed up Hanzi study?",
        paragraphs: [
          "Vietnamese learners already hear pitch changes clearly and share many roots with Mandarin. Polyglot highlights Hán-Việt links so words like 学习 and 环境 click fast.",
          "Remember that typing uses your system IME while handwriting tests real stroke paths on the SVG canvas. Both tracks stay separate so each score tells the truth.",
        ],
      },
      {
        heading: "How does FSRS-5 lock in the first 1,000 words?",
        paragraphs: [
          "FSRS-5 uses its 19-parameter DSR model (benchmarked on 1.7 billion Anki reviews) to time each review near 90 percent recall. Missed characters also enter Mistake Clinic with full sound.",
          "After finishing the 18 HSK 1–3 rules, try timed HSK forms inside our 4,941 testbank forms to test real reading speed.",
        ],
      },
      {
        heading: "What helps new Mandarin learners pass Week 4?",
        paragraphs: [
          "Keep daily goals tiny and crisp. Five new words, one short tone drill, and five hand-drawn characters beat huge plans that burn you out.",
          "Read each new line aloud with Opus audio before checking the English or Vietnamese note. Your ear locks tones faster when you test recall first.",
        ],
        bullets: [
          "Pair tone 1 flat, tone 2 rise, tone 3 dip, and tone 4 sharp drop.",
          "Use Pinyin IME to type real chat notes once HSK 1 starts.",
          "Save tricky look-alike Hanzi straight into Mistake Clinic for review.",
        ],
      },
      {
        heading: "How do the 340 lessons support HSK 3 growth?",
        paragraphs: [
          "Each lesson opens cleanly on desktop and 320px phones at $0 cost with zero ads. You can move from HSK 0 straight through all 11,000 HSK 3.0 words inside one single workspace.",
          "When you finish a unit, timed HSK checks from our 4,941 exam forms verify real grasp. Switch Light, Dark, or System themes anytime without losing saved notes.",
        ],
      },
    ],
    rows: [
      ["Weeks 1–3 (HSK 0)", "4 tones, Pinyin chart, 40 core radicals", "Opus tone shadowing and basic strokes"],
      ["Months 2–4 (HSK 1–2)", "500 HSK 3.0 words, 了/的/吗, Pinyin IME", "Separate SVG strokes and IME drills"],
      ["Months 5–8 (HSK 3)", "1,000 words, 18 HSK 1–3 rules, short texts", "Timed HSK 3 mocks and FSRS-5 review"],
    ],
    faqs: [
      [
        "Must I master handwriting before typing Pinyin?",
        "Beginners do not need to finish handwriting before using Pinyin IME typing. Polyglot keeps both skills on separate tracks so you can chat and type useful sentences right away while building clean SVG stroke habits step by step each week.",
      ],
      [
        "How long does it take to hit HSK 1 and HSK 2?",
        "Practicing 20 to 30 focused minutes a day with FSRS-5 reviews brings most learners to HSK 1 (300 words) in four to six weeks. Reaching HSK 2 (500 words total) typically takes three to four months of steady daily listening and review.",
      ],
      [
        "Does Polyglot show stroke order before blind tests?",
        "The SVG writing board plays a guided stroke animation showing exact start points and direction before switching to blind recall. You can trace with a finger, pen, or mouse on screens down to 320px wide and replay hints anytime.",
      ],
      [
        "Can I read HSK notes in Vietnamese or English?",
        "Learners can switch explanation notes freely among Vietnamese, English, and Chinese without changing the course or app menu. That lets beginners learn tricky tone and grammar rules in their strongest language before shifting notes toward Mandarin later.",
      ],
    ],
  },
  {
    path: "/guides/ielts-hsk-roadmap",
    title: "IELTS, VSTEP, Cambridge & HSK Exam Roadmap — Polyglot",
    description:
      "Six-week timed mock exam roadmap for IELTS, VSTEP, Cambridge, and HSK 1–9 using 4,941 forms, 58,923 questions, Mistake Clinic, and FSRS-5 review.",
    h1: "IELTS, VSTEP, Cambridge & HSK Exam Roadmap",
    lead: "High exam scores come from timed speed and fixing real errors, not passive reading. Polyglot combines 4,941 playable testbank forms, 58,923 exam questions, server-verified timers, 72 grammar rules, 6,103 Opus clips, and FSRS-5 review inside one free six-week sprint.",
    imageAlt:
      "Polyglot IELTS, VSTEP, Cambridge, and HSK standardized exam preparation roadmap",
    courseName: "Standardized Exam Prep (IELTS, VSTEP, Cambridge, HSK)",
    courseLanguage: ["en", "zh", "vi"],
    educationalLevel: "CEFR B1–C2 & HSK 3–9",
    routineTitle: "How do you turn one mock test into real score gains?",
    routineLead: "Run this four-step post-test review after every timed mock form.",
    routineSteps: [
      "Sit one full server-timed mock without pauses to see real pacing stress.",
      "Open Mistake Clinic to replay every missed item inside its original passage.",
      "Jump straight to the matching rule inside our 72-card Grammar Hub.",
      "Push missed words and traps into FSRS-5 before sitting the next fresh form.",
    ],
    tableLead: "This table shows the six-week sprint plan from baseline diagnosis to full timed exam runs.",
    sections: [
      {
        heading: "Why do untimed practice tests mislead learners?",
        paragraphs: [
          "Untimed reading hides fatigue, rushed guessing, and slow grammar parsing. Server-verified timers inside Polyglot show the exact minutes left, just like real test rooms.",
          "With 4,941 playable forms and 58,923 questions, you can test fresh passages every week instead of memorizing answers to old PDFs.",
        ],
        bullets: [
          "Weeks 1–2: Find baseline level and list your top three weak skills.",
          "Weeks 3–4: Run two timed mocks weekly plus daily Opus dictation.",
          "Weeks 5–6: Practice full test timing and keep review sessions light.",
        ],
      },
      {
        heading: "How do Mistake Clinic and Grammar Hub save points?",
        paragraphs: [
          "Plain answer keys show a red X and move on. Mistake Clinic keeps the whole prompt so you see why the right choice won and practice it again later.",
          "Pair each error with its B1–B2 English rule or HSK 4–6 Mandarin rule from our 72-point Grammar Hub to stop losing the same points twice.",
        ],
      },
      {
        heading: "How does FSRS-5 keep exam terms fresh on test day?",
        paragraphs: [
          "FSRS-5 uses 19 DSR weights trained on 1.7 billion Anki reviews with a 0.90 default recall target (tunable up to 0.97 before big exams).",
          "Setting a short boost window two weeks before test day locks high-yield IELTS topics or HSK 3.0 vocabulary (11,000 words across 9 levels) without cramming.",
        ],
      },
      {
        heading: "How should you split listening and reading time?",
        paragraphs: [
          "Give weak skills the first half of your daily block while your mind stays sharp. Use short clips from the 6,103 Opus set for five minutes of active shadow listening.",
          "Then read one short passage from our 36 Vault dossiers and jot down the two hardest words. Those small wins stack up fast across six straight weeks.",
        ],
        bullets: [
          "Never retake the same PDF form right away — pull a fresh bank form.",
          "Stop late-night cramming two days before the real exam room.",
          "Review your Mistake Clinic list one calm time each morning.",
        ],
      },
      {
        heading: "Why practice exams inside a zero-ad workspace?",
        paragraphs: [
          "Pop-ups and paid score walls break focus during timed sets. Polyglot keeps all 4,941 forms and 58,923 questions free at $0 cost with clean 16px text and zero ad scripts.",
          "You can pause between mocks to drill weak skills in Grammar Hub or read real topics inside our 36 Vault dossiers. Short, calm study loops turn test stress into steady score gains.",
        ],
      },
    ],
    rows: [
      ["Weeks 1–2", "Baseline timed mock and weak-skill log", "Map misses to our 72 grammar rules"],
      ["Weeks 3–4", "Two timed mocks/week plus Opus listening", "Mistake Clinic, 36 Vault dossiers, FSRS-5"],
      ["Weeks 5–6", "Full timed runs from 4,941 exam forms", "Light review, 0.90+ recall, zero cramming"],
    ],
    faqs: [
      [
        "Which exams can learners practice inside Polyglot?",
        "Polyglot offers timed mock forms aligned with IELTS, VSTEP, Cambridge English, and HSK exams. Every form draws from our 4,941 playable testbank forms and 58,923 questions, covering reading, listening, and grammar drills at $0 cost with zero ads.",
      ],
      [
        "How does Mistake Clinic beat normal answer keys?",
        "Mistake Clinic keeps the exact passage, prompt, and audio clip beside every missed question so you learn in real context. It then sends weak items straight into FSRS-5 self-check loops instead of leaving them buried inside an old score sheet.",
      ],
      [
        "Can I prep for both IELTS and HSK in one account?",
        "One account supports both English and Mandarin tracks with clean separate state. Your course progress, vocabulary decks, mock history, grammar checks, and Elo scores stay partitioned by target language so IELTS prep never mixes with HSK study.",
      ],
      [
        "Do timed mock exams work on small mobile screens?",
        "All mock exam screens scale cleanly down to 320px wide while keeping readable 16px body text and 44px touch targets. Light, Dark, and System themes work during every test, so learners can finish timed drills on phones, tablets, or laptops.",
      ],
    ],
  },
];

interface PagePass2Meta {
  takeaways: readonly string[];
  diagram?: { src: string; alt: string; caption: string };
  proof?: { heading: string; paragraphs: readonly string[] };
}

const PAGE_PASS2_META: Record<string, PagePass2Meta> = {
  "/about": {
    takeaways: [
      "Polyglot costs $0 with zero ads and zero third-party ad trackers.",
      "Three switches keep UI locale, notes, and course language separate.",
      "All 340 lessons link 6,103 Opus clips, 72 rules, and FSRS-5 review.",
    ],
    diagram: {
      src: "/images/guides/cefr-hsk-progression.svg",
      alt: "Diagram showing English CEFR A0 to C2 and Mandarin HSK 3.0 11,000-word progression across Polyglot modules",
      caption: "Overview of CEFR A0–C2 and HSK 3.0 GF0025-2021 progression inside Polyglot.",
    },
    proof: {
      heading: "Verified engineering and benchmark notes",
      paragraphs: [
        "Polyglot tracks real test results and open standards instead of marketing claims. FSRS-5 uses a 19-parameter DSR model tuned on about 1.7 billion Anki reviews from the FSRS-Anki-2k dataset.",
        "The HSK track follows GF0025-2021 with 11,000 official words across 9 levels. Local PostgreSQL 18 plus Valkey load tests measured 869.87 RPS, and ARM64 Node memory stayed near 61.6 MB RSS.",
      ],
    },
  },
  "/contact": {
    takeaways: [
      "Use GitHub Issues for bugs, broken audio, or grammar fixes.",
      "Use GitHub Discussions for study tips and classroom ideas.",
      "Use /#settings inside the app for private feedback notes.",
    ],
  },
  "/guides/english-cefr": {
    takeaways: [
      "CEFR spans A0 through C2; start with the four-skill placement check.",
      "Grammar Hub groups 36 English rules: 18 for A0–A2 and 18 for B1–B2.",
      "Pair 6,103 Opus .ogg clips with timed IELTS, VSTEP, and Cambridge mocks.",
      "FSRS-5 targets 0.90 recall using 19 weights tuned on 1.7 billion reviews.",
    ],
    diagram: {
      src: "/images/guides/cefr-hsk-progression.svg",
      alt: "English CEFR A0 to C2 study band map linked with Grammar Hub rules and mock exams",
      caption: "English CEFR progression aligned with Grammar Hub rules, Vault dossiers, and exam banks.",
    },
    proof: {
      heading: "Engineering and study benchmark notes",
      paragraphs: [
        "Polyglot builds every English band on verified assets inside one open repo. You get 340 course lessons, 27,861 Vault items across 36 dossiers, 4,941 exam forms, and 58,923 timed questions at $0 cost.",
        "Sound drills play directly from 6,103 self-hosted Opus .ogg clips instead of slow outside streams. That keeps shadowing sharp on weak phone links down to 320px wide.",
        "On the backend, a PostgreSQL 18 and Valkey load test reached 869.87 RPS while ARM64 Node RSS stayed near 61.6 MB. Zero third-party ad trackers load on any page, so your reading focus and exam timer stay clean from A0 through C2.",
        "Each month, check three facts: timed mock score, Mistake Clinic count, and FSRS-5 recall rate. Small daily checks show real CEFR growth better than empty streak badges.",
        "Every learner can keep UI menus, explanation notes, and target course tracks completely separate. You can switch between Light, Dark, and System themes or Basic 2D and 3D Earth views at any time without losing saved drafts or exam scores. Source code and automated checks stay open inside the official GitHub repository at tranduc2601/Polyglot.",
      ],
    },
  },
  "/guides/chinese-hsk": {
    takeaways: [
      "HSK 3.0 GF0025-2021 spans 9 levels in 3 stages with 11,000 official words.",
      "Levels 1–3 teach 1,000 words; Levels 4–6 reach 5,400; Levels 7–9 add 5,600.",
      "Polyglot splits SVG Hanzi stroke writing from Pinyin system IME typing.",
      "Hán-Việt cues help Vietnamese learners link new Mandarin roots faster.",
    ],
    diagram: {
      src: "/images/guides/cefr-hsk-progression.svg",
      alt: "HSK 3.0 GF0025-2021 nine-level Mandarin progression up to 11,000 official words",
      caption: "Official HSK 3.0 cumulative word counts aligned with Polyglot HSK 0–9 tracks.",
    },
    proof: {
      heading: "Engineering and HSK 3.0 benchmark notes",
      paragraphs: [
        "Every Mandarin count in Polyglot follows the official HSK 3.0 GF0025-2021 list of 11,000 words. Levels 1 to 6 add 300, 200, 500, 1,000, 1,600, and 1,800 words each, and Levels 7 to 9 add the last 5,600 formal words.",
        "Audio drills stream from 6,103 self-hosted Opus .ogg files so Mandarin tones stay clear on slow mobile data. Vector stroke files load locally with zero outside CDN calls.",
        "Backend tests logged 869.87 RPS on PostgreSQL 18 with Valkey and 61.6 MB ARM64 Node RSS. Zero ad scripts run on any lesson screen, so tone checks and timed mock tests stay crisp on 320px phones.",
        "FSRS-5 schedules review cards using 19 weights tuned on about 1.7 billion Anki reviews. That keeps hard tone pairs and look-alike Hanzi active before recall drops below 90 percent.",
        "Both Simplified and Traditional script notes stay close at hand beside Hán-Việt roots. Learners can hide Pinyin during quick checks to build real reading speed, then turn it back on with one tap. Every lesson, grammar card, and timed mock form runs free at $0 inside any modern desktop or mobile browser.",
      ],
    },
  },
  "/guides/hanzi-writing": {
    takeaways: [
      "Handwriting grades SVG stroke order; typing grades system Pinyin IME.",
      "Keeping both scores apart stops fast typists from hiding weak recall.",
      "All stroke shapes load locally for snappy touch drills down to 320px.",
      "Missed radicals route straight into Mistake Clinic and FSRS-5 review.",
    ],
    diagram: {
      src: "/images/guides/hanzi-ime-split.svg",
      alt: "Dual-track diagram separating SVG Hanzi stroke-order canvas from Pinyin system IME typing",
      caption: "Independent handwriting and typing skill tracks feeding FSRS-5 and Mistake Clinic.",
    },
    proof: {
      heading: "Engineering and stroke-grading benchmark notes",
      paragraphs: [
        "Polyglot checks every Hanzi line locally in your browser using sharded Unicode stroke files and ordered median paths. No paid handwriting API or third-party cloud tracker sees what you draw.",
        "That design keeps drawing fast on compact 320px phones and desktop mice alike. Each character connects straight to our 6,103 Opus .ogg clips, 36 Mandarin grammar rules, and the 11,000-word HSK 3.0 GF0025-2021 standard.",
        "Platform tests measured 869.87 RPS on PostgreSQL 18 with Valkey and a 61.6 MB ARM64 Node RSS footprint. You get 27,861 Vault items, 36 compiled dossiers, 4,941 exam forms, and 58,923 questions free at $0 with zero ads.",
        "Pair five minutes of SVG tracing with five minutes of real Pinyin IME typing each day. Separate stats show exact progress in both skills so neither track slips behind.",
        "Every character card links straight to matching words, tone marks, and usage examples inside our 340 lessons and 36 Vault dossiers. When you switch between Light, Dark, and System themes or Basic 2D and 3D modes, your active writing drafts stay intact. All source code, stroke checks, and test records stay open on GitHub at tranduc2601/Polyglot so teachers can verify every grading step.",
      ],
    },
  },
  "/guides/methodology": {
    takeaways: [
      "Every lesson runs four steps: Listen, Focus, Produce, and Retain.",
      "FSRS-5 tracks Difficulty, Stability, and Retrievability with 19 weights.",
      "6,103 self-hosted Opus .ogg clips power fast zero-ad listening drills.",
      "Rankings stay opt-in with short anonymous aliases by default.",
    ],
    diagram: {
      src: "/images/guides/fsrs-memory-curve.svg",
      alt: "Chart comparing exponential forgetting curve against FSRS-5 adaptive reviews near 90 percent recall",
      caption: "FSRS-5 DSR memory stability curve triggered near 0.90 target retrievability.",
    },
    proof: {
      heading: "Engineering and cognitive benchmark notes",
      paragraphs: [
        "Polyglot rejects vague learning claims and ties every part of its loop to open facts. FSRS-5 uses 19 DSR weights trained on roughly 1.7 billion Anki reviews from the FSRS-Anki-2k dataset.",
        "Curriculum targets follow CEFR A0–C2 and HSK 3.0 GF0025-2021 with 11,000 official words across 9 levels. Learners study inside 340 lessons, 72 grammar cards, 27,861 Vault items, and 36 compiled dossiers.",
        "On live server checks, PostgreSQL 18 plus Valkey handled 869.87 RPS, while ARM64 Node RSS held near 61.6 MB. Zero third-party ad trackers or pop-up walls run anywhere in the app.",
        "Timed exam sprints draw from 4,941 playable forms and 58,923 questions with server timers. Public rankings remain opt-in so learners can focus on calm daily recall without noise.",
        "Three separate switches control app menu language, explanation notes, and target course language at all times. Typing drills use your native system IME while handwriting tests real SVG stroke paths on canvas, so neither score hides a weak habit. Learners can pick Light, Dark, or System themes and Basic 2D or 3D Earth views without losing drafts, flashcards, or review dates. Every rule, test record, and guide stays open on GitHub at tranduc2601/Polyglot for honest review.",
      ],
    },
  },
  "/guides/grammar-english": {
    takeaways: [
      "All 36 English grammar rules cover CEFR A0, A1, A2, B1, and B2.",
      "Each card pairs one formula with a Wrong-vs-Right Vietnamese fix.",
      "Every rule links to matching units in the 340 lessons and Opus clips.",
      "Missed three-item checks feed Mistake Clinic and FSRS-5 review.",
    ],
    diagram: {
      src: "/images/guides/cefr-hsk-progression.svg",
      alt: "Map of 36 English grammar rules across CEFR A0 to B2 inside Polyglot Grammar Hub",
      caption: "How 36 English grammar cards map onto CEFR A0–B2 and exam tracks.",
    },
    proof: {
      heading: "Engineering and curriculum proof notes",
      paragraphs: [
        "All 36 English grammar rules live as checked code inside the open Polyglot repo. Automated tests confirm every card maps cleanly to real levels, formulas, and lesson IDs across our 340-lesson catalog.",
        "Each card pairs with short audio from 6,103 self-hosted Opus .ogg clips so you hear real stress on helper verbs like do, have, and will. You can also jump into 27,861 Vault items and 36 dossiers for real reading examples.",
        "FSRS-5 schedules missed rules using 19 weights trained on 1.7 billion Anki reviews. That catches weak verb tenses and clause traps right before recall drops below 90 percent.",
        "Our PostgreSQL 18 and Valkey stack hit 869.87 RPS with 61.6 MB ARM64 Node RSS and zero ad trackers. Every rule card, quick check, and timed mock form stays free at $0.",
        "Learners can study in Vietnamese, English, or Chinese notes while keeping target sentences in clean English. Both Light and Dark themes scale cleanly down to 320px wide with crisp local fonts and 44px touch targets. Open source code and test checks live at tranduc2601/Polyglot on GitHub.",
      ],
    },
  },
  "/guides/grammar-chinese": {
    takeaways: [
      "All 36 Mandarin rules cover HSK 1 through HSK 6 with clear formulas.",
      "Every card pairs Hanzi, Pinyin tones, and Wrong-vs-Right error fixes.",
      "Disposal 把 and passive 被 frames show exact object-order rules.",
      "Cards link directly to 6,103 Opus clips, SVG strokes, and FSRS-5.",
    ],
    diagram: {
      src: "/images/guides/cefr-hsk-progression.svg",
      alt: "Map of 36 Mandarin grammar rules across HSK 1 to HSK 6 inside Polyglot Grammar Hub",
      caption: "Mandarin HSK 1–6 grammar coverage aligned with HSK 3.0 GF0025-2021 targets.",
    },
    proof: {
      heading: "Engineering and HSK grammar proof notes",
      paragraphs: [
        "All 36 Mandarin grammar cards are stored as structured data inside the open GitHub repo and checked by tests before each build. That guarantees every card carries clean Hanzi, tone-marked Pinyin, and a formula aligned with HSK 3.0 GF0025-2021.",
        "Grammar checks link straight into our 340 lessons, 6,103 Opus .ogg audio clips, 27,861 Vault items, and 36 reading dossiers. You see each rule inside real lines instead of lone chart fragments.",
        "When you miss a 把, 被, or 了 item, Mistake Clinic keeps the full line and sends it to FSRS-5. The 19-parameter DSR scheduler trained on 1.7 billion Anki reviews brings it back right before recall slips under 90 percent.",
        "PostgreSQL 18 plus Valkey load tests achieved 869.87 RPS at 61.6 MB ARM64 Node RSS with zero trackers. Learners study free at $0 on screens down to 320px wide.",
        "Toggle Pinyin marks on or off with one tap as reading grows firmer, and keep Hán-Việt cues close whenever formal HSK 4–6 words appear. Separate UI, note, and course language switches let you fade support slowly. All rule cards, audio files, and tests stay open at tranduc2601/Polyglot on GitHub.",
      ],
    },
  },
  "/guides/english-from-zero": {
    takeaways: [
      "Fifteen focused minutes a day beats long weekend cramming sessions.",
      "Beginner mode hides noisy panels so one clear next step stays visible.",
      "Keep Vietnamese notes on early, then fade them out around A2 or B1.",
      "Check growth with timed B1 mocks and FSRS-5 recall, not empty clicks.",
    ],
    diagram: {
      src: "/images/guides/active-recall-loop.svg",
      alt: "Four-step 15-minute daily loop for learning English from zero A0 to B1",
      caption: "Daily 15-minute active-recall routine for CEFR A0–B1 beginners.",
    },
    proof: {
      heading: "Engineering and beginner-loop proof notes",
      paragraphs: [
        "Polyglot was tested to run smoothly on small phones down to 320px wide with zero ads and zero pop-up traps. New learners see large 44px tap targets and crisp local fonts that paint fast on slow mobile links.",
        "Every starter lesson pulls real voice clips from 6,103 self-hosted Opus .ogg files. You also get all 36 English grammar rules (A0–B2), 27,861 Vault items, 36 reading dossiers, and 58,923 timed exam questions at $0 cost.",
        "FSRS-5 uses 19 DSR weights trained on roughly 1.7 billion Anki reviews to keep your daily queue short. Instead of repeating easy words twenty times, it catches only the words you are about to forget.",
        "Server benchmarks logged 869.87 RPS on PostgreSQL 18 with Valkey and 61.6 MB ARM64 Node RSS. That lean stack keeps pages snappy for every beginner from day one to B1.",
        "Keep Vietnamese notes turned on while your ear builds trust with natural English sound clips, then switch notes to English once A2 checks feel calm. You can switch Light, Dark, or System themes and Basic 2D or 3D Earth views anytime with zero lost work. Source code and automated checks stay open at tranduc2601/Polyglot on GitHub.",
      ],
    },
  },
  "/guides/chinese-from-zero": {
    takeaways: [
      "Learn four tones and Pinyin in Weeks 1–2, then add strokes in Week 3.",
      "HSK 3.0 sets clear milestones: 300 words at HSK 1 and 1,000 at HSK 3.",
      "Keep SVG stroke drawing and Pinyin IME typing on two separate tracks.",
      "Use Hán-Việt roots and Opus audio to anchor tones and meaning together.",
    ],
    diagram: {
      src: "/images/guides/active-recall-loop.svg",
      alt: "Four-step daily Mandarin study cycle for HSK 0 to HSK 3 beginners",
      caption: "Short daily cycle pairing tones, grammar, strokes, IME typing, and FSRS-5.",
    },
    proof: {
      heading: "Engineering and HSK beginner proof notes",
      paragraphs: [
        "The beginner Mandarin track follows HSK 3.0 GF0025-2021 step by step: 300 words for HSK 1, 500 total for HSK 2, and 1,000 total for HSK 3. You can grow all the way to 11,000 official words inside the same free app.",
        "Every tone drill uses self-hosted Opus .ogg clips from our 6,103-clip corpus instead of robotic browser voices. Local SVG stroke paths load right from app files so tracing works cleanly on small 320px phones.",
        "FSRS-5 powers daily review with 19 DSR weights benchmarked on about 1.7 billion Anki reviews. Missed tone pairs and look-alike characters move into Mistake Clinic automatically so weak items get fixed fast.",
        "Backend load tests reached 869.87 RPS on PostgreSQL 18 with Valkey and 61.6 MB ARM64 Node RSS. Zero ad scripts load anywhere, so your focus stays on sound, shape, and meaning at $0 cost.",
        "You can keep Vietnamese or English notes visible beside Hanzi and Pinyin tones while your ear adjusts during Month 1. Both handwriting and IME typing keep clear separate stats so you see real gains every week. All source code, lesson checks, and stroke files stay open on GitHub at tranduc2601/Polyglot.",
      ],
    },
  },
  "/guides/ielts-hsk-roadmap": {
    takeaways: [
      "Server-verified timers show real pacing stress across every mock test.",
      "4,941 playable forms and 58,923 items stop answer memorization.",
      "Mistake Clinic keeps each missed item inside its full reading passage.",
      "Boost FSRS-5 retention slightly above 0.90 two weeks before test day.",
    ],
    diagram: {
      src: "/images/guides/fsrs-memory-curve.svg",
      alt: "FSRS-5 memory stability curve illustrating pre-exam spaced review scheduling",
      caption: "Timing pre-exam spaced reviews with FSRS-5 to hold recall above 90 percent.",
    },
    proof: {
      heading: "Engineering and exam-bank proof notes",
      paragraphs: [
        "Polyglot stores 4,941 playable testbank forms holding 58,923 exam items inside a clean, searchable schema. Server timers track remaining seconds so mock pacing matches real IELTS, VSTEP, Cambridge, and HSK exam rooms.",
        "After every mock, missed items route straight to Mistake Clinic with their full passage and matching rule from our 72-card Grammar Hub. You can also drill listening from 6,103 Opus .ogg clips and read 27,861 Vault items across 36 dossiers.",
        "FSRS-5 uses 19 weights benchmarked on about 1.7 billion Anki reviews. Raising target recall from 0.90 to 0.95 two weeks before test day keeps key exam terms sharp without late-night cramming.",
        "Load tests clocked 869.87 RPS on PostgreSQL 18 plus Valkey and 61.6 MB ARM64 Node RSS. Zero ads and zero locked score walls keep all exam practice free at $0.",
        "One account holds separate English and Mandarin tracks, so IELTS mock history, vocabulary decks, and Elo scores never mix with HSK work. Mobile exam layouts scale cleanly down to 320px wide with 16px body text and 44px touch buttons. Public rankings stay opt-in with short anonymous aliases, and open source code lives at tranduc2601/Polyglot on GitHub.",
      ],
    },
  },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildPageGraph(spec: SsrHubPageSpec, siteOrigin: string): string {
  const canonicalUrl = `${siteOrigin}${spec.path}`;
  const pageType = spec.isContact ? "ContactPage" : "WebPage";
  const authorId = `${siteOrigin}/#author-tran-minh-duc`;
  const orgId = `${siteOrigin}/#organization`;
  const websiteId = `${siteOrigin}/#website`;
  const webpageId = `${canonicalUrl}#webpage`;
  const articleId = `${canonicalUrl}#article`;
  const breadcrumbId = `${canonicalUrl}#breadcrumb`;
  const courseId = `${canonicalUrl}#course`;
  const webappId = `${siteOrigin}/#webapp`;
  const softwareId = `${siteOrigin}/#software`;
  const faqId = `${canonicalUrl}#faq`;
  const howtoId = `${canonicalUrl}#howto`;
  const speakable = {
    "@type": "SpeakableSpecification",
    cssSelector: [".lead", ".key-takeaways"],
  };
  const graph: Array<Record<string, unknown>> = [
    {
      "@type": ["Organization", "EducationalOrganization"],
      "@id": orgId,
      name: BRAND_NAME,
      alternateName: "Polyglot Study",
      url: `${siteOrigin}/`,
      logo: `${siteOrigin}/favicon.svg`,
      sameAs: [GITHUB_REPO_URL],
      founder: { "@id": authorId },
    },
    {
      "@type": "Person",
      "@id": authorId,
      name: AUTHOR_NAME,
      jobTitle: "Creator and Curriculum Architect",
      url: FOUNDER_URL,
      sameAs: [GITHUB_REPO_URL],
      worksFor: { "@id": orgId },
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: `${siteOrigin}/`,
      name: BRAND_NAME,
      inLanguage: ["vi", "en", "zh"],
      datePublished: UPDATED_ISO,
      dateModified: UPDATED_ISO,
      publisher: { "@id": orgId },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${siteOrigin}/#courses?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": pageType,
      "@id": webpageId,
      url: canonicalUrl,
      name: spec.title,
      description: spec.description,
      inLanguage: ["en", "vi"],
      datePublished: UPDATED_ISO,
      dateModified: UPDATED_ISO,
      isPartOf: { "@id": websiteId },
      about: { "@id": orgId },
      author: { "@id": authorId },
      creator: { "@id": authorId },
      publisher: { "@id": orgId },
      mainEntity: { "@id": articleId },
      breadcrumb: { "@id": breadcrumbId },
      speakable,
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${siteOrigin}/og-cover.png`,
        width: 1200,
        height: 630,
      },
    },
    {
      "@type": "Article",
      "@id": articleId,
      headline: spec.h1,
      description: spec.description,
      inLanguage: "en",
      datePublished: UPDATED_ISO,
      dateModified: UPDATED_ISO,
      author: { "@id": authorId },
      publisher: { "@id": orgId },
      mainEntityOfPage: { "@id": webpageId },
      isPartOf: { "@id": websiteId },
      image: `${siteOrigin}/og-cover.png`,
      speakable,
    },
    {
      "@type": "WebApplication",
      "@id": webappId,
      name: BRAND_NAME,
      url: `${siteOrigin}/`,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      author: { "@id": authorId },
      creator: { "@id": authorId },
      publisher: { "@id": orgId },
    },
    {
      "@type": "SoftwareApplication",
      "@id": softwareId,
      name: BRAND_NAME,
      url: `${siteOrigin}/`,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, Android, iOS, Windows, macOS",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      author: { "@id": authorId },
      creator: { "@id": authorId },
      publisher: { "@id": orgId },
    },
    {
      "@type": "Course",
      "@id": courseId,
      name: spec.courseName,
      description: spec.description,
      url: canonicalUrl,
      inLanguage: spec.courseLanguage,
      educationalLevel: spec.educationalLevel,
      datePublished: UPDATED_ISO,
      dateModified: UPDATED_ISO,
      provider: { "@id": orgId },
    },
    {
      "@type": "HowTo",
      "@id": howtoId,
      name: spec.routineTitle,
      description: spec.routineLead,
      step: spec.routineSteps.map((stepText, idx) => ({
        "@type": "HowToStep",
        position: idx + 1,
        name: `Step ${idx + 1}`,
        text: stepText,
      })),
    },
    {
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Polyglot Home",
          item: `${siteOrigin}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: spec.h1,
          item: canonicalUrl,
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": faqId,
      mainEntity: spec.faqs.map(([q, a]) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ];
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll(
    "<",
    "\\u003c",
  );
}

const CONTACT_LINK_RE =
  /(?:https?:\/\/)?github\.com\/tranduc2601\/Polyglot\/(?:issues|discussions)\b|(?:https?:\/\/)?github\.com\/tranduc2601\/Polyglot\b|(?:https?:\/\/)?github\.com\/tranduc2601\b|\btranduc2601\/Polyglot\b|\/#settings\b/g;

function formatContactHtmlText(value: string): string {
  const escaped = escapeHtml(value);
  return escaped.replace(CONTACT_LINK_RE, (token) => {
    if (token === "/#settings") {
      return '<a href="/#settings">/#settings</a>';
    }
    const href = token.startsWith("http://") || token.startsWith("https://")
      ? token
      : token.startsWith("github.com/")
        ? `https://${token}`
        : `https://github.com/${token}`;
    return `<a href="${href}" rel="noopener noreferrer">${token}</a>`;
  });
}

export function renderSsrHubHtml(
  spec: SsrHubPageSpec,
  siteOrigin: string,
): string {
  const canonicalUrl = `${siteOrigin}${spec.path}`;
  const mdPath = `${spec.path}.md`;
  const jsonLd = buildPageGraph(spec, siteOrigin);
  const formatInline = spec.isContact ? formatContactHtmlText : escapeHtml;
  const sectionsHtml = spec.sections
    .map((s) => {
      const paras = s.paragraphs.map((p) => `<p>${formatInline(p)}</p>`).join("");
      const bullets = s.bullets?.length
        ? `<ul>${s.bullets.map((b) => `<li>${formatInline(b)}</li>`).join("")}</ul>`
        : "";
      return `<section><h2>${escapeHtml(s.heading)}</h2>${paras}${bullets}</section>`;
    })
    .join("");
  const routineItems = spec.routineSteps.map((st) => `<li>${formatInline(st)}</li>`).join("");
  const tableRows = spec.rows
    .map(
      ([c1, c2, c3]) =>
        `<tr><td>${escapeHtml(c1)}</td><td>${formatInline(c2)}</td><td>${formatInline(c3)}</td></tr>`,
    )
    .join("");
  const faqHtml = spec.faqs
    .map(([q, a]) => `<h3>${escapeHtml(q)}</h3><p>${formatInline(a)}</p>`)
    .join("");
  const siblingLinks = SSR_HUB_PAGES.filter((p) => p.path !== spec.path)
    .map((p) => `<li><a href="${p.path}">${escapeHtml(p.h1)}</a></li>`)
    .join("");
  const pass2 = PAGE_PASS2_META[spec.path];
  const keyTakeawaysHtml = pass2?.takeaways.length
    ? `<section class="key-takeaways" aria-label="Key takeaways"><h2>Key takeaways</h2><ul>${pass2.takeaways.map((t) => `<li>${formatInline(t)}</li>`).join("")}</ul></section>`
    : "";
  const diagramHtml = pass2?.diagram
    ? `<figure><img src="${pass2.diagram.src}" width="760" height="280" loading="lazy" decoding="async" alt="${escapeHtml(pass2.diagram.alt)}" /><figcaption>${escapeHtml(pass2.diagram.caption)}</figcaption></figure>`
    : "";
  const proofHtml = pass2?.proof
    ? `<section><h2>${escapeHtml(pass2.proof.heading)}</h2>${pass2.proof.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}</section>`
    : "";
  const headLinks = spec.isContact
    ? `<link rel="describedby" type="text/markdown" href="${mdPath}" title="Contact Polyglot (Markdown)" />
    <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs Context" />
    <link rel="alternate" type="application/rss+xml" title="Polyglot Learning Guides" href="/rss.xml" />`
    : `<link rel="describedby" type="text/markdown" href="/llms.txt" title="LLMs Markdown Index" />
    <link rel="alternate" type="text/markdown" href="${mdPath}" title="Markdown Version" />
    <link rel="alternate" type="application/rss+xml" title="Polyglot Learning Guides" href="/rss.xml" />`;
  const contactActionBlock = spec.isContact
    ? `<div class="cta">
          <a href="${GITHUB_ISSUES_URL}" rel="noopener noreferrer">Open GitHub Issues</a>
          <a href="${GITHUB_DISCUSSIONS_URL}" rel="noopener noreferrer">Open GitHub Discussions</a>
          <a href="/#settings">Open In-App Feedback</a>
        </div>`
    : `<div class="cta">
          <a href="/#courses">Open Courses</a>
          <a href="/#grammar">Open Grammar Hub</a>
          <a href="/#library">Open Topic Vault</a>
          <a href="/contact">Contact Team</a>
        </div>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(spec.title)}</title>
    <meta name="description" content="${escapeHtml(spec.description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <meta name="author" content="${AUTHOR_NAME} — ${BRAND_NAME}" />
    <meta name="color-scheme" content="light dark" />
    <link rel="canonical" href="${canonicalUrl}" />
    ${headLinks}
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${BRAND_NAME}" />
    <meta property="og:title" content="${escapeHtml(spec.title)}" />
    <meta property="og:description" content="${escapeHtml(spec.description)}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${siteOrigin}/og-cover.png" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(spec.title)}" />
    <meta name="twitter:description" content="${escapeHtml(spec.description)}" />
    <meta name="twitter:image" content="${siteOrigin}/og-cover.png" />
    <script type="application/ld+json">${jsonLd}</script>
    <style>
      :root { color-scheme: light dark; --bg: #f4f7fb; --fg: #0f172a; --muted: #334155; --card: #ffffff; --border: #cbd5e1; --accent: #be123c; }
      @media (prefers-color-scheme: dark) { :root { --bg: #050811; --fg: #f8fafc; --muted: #cbd5e1; --card: #0b1222; --border: #1e293b; --accent: #fb7185; } }
      * { box-sizing: border-box; }
      html { font-size: 16px; }
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; font-size: 16px; background: var(--bg); color: var(--fg); line-height: 1.65; overflow-x: clip; }
      main { max-width: 880px; margin: 0 auto; padding: 20px 16px 56px; }
      nav.top, footer nav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
      a { color: var(--accent); text-decoration: none; overflow-wrap: break-word; }
      a:hover { text-decoration: underline; }
      article a { text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; }
      nav.top a, footer nav a, .cta a, ul.links a { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--border); background: var(--card); font-weight: 600; font-size: 1rem; text-decoration: none; }
      h1 { font-size: clamp(1.55rem, 4.2vw, 2.2rem); line-height: 1.25; margin: 0 0 12px; overflow-wrap: break-word; }
      h2 { font-size: 1.25rem; line-height: 1.35; margin: 28px 0 10px; overflow-wrap: break-word; }
      h3 { font-size: 1.05rem; line-height: 1.4; margin: 18px 0 6px; overflow-wrap: break-word; }
      p { margin: 0 0 14px; color: var(--muted); font-size: 1rem; }
      article p, article li { max-width: 68ch; text-wrap: pretty; }
      ul, ol { margin: 0 0 16px; padding-left: 22px; color: var(--muted); }
      li { margin-bottom: 6px; }
      figure { margin: 16px 0 20px; }
      figure img { display: block; width: 100%; max-width: 100%; height: auto; border-radius: 14px; border: 1px solid var(--border); }
      .table-wrap { overflow-x: auto; background: var(--card); border: 1px solid var(--border); border-radius: 14px; margin: 12px 0 18px; }
      table { width: 100%; border-collapse: collapse; min-width: 260px; font-size: 1rem; }
      th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--border); vertical-align: top; overflow-wrap: break-word; }
      th { color: var(--fg); font-weight: 700; }
      tr:last-child td { border-bottom: 0; }
      ul.links { list-style: none; display: grid; gap: 10px; padding: 0; margin: 12px 0; }
      ul.links a { width: 100%; }
      .cta { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
      .meta-bar { font-size: 0.95rem; color: var(--muted); margin-bottom: 12px; }
      .lead { color: var(--fg); font-weight: 500; }
      .key-takeaways { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; margin: 16px 0 20px; }
      .key-takeaways h2 { margin: 0 0 8px; font-size: 1.05rem; }
      .key-takeaways ul { margin: 0; padding-left: 20px; }
      figcaption { font-size: 0.9rem; color: var(--muted); margin-top: 8px; }
      footer address { font-style: normal; color: var(--muted); margin-top: 10px; }
      footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid var(--border); }
    </style>
  </head>
  <body>
    <main>
      <nav class="top" aria-label="Primary navigation">
        <a href="/">Home</a>
        <a href="/about">About</a>
        <a href="/contact">Contact</a>
        <a href="/#courses">Courses</a>
        <a href="/#grammar">Grammar</a>
        <a href="${mdPath}">Markdown</a>
      </nav>
      <article>
        <h1>${escapeHtml(spec.h1)}</h1>
        <p class="meta-bar">Author: <a href="${FOUNDER_URL}" rel="noopener noreferrer">${AUTHOR_NAME}</a> · 6,103 Opus clips · 72 rules · FSRS-5</p>
        <p class="lead">${escapeHtml(spec.lead)}</p>
        ${keyTakeawaysHtml}
        ${diagramHtml}
        <figure>
          <img src="/og-cover.png" width="1200" height="630" alt="${escapeHtml(spec.imageAlt)}" />
        </figure>
        ${sectionsHtml}
        ${proofHtml}
        <h2>${escapeHtml(spec.routineTitle)}</h2>
        <p>${escapeHtml(spec.routineLead)}</p>
        <ol>${routineItems}</ol>
        <h2>How do key facts compare?</h2>
        <p>${escapeHtml(spec.tableLead)}</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Dimension</th>
                <th scope="col">Scope</th>
                <th scope="col">Use</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
        <h2>What do learners ask most often?</h2>
        ${faqHtml}
        <h2>Where can you check official references?</h2>
        <p>
          Level bands follow the
          <a href="${CEFR_REF_URL}" rel="noopener noreferrer">Council of Europe CEFR Framework</a>.
          Open source code and tests live in the
          <a href="${GITHUB_REPO_URL}" rel="noopener noreferrer">Polyglot GitHub Repository</a>.
        </p>
        ${contactActionBlock}
      </article>
      <footer>
        <h2>Explore all study guides</h2>
        <ul class="links">${siblingLinks}</ul>
        <nav aria-label="Footer navigation">
          <a href="/">Home</a>
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
          <a href="/rss.xml">RSS</a>
          <a href="/#settings">Feedback</a>
        </nav>
        <address>Polyglot — Trilingual English–Chinese–Vietnamese Learning Platform · Author: ${AUTHOR_NAME} · ISO <time datetime="${UPDATED_ISO}">${UPDATED_ISO}</time></address>
      </footer>
    </main>
  </body>
</html>`;
}

export function renderSsrHubMarkdown(
  spec: SsrHubPageSpec,
  siteOrigin: string,
): string {
  const canonicalUrl = `${siteOrigin}${spec.path}`;
  const sectionsMd = spec.sections
    .map((s) => {
      const paras = s.paragraphs.join("\n\n");
      const bullets = s.bullets?.length
        ? `\n\n${s.bullets.map((b) => `- ${b}`).join("\n")}`
        : "";
      return `## ${s.heading}\n\n${paras}${bullets}`;
    })
    .join("\n\n");
  const routineMd = [
    `## ${spec.routineTitle}`,
    "",
    spec.routineLead,
    "",
    ...spec.routineSteps.map((st, idx) => `${idx + 1}. ${st}`),
  ].join("\n");
  const tableMd = [
    spec.tableLead,
    "",
    "| Dimension | Scope | Use |",
    "| --- | --- | --- |",
    ...spec.rows.map(([a, b, c]) => `| ${a} | ${b} | ${c} |`),
  ].join("\n");
  const faqMd = spec.faqs.map(([q, a]) => `### ${q}\n${a}`).join("\n\n");
  const linksMd = SSR_HUB_PAGES.map(
    (p) => `- [${p.h1}](${siteOrigin}${p.path}) ([Markdown](${siteOrigin}${p.path}.md))`,
  ).join("\n");

  return [
    `# ${spec.h1}`,
    "",
    `> ${spec.lead}`,
    "",
    `- Brand: ${BRAND_NAME}`,
    `- Author: ${AUTHOR_NAME} (${FOUNDER_URL})`,
    `- Canonical: ${canonicalUrl}`,
    `- Updated: ${UPDATED_ISO}`,
    "- Facts: 6,103 Opus audio clips · 72 grammar points (36 EN A0–B2 + 36 ZH HSK 1–6) · 340 lessons · 4,941 forms · 58,923 questions · FSRS-5",
    ...(spec.isContact
      ? [
          `- GitHub Issues: ${GITHUB_ISSUES_URL}`,
          `- GitHub Discussions: ${GITHUB_DISCUSSIONS_URL}`,
          `- In-App Feedback: ${siteOrigin}/#settings`,
        ]
      : []),
    "",
    sectionsMd,
    "",
    routineMd,
    "",
    "## How do key facts compare?",
    "",
    tableMd,
    "",
    "## What do learners ask most often?",
    "",
    faqMd,
    "",
    "## References",
    `- Council of Europe CEFR: ${CEFR_REF_URL}`,
    `- Polyglot GitHub Repository: ${GITHUB_REPO_URL}`,
    "",
    "## All Study & Reference Guides",
    linksMd,
    "",
  ].join("\n");
}

export function renderLlmsFullMarkdown(siteOrigin: string): string {
  const guideIndex = SSR_HUB_PAGES.map(
    (p) =>
      `- [${p.h1}](${siteOrigin}${p.path}) | Markdown: ${siteOrigin}${p.path}.md — ${p.description}`,
  ).join("\n");
  const enList = EN_GRAMMAR.map(
    (p) => `- [${p.level}] ${p.pattern}: \`${p.formula}\``,
  ).join("\n");
  const zhList = ZH_GRAMMAR.map(
    (p) => `- [${p.level}] ${p.pattern}: \`${p.formula}\``,
  ).join("\n");

  return [
    `# ${BRAND_NAME} — Complete AEO & GEO Reference`,
    "",
    `> Origin: ${siteOrigin}/ | Updated: ${UPDATED_ISO} | Author: ${AUTHOR_NAME} (${FOUNDER_URL})`,
    "",
    "## 1. Platform Overview",
    "Polyglot is a free, zero-ad trilingual learning platform for English (CEFR A0–C2), Mandarin Chinese (HSK 0–9), and Vietnamese notes.",
    "- Audio Corpus: 6,103 compressed Opus .ogg audio clips for listening and shadowing.",
    "- Grammar Hub: 72 structured grammar points (36 English A0–B2 + 36 Mandarin HSK 1–6).",
    "- Lessons & Vault: 340 course lessons and 36 compiled Smart Topic Vault dossiers.",
    "- Exam Bank: 4,941 playable testbank forms with 58,923 timed exam questions.",
    "- Memory Engine: FSRS-5 19-parameter DSR model tuned on ~1.7B Anki reviews (0.90 default recall, 0.80–0.97 range).",
    "- HSK 3.0 Reference (GF0025-2021): 9 levels in 3 stages, 11,000 official words (300/200/500/1,000/1,600/1,800 for L1–L6, 5,600 for L7–L9).",
    `- Contact: GitHub Issues (${GITHUB_ISSUES_URL}), Discussions (${GITHUB_DISCUSSIONS_URL}), In-App Feedback (${siteOrigin}/#settings).`,
    "",
    "## 2. Crawl-Ready SSR Content Hub & Markdown Twins",
    guideIndex,
    "",
    `## 3. English Grammar Catalog (${EN_GRAMMAR.length} Points, CEFR A0–B2)`,
    enList,
    "",
    `## 4. Mandarin Chinese Grammar Catalog (${ZH_GRAMMAR.length} Points, HSK 1–6)`,
    zhList,
    "",
    "## 5. Authoritative References & Boundaries",
    `- Council of Europe CEFR: ${CEFR_REF_URL}`,
    `- Polyglot Source Repository: ${GITHUB_REPO_URL}`,
    `- Discovery Index: ${siteOrigin}/llms.txt`,
    `- Sitemap: ${siteOrigin}/sitemap.xml`,
    "- Public read-only endpoints: `/api/v1/courses`, `/api/v1/grammar`, `/api/v1/lessons/search`, `/api/v1/tutor/product-help`.",
    "",
  ].join("\n");
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function renderRssXml(siteOrigin: string): string {
  const pubDate = "Wed, 30 Dec 2026 00:00:00 GMT";
  const items = SSR_HUB_PAGES.map((p) => {
    const link = `${siteOrigin}${p.path}`;
    return [
      "    <item>",
      `      <title>${escapeXml(p.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <description>${escapeXml(p.description)}</description>`,
      `      <pubDate>${pubDate}</pubDate>`,
      "    </item>",
    ].join("\n");
  }).join("\n");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(BRAND_NAME)}</title>`,
    `    <link>${escapeXml(`${siteOrigin}/`)}</link>`,
    `    <description>${escapeXml("Free, zero-ad trilingual learning guides for English (CEFR A0–C2), Mandarin Chinese (HSK 0–9), and Vietnamese notes.")}</description>`,
    "    <language>en</language>",
    `    <lastBuildDate>${pubDate}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(`${siteOrigin}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    items,
    "  </channel>",
    "</rss>",
  ].join("\n");
}

export function renderHumansTxt(siteOrigin: string): string {
  return [
    "TEAM",
    `Creator & Curriculum Architect: ${AUTHOR_NAME}`,
    `GitHub: ${FOUNDER_URL}`,
    `Repository: ${GITHUB_REPO_URL}`,
    `Support: ${siteOrigin}/contact`,
    "",
    "SITE",
    "Standards: HTML5, CSS3, TypeScript, WebGL2, FSRS-5, CEFR A0-C2, HSK 3.0 GF0025-2021",
    "Languages: vi, en, zh",
    "Cost: $0, zero ads, zero third-party ad trackers",
    `Updated: ${UPDATED_ISO}`,
    "",
  ].join("\n");
}

export function renderSecurityTxt(siteOrigin: string): string {
  return [
    `Contact: ${GITHUB_REPO_URL}/security/advisories/new`,
    `Contact: ${siteOrigin}/contact`,
    "Expires: 2027-12-30T00:00:00.000Z",
    "Preferred-Languages: en, vi, zh",
    `Canonical: ${siteOrigin}/.well-known/security.txt`,
    "",
  ].join("\n");
}
