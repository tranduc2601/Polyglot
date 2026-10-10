import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createPinyinEngine } from "../packages/contracts/pinyin.js";

const dictionaryPath = new URL(
  "../apps/web/public/pinyin/lexicon.tsv",
  import.meta.url,
);
const fixture =
  "ni3\t你\t20000\nni2\t泥\t1000\nhao3\t好\t16000\nni3 hao3\t你好\t10000\nxian1\t先\t10000\nxi1 an1\t西安\t9000\nnv3\t女\t5000\nlv4\t绿\t3000\nwo3\t我\t30000\nshi4\t是\t40000\nzhong1 guo2 ren2\t中国人\t9000";

test("pinyin: ranks a phrase and segments concatenated sentences without an answer key", () => {
  const engine = createPinyinEngine(fixture);
  assert.equal(engine.candidates("nihao")[0]?.text, "你好");
  assert.equal(engine.candidates("ni hao")[0]?.text, "你好");
  assert.equal(engine.candidates("woshizhongguoren")[0]?.text, "我是中国人");
  assert.equal(engine.candidates("ni")[1]?.text, "泥");
});

test("pinyin: explicit syllable boundaries and tones disambiguate readings", () => {
  const engine = createPinyinEngine(fixture);
  assert.equal(engine.candidates("xian")[0]?.text, "先");
  assert.equal(engine.candidates("xi'an")[0]?.text, "西安");
  assert.equal(engine.candidates("ni2")[0]?.text, "泥");
  assert.equal(engine.candidates("nǐ hǎo")[0]?.text, "你好");
  assert.equal(engine.candidates("ni3hao3")[0]?.text, "你好");
  for (const spelling of ["nv3", "nü3", "nu:3", "nǚ"])
    assert.equal(engine.candidates(spelling)[0]?.text, "女", spelling);
  for (const spelling of ["lv4", "lü4", "lu:4", "lǜ"])
    assert.equal(engine.candidates(spelling)[0]?.text, "绿", spelling);
});

test("pinyin: partial conversion reports the exact raw range and bounds expensive input", () => {
  const engine = createPinyinEngine(fixture);
  const result = engine.candidates("ni3 hao3zzz")[0];
  assert.equal(result?.text, "你好");
  assert.equal(result?.consumed, 8);
  assert.equal(engine.candidates("zzzz").length, 0);
  assert.equal(engine.candidates("ni".repeat(1000)).length, 0);
  assert.equal(engine.candidates("你好").length, 0);
});

test("pinyin: ships general licensed offline vocabulary beyond lesson words", () => {
  assert.ok(
    existsSync(dictionaryPath),
    "local licensed dictionary must ship with the app",
  );
  const engine = createPinyinEngine(readFileSync(dictionaryPath, "utf8"));
  assert.ok(engine.size > 100000, "full lexicon must not be a lesson-only map");
  for (const [typed, hanzi] of [
    ["nihao", "你好"],
    ["zhongguo", "中国"],
    ["beijing", "北京"],
    ["jisuanji", "计算机"],
    ["tushuguan", "图书馆"],
    ["huanjingbaohu", "环境保护"],
    ["renkou", "人口"],
  ])
    assert.ok(
      engine.candidates(typed!, 32).some((c) => c.text === hanzi),
      typed,
    );
  assert.equal(engine.candidates("woshizhongguoren")[0]?.text, "我是中国人");
});
