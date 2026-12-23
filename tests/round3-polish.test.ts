import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  formatVaultDisplayTitle,
  formatVaultDisplayExcerpt,
} from "../apps/web/src/vault-display.js";
import { sanitizeVaultExcerpt } from "../apps/learning/vault.js";
import { curriculumCopy } from "../apps/web/src/curriculum-copy.js";
import { localizeMockTitle } from "../apps/web/src/mock-exams.js";
import { translator } from "../apps/web/src/i18n.js";

const WEB_SRC = join(process.cwd(), "apps", "web", "src");

test("R3-01: SpatialDock keeps is-subroute class on sub-routes and renders all 5 primary tabs + Menu consistently with home", async () => {
  const dockModulePath = "../apps/web/src/spatial-dock.js";
  const { SpatialDock } = (await import(dockModulePath)) as {
    SpatialDock: React.ComponentType<any>;
  };
  const homeHtml = renderToStaticMarkup(
    React.createElement(SpatialDock, {
      page: "home",
      go: () => {},
      locale: "en",
      presentationMode: "cinematic",
    }),
  );
  assert.equal(homeHtml.includes("is-subroute"), false);
  const homePillSection = homeHtml.slice(homeHtml.indexOf('class="spatial-control-pill"'));
  for (const label of ["Overview", "Courses", "Companion", "Workshop", "Library", "Menu"]) {
    assert.ok(homePillSection.includes(label), `Missing home dock label: ${label}`);
  }
  assert.ok(homePillSection.includes("spatial-dock-divider"));

  const subRouteHtml = renderToStaticMarkup(
    React.createElement(SpatialDock, {
      page: "courses",
      go: () => {},
      locale: "en",
      presentationMode: "cinematic",
    }),
  );
  assert.ok(subRouteHtml.includes("is-subroute"));
  const subPillSection = subRouteHtml.slice(subRouteHtml.indexOf('class="spatial-control-pill"'));
  for (const label of ["Overview", "Courses", "Companion", "Workshop", "Library", "Menu"]) {
    assert.ok(subPillSection.includes(label), `Missing sub-route dock label: ${label}`);
  }
  assert.ok(subPillSection.includes("spatial-dock-divider"));
  assert.ok(subPillSection.includes('aria-current="page"'));

  const cinematicCss = readFileSync(join(WEB_SRC, "cinematic.css"), "utf8");
  assert.ok(cinematicCss.includes("white-space: nowrap !important"));
  assert.ok(cinematicCss.includes("flex: 0 0 auto !important"));
  assert.ok(cinematicCss.includes("html .celestial-moon-widget.is-subroute"));
  assert.ok(cinematicCss.includes('html[data-presentation-mode="cinematic"]:not([data-theme="light"]) body::after'));
  assert.equal(
    cinematicCss.includes("background: radial-gradient(ellipse at 76% 72%, #111B30"),
    false,
    "Must not apply a scrollable 100vh gradient on body",
  );
});

test("R3-02: Vault display formatters strip metadata boilerplate and fall back to topic summaries", () => {
  const quantumPillar = {
    name: { en: "Deep Science, Quantum & Biomed" },
    desc: { en: "Quantum physics, biomed & research papers" },
  };

  const metaResource = {
    title: "THÔNG TIN ĐỊNH DANH VĂN BẢN (METADATA)",
    excerpt:
      "--- - Document ID: MONO-3D-DIRAC-CD3AS2-NA3BI-2026-C153 - Tập phân loại: TaiLieu/master-3d-dirac-semimetals-cd3as2-na3bi-chiral-anomaly.md - Dossier Number: 606 / 608 - Chu kỳ nghiên cứu: Cycle 153 - Tiêu chuẩn khảo thí tích hợp: CEFR C2 Proficiency (EN) | HSK 7-9 Academic Band (ZH) | VSTEP Bậc 6 (VN) - Lĩnh vực chuyên sâu: Vật lý Chất rắn / Bán kim loại Tô-pô /",
    sourcePath: "master-3d-dirac-semimetals-cd3as2-na3bi-chiral-anomaly.md",
    level: "C1-C2" as const,
  };

  const displayTitle = formatVaultDisplayTitle(metaResource, quantumPillar, "en");
  assert.equal(displayTitle.includes("THÔNG TIN ĐỊNH DANH"), false);
  assert.equal(displayTitle.includes("METADATA"), false);
  assert.ok(displayTitle.includes("3D Dirac Semimetals"));

  const displayExcerpt = formatVaultDisplayExcerpt(metaResource, quantumPillar, "en");
  assert.equal(displayExcerpt.includes("Document ID:"), false);
  assert.equal(displayExcerpt.includes("Dossier Number:"), false);
  assert.equal(displayExcerpt.includes("Chu kỳ nghiên cứu:"), false);
  assert.equal(displayExcerpt.includes("Cycle 153"), false);
  assert.equal(displayExcerpt.includes("TaiLieu/"), false);
  assert.ok(displayExcerpt.includes("Vật lý Chất rắn"));

  const emptyMeta = {
    title: "THÔNG TIN CHUYÊN KHẢO (MONOGRAPH METADATA)",
    excerpt: "[PROVENANCE: AI-SYNTHESIZED] Document ID: X-1 Dossier Number: 12 / 20 Chu kỳ nghiên cứu: Cycle 9",
    sourcePath: "master-empty.md",
    level: "C1-C2" as const,
  };
  const fallbackExcerpt = formatVaultDisplayExcerpt(emptyMeta, quantumPillar, "en");
  assert.ok(fallbackExcerpt.includes("C1-C2"));
  assert.equal(fallbackExcerpt.includes("PROVENANCE"), false);

  const sanitized = sanitizeVaultExcerpt(metaResource.excerpt);
  assert.equal(sanitized.includes("Dossier Number:"), false);
  assert.equal(sanitized.includes("Chu kỳ nghiên cứu:"), false);
  assert.equal(sanitized.includes("Document ID:"), false);
  assert.ok(sanitized.includes("Vật lý Chất rắn"));

  const monographMeta = {
    title: "THÔNG TIN TẬP NGỮ LIỆU (VOLUME )",
    excerpt:
      "--- - Mã hồ sơ (Monograph ID): DOSSIER-742-ALTERMAGNETIC-TUNNEL-JUNCTIONS-RUO2-SPIN-SPLITTING-2026 - Tập hồ sơ: TaiLieu/master-altermagnetic-tunnel-junctions-ruo2-spin-splitting.md - Số thứ tự hồ sơ (Dossier Sequence): 742 / 742 - Chu kỳ sản xuất (Production Cycle): Cycle 187 - Phân loại chuyên ngành: TỪ HỌC ALTERMAGNET THẾ HỆ MỚI",
    sourcePath: "master-altermagnetic-tunnel-junctions-ruo2-spin-splitting.md",
    level: "C1-C2" as const,
  };
  const monoTitle = formatVaultDisplayTitle(monographMeta, quantumPillar, "en");
  assert.equal(monoTitle.includes("THÔNG TIN"), false);
  assert.ok(monoTitle.includes("Altermagnetic Tunnel Junctions"));
  const monoExcerpt = formatVaultDisplayExcerpt(monographMeta, quantumPillar, "en");
  assert.equal(monoExcerpt.includes("Monograph ID"), false);
  assert.equal(monoExcerpt.includes("DOSSIER-742"), false);
  assert.equal(monoExcerpt.includes("Dossier Sequence"), false);
  assert.equal(monoExcerpt.includes("Cycle 187"), false);
  assert.ok(monoExcerpt.includes("TỪ HỌC ALTERMAGNET"));

  const corpusMeta = {
    title: "Corpus Suite",
    excerpt:
      "--- - Mã tập ngữ liệu (Corpus Suite ID): CORPUS-VOL-151-YBRH2SI2-TIAOJISHAN-2026 - Tập hồ sơ lưu trữ: TaiLieu/master-trilingual.md Dải chỉ mục bài học (Unit Index Range): UNIT 7501 đến UNIT 7550",
    sourcePath: "master-trilingual-50-modules-vol151.md",
    level: "C1-C2" as const,
  };
  const corpusExcerpt = formatVaultDisplayExcerpt(corpusMeta, quantumPillar, "en");
  assert.equal(corpusExcerpt.includes("CORPUS-VOL-151"), false);
  assert.equal(corpusExcerpt.includes("Corpus Suite ID"), false);
  assert.equal(corpusExcerpt.includes("Unit Index Range"), false);
});

test("R3-03: Supplemental copy removes dev wording and CoursePage renders pre-enrollment goal hint", () => {
  for (const loc of ["en", "vi", "zh"] as const) {
    const c = curriculumCopy(loc);
    assert.equal(c.supplementalDesc.includes("optional: true"), false);
    assert.equal(c.supplementalDesc.includes("TaiLieu Vault"), false);
    assert.equal(c.supplementalDesc.includes("TaiLieu资料库"), false);
  }
  assert.ok(curriculumCopy("vi").supplementalHeading.includes("Học liệu & Bài học mở rộng"));

  const studyTsx = readFileSync(join(WEB_SRC, "study.tsx"), "utf8");
  assert.ok(studyTsx.includes("Enroll to customize explanation language and phonetic cues."));
  const layoutCss = readFileSync(join(WEB_SRC, "layout-repairs.css"), "utf8");
  assert.ok(layoutCss.includes(".course-sidebar-column"));
  assert.ok(layoutCss.includes("position: sticky"));
});

test("R3-04: Workshop checkbox row layout, no redundant badge, and clean summary chevrons", () => {
  const learningCss = readFileSync(join(WEB_SRC, "learning-tools.css"), "utf8");
  assert.ok(learningCss.includes("label.hanzi-guided"));
  assert.ok(learningCss.includes("flex-direction: row;"));

  const workshopTsx = readFileSync(join(WEB_SRC, "workshop.tsx"), "utf8");
  assert.equal(workshopTsx.includes('<Badge>{t("handwriting")}</Badge>'), false);

  for (const file of ["handwriting.tsx", "community.tsx", "timezone-settings.tsx"]) {
    const src = readFileSync(join(WEB_SRC, file), "utf8");
    assert.ok(src.includes('className="clean-details-summary"'), `${file} should use clean-details-summary`);
    assert.ok(src.includes('name="chevron-right"'), `${file} should use chevron-right AppIcon`);
    assert.equal(src.includes("▶"), false, `${file} must not contain raw ▶ character`);
  }
});

test("R3-05: localizeMockTitle differentiates generic test titles using sourcePath and preserves distinct titles", () => {
  const source = "testbank-1t-tas2-cdw-liang-bua-hobbit-flaking-20-tests.md";
  const titles = Array.from({ length: 12 }, (_, idx) =>
    localizeMockTitle(
      `ĐỀ THI SỐ ${String(idx + 1).padStart(2, "0")} / STANDARDIZED ASSESSMENT PRACTICE TEST ${String(idx + 1).padStart(2, "0")}`,
      "en",
      source,
      `id-${idx + 1}`,
    ),
  );
  assert.equal(new Set(titles).size, 12);
  for (const title of titles) {
    assert.equal(title.includes("STANDARDIZED ASSESSMENT PRACTICE TEST"), false);
    assert.ok(title.includes("Liang Bua Hobbit Flaking"));
  }
  assert.notEqual(titles[0], titles[1]);

  const viTitle = localizeMockTitle("BÀI THI CHUẨN HÓA SỐ 03 (EXAM-03)", "vi", source, "id-3");
  assert.ok(viTitle.includes("Đề thi #03"));
  assert.ok(viTitle.includes("Liang Bua Hobbit Flaking"));

  const zhTitle = localizeMockTitle("ĐỀ THI SỐ 04 / STANDARDIZED ASSESSMENT PRACTICE TEST 04", "zh", source, "id-4");
  assert.ok(zhTitle.includes("模拟试卷 #04"));

  assert.equal(
    localizeMockTitle("Weekend Travel Dialogues", "en", "weekend-travel.md", "id-w"),
    "Weekend Travel Dialogues",
  );
  assert.equal(
    localizeMockTitle("", "en", "testbank-quantum-optics-20-tests.md", "id-99ab"),
    "Quantum Optics (99AB)",
  );

  const maDe = localizeMockTitle(
    "BÀI THI CHUẨN HÓA SỐ 02 / 02 | MÃ ĐỀ: TEST-C2-02",
    "en",
    source,
    "id-m2",
  );
  assert.equal(maDe.includes("MÃ ĐỀ"), false);
  assert.ok(maDe.includes("Mock Test #02"));
  assert.ok(maDe.includes("Liang Bua Hobbit Flaking"));

  const cpe = localizeMockTitle(
    "CAMBRIDGE ENGLISH C2 PROFICIENCY (CPE) STANDARDIZED EXAMINATION 05",
    "en",
    source,
    "id-c5",
  );
  assert.ok(cpe.includes("Mock Test #05"));
  assert.ok(cpe.includes("C2 CPE"));
  assert.ok(cpe.includes("Liang Bua Hobbit Flaking"));
});

test("R3-06: spatial-world.tsx localizes target strings while preserving all locked E2E labels", () => {
  const spatialWorld = readFileSync(join(WEB_SRC, "spatial-world.tsx"), "utf8");
  const mainTsx = readFileSync(join(WEB_SRC, "main.tsx"), "utf8");

  assert.ok(spatialWorld.includes("Choose learning language"));
  assert.ok(spatialWorld.includes("选择学习语言"));
  assert.ok(spatialWorld.includes("Signed in:"));
  assert.ok(spatialWorld.includes("Collapse lesson panel"));
  assert.ok(spatialWorld.includes("courses and learning path"));

  // Locked E2E labels must remain intact
  assert.ok(spatialWorld.includes('aria-label="Ngôn ngữ giao diện"'));
  assert.ok(mainTsx.includes('aria-label="Ngôn ngữ giao diện"'));
  assert.ok(mainTsx.includes("Thu gọn thanh điều hướng"));
  assert.ok(mainTsx.includes("Mở rộng thanh điều hướng"));

  const en = translator("en");
  const vi = translator("vi");
  assert.equal(en("language"), "Course language");
  assert.equal(en("appearance"), "Appearance");
  assert.equal(en("save"), "Save");
  assert.equal(en("dateOfBirth"), "Date of birth");
  assert.equal(en("games"), "Writing & games");
  assert.equal(en("admin"), "Administration");
  assert.equal(en("accounts"), "Accounts");
  assert.equal(en("content"), "Curriculum management");
  assert.equal(en("logout"), "Sign out");
  assert.equal(vi("save"), "Lưu");
  assert.equal(vi("download"), "Tải bản văn bản");
});
