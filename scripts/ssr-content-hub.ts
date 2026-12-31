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
  sections: ReadonlyArray<{ heading: string; body: string }>;
  rows: ReadonlyArray<readonly [string, string, string]>;
  faqs: ReadonlyArray<readonly [string, string]>;
}

const UPDATED_ISO = "2026-12-30";
const CEFR_REF_URL =
  "https://www.coe.int/en/web/common-european-framework-reference-languages";
const GITHUB_REPO_URL = "https://github.com/tranduc2601/Polyglot";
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
    title: "About Polyglot — Trilingual English & Mandarin Self-Study Platform",
    description:
      "About Polyglot: free trilingual workspace for English CEFR A0–C2 and Mandarin HSK 0–9 with 6,103 Opus audio clips, 72 grammar modules, Hanzi strokes, and FSRS-5.",
    h1: "About Polyglot — Học Tiếng Anh & Tiếng Trung",
    lead: "Polyglot is an open-architecture trilingual self-study platform built for Vietnamese, English, and Mandarin Chinese learners who want measurable daily progress without subscription lock-in. Combining 6,103 Opus audio clips, 72 structured grammar points across English CEFR A0–B2 and Mandarin HSK 1–6, Hanzi stroke canvases, and FSRS-5 spaced repetition, every skill stays directly verifiable.",
    imageAlt:
      "Polyglot trilingual learning platform overview for English CEFR A0-C2 and Mandarin Chinese HSK 0-9",
    courseName: "Polyglot Trilingual Self-Study Ecosystem",
    courseLanguage: ["vi", "en", "zh"],
    educationalLevel: "CEFR A0–C2 & HSK 0–9",
    sections: [
      {
        heading: "What makes Polyglot different? / Polyglot khác biệt ở điểm nào?",
        body: "Polyglot separates interface locale, explanation language, and target course language into three independent controls. Vietnamese learners can navigate in Vietnamese while studying Mandarin HSK 1–9 or English CEFR A0–C2 with contrastive grammar notes. Typing and handwriting remain distinct skill tracks so learners master both Pinyin IME fluency and stroke-order penmanship without confusing muscle memory.",
      },
      {
        heading: "Who designed the curriculum? / Ai xây dựng hệ thống bài học?",
        body: "Polyglot is engineered and curated by Tran Minh Duc as a transparent, evidence-driven web workspace published on GitHub. Every lesson links grammar formulas, contrastive Wrong-vs-Right pairs, native-speed Opus recordings, and timed mock exam rubrics to verifiable CEFR and HSK proficiency descriptors rather than gamified filler or opaque third-party subscription walls.",
      },
      {
        heading: "How do Basic 2D and Cinematic 3D modes work? / Chế độ 2D và 3D hoạt động ra sao?",
        body: "Learners switch freely between Minimalist Basic 2D mode and hardware-accelerated Cinematic 3D Earth mode alongside Light, Dark, and System themes while preserving active drafts. On devices without hardware WebGL acceleration, Polyglot automatically stays in Basic 2D mode so page load speed, readability, and 320px mobile accessibility remain uncompromised.",
      },
    ],
    rows: [
      ["Audio Library", "6,103 compressed Opus clips across EN & ZH", "Listening, dictation, and shadowing at zero external API fee"],
      ["Grammar Hub", "72 structured modules (36 EN A0–B2 + 36 ZH HSK 1–6)", "Formula strip, bilingual notes, Wrong vs Right, quick-check drills"],
      ["Memory Engine", "FSRS-5 adaptive spaced repetition & Mistake Clinic", "Schedules reviews before forgetting and replays exact missed context"],
      ["Assessment", "Timed IELTS, VSTEP, Cambridge, and HSK mock exams", "Diagnostic placement plus privacy-first opt-in Elo rankings"],
    ],
    faqs: [
      [
        "Is Polyglot completely free to use on desktop and mobile?",
        "Yes. Polyglot is free in modern desktop and mobile web browsers down to 320px width, shipping self-hosted fonts, 6,103 Opus clips, 72 grammar points, and FSRS-5 scheduling with zero paywalls.",
      ],
      [
        "Does Polyglot require turning off Vietnamese explanations when studying English or Chinese?",
        "No. UI locale, explanation language, and target course language remain strictly independent across Vietnamese, English, and Chinese.",
      ],
      [
        "How does Polyglot protect learner privacy on ranked leaderboards?",
        "Public standings are strictly opt-in and assign server-generated anonymous aliases by default, while anti-farm Elo decay prevents repeat-match score inflation.",
      ],
      [
        "Where can educators inspect Polyglot open technical documentation?",
        "Platform specifications, audit trails, and open source architecture are published on the official Polyglot GitHub repository linked below.",
      ],
    ],
  },
  {
    path: "/guides/english-cefr",
    title: "English CEFR A0–C2 Self-Study Guide — Polyglot",
    description:
      "Structured CEFR A0–C2 English guide covering 36 EN grammar modules, IPA phonetics, 6,103 Opus listening clips, FSRS-5 retention, and timed IELTS/VSTEP/Cambridge mocks.",
    h1: "English Self-Study Guide (CEFR A0–C2)",
    lead: "Polyglot structures English mastery from CEFR A0 foundational phonics through C2 academic fluency using linear daily paths, 36 dedicated English grammar points across A0–B2, IPA phonetics toggles, compressed Opus listening clips, FSRS-5 spaced repetition, and server-timed IELTS, VSTEP, and Cambridge mock exams.",
    imageAlt:
      "Polyglot English CEFR A0 to C2 curriculum roadmap with IPA phonetics and IELTS mock exams",
    courseName: "English Self-Study Track (CEFR A0–C2)",
    courseLanguage: "en",
    educationalLevel: "CEFR A0–C2",
    sections: [
      {
        heading: "How should beginners start CEFR A0–A2? / Người mới bắt đầu tiếng Anh A0–A2 như thế nào?",
        body: "Begin with the four-skill diagnostic so Polyglot places you at the right CEFR rung instead of repeating known vocabulary. Complete one linear unit per day following the four-step lesson flow: preview vocabulary with Opus audio, inspect the inline Grammar Spotlight formula, drill active listening and typing recall, and finish with FSRS-5 spaced review.",
      },
      {
        heading: "How does B1–B2 bridge into academic C1–C2? / Làm sao bứt phá từ B1–B2 lên C1–C2?",
        body: "Intermediate learners often stall on verb aspect, passive voice, conditionals, and clause subordination. Polyglot pairs 36 English A0–B2 grammar modules with Wrong-vs-Right Vietnamese interference fixes, then layers Smart Topic Vault technical dossiers and timed VSTEP, Cambridge, and IELTS simulations to build stamina under exam pressure.",
      },
      {
        heading: "Why combine IPA phonetics with Opus shadowing? / Vì sao kết hợp IPA và luyện shadowing Opus?",
        body: "Vietnamese speakers frequently drop final English consonants and flatten word stress. Listening to native-speed clips from Polyglot's 6,103 Opus corpus while checking IPA transcription and vocal-tract cues corrects fossilized pronunciation habits early, strengthening both listening comprehension and spoken intelligibility.",
      },
    ],
    rows: [
      ["A0–A2 Foundation", "Phonics, IPA stress, 18 core A0–A2 grammar modules", "Opus shadowing, guided typing recall, four-skill placement"],
      ["B1–B2 Independent", "18 intermediate B1–B2 clauses, modals, passive & conditionals", "Timed VSTEP and Cambridge mocks, FSRS-5 vocabulary decks"],
      ["C1–C2 Mastery", "Academic discourse, nuanced syntax, contrastive phrasing", "Timed IELTS mock tests, Smart Topic Vault dossiers, Mistake Clinic"],
    ],
    faqs: [
      [
        "How does Polyglot calibrate English CEFR levels?",
        "Learners take a four-skill diagnostic covering reading, typing, listening, and speaking evidence so the adaptive study plan assigns lessons matched to CEFR A0–C2 readiness.",
      ],
      [
        "Which standardized English mock exams are included?",
        "Polyglot offers server-timed IELTS, VSTEP, and Cambridge practice exams paired with a Mistake Clinic that replays missed questions in context.",
      ],
      [
        "How many English grammar points are integrated into lessons?",
        "Grammar Hub includes 36 structured English grammar points across CEFR A0–B2 (part of Polyglot's 72 total EN/ZH grammar points) with formulas and quick-check drills.",
      ],
      [
        "Can I study English with Vietnamese explanations and English UI?",
        "Yes. UI language, explanation language, and course track are decoupled so you can mix Vietnamese explanations with an English interface.",
      ],
    ],
  },
  {
    path: "/guides/chinese-hsk",
    title: "Mandarin Chinese HSK 0–9 Self-Study Guide — Polyglot",
    description:
      "Structured HSK 0–9 Mandarin Chinese guide covering tones, Pinyin, Sino-Vietnamese cognates, 36 ZH grammar points, Hanzi strokes, 6,103 Opus clips, and HSK mocks.",
    h1: "Mandarin Chinese Self-Study Guide (HSK 0–9)",
    lead: "Polyglot teaches Mandarin Chinese from HSK 0 four-tone awareness through HSK 9 advanced literacy with Pinyin pitch contours, Simplified and Traditional script awareness, Sino-Vietnamese cognates, 36 structured HSK 1–6 grammar modules, dedicated Hanzi stroke coaching, and native-speed Opus audio from the 6,103-clip corpus.",
    imageAlt:
      "Polyglot Mandarin Chinese HSK 0 to 9 guide featuring Pinyin tones, Hanzi strokes, and grammar",
    courseName: "Mandarin Chinese Self-Study Track (HSK 0–9)",
    courseLanguage: "zh",
    educationalLevel: "HSK 0–9",
    sections: [
      {
        heading: "How do learners master Mandarin tones first? / Cách luyện chuẩn 4 thanh điệu tiếng Trung?",
        body: "Mandarin lexical meaning depends on pitch contour as much as consonants. Polyglot pairs sagittal vocal-tract diagrams, visual tone contours, and native-speed Opus clips so learners hear and shadow tone pairs before memorizing long word lists, preventing tone drift across HSK 1–3 dialogues.",
      },
      {
        heading: "Why leverage Sino-Vietnamese cognates for HSK 3–9? / Lợi thế từ Hán-Việt khi học HSK 3–9 là gì?",
        body: "Vietnamese shares thousands of morphological roots with Mandarin Chinese. Polyglot's morpheme inspector and Smart Topic Vault surface Sino-Vietnamese cognates alongside Simplified and Traditional character forms, accelerating abstract vocabulary acquisition across HSK 4–9 business, science, and academic reading.",
      },
      {
        heading: "How does HSK grammar build sentence fluency? / Ngữ pháp HSK giúp đặt câu tự nhiên như thế nào?",
        body: "English and Vietnamese word order breaks down on Mandarin topic-comment clauses, 把/被 constructions, directional complements, and aspect particles 了/着/过. Polyglot integrates 36 HSK 1–6 grammar modules directly inside lessons and Grammar Hub with Wrong-vs-Right corrections and FSRS-5 recall drills.",
      },
    ],
    rows: [
      ["HSK 0–2 Foundation", "Four tones, Pinyin initials/finals, core radicals, basic SVO & particles", "Stroke-by-stroke Hanzi canvas, Opus tone listening, Pinyin IME basics"],
      ["HSK 3–6 Intermediate", "36 HSK 1–6 grammar patterns (把/被/complements), Sino-Vietnamese cognates", "FSRS-5 vocabulary arena, dictation studio, timed HSK mock exams"],
      ["HSK 7–9 Advanced", "Formal register, idioms, technical and academic trilingual dossiers", "Smart Topic Vault dossiers, contrastive syntax review, Elo arena"],
    ],
    faqs: [
      [
        "Does Polyglot support both Simplified and Traditional Hanzi awareness?",
        "Yes. Lessons highlight core Simplified forms alongside Traditional script awareness and Sino-Vietnamese cognate roots for Vietnamese and English learners.",
      ],
      [
        "How are Mandarin tones practiced on Polyglot?",
        "Learners pair pitch-contour visualizers and sagittal vocal-tract cues with native-speed Opus audio clips for shadowing and dictation.",
      ],
      [
        "How many Chinese grammar points are available in Grammar Hub?",
        "Grammar Hub includes 36 structured Mandarin grammar points across HSK 1–6 (part of Polyglot's 72 total EN/ZH grammar points) with formulas and interactive drills.",
      ],
      [
        "Are Hanzi handwriting and Pinyin IME typing graded separately?",
        "Yes. Handwriting checks stroke order and direction on canvas, while typing evaluates committed Pinyin-to-Hanzi IME selection.",
      ],
    ],
  },
  {
    path: "/guides/hanzi-writing",
    title: "Hanzi Stroke-Order Handwriting & Pinyin IME Guide — Polyglot",
    description:
      "Learn how Polyglot separates interactive Hanzi stroke-order handwriting on SVG canvases from Pinyin system IME typing drills alongside FSRS-5 and 6,103 Opus clips.",
    h1: "Hanzi Stroke-Order Handwriting & Pinyin IME Guide",
    lead: "Polyglot keeps Chinese handwriting and keyboard typing as two separate, complementary skill tracks so learners build authentic character-stroke memory on interactive SVG canvases while simultaneously developing real-world Pinyin system IME speed across desktop keyboards and mobile touchscreens.",
    imageAlt:
      "Polyglot interactive Hanzi stroke-order handwriting canvas and Pinyin IME typing guide",
    courseName: "Hanzi Stroke-Order & Pinyin IME Studio",
    courseLanguage: ["zh", "en", "vi"],
    educationalLevel: "HSK 0–9",
    sections: [
      {
        heading: "Why separate handwriting from Pinyin IME typing? / Vì sao tách riêng viết nét chữ Hán và gõ Pinyin?",
        body: "Typing Chinese with a system IME tests phonetic recall and visual recognition among homophones, whereas handwriting tests structural production from memory. Merging them hides stroke confusion or slows digital communication. Polyglot tracks both scores independently so learners improve recognition speed and manual character structure in parallel.",
      },
      {
        heading: "How does SVG stroke-order validation work? / Kiểm tra thứ tự nét chữ Hán hoạt động ra sao?",
        body: "Polyglot loads sharded Unicode stroke outlines and ordered medians derived from Make Me a Hanzi and Arphic data. Learners trace guided outlines first, then write blind from memory using mouse, stylus, or finger touch on viewports down to 320px, receiving immediate stroke-direction feedback.",
      },
      {
        heading: "How do missed characters feed into FSRS-5? / Chữ viết sai được ôn lại bằng FSRS-5 thế nào?",
        body: "Characters missed during stroke practice or Pinyin dictation flow automatically into the Mistake Clinic and FSRS-5 spaced repetition queue. Reviewing difficult radicals alongside Opus audio pronunciation and 72 EN/ZH grammar examples locks sound, meaning, and form together.",
      },
    ],
    rows: [
      ["Stroke-Order Canvas", "Interactive SVG validation for direction, order, and radical balance", "Touch, stylus, or mouse input with guided outline and blind recall"],
      ["System IME Typing", "Committed Pinyin-to-Hanzi selection using native OS/mobile IMEs", "Separates phonetic retrieval speed from manual penmanship"],
      ["Retention Loop", "Missed characters schedule into Mistake Clinic and FSRS-5 queues", "Connects 6,103 Opus clips, 72 grammar points, and character recall"],
    ],
    faqs: [
      [
        "Why does Polyglot separate typing and handwriting?",
        "Typing measures Pinyin-to-character recognition speed via system IME, whereas handwriting verifies exact stroke sequence and spatial structure on canvas.",
      ],
      [
        "Can I practice Hanzi writing on both mobile touchscreens and desktop?",
        "Yes. The interactive stroke canvas supports touch, stylus, and mouse input down to 320px mobile viewports.",
      ],
      [
        "Does Hanzi practice rely on external third-party CDN APIs?",
        "No. Stroke outline data and the bundled CC-CEDICT/jieba lexicon are self-hosted locally for fast, reliable practice.",
      ],
      [
        "Should beginners learn stroke order before HSK 2?",
        "Yes. Mastering top-to-bottom and left-to-right stroke habits during HSK 0–1 makes complex HSK 3–6 compounds far easier to recognize and recall.",
      ],
    ],
  },
  {
    path: "/guides/methodology",
    title: "FSRS-5 Spaced Repetition, 6,103 Opus Audio & Trilingual Methodology — Polyglot",
    description:
      "Technical overview of Polyglot pedagogy: independent vi/en/zh layers, FSRS-5 spaced repetition, 6,103 Opus audio clips, 72 grammar modules, and privacy-first Elo.",
    h1: "Polyglot Learning Methodology: FSRS-5, 6,103 Opus Audio & Trilingual Parity",
    lead: "Updated December 30, 2026. Polyglot combines three independent Vietnamese, English, and Chinese language layers with FSRS-5 spaced repetition, 6,103 compressed Opus audio clips, 72 structured grammar points across EN A0–B2 and ZH HSK 1–6, Mistake Clinic remediation, and privacy-preserving Elo rankings.",
    imageAlt:
      "Polyglot methodology diagram covering FSRS-5 spaced repetition, 6,103 Opus audio clips, and trilingual parity",
    courseName: "Trilingual Contrastive & Spaced-Repetition Methodology",
    courseLanguage: ["vi", "en", "zh"],
    educationalLevel: "CEFR A0–C2 & HSK 0–9",
    sections: [
      {
        heading: "How does FSRS-5 improve long-term recall? / Thuật toán FSRS-5 tối ưu trí nhớ dài hạn ra sao?",
        body: "Unlike fixed-interval flashcards that waste time on easy words or review hard items too late, FSRS-5 models individual memory stability and retrievability. Polyglot schedules each vocabulary card, grammar drill, and Mistake Clinic item right before predicted decay so 15 minutes daily sustains high retention.",
      },
      {
        heading: "Why ship 6,103 self-hosted Opus audio clips? / Vì sao tự lưu trữ 6,103 tệp âm thanh Opus?",
        body: "Relying on robotic browser speech synthesis degrades tone accuracy in Mandarin and connected speech in English. Polyglot serves 6,103 compressed Opus recordings with single-lesson lookup APIs and immutable caching, delivering crisp listening, dictation, and shadowing playback at zero external streaming cost.",
      },
      {
        heading: "How does the 4-step linear lesson flow reduce cognitive load? / Quy trình học 4 bước giúp tập trung thế nào?",
        body: "Every lesson follows a focused four-step sequence: Context & Audio Listen, Inline Grammar Spotlight (drawing from 72 EN/ZH grammar points), Guided Active Drills (typing, speaking, or Hanzi strokes), and Mastery Check. Unneeded secondary panels stay collapsed until requested so beginners never hit decision fatigue.",
      },
    ],
    rows: [
      ["Language Independence", "UI locale (vi/en/zh), explanation language, and target course stay decoupled", "Study Mandarin with Vietnamese or English explanations without changing UI"],
      ["Audio Corpus", "6,103 compressed Opus audio clips with /audio/lookup lazy resolution", "Powers listening, dictation, and shadowing drills at zero external API cost"],
      ["Grammar & Memory", "72 EN/ZH grammar modules + FSRS-5 + Mistake Clinic + opt-in Elo arena", "Anti-farm Elo decay and anonymous default aliases protect learner privacy"],
    ],
    faqs: [
      [
        "How many audio clips are included in the Polyglot corpus?",
        "Polyglot ships 6,103 compressed Opus audio clips spanning English and Mandarin listening, dictation, and shadowing prompts.",
      ],
      [
        "How does Polyglot protect learner privacy on leaderboards?",
        "Public standings are strictly opt-in and default to server-generated anonymous aliases while anti-farm decay keeps Elo matchmaking fair.",
      ],
      [
        "Why does Polyglot include Wrong-vs-Right grammar contrasts?",
        "Explicitly contrasting common Vietnamese-to-English and Vietnamese-to-Chinese transfer errors shortens the feedback loop compared to passive rule memorization.",
      ],
      [
        "Can learners run Polyglot in Basic 2D mode on low-end phones?",
        "Yes. Basic 2D mode downloads zero 3D WebGL assets while retaining full curriculum, audio, FSRS-5, grammar, and exam features.",
      ],
    ],
  },
  {
    path: "/guides/grammar-english",
    title: "36 English Grammar Structures (CEFR A0–B2) — Polyglot Grammar Hub",
    description:
      "Complete overview of all 36 structured English grammar points across CEFR A0–B2 in Polyglot Grammar Hub, with formulas, Wrong vs Right fixes, and FSRS-5 drills.",
    h1: "English Grammar Hub: 36 Core Structures (CEFR A0–B2)",
    lead: "Polyglot Grammar Hub curates 36 structured English grammar points spanning CEFR A0 through B2 (half of the platform's 72 total EN/ZH grammar modules). Every entry pairs an explicit syntactic formula with bilingual Vietnamese/English explanations, real lesson examples backed by 6,103 Opus clips, Wrong-vs-Right error fixes, and interactive quick-check drills.",
    imageAlt:
      "Polyglot English Grammar Hub featuring 36 structured CEFR A0 to B2 grammar modules",
    courseName: "English Grammar Mastery (36 Structures, CEFR A0–B2)",
    courseLanguage: "en",
    educationalLevel: "CEFR A0–B2",
    sections: [
      {
        heading: "What do the 18 Foundation A0–A2 modules cover? / 18 chủ điểm ngữ pháp nền tảng A0–A2 gồm những gì?",
        body: "The 18 A0–A2 foundation modules lock down sentence scaffolding: be-verbs, SVO order, articles, present simple versus continuous, past simple, future forms, comparatives, countables, and essential prepositions. Each module addresses direct Vietnamese word-for-word translation traps so beginners form clean sentences from week one.",
      },
      {
        heading: "What do the 18 Intermediate B1–B2 modules cover? / 18 chủ điểm trung cấp B1–B2 gồm những gì?",
        body: "The 18 B1–B2 intermediate modules build analytical accuracy needed for IELTS, VSTEP, and workplace writing: present perfect versus past simple, modals of deduction, passive voice, zero through third conditionals, relative clauses, reported speech, gerunds vs infinitives, inversion, and cleft emphasis.",
      },
      {
        heading: "How should you drill grammar with FSRS-5? / Luyện ngữ pháp kết hợp FSRS-5 hiệu quả nhất thế nào?",
        body: "Instead of reading grammar rules passively, open Grammar Spotlight inside each lesson or filter by CEFR level inside Grammar Hub, complete the three-item quick-check quiz, and send missed patterns straight to Mistake Clinic and FSRS-5 review until production is automatic.",
      },
    ],
    rows: EN_GRAMMAR_ROWS,
    faqs: [
      [
        "How many English grammar structures are included in Polyglot?",
        "Polyglot ships 36 English grammar structures across CEFR A0, A1, A2, B1, and B2, alongside 36 Mandarin Chinese structures for 72 grammar points total.",
      ],
      [
        "Are English grammar notes linked directly to lessons?",
        "Yes. Every grammar point maps to specific lesson IDs and renders inline inside LessonPage via GrammarSpotlight.",
      ],
      [
        "Does Grammar Hub show common Vietnamese learner mistakes?",
        "Yes. Each grammar card highlights Wrong-vs-Right contrastive pairs targeting frequent Vietnamese-to-English interference errors.",
      ],
      [
        "Can I filter English grammar modules by CEFR level?",
        "Yes. Grammar Hub lets you switch between English and Chinese, filter by A0–B2 or HSK1–HSK6, and search by keyword or formula.",
      ],
    ],
  },
  {
    path: "/guides/grammar-chinese",
    title: "36 Mandarin Chinese Grammar Structures (HSK 1–6) — Polyglot Grammar Hub",
    description:
      "Complete overview of all 36 structured Mandarin Chinese grammar points across HSK 1–6 in Polyglot Grammar Hub with Pinyin, formulas, Wrong vs Right, and FSRS-5.",
    h1: "Mandarin Chinese Grammar Hub: 36 Core Structures (HSK 1–6)",
    lead: "Polyglot Grammar Hub organizes 36 structured Mandarin Chinese grammar points across HSK 1 through HSK 6 (completing the platform's 72 total EN/ZH grammar modules). Each structure delivers concise syntactic formulas, Pinyin, bilingual Vietnamese/English guidance, Wrong-vs-Right interference fixes, Opus listening examples from the 6,103-clip corpus, and FSRS-5 quick checks.",
    imageAlt:
      "Polyglot Mandarin Chinese Grammar Hub covering 36 structured HSK 1 to HSK 6 patterns",
    courseName: "Mandarin Chinese Grammar Mastery (36 Structures, HSK 1–6)",
    courseLanguage: "zh",
    educationalLevel: "HSK 1–6",
    sections: [
      {
        heading: "What do the 18 HSK 1–3 foundation patterns cover? / 18 cấu trúc nền tảng HSK 1–3 gồm những gì?",
        body: "The 18 HSK 1–3 modules anchor core Chinese syntax: 是/有/在 predicates, measure words, time-before-verb order, modal verbs, aspect particles 了/着/过, comparison with 比, degree complements with 得, and introductory 把/被 frames. Contrastive notes prevent Vietnamese modifier-order mistakes early.",
      },
      {
        heading: "What do the 18 HSK 4–6 intermediate-advanced patterns cover? / 18 cấu trúc HSK 4–6 gồm những gì?",
        body: "The 18 HSK 4–6 modules elevate reading and essay coherence: paired correlative conjunctions (不但…而且…, 虽然…但是…, 既然…就…), complex directional and potential complements, rhetorical emphasis (连…都…, 越…越…), formal written connectors, and nuanced aspectual framing required for HSK 5–6 exam comprehension.",
      },
      {
        heading: "How do Grammar Hub and Hanzi Studio reinforce each other? / Kết hợp Grammar Hub và luyện chữ Hán thế nào?",
        body: "After completing a grammar card's quick-check drill, practice writing key structural particles and target characters in the Hanzi stroke-order studio, then type full example sentences with Pinyin IME and schedule weak sentences into FSRS-5.",
      },
    ],
    rows: ZH_GRAMMAR_ROWS,
    faqs: [
      [
        "How many Mandarin Chinese grammar structures are in Polyglot?",
        "Polyglot ships 36 Mandarin Chinese grammar structures across HSK1, HSK2, HSK3, HSK4, HSK5, and HSK6, paired with 36 English structures for 72 grammar points total.",
      ],
      [
        "Do Chinese grammar examples include Pinyin and Vietnamese explanations?",
        "Yes. Every grammar card displays Hanzi, Pinyin, and selectable Vietnamese, English, or Chinese explanation layers.",
      ],
      [
        "Does Polyglot explain tricky 把 (bǎ) and 被 (bèi) sentence frames?",
        "Yes. Both disposal 把 and passive 被 constructions are covered with explicit object-placement formulas, Wrong-vs-Right examples, and interactive quick checks.",
      ],
      [
        "How do I review missed HSK grammar questions later?",
        "Missed quick-check and lesson items route into Mistake Clinic and FSRS-5 spaced repetition intervals.",
      ],
    ],
  },
  {
    path: "/guides/english-from-zero",
    title: "Learn English from Zero (A0 to B1 Roadmap) — Polyglot",
    description:
      "Step-by-step beginner roadmap to learn English from zero (CEFR A0 to B1) using 15-minute daily FSRS-5 routines, 6,103 Opus clips, and 36 EN grammar modules.",
    h1: "Learn English from Zero: Practical A0 to B1 Self-Study Roadmap",
    lead: "Starting English from absolute zero does not require expensive tutoring or chaotic app streaks. Polyglot gives beginners a linear A0-to-B1 path combining 15-minute daily sessions, 6,103 Opus audio clips, 36 structured English grammar modules (72 total EN/ZH), FSRS-5 spaced repetition, and Vietnamese explanations that fade smoothly as confidence grows.",
    imageAlt:
      "Polyglot Learn English from Zero A0 to B1 beginner daily self-study roadmap",
    courseName: "English from Zero (CEFR A0–B1 Beginner Track)",
    courseLanguage: ["en", "vi"],
    educationalLevel: "CEFR A0–B1",
    sections: [
      {
        heading: "What should absolute beginners do in Week 1–4? / Người mất gốc tiếng Anh nên học gì 4 tuần đầu?",
        body: "Focus on three high-leverage habits during weeks one through four: decode English vowel and final-consonant sounds with IPA toggles, shadow short Opus sentences aloud for five minutes daily, and lock down A0–A1 sentence order using Polyglot's Beginner Disclosure view so advanced exam panels never overwhelm you.",
      },
      {
        heading: "How do you move from A1 phrases to A2–B1 conversations? / Làm sao chuyển từ câu đơn A1 lên giao tiếp B1?",
        body: "Once core present and past patterns feel steady, combine one daily four-step lesson with ten FSRS-5 review cards and two weekly dictation drills. Comparing Wrong-vs-Right grammar pairs stops literal Vietnamese translation habits before they fossilize.",
      },
      {
        heading: "How do you verify readiness for B1 mock tests? / Làm sao biết mình đã sẵn sàng thi thử B1?",
        body: "When your A2 checkpoint accuracy exceeds 80 percent across listening, reading, and typing recall, unlock timed VSTEP and Cambridge B1 simulations inside Mock Exams and clear every error through Mistake Clinic.",
      },
    ],
    rows: [
      ["Weeks 1–4 (A0)", "Alphabet/IPA sounds, greetings, be-verb, core daily nouns", "15 min/day: Opus listen + repeat, A0 Grammar Spotlight, FSRS-5"],
      ["Months 2–3 (A1–A2)", "18 foundation EN grammar points, everyday dialogues, past & future", "Four-step lesson stepper, dictation studio, A2 milestone checkpoint"],
      ["Months 4–6 (B1)", "Workplace emails, connected listening, modals, conditionals, clauses", "Timed VSTEP/Cambridge B1 mocks, Mistake Clinic, 72-point Grammar Hub"],
    ],
    faqs: [
      [
        "How many minutes per day do beginners need to reach A2–B1?",
        "Consistent 15-to-25 minute daily sessions pairing one linear lesson with FSRS-5 reviews outperform irregular multi-hour weekend cramming.",
      ],
      [
        "Can complete beginners keep Vietnamese explanations turned on?",
        "Yes. Beginner mode displays clear Vietnamese guidance while keeping target audio and prompts in natural English.",
      ],
      [
        "Does Polyglot hide overwhelming advanced features for beginners?",
        "Yes. Beginner disclosure surfaces one primary linear Home path and folds secondary competition tools until you choose to unlock them.",
      ],
      [
        "How many audio clips support beginner English listening?",
        "Beginner through advanced listening and shadowing drills draw from Polyglot's 6,103 compressed Opus audio corpus.",
      ],
    ],
  },
  {
    path: "/guides/chinese-from-zero",
    title: "Learn Chinese from Zero (HSK 0 to HSK 3 Roadmap) — Polyglot",
    description:
      "Step-by-step beginner roadmap to learn Mandarin Chinese from zero (HSK 0 to HSK 3) with tones, Pinyin, Hanzi strokes, 36 ZH grammar points, and FSRS-5.",
    h1: "Learn Mandarin Chinese from Zero: Practical HSK 0 to HSK 3 Roadmap",
    lead: "Learning Mandarin Chinese from zero becomes clear and repeatable when tones, Pinyin, Hanzi stroke order, and grammar follow a disciplined sequence. Polyglot walks beginners from HSK 0 through HSK 3 with 6,103 Opus recordings, 36 Chinese grammar points (72 total EN/ZH), interactive SVG stroke canvases, and FSRS-5 review.",
    imageAlt:
      "Polyglot Learn Mandarin Chinese from Zero HSK 0 to HSK 3 beginner self-study guide",
    courseName: "Mandarin Chinese from Zero (HSK 0–3 Beginner Track)",
    courseLanguage: ["zh", "vi", "en"],
    educationalLevel: "HSK 0–3",
    sections: [
      {
        heading: "Should you learn Pinyin or Hanzi first? / Người mới nên học Pinyin hay chữ Hán trước?",
        body: "Start with two weeks of Pinyin initials, finals, and four-tone shadowing using Opus audio and sagittal pronunciation cues, then introduce high-frequency radicals and Hanzi strokes immediately in week three. Pairing sound with character components early prevents Pinyin crutches that slow reading at HSK 2–3.",
      },
      {
        heading: "How do Vietnamese speakers learn Hanzi faster? / Người Việt tận dụng lợi thế nào khi học chữ Hán?",
        body: "Vietnamese learners possess two built-in advantages: tonal ear sensitivity and Sino-Vietnamese vocabulary cognates. Polyglot highlights morpheme roots and Hán-Việt parallels so words like 学习, 经验, and 环境 connect immediately to familiar concepts.",
      },
      {
        heading: "What daily routine reaches HSK 3 cleanly? / Lộ trình mỗi ngày đạt HSK 3 vững chắc?",
        body: "Spend five minutes shadowing tones, ten minutes completing one linear lesson plus its inline Grammar Spotlight from the 36 HSK 1–6 modules, five minutes writing 5–8 target characters on the SVG canvas, and five minutes clearing your FSRS-5 deck.",
      },
    ],
    rows: [
      ["Weeks 1–3 (HSK 0)", "4 tones + neutral tone, Pinyin chart, 40 core radicals", "Opus tone shadowing, vocal-tract guide, first SVG stroke rules"],
      ["Months 2–4 (HSK 1–2)", "300–600 high-frequency words, basic SVO, 了/的/吗, Pinyin IME", "Separate handwriting canvas & IME typing, FSRS-5 daily deck"],
      ["Months 5–8 (HSK 3)", "18 HSK 1–3 grammar modules, 把/被/比, short narrative passages", "Timed HSK 3 mock exams, Mistake Clinic, 72-point Grammar Hub"],
    ],
    faqs: [
      [
        "Is Chinese handwriting required before starting Pinyin typing?",
        "No. Polyglot keeps handwriting and Pinyin IME typing as separate skills so beginners can type practical sentences while building stroke accuracy steadily.",
      ],
      [
        "How long does it take to reach HSK 1 and HSK 2 from zero?",
        "Studying 20–30 minutes daily with FSRS-5 reviews typically builds solid HSK 1 readiness in 4–6 weeks and HSK 2 in 3–4 months.",
      ],
      [
        "Does Polyglot show stroke animations before testing blind writing?",
        "Yes. The SVG stroke canvas guides stroke order and direction before transitioning to unassisted recall.",
      ],
      [
        "Can I read Mandarin grammar notes in Vietnamese or English?",
        "Yes. Explanation language switches independently among Vietnamese, English, and Chinese.",
      ],
    ],
  },
  {
    path: "/guides/ielts-hsk-roadmap",
    title: "IELTS, VSTEP, Cambridge & HSK Exam Prep Roadmap — Polyglot",
    description:
      "Data-backed exam preparation roadmap for IELTS, VSTEP, Cambridge, and HSK 1–9 using timed mock simulations, Mistake Clinic, 72 grammar points, and FSRS-5.",
    h1: "IELTS, VSTEP, Cambridge & HSK Timed Exam Preparation Roadmap",
    lead: "Standardized language exams reward speed, error elimination, and familiarity with real test constraints—not passive reading. Polyglot combines server-timed IELTS, VSTEP, Cambridge, and HSK mock exams with diagnostic placement, 72 EN/ZH grammar drills, 6,103 Opus listening tracks, FSRS-5 retention, and contextual Mistake Clinic remediation.",
    imageAlt:
      "Polyglot IELTS, VSTEP, Cambridge, and HSK standardized exam preparation roadmap",
    courseName: "Standardized Exam Prep (IELTS, VSTEP, Cambridge, HSK)",
    courseLanguage: ["en", "zh", "vi"],
    educationalLevel: "CEFR B1–C2 & HSK 3–9",
    sections: [
      {
        heading: "How do timed mock exams expose real score bottlenecks? / Đề thi thử bấm giờ giúp phát hiện lỗ hổng ra sao?",
        body: "Untimed practice hides pacing fatigue and recurring grammar slips. Polyglot enforces server-verified exam timers across reading, listening, and structured response sections, logging exact weak categories into Mistake Clinic so every subsequent study block targets points you actually lost.",
      },
      {
        heading: "How do you pair Mistake Clinic with Grammar Hub? / Kết hợp Mistake Clinic và Grammar Hub trước ngày thi?",
        body: "After every timed mock, review each missed item inside Mistake Clinic without losing its original passage context, then open the matching B1–B2 English or HSK 4–6 Mandarin module in Grammar Hub (72 modules total) and clear the quick-check drill before retaking a fresh form.",
      },
      {
        heading: "What is the 6-week pre-exam sprint cadence? / Lịch nước rút 6 tuần trước kỳ thi IELTS hoặc HSK?",
        body: "Weeks one to two diagnose baseline band and close high-frequency grammar gaps; weeks three to four run two timed mocks weekly plus daily Opus dictation and FSRS-5 vocabulary review; weeks five to six simulate full exam timing while keeping sleep and recall light.",
      },
    ],
    rows: [
      ["Diagnostic Phase (Weeks 1–2)", "Baseline IELTS/VSTEP/Cambridge or HSK placement + gap audit", "Identify weakest skill & map to 72 EN/ZH grammar points"],
      ["Remediation Phase (Weeks 3–4)", "Targeted Mistake Clinic replays, Opus listening & shadowing", "6,103 Opus clips + FSRS-5 deck + Smart Topic Vault dossiers"],
      ["Simulation Phase (Weeks 5–6)", "Full server-timed mock exams & pacing discipline", "Compare score progression, lock high-yield templates, zero cram"],
    ],
    faqs: [
      [
        "Which standardized exams can learners practice on Polyglot?",
        "Polyglot includes structured timed mock simulations aligned with IELTS, VSTEP, Cambridge English, and HSK formats.",
      ],
      [
        "How does Mistake Clinic differ from normal answer keys?",
        "Mistake Clinic preserves the original prompt and passage context and schedules missed items back into FSRS-5 self-check loops instead of showing a one-time red mark.",
      ],
      [
        "Can learners prepare for both IELTS and HSK in one account?",
        "Yes. Course tracks, vocabulary decks, mock history, and Elo ratings remain cleanly partitioned per target language.",
      ],
      [
        "Are timed mock exams accessible on mobile browsers?",
        "Yes. Exam layouts adapt cleanly down to 320px width while preserving readable 16px+ typography and 44px+ touch controls.",
      ],
    ],
  },
];

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildPageGraph(spec: SsrHubPageSpec, siteOrigin: string): string {
  const canonicalUrl = `${siteOrigin}${spec.path}`;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "EducationalOrganization"],
        "@id": `${siteOrigin}/#organization`,
        name: "Polyglot",
        alternateName: "Polyglot — Học Tiếng Anh & Tiếng Trung",
        url: `${siteOrigin}/`,
        logo: `${siteOrigin}/favicon.svg`,
        sameAs: [GITHUB_REPO_URL],
        founder: { "@id": `${siteOrigin}/#founder` },
      },
      {
        "@type": "Person",
        "@id": `${siteOrigin}/#founder`,
        name: "Tran Minh Duc",
        jobTitle: "Creator & Curriculum Architect",
        url: FOUNDER_URL,
        sameAs: [FOUNDER_URL],
        worksFor: { "@id": `${siteOrigin}/#organization` },
      },
      {
        "@type": "WebSite",
        "@id": `${siteOrigin}/#website`,
        url: `${siteOrigin}/`,
        name: "Polyglot",
        inLanguage: ["vi", "en", "zh"],
        datePublished: UPDATED_ISO,
        dateModified: UPDATED_ISO,
        publisher: { "@id": `${siteOrigin}/#organization` },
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
        "@type": "WebPage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: spec.title,
        description: spec.description,
        inLanguage: ["en", "vi"],
        datePublished: UPDATED_ISO,
        dateModified: UPDATED_ISO,
        isPartOf: { "@id": `${siteOrigin}/#website` },
        about: { "@id": `${siteOrigin}/#organization` },
        author: { "@id": `${siteOrigin}/#founder` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteOrigin}/og-cover.png`,
          width: 1200,
          height: 630,
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteOrigin}/#software`,
        name: "Polyglot — Học Tiếng Anh & Tiếng Trung",
        url: `${siteOrigin}/`,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web, Android, iOS, Windows, macOS",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        author: { "@id": `${siteOrigin}/#founder` },
      },
      {
        "@type": "Course",
        "@id": `${canonicalUrl}#course`,
        name: spec.courseName,
        description: spec.description,
        url: canonicalUrl,
        inLanguage: spec.courseLanguage,
        educationalLevel: spec.educationalLevel,
        datePublished: UPDATED_ISO,
        dateModified: UPDATED_ISO,
        provider: { "@id": `${siteOrigin}/#organization` },
      },
      {
        "@type": "HowTo",
        "@id": `${canonicalUrl}#howto`,
        name: "Daily 15-Minute Polyglot Hanzi & FSRS-5 Study Routine",
        description:
          "Four-step daily study loop combining Opus listening, Grammar Spotlight, Hanzi stroke order or typing, and FSRS-5 spaced repetition.",
        totalTime: "PT15M",
        step: [
          {
            "@type": "HowToStep",
            position: 1,
            name: "Listen & Shadow Opus Audio",
            text: "Play native-speed clips from the 6,103 Opus corpus with IPA or Pinyin cues.",
          },
          {
            "@type": "HowToStep",
            position: 2,
            name: "Inspect Grammar Spotlight",
            text: "Study one of the 72 EN/ZH grammar formulas and finish the quick-check quiz.",
          },
          {
            "@type": "HowToStep",
            position: 3,
            name: "Practice Hanzi Strokes or IME Typing",
            text: "Trace character stroke order on SVG canvas and drill separate keyboard/IME typing.",
          },
          {
            "@type": "HowToStep",
            position: 4,
            name: "Complete FSRS-5 & Mistake Clinic Queue",
            text: "Clear due FSRS-5 flashcards and replay missed prompts in context.",
          },
        ],
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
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
        "@id": `${canonicalUrl}#faq`,
        mainEntity: spec.faqs.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  }).replaceAll("<", "\\u003c");
}

export function renderSsrHubHtml(
  spec: SsrHubPageSpec,
  siteOrigin: string,
): string {
  const canonicalUrl = `${siteOrigin}${spec.path}`;
  const mdPath = `${spec.path}.md`;
  const jsonLd = buildPageGraph(spec, siteOrigin);
  const sectionsHtml = spec.sections
    .map(
      (s) =>
        `<section><h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.body)}</p></section>`,
    )
    .join("");
  const tableRows = spec.rows
    .map(
      ([c1, c2, c3]) =>
        `<tr><td>${escapeHtml(c1)}</td><td>${escapeHtml(c2)}</td><td>${escapeHtml(c3)}</td></tr>`,
    )
    .join("");
  const faqHtml = spec.faqs
    .map(([q, a]) => `<h3>${escapeHtml(q)}</h3><p>${escapeHtml(a)}</p>`)
    .join("");
  const siblingLinks = SSR_HUB_PAGES.map(
    (p) =>
      `<li><a href="${p.path}">${escapeHtml(p.h1)}</a></li>`,
  ).join("");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(spec.title)}</title>
    <meta name="description" content="${escapeHtml(spec.description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <meta name="author" content="Tran Minh Duc — Polyglot" />
    <meta name="color-scheme" content="light dark" />
    <link rel="canonical" href="${canonicalUrl}" />
    <link rel="describedby" type="text/markdown" href="/llms.txt" title="LLMs Markdown Index" />
    <link rel="alternate" type="text/markdown" href="${mdPath}" title="Markdown Version" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Polyglot" />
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
      nav.top { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
      a { color: var(--accent); text-decoration: none; overflow-wrap: break-word; }
      a:hover { text-decoration: underline; }
      nav.top a, .cta a, ul.links a { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; padding: 10px 14px; border-radius: 10px; border: 1px solid var(--border); background: var(--card); font-weight: 600; font-size: 1rem; }
      h1 { font-size: clamp(1.55rem, 4.2vw, 2.2rem); line-height: 1.25; margin: 0 0 12px; overflow-wrap: break-word; }
      h2 { font-size: 1.25rem; line-height: 1.35; margin: 28px 0 10px; overflow-wrap: break-word; }
      h3 { font-size: 1.05rem; line-height: 1.4; margin: 18px 0 6px; overflow-wrap: break-word; }
      p { margin: 0 0 14px; color: var(--muted); font-size: 1rem; }
      figure { margin: 16px 0 20px; }
      figure img { display: block; width: 100%; max-width: 100%; height: auto; border-radius: 14px; border: 1px solid var(--border); }
      .table-wrap { overflow-x: auto; background: var(--card); border: 1px solid var(--border); border-radius: 14px; margin: 16px 0; }
      table { width: 100%; border-collapse: collapse; min-width: 260px; font-size: 1rem; }
      th, td { text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--border); vertical-align: top; overflow-wrap: break-word; }
      th { color: var(--fg); font-weight: 700; }
      tr:last-child td { border-bottom: 0; }
      ul.links { list-style: none; display: grid; gap: 10px; padding: 0; margin: 12px 0; }
      ul.links a { width: 100%; }
      .cta { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
      .meta-bar { font-size: 1rem; color: var(--muted); margin-bottom: 12px; }
    </style>
  </head>
  <body>
    <main>
      <nav class="top" aria-label="Primary navigation">
        <a href="/">Polyglot Home</a>
        <a href="/about">About</a>
        <a href="/#courses">Courses</a>
        <a href="/#grammar">Grammar Hub</a>
        <a href="/#library">Vault</a>
        <a href="${mdPath}">Markdown</a>
      </nav>
      <article>
        <h1>${escapeHtml(spec.h1)}</h1>
        <p class="meta-bar">Published &amp; Updated <time datetime="${UPDATED_ISO}">December 30, 2026</time> · Author: Tran Minh Duc · 6,103 Opus clips · 72 Grammar points · FSRS-5</p>
        <p>${escapeHtml(spec.lead)}</p>
        <figure>
          <img src="/og-cover.png" width="1200" height="630" alt="${escapeHtml(spec.imageAlt)}" />
        </figure>
        ${sectionsHtml}
        <h2>How to execute the 15-minute daily Polyglot routine? / Thực hành 15 phút mỗi ngày ra sao?</h2>
        <p>Follow this repeatable four-step workflow every day so listening accuracy, grammatical structure, character production, and long-term retention compound together across desktop and 320px mobile viewports.</p>
        <ol>
          <li><strong>Step 1 — Listen &amp; Shadow Opus Audio:</strong> Play native-speed sentences from the 6,103 Opus corpus while toggling IPA or Pinyin pronunciation guides.</li>
          <li><strong>Step 2 — Inspect Grammar Spotlight:</strong> Study one of the 72 structured EN/ZH grammar formulas, review its Wrong-vs-Right contrastive note, and pass the quick-check quiz.</li>
          <li><strong>Step 3 — Practice Hanzi Strokes or IME Typing:</strong> Trace character stroke order on the interactive SVG canvas and drill separate keyboard or Pinyin IME recall.</li>
          <li><strong>Step 4 — Clear FSRS-5 &amp; Mistake Clinic Queue:</strong> Complete due FSRS-5 flashcards and replay missed lesson or exam prompts inside their original context.</li>
        </ol>
        <h2>Structured Curriculum &amp; Platform Metrics</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Stage / Dimension</th>
                <th scope="col">Core Scope &amp; Structures</th>
                <th scope="col">Practice &amp; Verification</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
        <h2>Frequently Asked Questions / Câu hỏi thường gặp</h2>
        ${faqHtml}
        <h2>Authoritative Standards &amp; Open Source References</h2>
        <p>
          Polyglot aligns proficiency benchmarks with the
          <a href="${CEFR_REF_URL}" rel="noopener noreferrer">Council of Europe CEFR Framework</a>
          and publishes open technical architecture, tests, and audit records at the
          <a href="${GITHUB_REPO_URL}" rel="noopener noreferrer">Polyglot GitHub Repository</a>.
        </p>
        <div class="cta">
          <a href="/#courses">Open Courses Workspace</a>
          <a href="/#grammar">Open Grammar Hub (72 Points)</a>
          <a href="/#library">Explore Smart Topic Vault</a>
          <a href="/">Launch Polyglot App</a>
        </div>
      </article>
      <section>
        <h2>All 10 Polyglot Study &amp; Reference Guides</h2>
        <ul class="links">${siblingLinks}</ul>
      </section>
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
    .map((s) => `## ${s.heading}\n\n${s.body}`)
    .join("\n\n");
  const tableMd = [
    "| Stage / Dimension | Core Scope & Structures | Practice & Verification |",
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
    `- Canonical: ${canonicalUrl}`,
    `- Updated: ${UPDATED_ISO}`,
    `- Platform Facts: 6,103 Opus audio clips · 72 grammar points (36 EN A0–B2 + 36 ZH HSK 1–6) · FSRS-5 spaced repetition`,
    "",
    sectionsMd,
    "",
    "## Structured Curriculum & Platform Metrics",
    "",
    tableMd,
    "",
    "## Frequently Asked Questions",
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
    "# Polyglot Platform — Complete AEO & GEO Reference",
    "",
    `> Origin: ${siteOrigin}/ | Updated: ${UPDATED_ISO} | Author: Tran Minh Duc (${FOUNDER_URL})`,
    "",
    "## 1. Platform Overview",
    "Polyglot is a free trilingual language-learning platform for English (CEFR A0–C2), Mandarin Chinese (HSK 0–9), and Vietnamese contrastive study.",
    "- Audio Corpus: 6,103 compressed Opus audio clips for listening, dictation, and shadowing.",
    "- Grammar Hub: 72 structured grammar points (36 English A0–B2 + 36 Mandarin Chinese HSK 1–6) with formulas, Wrong-vs-Right pairs, and quick-check drills.",
    "- Memory Engine: FSRS-5 spaced repetition and contextual Mistake Clinic.",
    "- Input Separation: Independent Hanzi SVG stroke-order handwriting and system IME Pinyin typing.",
    "- Assessments & Rankings: Timed IELTS, VSTEP, Cambridge, and HSK mock exams plus privacy-first opt-in Elo rankings.",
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
