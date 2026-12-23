---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Practice phonetics

The 169 current seeded lessons contain 315 pronunciation sources:128 English
and 187 Mandarin. Their 2,266 source-aligned annotations cover every English
word and Mandarin character in those sources. The English data uses authored
broad General American citation forms, including noun/verb context for `use`.
These forms support the existing articulation, stress and connected-speech
guides; they do not represent every possible dialect or reduction. Mandarin
preserves the existing authored pinyin and context-specific polyphones, with
explicit syllable boundaries. Lexical tone marks and the existing tone-change
coaching remain distinct.

`PhoneticAnnotation` contains UTF16 `startOffset`/`endOffset`, `notation`,
`value` and `sourceRevision`. The revision is `sha256:` plus the digest of the
exact NFC source text. It identifies that pronunciation source independently
of unrelated lesson edits. Publication rejects non-NFC sources, incomplete or
overlapping word spans, a split surrogate pair, mismatched source digests,
wrong notation, control characters and oversized values. The renderer uses
native ruby/rt/rp markup and retains the source text and punctuation. Existing
items with only `pinyin` still render their legacy reading.

The annotation release follows the writing release as a new immutable lesson
revision. Seeding upgrades only the exact untouched seeded source, preserving
editor revisions, prior snapshots, issued attempts and productive work. An
actual read-only QA database audit verified 169 exact current lessons and 169
exact preceding writing snapshots. Reading, speaking models, questions and
pronunciation audio text remain unchanged. No audio producer or input export
was run; the 3,267-source audio catalog is reused byte for byte.

The optional enrollment field `showPhonetics` works independently of UI locale,
course language and explanation locale. Migration `learning-007` adds a nullable
column: an old account inherits its existing `show_pinyin` choice, including
false. Both preference spellings update the effective value; the generic field
wins if both appear. Owner-scoped partial writes preserve unrelated preferences.
The lesson and course controls update immediately, serialize changes, and roll
back on a failed save. The server value survives reload and locale changes.

Exam and ranked question DTOs use an explicit field projection rather than
copying unknown snapshot properties. Direct API regression checks insert legacy
hint fields in persisted snapshots and verify that neither participant nor an
exam resume receives them. The lesson UI removes practice controls and readings
during an exam. Public study material remains public; this is a DTO and practice
assistance boundary, not a claim that a browser exam prevents outside research.

Native browser evidence covers 375px,320px with 200% root text sizing, sentence
wrapping, locale/reload persistence, failed-save rollback, course/lesson control
agreement and exam payloads. This exposed and fixed grid minimum-content and
audio-control overflow. Text sizing is a reflow test, not native browser chrome
zoom or human screen-reader certification. The old no-annotation unit fixtures
remain a separate compatibility check.

References checked for notation and markup:

- [Cambridge IPA guide](https://dictionary.cambridge.org/help/phonetics.html)
- [HTML ruby standard](https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-ruby-element)
- [载, contextual readings](https://zdic.net/hans/%E8%BD%BD)
- [澄清, contextual readings](https://zdic.net/hans/%E6%BE%84%E6%B8%85)

These references guide notation; no dictionary audio or definition corpus was
imported. The phonetic data is part of the authored curriculum. P07 must author
annotations for its new pronunciation sources before their release.
