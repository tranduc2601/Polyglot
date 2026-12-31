import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { deflateRawSync } from "node:zlib";
import { test } from "node:test";
import { openDatabase } from "../packages/runtime/database.js";
import { createIdentityApp } from "../apps/identity/app.js";
import { createLearningApp } from "../apps/learning/app.js";
import { createGatewayApp } from "../apps/gateway/app.js";
import { USER_DOC_MAX_BYTES } from "../packages/contracts/user-docs.js";

const SECRET = "user-docs-test-secret-0123456789abcdef0123456789abcdef";
const ORIGIN = "http://localhost:5173";

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]!;
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(
  entries: Array<{ name: string; data: Buffer; store?: boolean; flags?: number; claimedUncompressedSize?: number }>,
): Buffer {
  const localParts: Buffer[] = [];
  const cdParts: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const method = entry.store ? 0 : 8;
    const compressed = entry.store ? entry.data : deflateRawSync(entry.data);
    const crc = crc32(entry.data);
    const flags = entry.flags ?? 0;
    const uncompSize = entry.claimedUncompressedSize ?? entry.data.length;

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(flags, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(0, 10);
    lfh.writeUInt16LE(0, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(compressed.length, 18);
    lfh.writeUInt32LE(uncompSize, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);
    localParts.push(lfh, nameBuf, compressed);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(flags, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(0, 12);
    cdh.writeUInt16LE(0, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(compressed.length, 20);
    cdh.writeUInt32LE(uncompSize, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);
    cdParts.push(cdh, nameBuf);

    offset += lfh.length + nameBuf.length + compressed.length;
  }
  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, cdBuf, eocd]);
}

function buildMinimalPdf(lines: string[]): Buffer {
  const escaped = lines.map((line) =>
    line.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)"),
  );
  const ops =
    escaped.length > 0
      ? ["BT", "/F1 12 Tf", "72 720 Td", "16 TL", ...escaped.map((l) => `(${l}) Tj T*`), "ET"].join("\n")
      : "";
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(ops, "ascii")} >>\nstream\n${ops}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(out, "ascii"));
    out += obj;
  }
  const xrefStart = Buffer.byteLength(out, "ascii");
  out += `xref\n0 ${objects.length + 1}\n`;
  out += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    out += `${String(offsets[i]!).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(out, "ascii");
}

function buildDocx(xmlBody: string): Buffer {
  return buildZip([
    {
      name: "[Content_Types].xml",
      data: Buffer.from(
        '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>',
        "utf8",
      ),
    },
    {
      name: "word/document.xml",
      data: Buffer.from(xmlBody, "utf8"),
    },
  ]);
}

async function setupStack(name: string) {
  const idDb = await openDatabase({ name: `${name}-id` });
  const learnDb = await openDatabase({ name: `${name}-learn` });
  const identity = await createIdentityApp({ db: idDb, secret: SECRET });
  const identityUrl = await identity.listen({ port: 0, host: "127.0.0.1" });
  const learning = await createLearningApp({ db: learnDb, secret: SECRET, services: { identity: identityUrl } });
  const learningUrl = await learning.listen({ port: 0, host: "127.0.0.1" });
  const gateway = createGatewayApp({
    services: { identity: identityUrl, learning: learningUrl },
    secret: SECRET,
    origin: ORIGIN,
  });
  const register = async (email: string, label: string) => {
    const res = await gateway.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { origin: ORIGIN },
      payload: {
        name: label,
        email,
        password: "strong-test-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(res.statusCode, 201, res.body);
    return String(res.headers["set-cookie"]).split(";")[0]!;
  };
  return {
    idDb,
    learnDb,
    identity,
    learning,
    gateway,
    register,
    async close() {
      await gateway.close();
      await learning.close();
      await identity.close();
      await learnDb.close();
      await idDb.close();
    },
  };
}

const SAMPLE_EN = [
  "# Urban Ecology Overview",
  "",
  "Sustainable architecture reduces energy consumption across crowded metropolitan neighborhoods.",
  "Public transit corridors connect residential districts with botanical gardens and community libraries.",
  "Researchers measure thermal insulation efficiency during seasonal temperature fluctuations.",
  "Municipal planners expand permeable pavements to prevent rainwater flooding and protect groundwater.",
  "Solar microgrids strengthen neighborhood resilience whenever extreme storms interrupt conventional power.",
  "Urban forests shelter migratory songbirds while filtering particulate pollution from busy avenues.",
  "Community compost cooperatives recycle organic kitchen scraps into fertile garden soil.",
  "Bicycle infrastructure encourages commuters to adopt healthier everyday mobility habits.",
  "Architecture students document historic masonry buildings to preserve cultural heritage carefully.",
  "Regional wetlands absorb seasonal runoff and sustain diverse aquatic ecosystems reliably.",
].join("\n");

const SAMPLE_ZH = [
  "# 日常学习计划",
  "",
  "今天我们在图书馆认真学习中文语法和词汇。",
  "老师解释了常用句型，学生仔细记下了重点内容。",
  "每天坚持阅读短文可以提高理解能力和表达速度。",
  "朋友一起讨论问题，并且互相检查练习答案。",
  "早上起床后先听录音，再练习朗读和书写汉字。",
  "周末大家去公园散步，一边聊天一边复习生词。",
].join("\n");

test("user-docs: extracts txt, md, pdf, and docx via gateway with deterministic study packs and safe sanitization", async () => {
  const stack = await setupStack("user-docs-extract");
  try {
    const cookie = await stack.register("alice@example.invalid", "Alice");

    const mdPayload = Buffer.from(
      `${SAMPLE_EN}\n\n<script>alert(1)</script>\nAdditional sustainable reading sentence for verification.\n`,
      "utf8",
    );
    const mdRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": encodeURIComponent("ecology.md"),
        "x-doc-title": encodeURIComponent("Ecology Notes"),
        "x-doc-language": "auto",
      },
      payload: mdPayload,
    });
    assert.equal(mdRes.statusCode, 201, mdRes.body);
    const mdDoc = mdRes.json().data;
    assert.equal(mdDoc.sourceFormat, "md");
    assert.equal(mdDoc.language, "en");
    assert.ok(mdDoc.sections.length >= 2);
    assert.ok(mdDoc.vocabulary.length >= 12);
    assert.ok(mdDoc.quizQuestions.length >= 8);
    assert.ok(mdDoc.writingPack.dictationPrompts.length >= 1);
    assert.ok(mdDoc.writingPack.summaryPrompt.targetKeywords.length >= 5);
    assert.equal(JSON.stringify(mdDoc).toLowerCase().includes("<script"), false);

    const txtRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "mandarin.txt",
        "x-doc-title": "Mandarin Study",
        "x-doc-language": "auto",
      },
      payload: Buffer.from(SAMPLE_ZH, "utf8"),
    });
    assert.equal(txtRes.statusCode, 201, txtRes.body);
    const txtDoc = txtRes.json().data;
    assert.equal(txtDoc.language, "zh");
    assert.ok(txtDoc.vocabulary.length >= 8);
    assert.ok(txtDoc.writingPack.hanziTargets.length >= 5);

    const pdfBuf = buildMinimalPdf([
      "Sustainable architecture reduces energy consumption across crowded cities.",
      "Public transit corridors connect residential districts with community libraries.",
      "Researchers measure thermal insulation efficiency during seasonal weather changes.",
      "Urban forests filter particulate pollution and shelter migratory birds reliably.",
    ]);
    const pdfRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "lecture.pdf",
        "x-doc-title": "PDF Lecture",
        "x-doc-language": "en",
      },
      payload: pdfBuf,
    });
    assert.equal(pdfRes.statusCode, 201, pdfRes.body);
    const pdfDoc = pdfRes.json().data;
    assert.equal(pdfDoc.sourceFormat, "pdf");
    assert.ok(pdfDoc.charCount >= 40);
    assert.ok(pdfDoc.vocabulary.length >= 8);

    const docxXml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
      '<w:p><w:r><w:t>Research &amp; Practice</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t>&lt;script&gt;evil()&lt;/script&gt; Sustainable architecture reduces energy demand.</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t>今天我们在图书馆认真学习中文语法和词汇。</w:t></w:r></w:p>' +
      '<w:p><w:r><w:t>Community gardens foster resilience &amp; biodiversity in urban districts.</w:t></w:r></w:p>' +
      "</w:body></w:document>";
    const docxRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "mixed.docx",
        "x-doc-title": "DOCX Mixed",
        "x-doc-language": "auto",
      },
      payload: buildDocx(docxXml),
    });
    assert.equal(docxRes.statusCode, 201, docxRes.body);
    const docxDoc = docxRes.json().data;
    assert.equal(docxDoc.sourceFormat, "docx");
    const joined = JSON.stringify(docxDoc);
    assert.equal(joined.toLowerCase().includes("<script"), false);
    assert.equal(joined.includes("&amp;"), false);
    assert.ok(joined.includes("Research & Practice"));
    assert.ok(docxDoc.writingPack.hanziTargets.length >= 3);

    const listRes = await stack.gateway.inject({
      method: "GET",
      url: "/api/v1/user-docs",
      headers: { cookie },
    });
    assert.equal(listRes.statusCode, 200, listRes.body);
    const listData = listRes.json().data;
    assert.equal(listData.length, 4);
    assert.equal(listData[0].cleanedText, undefined);
    assert.equal(listData[0].sections, undefined);
  } finally {
    await stack.close();
  }
});

test("user-docs: enforces magic-byte, extension, scanned PDF, ZIP bomb, DTD/XXE, encrypted ZIP, and size guards", async () => {
  const stack = await setupStack("user-docs-guards");
  try {
    const cookie = await stack.register("sec@example.invalid", "Sec");
    const cookie2 = await stack.register("sec2@example.invalid", "Sec2");

    const badPdf = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "fake.pdf",
      },
      payload: Buffer.from("not actually a pdf file", "utf8"),
    });
    assert.equal(badPdf.statusCode, 400);
    assert.equal(badPdf.json().error.code, "INVALID_DOCUMENT_FORMAT");

    const badDocx = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "fake.docx",
      },
      payload: Buffer.from("plain text pretending to be docx", "utf8"),
    });
    assert.equal(badDocx.statusCode, 400);
    assert.equal(badDocx.json().error.code, "INVALID_DOCUMENT_FORMAT");

    const badTxtNul = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "bad.txt",
      },
      payload: Buffer.from([0x68, 0x69, 0x00, 0x21]),
    });
    assert.equal(badTxtNul.statusCode, 400);
    assert.equal(badTxtNul.json().error.code, "INVALID_DOCUMENT_FORMAT");

    const badExt = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "script.exe",
      },
      payload: Buffer.from("hello world", "utf8"),
    });
    assert.equal(badExt.statusCode, 400);
    assert.equal(badExt.json().error.code, "INVALID_DOCUMENT_FORMAT");

    const emptyPdf = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "scan.pdf",
      },
      payload: buildMinimalPdf([]),
    });
    assert.equal(emptyPdf.statusCode, 422, emptyPdf.body);
    assert.equal(emptyPdf.json().error.code, "DOCUMENT_NO_EXTRACTABLE_TEXT");

    const bombXml = Buffer.from(
      `<w:document><w:body><w:p><w:r><w:t>${"A".repeat(5 * 1024 * 1024)}</w:t></w:r></w:p></w:body></w:document>`,
      "utf8",
    );
    const bombZip = buildZip([{ name: "word/document.xml", data: bombXml }]);
    const bombRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "bomb.docx",
      },
      payload: bombZip,
    });
    assert.equal(bombRes.statusCode, 400, bombRes.body);
    assert.equal(bombRes.json().error.code, "INVALID_DOCUMENT_FORMAT");

    const dtdDocx = buildDocx(
      '<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><w:document><w:body><w:p><w:t>&xxe;</w:t></w:p></w:body></w:document>',
    );
    const dtdRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie: cookie2,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "xxe.docx",
      },
      payload: dtdDocx,
    });
    assert.equal(dtdRes.statusCode, 400, dtdRes.body);
    assert.equal(dtdRes.json().error.code, "INVALID_DOCUMENT_FORMAT");

    const encZip = buildZip([
      { name: "word/document.xml", data: Buffer.from("<w:document><w:body><w:p><w:t>secret</w:t></w:p></w:body></w:document>"), flags: 1 },
    ]);
    const encRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie: cookie2,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "enc.docx",
      },
      payload: encZip,
    });
    assert.equal(encRes.statusCode, 400, encRes.body);
    assert.equal(encRes.json().error.code, "INVALID_DOCUMENT_FORMAT");

    const overJson = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs",
      headers: { cookie, origin: ORIGIN },
      payload: { title: "Huge JSON", text: "x".repeat(300_000), language: "en" },
    });
    assert.equal(overJson.statusCode, 413);

    const overBin = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        cookie,
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "huge.txt",
      },
      payload: Buffer.alloc(USER_DOC_MAX_BYTES + 1, 0x61),
    });
    assert.equal(overBin.statusCode, 413);
    assert.equal(overBin.json().error.code, "PAYLOAD_TOO_LARGE");

    const unauth = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs/upload",
      headers: {
        origin: ORIGIN,
        "content-type": "application/octet-stream",
        "x-doc-filename": "a.txt",
      },
      payload: Buffer.from(SAMPLE_EN, "utf8"),
    });
    assert.equal(unauth.statusCode, 401);

    const badOrigin = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs",
      headers: { cookie, origin: "https://evil.example" },
      payload: { text: SAMPLE_EN, language: "en" },
    });
    assert.equal(badOrigin.statusCode, 403);
  } finally {
    await stack.close();
  }
});

test("user-docs: hides quiz answer keys, isolates BOLA, enforces 20-doc limit, grades authoritatively, and pushes SRS idempotently", async () => {
  const stack = await setupStack("user-docs-authz");
  try {
    const alice = await stack.register("alice2@example.invalid", "Alice");
    const bob = await stack.register("bob2@example.invalid", "Bob");

    const createRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs",
      headers: { cookie: alice, origin: ORIGIN },
      payload: { title: "Urban Ecology", text: SAMPLE_EN, language: "auto" },
    });
    assert.equal(createRes.statusCode, 201, createRes.body);
    const docId: string = createRes.json().data.id;

    const getRes = await stack.gateway.inject({
      method: "GET",
      url: `/api/v1/user-docs/${docId}`,
      headers: { cookie: alice },
    });
    assert.equal(getRes.statusCode, 200, getRes.body);
    const doc = getRes.json().data;
    assert.ok(doc.quizQuestions.length >= 8);
    for (const q of doc.quizQuestions) {
      assert.equal("correctIndex" in q, false);
      assert.equal("answer" in q, false);
      assert.equal("explanation" in q, false);
    }

    for (const [method, url, payload] of [
      ["GET", `/api/v1/user-docs/${docId}`, undefined],
      ["POST", `/api/v1/user-docs/${docId}/quiz-submit`, { answers: {} }],
      ["POST", `/api/v1/user-docs/${docId}/writing-submit`, { kind: "summary", text: "summary" }],
      ["POST", `/api/v1/user-docs/${docId}/push-srs`, {}],
      ["DELETE", `/api/v1/user-docs/${docId}`, undefined],
    ] as const) {
      const bola = await stack.gateway.inject({
        method,
        url,
        headers: { cookie: bob, ...(method === "GET" ? {} : { origin: ORIGIN }) },
        ...(payload ? { payload } : {}),
      });
      assert.equal(bola.statusCode, 404, `${method} ${url} -> ${bola.statusCode}`);
      assert.equal(bola.json().error.code, "USER_DOC_NOT_FOUND");
    }

    const storedQuiz = (
      await stack.learnDb.query<{ quiz_questions: Array<{ id: string; correctIndex: number; answer: string }> }>(
        "SELECT quiz_questions FROM user_study_documents WHERE id=$1",
        [docId],
      )
    ).rows[0]!.quiz_questions;

    const answers: Record<string, string | number> = {};
    for (let i = 0; i < storedQuiz.length; i++) {
      const item = storedQuiz[i]!;
      answers[item.id] = i === 0 ? item.correctIndex : 99;
    }
    const quizRes = await stack.gateway.inject({
      method: "POST",
      url: `/api/v1/user-docs/${docId}/quiz-submit`,
      headers: { cookie: alice, origin: ORIGIN },
      payload: { answers },
    });
    assert.equal(quizRes.statusCode, 200, quizRes.body);
    const quizData = quizRes.json().data;
    assert.equal(quizData.correct, 1);
    assert.equal(quizData.total, storedQuiz.length);
    assert.equal(quizData.items[0].correct, true);
    assert.ok(quizData.items[0].correctAnswer);

    const kws: string[] = doc.writingPack.summaryPrompt.targetKeywords;
    const summaryText = `This document explains ${kws.join(", ")}. It highlights practical urban strategies for resilience and sustainable growth across modern neighborhoods.`;
    const writeRes = await stack.gateway.inject({
      method: "POST",
      url: `/api/v1/user-docs/${docId}/writing-submit`,
      headers: { cookie: alice, origin: ORIGIN },
      payload: { kind: "summary", text: summaryText },
    });
    assert.equal(writeRes.statusCode, 200, writeRes.body);
    const writeData = writeRes.json().data;
    assert.ok(writeData.score >= 70);
    assert.equal(writeData.missingKeywords.length, 0);

    const firstPrompt = doc.writingPack.dictationPrompts[0];
    const dictRes = await stack.gateway.inject({
      method: "POST",
      url: `/api/v1/user-docs/${docId}/writing-submit`,
      headers: { cookie: alice, origin: ORIGIN },
      payload: { kind: "dictation", promptId: firstPrompt.id, text: firstPrompt.text },
    });
    assert.equal(dictRes.statusCode, 200, dictRes.body);
    assert.equal(dictRes.json().data.score, 100);

    const selectedTerms = doc.vocabulary.slice(0, 3).map((v: { term: string }) => v.term);
    const push1 = await stack.gateway.inject({
      method: "POST",
      url: `/api/v1/user-docs/${docId}/push-srs`,
      headers: { cookie: alice, origin: ORIGIN },
      payload: { terms: selectedTerms },
    });
    assert.equal(push1.statusCode, 200, push1.body);
    assert.equal(push1.json().data.pushed, 3);
    assert.equal(push1.json().data.skipped, 0);

    const push2 = await stack.gateway.inject({
      method: "POST",
      url: `/api/v1/user-docs/${docId}/push-srs`,
      headers: { cookie: alice, origin: ORIGIN },
      payload: { terms: selectedTerms },
    });
    assert.equal(push2.statusCode, 200, push2.body);
    assert.equal(push2.json().data.pushed, 0);
    assert.equal(push2.json().data.skipped, 3);

    const cardCount = (
      await stack.learnDb.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM learning_srs_cards WHERE course_id='user-doc' AND lesson_id=$1",
        [docId],
      )
    ).rows[0]!.n;
    assert.equal(cardCount, 3);

    const deckRes = await stack.gateway.inject({
      method: "GET",
      url: "/api/v1/srs/deck",
      headers: { cookie: alice },
    });
    assert.equal(deckRes.statusCode, 200, deckRes.body);
    assert.ok(deckRes.json().data.items.some((c: { courseId: string; lessonId: string }) => c.courseId === "user-doc" && c.lessonId === docId));

    const limitReg = await stack.identity.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        name: "Limiter",
        email: "limiter@example.invalid",
        password: "strong-test-password-123",
        dateOfBirth: "2000-01-01",
      },
    });
    assert.equal(limitReg.statusCode, 201, limitReg.body);
    const limitUserId: string = limitReg.json().data.user.id;
    const limitSessionId = (
      await stack.idDb.query<{ id: string }>(
        "SELECT id FROM sessions WHERE user_id=$1 ORDER BY created_at DESC LIMIT 1",
        [limitUserId],
      )
    ).rows[0]!.id;
    const { signAssertion } = await import("../packages/runtime/security.js");
    const limitAuth = `Bearer ${signAssertion(
      { userId: limitUserId, role: "learner", sessionId: limitSessionId, communityEligible: true },
      SECRET,
    )}`;
    for (let i = 0; i < 20; i++) {
      const r = await stack.learning.inject({
        method: "POST",
        url: "/v1/user-docs",
        headers: { authorization: limitAuth },
        payload: { title: `Doc ${i}`, text: SAMPLE_EN, language: "en" },
      });
      assert.equal(r.statusCode, 201, `doc ${i}: ${r.body}`);
    }
    const over20 = await stack.learning.inject({
      method: "POST",
      url: "/v1/user-docs",
      headers: { authorization: limitAuth },
      payload: { title: "Doc 21", text: SAMPLE_EN, language: "en" },
    });
    assert.equal(over20.statusCode, 409, over20.body);
    assert.equal(over20.json().error.code, "USER_DOC_LIMIT_REACHED");

    const delRes = await stack.gateway.inject({
      method: "DELETE",
      url: `/api/v1/user-docs/${docId}`,
      headers: { cookie: alice, origin: ORIGIN },
    });
    assert.equal(delRes.statusCode, 200, delRes.body);
    const afterDel = await stack.gateway.inject({
      method: "GET",
      url: `/api/v1/user-docs/${docId}`,
      headers: { cookie: alice },
    });
    assert.equal(afterDel.statusCode, 404);
  } finally {
    await stack.close();
  }
});

test("user-docs: reviews pushed user-doc and vault-mined SRS cards with BOLA isolation and exposes X-Doc-* CORS headers", async () => {
  const stack = await setupStack("user-docs-srs-cors");
  try {
    const alice = await stack.register("srs-alice@example.invalid", "Alice SRS");
    const bob = await stack.register("srs-bob@example.invalid", "Bob SRS");

    const corsRes = await stack.gateway.inject({
      method: "OPTIONS",
      url: "/api/v1/user-docs/upload",
      headers: { origin: ORIGIN },
    });
    assert.equal(corsRes.statusCode, 204, corsRes.body);
    const allowHeaders = String(corsRes.headers["access-control-allow-headers"] ?? "");
    assert.ok(allowHeaders.includes("X-Doc-Filename"), allowHeaders);
    assert.ok(allowHeaders.includes("X-Doc-Title"), allowHeaders);
    assert.ok(allowHeaders.includes("X-Doc-Language"), allowHeaders);

    const createRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/user-docs",
      headers: { cookie: alice, origin: ORIGIN },
      payload: { title: "SRS Ecology", text: SAMPLE_EN, language: "en" },
    });
    assert.equal(createRes.statusCode, 201, createRes.body);
    const created = createRes.json().data;
    const docId: string = created.id;
    const firstTerm: string = created.vocabulary[0].term;

    const pushRes = await stack.gateway.inject({
      method: "POST",
      url: `/api/v1/user-docs/${docId}/push-srs`,
      headers: { cookie: alice, origin: ORIGIN },
      payload: { terms: [firstTerm] },
    });
    assert.equal(pushRes.statusCode, 200, pushRes.body);
    const itemId: string = pushRes.json().data.itemIds[0];
    assert.ok(itemId);

    const reviewRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/srs/review",
      headers: { cookie: alice, origin: ORIGIN },
      payload: {
        itemId,
        courseId: "user-doc",
        lessonId: docId,
        rating: "good",
        requestId: randomUUID(),
      },
    });
    assert.equal(reviewRes.statusCode, 200, reviewRes.body);
    const reviewed = reviewRes.json().data;
    assert.equal(reviewed.itemId, itemId);
    assert.equal(reviewed.courseId, "user-doc");
    assert.equal(reviewed.lessonId, docId);
    assert.equal(reviewed.reviewCount, 1);
    assert.ok(reviewed.intervalDays >= 1);

    const bolaReview = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/srs/review",
      headers: { cookie: bob, origin: ORIGIN },
      payload: {
        itemId,
        courseId: "user-doc",
        lessonId: docId,
        rating: "good",
        requestId: randomUUID(),
      },
    });
    assert.equal(bolaReview.statusCode, 404, bolaReview.body);
    assert.equal(bolaReview.json().error.code, "SRS_ITEM_NOT_FOUND");

    const mineRes = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/srs/cards/mine",
      headers: { cookie: alice, origin: ORIGIN },
      payload: {
        term: "permeable",
        meaning: "allowing liquids to pass through",
        language: "en",
        sourceId: "vault-ecology-1",
      },
    });
    assert.equal(mineRes.statusCode, 200, mineRes.body);
    const minedCard = mineRes.json().data.card;

    const mineReview = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/srs/review",
      headers: { cookie: alice, origin: ORIGIN },
      payload: {
        itemId: minedCard.itemId,
        courseId: "vault-mined",
        lessonId: minedCard.lessonId,
        rating: "easy",
        requestId: randomUUID(),
      },
    });
    assert.equal(mineReview.statusCode, 200, mineReview.body);
    assert.equal(mineReview.json().data.reviewCount, 1);

    const realCourseReview = await stack.gateway.inject({
      method: "POST",
      url: "/api/v1/srs/review",
      headers: { cookie: alice, origin: ORIGIN },
      payload: {
        itemId: "a".repeat(64),
        courseId: "en-a0-survival",
        lessonId: "en-a0-01",
        rating: "good",
        requestId: randomUUID(),
      },
    });
    assert.equal(realCourseReview.statusCode, 409, realCourseReview.body);
    assert.equal(realCourseReview.json().error.code, "ENROLLMENT_REQUIRED");
  } finally {
    await stack.close();
  }
});
