---
status: active
owner: backend-learning
last_verified: 2026-12-19
---

# Per-character and word writing data

Every successful lesson API response, including owned historical versions and vault supplements, now includes `targetCharacters` and `keyWordsForWriting`. They are a server projection of the lesson's own vocabulary. Published lesson/revision bytes, version numbers, productive tasks, paragraph prompts and completion requirements are preserved. Assessment payloads do not receive these study aids.

`keyWordsForWriting` entries retain `{term,meaning,pinyin?}`. English lessons expose their core words/phrases here and an empty `targetCharacters` array. Chinese lessons split vocabulary into individual Han characters, retaining distinct readings of a polyphonic character. Each target has `{character,pinyin,meaning,strokeCount,wordContext,wordMeaning,metadataStatus,sourceRevision,strokeData?}`. `meaning.en` is the character's dictionary gloss; `wordMeaning` remains the whole vocabulary item's localized meaning. They must not be displayed as interchangeable translations. Available languages should use the product's normal locale fallback.

Context priority is source-aligned pronunciation annotations, explicit syllables, matching dictionary word reading, or a character-dictionary segmentation of unspaced authored Pinyin. The bank example therefore yields 行/háng in 银行 and 行/xíng in 行走. Repeated character/reading pairs are deduplicated while a different reading is retained. Latin technical words in a Chinese lesson remain word drills and never enter the glyph dictionary.

`strokeCount` counts the actual ordered stroke paths in the installed local Hanzi Writer data, with shard checksum validation during compilation. `strokeData` identifies version/shard/SHA; its existing source is `/strokes/v{version}/{shard}.json`. Missing dictionary/animation metadata is explicit (`metadataStatus:partial|unavailable`, nullable fields), never a guessed stroke count or a score. Unknown glyphs can still be shown as text. This data supports practice; it does not certify handwriting recognition or pronunciation proficiency.

Rebuild offline after vocabulary changes: `node --import tsx scripts/build-writing-drill-index.ts`. Inputs are the existing bundled CC-CEDICT snapshot, existing local stroke shards, canonical course vocabulary and optionally generated vault lessons. It writes only `apps/learning/writing-character-index.json`; it never downloads or modifies TaiLieu, upstream snapshots or stroke assets. The builder handles CRLF input, validates shard hashes and refuses an empty/incomplete dictionary before replacing the index. The generated 3MB server index is loaded only for Chinese lesson projection and is not imported into the web bundle.

Attribution: dictionary readings and English definitions are derived from the bundled **CC-CEDICT** community dictionary, maintained by MDBG and contributors, licensed **Creative Commons Attribution–ShareAlike 4.0**. Upstream: [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), [license](https://creativecommons.org/licenses/by-sa/4.0/). Changes: selected single-character readings/definitions, selected lesson word readings, converted numbered Pinyin to tone marks and attached independently sourced stroke metadata. The generated dictionary-derived data remains CC-BY-SA-4.0; upstream snapshot and SHA are recorded in its `sources`. Stroke counts come from **hanzi-writer-data2.0.1**, derived from Make Me a Hanzi/Arphic fonts under the existing **Arphic Public License**; upstream [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data). Existing local stroke attribution/license files are preserved.

Verification: `node --import tsx --test tests/lesson-writing-drills.test.ts`; the existing actual-corpus check `node --import tsx tests/native/vault-corpus.mts` also validates word/character metadata on supplements across 17 courses. Native device drawing/IME and independent linguistic review remain separate acceptance work.
