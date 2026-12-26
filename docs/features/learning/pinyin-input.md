---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Browser Chinese input

10 October fresh browser verification passes 10/10 in 16.6s, covering exam-help
separation, multiline/caret input, Space/Enter, candidates/arrows/taps, pasted
tones/apostrophes/punctuation, native composition coexistence, mobile input
events, numeric tones, unavailable dictionary and offline conversion. A complete
read-only asset audit checks the 121968-entry lexicon checksum, both compressed
source checksums, TSV structure and bundled notices. These browser fixtures
exercise production input code and real local dictionary assets; they do not
constitute manual testing of Windows/Android/iOS keyboard panels.

`ChineseInput` in `apps/web/src/chinese-input.tsx` wraps a normal controlled
HTML input and forwards its ref, input attributes, `onChange`, keyboard,
selection, blur, and composition callbacks. Example:

```tsx
<ChineseInput
  enabled={targetLanguage === "zh"}
  locale={locale}
  showHelp={!isExam}
  value={answer}
  onChange={(event) => setAnswer(event.target.value)}
/>
```

`enabled`, `showHelp`, and `locale` are the only extra props. Set `enabled` from
the target language, independently of UI locale. `showHelp={false}` removes
instructions; ordinary dictionary candidate selection remains available.
The component has no lesson, target word, expected answer, or hint prop.

The input shows raw Pinyin while the learner types. Space or Enter commits
the selected candidate; Enter is prevented during selection. The parent
`onKeyDown` sees `event.defaultPrevented`, and must check that flag before
sending a message or submitting an answer. Parents must also ignore
`event.nativeEvent.isComposing` or key code 229 when deciding to submit.
With no candidate, normal form Enter behavior is preserved.

Up/down select candidates. Number keys 1–9 select the current page. PageUp /
PageDown and the page buttons expose further candidates (9 per page, up to
512 ranked results). Touch/click selects a candidate and keeps the text caret.
Left/right, Home/End, Tab, Escape, and blur end the browser preedit without
discarding its raw text. Editing a raw span preserves surrounding Hanzi and
the caret; selecting a range starts a new preedit at the replaced range.

The 1–5 button enables numeric-tone typing instead of candidate shortcuts on
those keys. Tone marks and pasted numeric Pinyin work without that toggle.
Accepted examples include `nihao`, `ni hao`, `ni3hao3`, `nǐ hǎo`, `xi'an`,
`nv`, `nü`, and `nu:`. Tone filtering uses dictionary citation tones, so
`你好` is `ni3 hao3`; connected-speech tone sandhi belongs to pronunciation
teaching/audio and does not change this input dictionary. Apostrophes and
spaces constrain syllable boundaries. Fullwidth Chinese punctuation is
inserted in Chinese mode. The same conversion works for mobile input events
without relying on keydown.

The 10 October vocabulary cross-check examined all 1,316 Mandarin vocabulary
slots. Six annotated whole-word searches required review: three used connected
speech tones for 一, and three rare compounds were absent from the retained
whole-word candidate beam. The [一致](https://www.zdic.net/hans/一致) and
[一唱一和](https://www.zdic.net/hans/一唱一和) dictionary entries use citation
`yīzhì` and `yīchàngyīhè`. Both are verified candidates with untoned Latin input
or citation-tone input; the curriculum's `yí` guides connected pronunciation
before a fourth tone. Those pronunciation annotations were retained.
For 校医室, 试填 and 译注, each constituent character is available through
ordinary candidate selection (译 is on the second page for `yi4`). A learner
can commit one character at a time. This is a bounded dictionary input method;
it does not guarantee every rare compound as a single whole-word candidate.
No lesson words or assessment answers were injected to improve this audit.

Native OS composition suspends the browser preedit. Composition callbacks
are forwarded and native text is not converted a second time. Disabling the
component leaves ordinary Latin input, spaces, punctuation, and native IMEs
available. This coexistence has synthetic browser-event regression coverage;
real Windows/Android/iOS keyboard panels have not been manually verified.

## Dictionary and ranking

The app bundles 121,968 simplified Mandarin readings from the full CC-CEDICT
release dated 2026-10-03T08:59:08Z, joined to jieba v0.42.1 word frequencies.
CC-CEDICT is CC BY-SA 4.0; jieba frequency material is MIT. Attribution,
license copies, the freely downloadable adapted TSV, and SHA-256 provenance
are in `apps/web/public/pinyin`. Original compressed snapshots are in
`data/pinyin`. Regenerate from those snapshots offline in PowerShell:

```powershell
python -X utf8 scripts/pinyin-dictionary.py
```

`--download` explicitly refreshes the upstream data. No custom lesson words
or answers are added. Non-Hanzi mixed entries and unsupported non-Mandarin
spellings are filtered, definitions removed, u: normalized to v, and duplicate
readings removed. The adapted dictionary stays CC BY-SA 4.0; these data terms
do not declare the independent application code's license.

`packages/contracts/pinyin.ts` indexes Pinyin readings and uses bounded
dictionary segmentation plus word-frequency costs. It can compose unseen
sentences from dictionary phrases, e.g. `woshizhongguoren` → `我是中国人`.
It does not claim cloud/Gboard predictive accuracy, personalized learning,
typo correction, or a model of sentence context. Ambiguous results must be
selected by the learner. Simplified output is the current scope.

The TSV is 3,006,470 bytes, approximately 1,192,079 gzip bytes. It is loaded
once from the local app origin when Chinese input is enabled and shared
across mounted fields. After loading, conversion needs no network request;
browser offline conversion is verified. The application itself does not gain
an offline-install or service-worker guarantee. A failed asset request leaves
raw input and the system keyboard available, reports the failure, and restores
a Space queued during loading.

A local Node measurement found approximately 264 ms initial index building,
64.3 MB retained heap after GC, and 1.42 ms average lookup for a 16-letter
sentence. These are desktop measurements, not mobile performance promises.
Raw compositions are bounded to 128 characters and segmentation keeps a
bounded intermediate beam to avoid exponential paths.

## Verification

`node --import tsx --test tests/pinyin-core.test.ts` covers full dictionary
coverage, sentence segmentation, frequency ordering, tones, apostrophes,
umlaut alternatives, exact partial ranges, and bounded invalid input.

The separate Vite fixture starts at 127.0.0.1:5192 without APIs or databases:

```powershell
$env:E2E_BROWSER_PATH = '<path-to-chromium-or-brave-executable>'
npx playwright test --config tests/e2e/pinyin.config.ts
```

Browser scenarios cover Space/Enter semantics, ambiguous candidates and
pagination, tone-mode switching while typing, caret insertion, punctuation,
native composition, disabled Latin input, mobile input events, dictionary
load failure, and conversion offline after the dictionary has loaded.
The fixture uses one worker and never starts or restarts the platform API
runtime. It may be run with an available Chromium installation instead of
the example Brave path.
