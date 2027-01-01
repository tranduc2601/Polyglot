import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";

const ROOT = process.cwd();
const DIST_WEB = path.join(ROOT, "dist", "web");

function parseArgs(argv) {
  let outDir = "";
  let chromePath = "";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out-dir" && argv[i + 1]) {
      outDir = argv[i + 1];
      i++;
    } else if (argv[i] === "--chrome-path" && argv[i + 1]) {
      chromePath = argv[i + 1];
      i++;
    }
  }
  if (!outDir) {
    throw new Error("Missing required --out-dir <path>");
  }
  return { outDir: path.resolve(outDir), chromePath };
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".glb": "model/gltf-binary",
  ".tsv": "text/tab-separated-values; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function createFixtureApiHandler(authState) {
  const user = {
    id: "u_qa_reg_01",
    email: "qa.reg@polyglot.local",
    name: "Minh Anh",
    role: "learner",
    uiLocale: "vi",
    timezone: "Asia/Ho_Chi_Minh",
    ianaTimezone: "Asia/Ho_Chi_Minh",
    ageAssurance: "verified",
    dateOfBirth: "1998-06-15",
    themeMode: "dark",
    presentationMode: "cinematic",
    createdAt: "2026-01-01T00:00:00.000Z",
    emailVerified: true,
  };

  const courses = [
    {
      id: "en-a1-foundations",
      language: "en",
      level: "A1",
      title: { vi: "Tiếng Anh A1 · Nền tảng giao tiếp", en: "English A1 · Core Foundations", zh: "英语 A1 · 基础交流" },
      description: { vi: "Nền tảng phát âm, câu chào hỏi và hội thoại hằng ngày.", en: "Phonetics, greetings, and daily dialogues.", zh: "语音基础与日常会话。" },
      lessonCount: 12,
    },
    {
      id: "en-b1-fluency",
      language: "en",
      level: "B1",
      title: { vi: "Tiếng Anh B1 · Giao tiếp tự tin", en: "English B1 · Practical Fluency", zh: "英语 B1 · 实用流利" },
      description: { vi: "Đọc hiểu đoạn văn ngắn, nghe hội thoại công việc và viết câu rõ ý.", en: "Workplace listening, structured reading, and clear writing.", zh: "职场听力与清晰写作。" },
      lessonCount: 18,
    },
    {
      id: "en-c1-academic",
      language: "en",
      level: "C1",
      title: { vi: "Tiếng Anh C1 · Học thuật & Chuyên môn", en: "English C1 · Academic Mastery", zh: "英语 C1 · 学术精通" },
      description: { vi: "Phân tích luận điểm, đọc bài báo quốc tế và viết học thuật.", en: "Argument analysis, research reading, and academic writing.", zh: "学术论点与专业阅读。" },
      lessonCount: 20,
    },
    {
      id: "zh-hsk1-core",
      language: "zh",
      level: "HSK 1",
      title: { vi: "Tiếng Trung HSK 1 · Khởi đầu", en: "Chinese HSK 1 · First Steps", zh: "中文 HSK 1 · 入门基础" },
      description: { vi: "Thanh điệu, Pinyin và 150 chữ Hán cốt lõi.", en: "Tones, Pinyin, and 150 core Hanzi.", zh: "声调、拼音与核心汉字。" },
      lessonCount: 15,
    },
    {
      id: "vi-a1-core",
      language: "vi",
      level: "A1",
      title: { vi: "Tiếng Việt A1 · Giao tiếp tự nhiên", en: "Vietnamese A1 · Everyday Essentials", zh: "越南语 A1 · 日常交流" },
      description: { vi: "Sáu thanh điệu, phát âm chuẩn và mẫu câu đời sống.", en: "Six tones, crisp pronunciation, and daily expressions.", zh: "六声调、发音与日常表达。" },
      lessonCount: 14,
    },
  ];

  const vaultItems = [
    {
      id: "v-01",
      title: "Kiến trúc suy luận mô hình ngôn ngữ lớn & tối ưu bộ nhớ đệm",
      kind: "document",
      language: "trilingual",
      level: "C1-C2",
      levels: ["C1-C2"],
      inferredLevel: false,
      category: "tech-ai-semiconductor",
      skillTags: ["reading", "vocabulary"],
      sourceId: "s-01",
      sourcePath: "library/tech/llm.md",
      sourceHash: "h1",
      startLine: 1,
      endLine: 320,
      excerpt: "Phân tích đối chiếu Anh - Trung - Việt về tối ưu độ trễ suy luận và kỹ thuật phân tán.",
    },
    {
      id: "v-02",
      title: "Hợp đồng ngoại thương Incoterms & thư tín dụng L/C thực chiến",
      kind: "document",
      language: "trilingual",
      level: "B1-B2",
      levels: ["B1-B2"],
      inferredLevel: false,
      category: "business-finance-law",
      skillTags: ["reading", "writing"],
      sourceId: "s-02",
      sourcePath: "library/biz/lc.md",
      sourceHash: "h2",
      startLine: 1,
      endLine: 280,
      excerpt: "Tổng hợp điều khoản giao hàng, trách nhiệm rủi ro và thuật ngữ tài chính cốt lõi.",
    },
    {
      id: "v-03",
      title: "Giao tiếp nền tảng hằng ngày: chào hỏi, mua sắm & hỏi đường",
      kind: "document",
      language: "trilingual",
      level: "A1-A2",
      levels: ["A1-A2"],
      inferredLevel: false,
      category: "core-communication",
      skillTags: ["speaking", "listening"],
      sourceId: "s-03",
      sourcePath: "library/core/daily.md",
      sourceHash: "h3",
      startLine: 1,
      endLine: 160,
      excerpt: "Các mẫu câu tự nhiên giúp phản xạ nhanh trong tình huống đời sống thường ngày.",
    },
    {
      id: "v-04",
      title: "Tuyển tập thành ngữ Hán-Việt điển cố & sắc thái sử dụng",
      kind: "document",
      language: "zh",
      level: "HSK7-9",
      levels: ["HSK7-9"],
      inferredLevel: false,
      category: "idioms-hanviet-culture",
      skillTags: ["vocabulary", "reading"],
      sourceId: "s-04",
      sourcePath: "library/culture/idioms.md",
      sourceHash: "h4",
      startLine: 1,
      endLine: 410,
      excerpt: "Đối chiếu nguồn gốc từ nguyên Hán-Việt cùng câu ví dụ văn phong trang trọng.",
    },
    {
      id: "v-05",
      title: "Đề thi chuẩn hóa IELTS Reading & phân tích chiến lược làm bài",
      kind: "document",
      language: "en",
      level: "C1-C2",
      levels: ["C1-C2"],
      inferredLevel: false,
      category: "exam-testbank",
      skillTags: ["reading", "grammar"],
      sourceId: "s-05",
      sourcePath: "library/exams/ielts-reading.md",
      sourceHash: "h5",
      startLine: 1,
      endLine: 500,
      excerpt: "Hướng dẫn phân bổ thời gian, định vị từ khóa và tránh bẫy suy luận trong bài đọc.",
    },
    {
      id: "v-06",
      title: "Vật lý lượng tử ứng dụng & từ vựng khoa học liên ngành",
      kind: "document",
      language: "trilingual",
      level: "C1-C2",
      levels: ["C1-C2"],
      inferredLevel: false,
      category: "quantum-deep-science",
      skillTags: ["reading", "vocabulary"],
      sourceId: "s-06",
      sourcePath: "library/science/quantum.md",
      sourceHash: "h6",
      startLine: 1,
      endLine: 390,
      excerpt: "Thuật ngữ chuẩn xác cho bài đọc học thuật về siêu dẫn, qubit và mô phỏng lượng tử.",
    },
  ];

  const rankings = [
    { name: "Ngọc Linh", points: 2480, matches: 42 },
    { name: "Minh Quân", points: 2310, matches: 39 },
    { name: "Thu Hà", points: 2195, matches: 36 },
    { name: "Hoàng Nam", points: 2040, matches: 31 },
    { name: "Gia Huy", points: 1920, matches: 28 },
  ];

  const standings = [
    { rank: 1, name: "Ngọc Linh", points: 2480, matches: 42, rating: 1845, tier: "Grandmaster", tierLabel: "Grandmaster", winStreak: 9 },
    { rank: 2, name: "Minh Quân", points: 2310, matches: 39, rating: 1712, tier: "Platinum", tierLabel: "Platinum", winStreak: 6 },
    { rank: 3, name: "Thu Hà", points: 2195, matches: 36, rating: 1628, tier: "Gold", tierLabel: "Gold", winStreak: 4 },
    { rank: 4, name: "Hoàng Nam", points: 2040, matches: 31, rating: 1490, tier: "Silver", tierLabel: "Silver", winStreak: 2 },
    { rank: 5, name: "Gia Huy", points: 1920, matches: 28, rating: 1385, tier: "Bronze", tierLabel: "Bronze", winStreak: 1 },
  ];

  const mockForms = [
    { id: "m-01", revision: "r1", title: "IELTS Academic Reading Practice Test 01", sourcePath: "testbank/ielts-reading-01.md", language: "en", level: "C1", durationSeconds: 3600, questionCount: 40, subjectiveTaskCount: 0, status: "ready" },
    { id: "m-02", revision: "r1", title: "HSK 5 Comprehensive Mock Examination 02", sourcePath: "testbank/hsk5-mock-02.md", language: "zh", level: "HSK 5", durationSeconds: 4500, questionCount: 45, subjectiveTaskCount: 2, status: "ready" },
    { id: "m-03", revision: "r1", title: "VSTEP B2-C1 Academic Reading & Synthesis 03", sourcePath: "testbank/vstep-03.md", language: "vi", level: "B2", durationSeconds: 3600, questionCount: 35, subjectiveTaskCount: 1, status: "ready" },
  ];

  return (req, res, url) => {
    const pathname = url.pathname;
    const json = (data, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ data }));
    };

    const currentUser = () => ({
      ...user,
      themeMode: authState.themeMode || "dark",
      presentationMode: authState.presentationMode || "cinematic",
    });

    if (pathname === "/api/v1/auth/login" && req.method === "POST") {
      authState.authenticated = true;
      return json({ user: currentUser() });
    }
    if (pathname === "/api/v1/auth/logout" && req.method === "POST") {
      authState.authenticated = false;
      return json({ ok: true });
    }
    if (pathname === "/api/v1/me" || pathname === "/api/v1/session" || pathname === "/api/v1/auth/session") {
      if (!authState.authenticated) {
        if (pathname === "/api/v1/session" || pathname === "/api/v1/auth/session") {
          return json({ authenticated: false, user: null });
        }
        return json(null, 401);
      }
      if (pathname === "/api/v1/session" || pathname === "/api/v1/auth/session") {
        return json({ authenticated: true, user: currentUser() });
      }
      return json(currentUser());
    }
    if (pathname === "/api/v1/me/preferences" && req.method === "PATCH") {
      return json(currentUser());
    }
    if (pathname === "/api/v1/me/sessions") {
      return json([{ id: "sess-1", createdAt: "2026-12-27T08:00:00.000Z", userAgent: "Chrome 132 · Windows", current: true }]);
    }
    if (pathname === "/api/v1/dashboard") {
      return json({ streak: 7, enrollments: [], reviewsDue: 3, recentActivity: [] });
    }
    if (pathname === "/api/v1/courses") {
      return json(courses);
    }
    if (pathname === "/api/v1/enrollments") {
      return json([{ courseId: "en-a1-foundations", completedLessons: ["en-a1-01", "en-a1-02"], status: "active" }]);
    }
    if (pathname === "/api/v1/onboarding/profile") {
      return json({ needsOnboarding: false, profile: { goal: "fluency", dailyMinutes: 20 } });
    }
    if (pathname === "/api/v1/recommendations/next") {
      return json({
        language: "en",
        whereAmI: { stageLabel: "CEFR B1", overallMasteryPct: 48, completedLessons: 6, totalLessons: 12, skills: [{ channel: "Reading", accuracyPct: 82 }] },
        activeTrack: { milestones: [{ id: "en-a1-03", title: { vi: "Hội thoại công sở", en: "Office Dialogue", zh: "职场对话" }, minutes: 10, current: true, completed: false }] },
        bestNextAction: {
          candidate: { id: "en-a1-03", arm: "lesson", route: "courses/en-a1-foundations", estimatedMinutes: 10, title: { vi: "Tiếp tục bài 3", en: "Continue Lesson 3", zh: "继续第 3 课" } },
          reason: { vi: "Giữ nhịp chuỗi 7 ngày", en: "Keep your 7-day streak", zh: "保持 7 天连胜" },
        },
      });
    }
    if (pathname === "/api/v1/study-plan") {
      return json({ enrollments: [], dueCards: [], streak: 7 });
    }
    if (pathname === "/api/v1/matchmaking") {
      return json({ ticket: null, match: null, cooldownUntil: null, serverTime: new Date().toISOString() });
    }
    if (pathname === "/api/v1/media/capabilities") {
      return json({ enabled: false });
    }
    if (pathname === "/api/v1/rankings/preferences") {
      return json({ optIn: true, displayMode: "named", displayName: "Minh Anh", revision: 1 });
    }
    if (pathname === "/api/v1/rankings/insights") {
      return json({
        standings,
        personal: {
          rating: 1580,
          rank: 4,
          tier: "Gold",
          tierLabel: "Gold",
          progressPercent: 68,
          wins: 14,
          draws: 2,
          losses: 5,
          winRate: 67,
          winStreak: 3,
          bestStreak: 6,
          recentForm: ["W", "W", "D", "W", "L"],
        },
      });
    }
    if (pathname === "/api/v1/rankings") {
      return json(rankings);
    }
    if (pathname === "/api/v1/vault" || pathname === "/api/v1/vault/search") {
      return json({ items: vaultItems, total: vaultItems.length, page: 1, pageCount: 1 });
    }
    if (pathname === "/api/v1/vault/progress") {
      return json({ items: [{ resourceId: "v-01", percent: 45, sectionIndex: 1 }] });
    }
    if (pathname === "/api/v1/vault/recommendations") {
      return json({ continueReading: [], recommendedForLevel: vaultItems.slice(0, 4) });
    }
    if (pathname === "/api/v1/library") {
      return json([]);
    }
    if (pathname === "/api/v1/mock-exams") {
      return json({ items: mockForms, total: mockForms.length, sourceCount: 3, page: 1, pageSize: 12, hasNextPage: false });
    }
    if (pathname === "/api/v1/mock-attempts") {
      return json({ items: [] });
    }
    if (pathname === "/api/v1/pet") {
      return json({
        adopted: false,
        pet: null,
        pets: [],
        availableSpecies: ["astra_fox", "ink_dragon", "celestial_owl", "dark_emperor_dragon"],
        inventory: { star_kibble: 2, ink_biscuit: 1, prism_nectar: 1 },
        missions: [],
        evolutionTiers: [],
      });
    }
    if (pathname === "/api/v1/feedback") {
      return json({ items: [], nextCursor: null });
    }
    if (pathname === "/api/v1/history" || pathname === "/api/v1/tutor/history") {
      return json([]);
    }
    return json({});
  };
}

async function startStaticServer(authState) {
  const apiHandler = createFixtureApiHandler(authState);
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
    if (reqUrl.pathname.startsWith("/api/v1/")) {
      return apiHandler(req, res, reqUrl);
    }
    const cleanPath = decodeURIComponent(reqUrl.pathname === "/" ? "/index.html" : reqUrl.pathname);
    let filePath = path.join(DIST_WEB, cleanPath.replace(/^\/+/, ""));
    if (!filePath.startsWith(DIST_WEB) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_WEB, "index.html");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

async function composeCollage(page, panels, cols, outPath) {
  const encoded = panels.map((p) => ({
    label: p.label,
    dataUrl: `data:image/png;base64,${p.buffer.toString("base64")}`,
  }));
  const base64 = await page.evaluate(async ({ items, colCount }) => {
    const imgs = await Promise.all(
      items.map(
        (it) =>
          new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve({ img, label: it.label });
            img.onerror = reject;
            img.src = it.dataUrl;
          }),
      ),
    );
    const pad = 18;
    const headerH = 30;
    const cellW = Math.max(...imgs.map((x) => x.img.width));
    const cellH = Math.max(...imgs.map((x) => x.img.height));
    const rows = Math.ceil(imgs.length / colCount);
    const canvas = document.createElement("canvas");
    canvas.width = colCount * cellW + (colCount + 1) * pad;
    canvas.height = rows * (cellH + headerH) + (rows + 1) * pad;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0b0f19";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    imgs.forEach(({ img, label }, idx) => {
      const col = idx % colCount;
      const row = Math.floor(idx / colCount);
      const x = pad + col * (cellW + pad);
      const y = pad + row * (cellH + headerH + pad);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(label, x + 4, y + 20);
      ctx.drawImage(img, x, y + headerH);
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y + headerH, img.width, img.height);
    });
    return canvas.toDataURL("image/png").split(",")[1];
  }, { items: encoded, colCount: cols });
  fs.writeFileSync(outPath, Buffer.from(base64, "base64"));
}

async function inspectFormIssues(page) {
  return page.evaluate(() => {
    const issues = [];
    const controls = Array.from(document.querySelectorAll("input, select, textarea"));
    const seenIds = new Map();
    for (const el of controls) {
      if (el.getAttribute("type") === "hidden") continue;
      const id = el.getAttribute("id") || "";
      const name = el.getAttribute("name") || "";
      const tag = el.tagName.toLowerCase();
      if (!id) issues.push(`missing-id:${tag}:${el.getAttribute("data-testid") || el.className}`);
      if (!name) issues.push(`missing-name:${tag}:${id || el.getAttribute("data-testid") || el.className}`);
      if (id) {
        if (seenIds.has(id)) issues.push(`duplicate-id:${id}`);
        seenIds.set(id, true);
      }
      const wrappedByLabel = Boolean(el.closest("label"));
      const hasForLabel = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
      if (!wrappedByLabel && !hasForLabel) {
        issues.push(`missing-label:${tag}:${id || name}`);
      }
    }
    const labels = Array.from(document.querySelectorAll("label"));
    for (const lbl of labels) {
      const htmlFor = lbl.getAttribute("for");
      if (htmlFor) {
        const target = document.getElementById(htmlFor);
        if (!target || !["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) {
          issues.push(`dangling-label-for:${htmlFor}`);
        }
      } else if (!lbl.querySelector("input, select, textarea")) {
        issues.push(`orphan-label:${(lbl.textContent || "").trim().slice(0, 32)}`);
      }
    }
    return issues;
  });
}

async function inspectOverflow(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
  }));
}

async function readPullCordStyle(page) {
  return page.evaluate(() => {
    const btn = document.querySelector('[data-testid="light-pull-cord"]');
    if (!btn) return null;
    const cs = getComputedStyle(btn);
    const beforeCs = getComputedStyle(btn, "::before");
    const afterCs = getComputedStyle(btn, "::after");
    return {
      borderTopWidth: cs.borderTopWidth,
      borderRightWidth: cs.borderRightWidth,
      borderBottomWidth: cs.borderBottomWidth,
      borderLeftWidth: cs.borderLeftWidth,
      backgroundColor: cs.backgroundColor,
      backgroundImage: cs.backgroundImage,
      boxShadow: cs.boxShadow,
      backdropFilter: cs.backdropFilter,
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      beforeContent: beforeCs.content,
      afterContent: afterCs.content,
    };
  });
}

function isPullCordFrameless(st) {
  return Boolean(
    st &&
      st.borderTopWidth === "0px" &&
      st.borderRightWidth === "0px" &&
      st.borderBottomWidth === "0px" &&
      st.borderLeftWidth === "0px" &&
      (st.backgroundColor === "rgba(0, 0, 0, 0)" || st.backgroundColor === "transparent") &&
      st.backgroundImage === "none" &&
      st.boxShadow === "none" &&
      (st.backdropFilter === "none" || st.backdropFilter === "") &&
      (st.outlineStyle === "none" || st.outlineWidth === "0px"),
  );
}

async function auditPullCordAllStates(page) {
  const cord = page.locator('[data-testid="light-pull-cord"]');
  await cord.waitFor({ state: "visible", timeout: 8000 });
  const idle = await readPullCordStyle(page);
  await cord.hover();
  await page.waitForTimeout(80);
  const hover = await readPullCordStyle(page);
  await cord.focus();
  await page.waitForTimeout(80);
  const focused = await readPullCordStyle(page);
  const box = await cord.boundingBox();
  let active = null;
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 10);
    await page.waitForTimeout(80);
    active = await readPullCordStyle(page);
    await page.mouse.up();
  }
  const statesOk = [idle, hover, focused, active].every(isPullCordFrameless);
  return { statesOk, idle, hover, focused, active };
}

async function dismissOverlays(page) {
  const btn = page.locator('[data-testid="cookie-accept-essential"]');
  if (await btn.isVisible().catch(() => false)) {
    await btn.click().catch(() => {});
    await page.waitForTimeout(80);
  }
  const tour = page.locator('[data-testid="guided-tour-popover"], .guided-tour-popover');
  for (let i = 0; i < 3; i++) {
    if (!(await tour.first().isVisible().catch(() => false))) break;
    const closeBtn = tour.first().locator("button.guided-tour-close, button[aria-label*='Đóng'], button[aria-label*='Skip'], button[aria-label*='Close']").first();
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click().catch(() => {});
    } else {
      await page.keyboard.press("Escape").catch(() => {});
    }
    await page.waitForTimeout(100);
  }
}

async function setModeAndTheme(page, mode, theme, authenticated) {
  await page.evaluate(({ m, t, isAuth }) => {
    localStorage.setItem("polyglot.presentationMode", m);
    localStorage.setItem("polyglot.presentation", m);
    localStorage.setItem("polyglot.presentation.active", m);
    localStorage.setItem("polyglot.themeMode", t);
    localStorage.setItem("polyglot.theme", t);
    localStorage.setItem("polyglot.theme.active", t);
    localStorage.setItem("polyglot.locale", "vi");
    localStorage.setItem("polyglot.cookie-notice.v1", JSON.stringify({
      version: 1,
      essential: true,
      uiPreferences: true,
      acknowledgedAt: "2026-12-27T00:00:00.000Z",
    }));
    if (isAuth) {
      const completedTour = JSON.stringify({
        completedWelcome: true,
        visitedRoutes: ["home", "courses", "pet", "workshop", "library", "practice", "settings"],
        lastActiveAt: Date.now(),
      });
      localStorage.setItem("polyglot_tour_state:u_qa_reg_01", completedTour);
    } else {
      localStorage.removeItem("polyglot_tour_state:u_qa_reg_01");
    }
    document.documentElement.dataset.presentationMode = m;
    document.documentElement.dataset.theme = t;
  }, { m: mode, t: theme, isAuth: authenticated });
}

async function readEarthTelemetry(page) {
  return page.evaluate(() => {
    const canvases = Array.from(document.querySelectorAll(".cinematic-scene-container canvas"));
    const c = canvases[0];
    return {
      canvasCount: canvases.length,
      instanceId: c?.dataset.earthInstanceId ?? "",
      rotY: Number(c?.dataset.earthRotationY ?? "NaN"),
      frameCount: Number(c?.dataset.earthFrameCount ?? "0"),
      variant: c?.dataset.earthVariant ?? "",
      camZ: Number(c?.dataset.earthCamZ ?? "NaN"),
      focusCountry: c?.dataset.earthFocusCountry ?? "",
      autoRotate: c?.dataset.earthAutoRotate ?? "",
      beaconCount: Number(c?.dataset.earthBeaconCount ?? "0"),
      flagMeshCount: Number(c?.dataset.earthFlagMeshCount ?? "-1"),
      authMode: c?.dataset.earthAuthMode ?? "",
      inputFocused: c?.dataset.earthInputFocused ?? "",
      tiltX: Number(c?.dataset.earthTiltX ?? "NaN"),
    };
  });
}

function parseRgba(str) {
  const m = String(str || "").match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!m) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] === undefined ? 1 : Number(m[4]),
  };
}

function relLuminance({ r, g, b }) {
  const norm = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * norm[0] + 0.7152 * norm[1] + 0.0722 * norm[2];
}

function rectsIntersect(a, b) {
  if (!a || !b) return false;
  return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
}

function rectSeparationPx(a, b) {
  if (!a || !b) return 999;
  const dx = Math.max(0, Math.max(b.left - a.right, a.left - b.right));
  const dy = Math.max(0, Math.max(b.top - a.bottom, a.top - b.bottom));
  if (dx === 0 && dy === 0) return -1;
  return Math.round(Math.hypot(dx, dy) * 10) / 10;
}

async function inspectAuth1AOpticalGlass(page) {
  return page.evaluate(() => {
    const panel = document.querySelector('.auth-layout[data-auth-mode="cinematic"] main#main-content.auth-panel');
    const cs = panel ? getComputedStyle(panel) : null;
    const beforeCs = panel ? getComputedStyle(panel, "::before") : null;
    const h1 = panel?.querySelector("h1.auth-cinematic-tagline");
    const h1Cs = h1 ? getComputedStyle(h1) : null;
    const submitBtn = panel?.querySelector("button.auth-submit-btn");
    const submitCs = submitBtn ? getComputedStyle(submitBtn) : null;
    const badge = submitBtn?.querySelector(".auth-submit-badge");
    return {
      hasPanel: Boolean(panel),
      backgroundColor: cs?.backgroundColor ?? "",
      backgroundBlendMode: cs?.backgroundBlendMode ?? "",
      backdropFilter: cs?.backdropFilter ?? "",
      beforeContent: beforeCs?.content ?? "",
      beforeMaskComposite: beforeCs?.maskComposite ?? "",
      beforeWebkitMaskComposite: beforeCs?.getPropertyValue("-webkit-mask-composite") ?? "",
      h1Count: document.querySelectorAll("h1").length,
      h1Text: h1?.textContent?.trim() ?? "",
      h1FontStyle: h1Cs?.fontStyle ?? "",
      h1FontFamily: h1Cs?.fontFamily ?? "",
      h1Color: h1Cs?.color ?? "",
      redundantAuthHeaderCount: panel?.querySelectorAll(".auth-header").length ?? -1,
      submitRadius: submitCs?.borderTopLeftRadius ?? "",
      submitBg: submitCs?.backgroundColor ?? "",
      submitColor: submitCs?.color ?? "",
      hasSubmitBadge: Boolean(badge),
    };
  });
}

async function inspectMobileAuth320(page) {
  return page.evaluate(() => {
    const panel = document.querySelector('.auth-layout[data-auth-mode="cinematic"] main#main-content.auth-panel');
    const guest = panel?.querySelector('[data-testid="auth-guest-cta"]');
    const assistant = document.querySelector(".assistant-bubble");
    const toBox = (el) => {
      if (!el) return null;
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (st.display === "none" || st.visibility === "hidden" || r.width === 0 || r.height === 0) return null;
      return {
        left: Math.round(r.left * 10) / 10,
        top: Math.round(r.top * 10) / 10,
        right: Math.round(r.right * 10) / 10,
        bottom: Math.round(r.bottom * 10) / 10,
        width: Math.round(r.width * 10) / 10,
        height: Math.round(r.height * 10) / 10,
      };
    };
    return {
      viewportHeight: window.innerHeight,
      panelRect: toBox(panel),
      guestRect: toBox(guest),
      assistantRect: toBox(assistant),
    };
  });
}

async function main() {
  const { outDir, chromePath } = parseArgs(process.argv.slice(2));
  fs.mkdirSync(outDir, { recursive: true });
  if (!fs.existsSync(path.join(DIST_WEB, "index.html"))) {
    throw new Error(`Missing compiled dist/web at ${DIST_WEB}`);
  }

  const authState = { authenticated: false, themeMode: "dark", presentationMode: "cinematic" };
  let navSeq = 0;
  const { server, baseUrl } = await startStaticServer(authState);

  async function gotoRoute(page, hash, opts = {}) {
    const mode = opts.mode ?? authState.presentationMode;
    const theme = opts.theme ?? authState.themeMode;
    const needReload =
      Boolean(opts.reload) ||
      mode !== authState.presentationMode ||
      theme !== authState.themeMode;
    authState.presentationMode = mode;
    authState.themeMode = theme;
    if (needReload) {
      navSeq += 1;
      await page.goto(`${baseUrl}/?view=${mode}&s=${navSeq}#${hash}`, { waitUntil: "networkidle" });
      await setModeAndTheme(page, mode, theme, authState.authenticated);
      await page.reload({ waitUntil: "networkidle" });
    } else {
      await page.goto(`${baseUrl}/?view=${mode}&s=${navSeq}#${hash}`, { waitUntil: "networkidle" });
    }
    await dismissOverlays(page);
  }

  const chromeCandidates = [
    chromePath,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter((p) => p && fs.existsSync(p));
  const launchOpts = {
    headless: true,
    ...(chromeCandidates[0] ? { executablePath: chromeCandidates[0] } : { channel: "chrome" }),
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--enable-unsafe-swiftshader",
    ],
  };
  const browser = await chromium.launch(launchOpts);

  const report = {
    startedAt: new Date().toISOString(),
    outDir,
    checks: {},
    externalFontRequests: [],
    consoleErrors: [],
    pageErrors: [],
    screenshots: [],
    passed: false,
  };

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 955 },
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    page.on("pageerror", (err) => report.pageErrors.push(String(err)));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        report.consoleErrors.push(msg.text());
      }
    });
    page.on("request", (req) => {
      const u = req.url();
      if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(u)) {
        report.externalFontRequests.push(u);
      }
    });

    await gotoRoute(page, "home", { mode: "cinematic", theme: "dark", reload: true });
    await page.waitForTimeout(800);

    const reg02Home = await page.evaluate(() => ({
      hasCanonicalAuthLayout: Boolean(document.querySelector('.auth-layout[data-auth-mode="cinematic"]')),
      hasDuplicateSpatialModal: Boolean(document.querySelector(".spatial-auth-modal-overlay")),
      authFormsCount: document.querySelectorAll("form.auth-liquid-form").length,
    }));

    await gotoRoute(page, "login", { mode: "cinematic", theme: "dark" });
    await page.waitForTimeout(800);

    const earthAuth1 = await readEarthTelemetry(page);
    await page.waitForTimeout(900);
    const earthAuth2 = await readEarthTelemetry(page);
    const earthDelta =
      Number.isFinite(earthAuth1.rotY) && Number.isFinite(earthAuth2.rotY)
        ? Math.abs(earthAuth2.rotY - earthAuth1.rotY)
        : 0;

    report.checks["REG-02"] = {
      pass: reg02Home.hasCanonicalAuthLayout && !reg02Home.hasDuplicateSpatialModal && reg02Home.authFormsCount === 1,
      ...reg02Home,
    };
    report.checks["REG-03"] = {
      pass:
        earthAuth1.canvasCount === 1 &&
        earthAuth1.variant === "auth" &&
        earthAuth1.autoRotate === "true" &&
        earthDelta > 0.01 &&
        earthAuth2.frameCount > earthAuth1.frameCount,
      earthAuth1,
      earthAuth2,
      earthDelta,
    };

    const authDarkMetrics = await page.evaluate(() => {
      const panel = document.querySelector('.auth-layout[data-auth-mode="cinematic"] main#main-content.auth-panel');
      const r = panel?.getBoundingClientRect();
      const cardMidY = r ? (r.top + r.bottom) / 2 : 0;
      const viewportMidY = window.innerHeight / 2;
      const guestCta = panel?.querySelector('[data-testid="auth-guest-cta"]');
      const themeBtn = document.querySelector('[data-testid="auth-theme-toggle"]');
      const cord = document.querySelector('.auth-panel-controls [data-testid="light-pull-cord"]');
      return {
        panelHeight: r ? Math.round(r.height) : 0,
        panelTop: r ? Math.round(r.top) : 0,
        panelBottom: r ? Math.round(r.bottom) : 0,
        centerOffsetPx: Math.round(Math.abs(cardMidY - viewportMidY)),
        viewportHeight: window.innerHeight,
        showcaseCardCount: document.querySelectorAll(".auth-showcase-card").length,
        glassChipCount: document.querySelectorAll(".auth-glass-chip").length,
        mottoCount: document.querySelectorAll(".auth-cinematic-motto").length,
        hasInlineGuestCta: Boolean(guestCta),
        themeIcon: themeBtn?.getAttribute("data-theme-icon") ?? "",
        hasAuthPullCord: Boolean(cord),
      };
    });
    const authDarkCordAudit = await auditPullCordAllStates(page);
    const authDark1A = await inspectAuth1AOpticalGlass(page);

    const shot1 = path.join(outDir, "01_auth_3d_dark_login_1a.png");
    await page.screenshot({ path: shot1 });
    report.screenshots.push(path.basename(shot1));

    const earthLoginState = await readEarthTelemetry(page);
    await page.getByRole("tab").nth(1).click();
    await page.locator('[data-testid="auth-signup-legal-checkbox"]').waitFor({ state: "visible", timeout: 4000 });
    await page.waitForTimeout(750);
    const earthSignupState = await readEarthTelemetry(page);
    const shot2 = path.join(outDir, "02_auth_3d_dark_signup_1a.png");
    await page.screenshot({ path: shot2 });
    report.screenshots.push(path.basename(shot2));

    await page.getByRole("tab").nth(0).click();
    await page.waitForTimeout(550);
    const earthBackToLogin = await readEarthTelemetry(page);
    const emailInput = page.locator('form.auth-liquid-form input[type="email"]');
    await emailInput.focus();
    await page.waitForTimeout(300);
    const earthFocusedState = await readEarthTelemetry(page);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    });
    await page.waitForTimeout(300);
    const earthBlurredState = await readEarthTelemetry(page);

    const tiltShiftRad =
      Number.isFinite(earthLoginState.tiltX) && Number.isFinite(earthSignupState.tiltX)
        ? Math.round(Math.abs(earthSignupState.tiltX - earthLoginState.tiltX) * 10000) / 10000
        : 0;
    report.checks["REG-21"] = {
      pass:
        earthLoginState.canvasCount === 1 &&
        earthSignupState.canvasCount === 1 &&
        earthFocusedState.canvasCount === 1 &&
        earthLoginState.instanceId === earthSignupState.instanceId &&
        earthSignupState.instanceId === earthFocusedState.instanceId &&
        earthLoginState.authMode === "login" &&
        earthSignupState.authMode === "signup" &&
        earthBackToLogin.authMode === "login" &&
        tiltShiftRad > 0.08 &&
        earthFocusedState.inputFocused === "true" &&
        earthBlurredState.inputFocused === "false",
      tiltShiftRad,
      earthLoginState,
      earthSignupState,
      earthBackToLogin,
      earthFocusedState,
      earthBlurredState,
    };

    const auth3dOverflows = {};
    for (const vp of [
      { name: "1440x955", width: 1440, height: 955 },
      { name: "1366x768", width: 1366, height: 768 },
      { name: "1280x800", width: 1280, height: 800 },
      { name: "320x640", width: 320, height: 640 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(160);
      auth3dOverflows[vp.name] = await inspectOverflow(page);
    }
    const mobileAuthDarkMetrics = await inspectMobileAuth320(page);
    const mobileAuthDarkBuf = await page.screenshot();
    await page.setViewportSize({ width: 1440, height: 955 });
    await page.waitForTimeout(250);

    const earthBeforeLogin = await readEarthTelemetry(page);
    await page.fill('form.auth-liquid-form input[type="email"]', "qa.reg@polyglot.local");
    await page.fill('form.auth-liquid-form input[type="password"]', "DemoPass123!");
    await page.click('form.auth-liquid-form button[type="submit"]');
    await page.locator('[data-testid="spatial-course-toggle-pill"]').waitFor({ state: "visible", timeout: 10000 });
    await dismissOverlays(page);
    await page.waitForTimeout(1100);

    const earthAfterLogin = await readEarthTelemetry(page);
    const spatialUniverseBg = await page.evaluate(() => {
      const el = document.querySelector(".spatial-world-universe");
      const cs = el ? getComputedStyle(el) : null;
      return {
        bgColor: cs?.backgroundColor ?? "",
        bgImage: cs?.backgroundImage ?? "",
      };
    });

    const pillAndDockMetrics = await page.evaluate(() => {
      const pill = document.querySelector('[data-testid="spatial-course-toggle-pill"]');
      const dock = document.querySelector('[data-testid="spatial-control-pill"]');
      const row = document.querySelector('[data-testid="spatial-bottom-inline-row"]');
      const topbar = document.querySelector('[data-testid="unified-topbar"]');
      const pr = pill?.getBoundingClientRect();
      const dr = dock?.getBoundingClientRect();
      const rr = row?.getBoundingClientRect();
      const tr = topbar?.getBoundingClientRect();
      const pillCenterY = pr ? (pr.top + pr.bottom) / 2 : 0;
      const dockCenterY = dr ? (dr.top + dr.bottom) / 2 : 0;
      const rowLeft = rr ? rr.left : dr && pr ? Math.min(dr.left, pr.left) : 0;
      const rowRight = rr ? rr.right : dr && pr ? Math.max(dr.right, pr.right) : 0;
      const rowMidX = (rowLeft + rowRight) / 2;
      return {
        hasPill: Boolean(pill),
        hasDock: Boolean(dock),
        pillTop: pr ? Math.round(pr.top) : 0,
        pillBottom: pr ? Math.round(pr.bottom) : 0,
        pillLeft: pr ? Math.round(pr.left) : 0,
        dockRight: dr ? Math.round(dr.right) : 0,
        dockTop: dr ? Math.round(dr.top) : 0,
        topbarBottom: tr ? Math.round(tr.bottom) : 0,
        rowCenterOffsetPx: Math.round(Math.abs(rowMidX - window.innerWidth / 2) * 10) / 10,
        sameRowDeltaYPx: Math.round(Math.abs(pillCenterY - dockCenterY) * 10) / 10,
        inlineGapPx: pr && dr ? Math.round((pr.left - dr.right) * 10) / 10 : -999,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      };
    });

    await page.selectOption('[data-testid="learning-language-select"]', "zh");
    await page.waitForTimeout(900);
    const earthAfterZh = await readEarthTelemetry(page);
    await page.selectOption('[data-testid="learning-language-select"]', "en");
    await page.waitForTimeout(700);
    const earthBeforeDrag = await readEarthTelemetry(page);
    await page.mouse.move(720, 460);
    await page.mouse.down();
    await page.mouse.move(880, 440, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(450);
    const earthAfterDrag = await readEarthTelemetry(page);
    const dragRotDelta =
      Number.isFinite(earthBeforeDrag.rotY) && Number.isFinite(earthAfterDrag.rotY)
        ? Math.abs(earthAfterDrag.rotY - earthBeforeDrag.rotY)
        : 0;

    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(220);
    const home3dMobileOverflow = await inspectOverflow(page);
    const mobileHome320Metrics = await page.evaluate(() => {
      const pill = document.querySelector('[data-testid="spatial-course-toggle-pill"]');
      const title = pill?.querySelector(".pill-title");
      const motion = document.querySelector(".spatial-motion-btn");
      const assistant = document.querySelector(".assistant-bubble");
      const dock = document.querySelector(".celestial-moon-widget");
      const toBox = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          left: Math.round(r.left * 10) / 10,
          top: Math.round(r.top * 10) / 10,
          right: Math.round(r.right * 10) / 10,
          bottom: Math.round(r.bottom * 10) / 10,
          width: Math.round(r.width * 10) / 10,
          height: Math.round(r.height * 10) / 10,
        };
      };
      return {
        pillRect: toBox(pill),
        motionRect: toBox(motion),
        assistantRect: toBox(assistant),
        dockRect: toBox(dock),
        pillScrollOverflowPx: pill ? Math.max(0, pill.scrollWidth - pill.clientWidth) : 999,
        titleScrollOverflowPx: title ? Math.max(0, title.scrollWidth - title.clientWidth) : 999,
      };
    });
    const mobileHome3dBuf = await page.screenshot();
    await page.setViewportSize({ width: 1440, height: 955 });
    await page.waitForTimeout(250);

    await page.locator(".celestial-moon-button").click();
    await page.waitForTimeout(250);
    await page.locator(".moon-logout-btn").click();
    await page.locator('form.auth-liquid-form button[type="submit"]').waitFor({ state: "visible", timeout: 10000 });
    await page.waitForTimeout(1100);
    const earthAfterLogout = await readEarthTelemetry(page);

    report.checks["REG-15"] = {
      pass:
        Boolean(earthBeforeLogin.instanceId) &&
        earthBeforeLogin.canvasCount === 1 &&
        earthAfterLogin.canvasCount === 1 &&
        earthAfterLogout.canvasCount === 1 &&
        earthBeforeLogin.instanceId === earthAfterLogin.instanceId &&
        earthAfterLogin.instanceId === earthAfterLogout.instanceId &&
        earthAfterLogin.camZ < earthBeforeLogin.camZ - 1.5 &&
        earthAfterLogout.camZ > earthAfterLogin.camZ + 1.5 &&
        earthAfterLogin.variant === "spatial-home" &&
        earthAfterLogout.variant === "auth" &&
        (spatialUniverseBg.bgColor === "rgba(0, 0, 0, 0)" || spatialUniverseBg.bgColor === "transparent") &&
        spatialUniverseBg.bgImage === "none",
      spatialUniverseBg,
      earthBeforeLogin,
      earthAfterLogin,
      earthAfterLogout,
    };

    report.checks["REG-17"] = {
      pass:
        earthAfterLogin.beaconCount === 3 &&
        earthAfterLogin.flagMeshCount === 0 &&
        earthAfterLogin.autoRotate === "true" &&
        earthAfterZh.focusCountry === "zh" &&
        earthAfterZh.autoRotate === "true" &&
        earthBeforeLogin.autoRotate === "true" &&
        earthAfterLogout.autoRotate === "true" &&
        dragRotDelta > 0.05 &&
        earthAfterDrag.autoRotate === "true",
      earthAfterLogin,
      earthAfterZh,
      earthBeforeDrag,
      earthAfterDrag,
      dragRotDelta,
    };

    report.checks["REG-18"] = {
      pass:
        pillAndDockMetrics.hasPill &&
        pillAndDockMetrics.hasDock &&
        pillAndDockMetrics.inlineGapPx >= 6 &&
        pillAndDockMetrics.sameRowDeltaYPx <= 4 &&
        pillAndDockMetrics.pillTop > pillAndDockMetrics.viewportHeight * 0.7 &&
        pillAndDockMetrics.rowCenterOffsetPx <= 2 &&
        home3dMobileOverflow.overflowPx === 0,
      ...pillAndDockMetrics,
      home3dMobileOverflow,
    };

    await gotoRoute(page, "login", { mode: "cinematic", theme: "light", reload: true });
    await page.waitForTimeout(700);
    const authLightMetrics = await page.evaluate(() => {
      const panel = document.querySelector('.auth-layout[data-auth-mode="cinematic"] main#main-content.auth-panel');
      const r = panel?.getBoundingClientRect();
      const themeBtn = document.querySelector('[data-testid="auth-theme-toggle"]');
      const cord = document.querySelector('.auth-panel-controls [data-testid="light-pull-cord"]');
      return {
        panelHeight: r ? Math.round(r.height) : 0,
        centerOffsetPx: r ? Math.round(Math.abs((r.top + r.bottom) / 2 - window.innerHeight / 2)) : 999,
        showcaseCardCount: document.querySelectorAll(".auth-showcase-card").length,
        hasInlineGuestCta: Boolean(panel?.querySelector('[data-testid="auth-guest-cta"]')),
        themeIcon: themeBtn?.getAttribute("data-theme-icon") ?? "",
        hasAuthPullCord: Boolean(cord),
      };
    });
    const authLightCordAudit = await auditPullCordAllStates(page);
    const authLight1A = await inspectAuth1AOpticalGlass(page);
    const shot3 = path.join(outDir, "03_auth_3d_light_login_1a.png");
    await page.screenshot({ path: shot3 });
    report.screenshots.push(path.basename(shot3));

    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(200);
    const mobileAuthLightOverflow = await inspectOverflow(page);
    const mobileAuthLightMetrics = await inspectMobileAuth320(page);
    const mobileAuthLightBuf = await page.screenshot();
    await page.setViewportSize({ width: 1440, height: 955 });
    await page.waitForTimeout(200);

    const shot4 = path.join(outDir, "04_mobile_320_auth_3d_clean.png");
    await composeCollage(
      page,
      [
        { label: "3D Auth Dark 1A (320x640)", buffer: mobileAuthDarkBuf },
        { label: "3D Auth Light 1A (320x640)", buffer: mobileAuthLightBuf },
      ],
      2,
      shot4,
    );
    report.screenshots.push(path.basename(shot4));

    const auth3dZeroOverflow =
      Object.values(auth3dOverflows).every((o) => o.overflowPx === 0) &&
      mobileAuthLightOverflow.overflowPx === 0;
    report.checks["REG-04"] = {
      pass:
        authDarkMetrics.panelHeight > 200 &&
        authDarkMetrics.panelHeight < authDarkMetrics.viewportHeight - 100 &&
        authDarkMetrics.glassChipCount === 0 &&
        authDarkMetrics.mottoCount === 0 &&
        authDarkMetrics.centerOffsetPx <= 48 &&
        auth3dZeroOverflow,
      authDarkMetrics,
      auth3dOverflows,
      mobileAuthLightOverflow,
    };

    const isOptical1A = (m, expectedDark) => {
      const inkLum = relLuminance(parseRgba(m.h1Color));
      const submitBgLum = relLuminance(parseRgba(m.submitBg));
      const submitFgLum = relLuminance(parseRgba(m.submitColor));
      const submitContrast =
        (Math.max(submitBgLum, submitFgLum) + 0.05) / (Math.min(submitBgLum, submitFgLum) + 0.05);
      return (
        m.hasPanel &&
        m.backgroundBlendMode === "luminosity" &&
        m.backdropFilter.includes("blur(") &&
        m.beforeContent !== "none" &&
        (m.beforeMaskComposite.includes("exclude") || m.beforeWebkitMaskComposite.includes("xor")) &&
        m.h1Count === 1 &&
        m.h1FontStyle === "italic" &&
        m.redundantAuthHeaderCount === 0 &&
        m.hasSubmitBadge &&
        (expectedDark ? inkLum > 0.75 : inkLum < 0.08) &&
        submitContrast >= 7
      );
    };

    await gotoRoute(page, "login", { mode: "basic", theme: "dark", reload: true });
    await page.waitForTimeout(350);
    const shot6 = path.join(outDir, "06_auth_2d_book_unchanged.png");
    await page.screenshot({ path: shot6 });
    report.screenshots.push(path.basename(shot6));
    const basicDesktop = await page.evaluate(() => {
      const spread = document.querySelector(".auth-book-spread");
      const formPanel = document.querySelector("main#main-content.auth-panel");
      const story = document.querySelector(".auth-story");
      const spot = document.querySelector(".auth-lamp-spotlight");
      const fRect = formPanel?.getBoundingClientRect();
      const sRect = story?.getBoundingClientRect();
      const spotTop = spot ? getComputedStyle(spot).top : "";
      const anonKeys = [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) =>
        /u_qa_reg|userId/i.test(k),
      );
      return {
        formSide: spread?.getAttribute("data-book-form-side"),
        loginOnRight: Boolean(fRect && sRect && fRect.left > sRect.left),
        spotTop,
        anonKeysCount: anonKeys.length,
      };
    });
    await page.getByRole("tab").nth(1).click();
    await page.locator('[data-testid="auth-signup-legal-checkbox"]').waitFor({ state: "visible", timeout: 4000 });
    await page.waitForTimeout(350);
    const basicSignup = await page.evaluate(() => {
      const formPanel = document.querySelector("main#main-content.auth-panel");
      const story = document.querySelector(".auth-story");
      const fRect = formPanel?.getBoundingClientRect();
      const sRect = story?.getBoundingClientRect();
      const dob = document.querySelector('input[type="date"]');
      const dobWeight = dob ? Number(getComputedStyle(dob).fontWeight) : 0;
      const tosCheckbox = document.querySelector('[data-testid="auth-signup-legal-checkbox"]');
      return {
        signupOnLeft: Boolean(fRect && sRect && fRect.left < sRect.left),
        dobWeight,
        hasNativeTosCheckbox: Boolean(tosCheckbox),
        acceptedPillCount: document.querySelectorAll(".auth-legal-accepted-pill").length,
      };
    });
    await page.setViewportSize({ width: 288, height: 797 });
    await gotoRoute(page, "login", { mode: "basic", theme: "dark", reload: true });
    await page.waitForTimeout(300);
    const mobileGuestCheck = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('[data-testid="auth-mobile-guest-link"], [data-testid="auth-guest-cta"]')).filter((el) => {
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return st.display !== "none" && st.visibility !== "hidden" && Number(st.opacity) > 0.05 && r.width > 0 && r.height > 0;
      });
      return { visibleGuestLinks: links.length };
    });
    report.checks["REG-05"] = {
      pass:
        basicDesktop.loginOnRight &&
        basicSignup.signupOnLeft &&
        basicDesktop.spotTop === "0px" &&
        basicDesktop.anonKeysCount === 0 &&
        basicSignup.dobWeight <= 400 &&
        basicSignup.hasNativeTosCheckbox &&
        basicSignup.acceptedPillCount === 0 &&
        mobileGuestCheck.visibleGuestLinks === 1,
      basicDesktop,
      basicSignup,
      mobileGuestCheck,
    };

    report.checks["REG-20"] = {
      pass:
        isOptical1A(authDark1A, true) &&
        isOptical1A(authLight1A, false) &&
        report.externalFontRequests.length === 0 &&
        report.checks["REG-05"].pass,
      externalFontRequests: report.externalFontRequests,
      authDark1A,
      authLight1A,
    };

    authState.authenticated = true;
    await page.setViewportSize({ width: 1440, height: 955 });

    await gotoRoute(page, "signup", { mode: "cinematic", theme: "dark", reload: true });
    await page.waitForTimeout(450);
    const redirectSignupHash = await page.evaluate(() => ({
      hash: location.hash,
      hasNotFound: Boolean(document.querySelector('[data-testid="route-not-found-card"]')),
    }));
    await gotoRoute(page, "login", { mode: "cinematic", theme: "dark" });
    await page.waitForTimeout(350);
    const redirectLoginHash = await page.evaluate(() => ({
      hash: location.hash,
      hasNotFound: Boolean(document.querySelector('[data-testid="route-not-found-card"]')),
    }));
    await gotoRoute(page, "unknown-xyz-404", { mode: "cinematic", theme: "dark" });
    await page.waitForTimeout(450);
    const notFoundMetrics = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="route-not-found-card"]');
      const homeBtn = document.querySelector('[data-testid="not-found-home-btn"]');
      const coursesBtn = document.querySelector('[data-testid="not-found-courses-btn"]');
      const cr = card?.getBoundingClientRect();
      return {
        hasCard: Boolean(card),
        hasHomeBtn: Boolean(homeBtn),
        hasCoursesBtn: Boolean(coursesBtn),
        centerOffsetX: cr ? Math.round(Math.abs((cr.left + cr.right) / 2 - window.innerWidth / 2)) : 999,
      };
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(200);
    const notFoundMobileOverflow = await inspectOverflow(page);
    await page.setViewportSize({ width: 1440, height: 955 });

    report.checks["REG-14"] = {
      pass:
        redirectSignupHash.hash === "#home" &&
        !redirectSignupHash.hasNotFound &&
        redirectLoginHash.hash === "#home" &&
        !redirectLoginHash.hasNotFound &&
        notFoundMetrics.hasCard &&
        notFoundMetrics.hasHomeBtn &&
        notFoundMetrics.hasCoursesBtn &&
        notFoundMetrics.centerOffsetX <= 24 &&
        notFoundMobileOverflow.overflowPx === 0,
      redirectSignupHash,
      redirectLoginHash,
      notFoundMetrics,
      notFoundMobileOverflow,
    };

    const pullCordMatrix = [];
    let unifiedHeaderAudit = null;
    for (const [mode, theme] of [
      ["basic", "light"],
      ["basic", "dark"],
      ["cinematic", "light"],
      ["cinematic", "dark"],
    ]) {
      await gotoRoute(page, "rankings", { mode, theme, reload: true });
      await page.waitForTimeout(350);
      const cordAudit = await auditPullCordAllStates(page);
      pullCordMatrix.push({ mode, theme, ...cordAudit });
      if (mode === "cinematic" && theme === "dark") {
        unifiedHeaderAudit = await page.evaluate(() => ({
          singleToggleCount: document.querySelectorAll('[data-testid="unified-theme-toggle"]').length,
          segmentedPickerInTopbar: document.querySelectorAll(".unified-topbar .theme-picker-segmented").length,
          themeIcon: document.querySelector('[data-testid="unified-theme-toggle"]')?.getAttribute("data-theme-icon") ?? "",
        }));
      }
    }
    report.checks["REG-01"] = {
      pass:
        pullCordMatrix.every((x) => x.statesOk) &&
        authDarkCordAudit.statesOk &&
        authLightCordAudit.statesOk,
      matrix: pullCordMatrix,
      authDarkCordOk: authDarkCordAudit.statesOk,
      authLightCordOk: authLightCordAudit.statesOk,
    };

    await gotoRoute(page, "library", { mode: "cinematic", theme: "light", reload: true });
    await page.waitForTimeout(500);
    const lib3dLightHero = await page.evaluate(() => {
      const hero = document.querySelector(".vault-hero-header");
      const cs = hero ? getComputedStyle(hero) : null;
      return {
        hasHero: Boolean(hero),
        bg: cs?.backgroundColor ?? "",
        borderTopWidth: cs?.borderTopWidth ?? "",
        boxShadow: cs?.boxShadow ?? "",
        backdropFilter: cs?.backdropFilter ?? "",
        paddingTop: cs ? parseFloat(cs.paddingTop) : 0,
        paddingBottom: cs ? parseFloat(cs.paddingBottom) : 0,
      };
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(200);
    const lib3dLightMobileOverflow = await inspectOverflow(page);
    const lib3dLightHeroControl = await page.evaluate(() => {
      const unlockBtn = document.querySelector('[data-testid="library-unlock-all-btn"]');
      const tabBtn =
        document.querySelector('[data-testid="library-tab-my-docs"]') ??
        document.querySelector(".library-subtab-btn");
      const toolbar = document.querySelector('[data-testid="vault-focus-toolbar"]');
      const cs = tabBtn ? getComputedStyle(tabBtn) : null;
      const tcs = toolbar ? getComputedStyle(toolbar) : null;
      return {
        unlockBtnRemoved: !unlockBtn,
        hasSubtab: Boolean(tabBtn),
        tabBg: cs?.backgroundColor ?? "",
        tabColor: cs?.color ?? "",
        toolbarBg: tcs?.backgroundColor ?? "",
        toolbarColor: tcs?.color ?? "",
      };
    });
    const mobileLib3dLightBuf = await page.screenshot();
    await page.setViewportSize({ width: 1440, height: 955 });

    const shot5 = path.join(outDir, "05_mobile_320_home_and_library_clean.png");
    await composeCollage(
      page,
      [
        { label: "3D #home Pill & Corner Controls (320x640)", buffer: mobileHome3dBuf },
        { label: "3D Light #library Surface (320x640)", buffer: mobileLib3dLightBuf },
      ],
      2,
      shot5,
    );
    report.screenshots.push(path.basename(shot5));

    const libToolbarBg = parseRgba(lib3dLightHeroControl.toolbarBg);
    const libToolbarFg = parseRgba(lib3dLightHeroControl.toolbarColor);
    const libToolbarContrast =
      (Math.max(relLuminance(libToolbarBg), relLuminance(libToolbarFg)) + 0.05) /
      (Math.min(relLuminance(libToolbarBg), relLuminance(libToolbarFg)) + 0.05);

    const authDarkGuestClear =
      Boolean(mobileAuthDarkMetrics.guestRect) &&
      mobileAuthDarkMetrics.guestRect.bottom <= 640 &&
      !rectsIntersect(mobileAuthDarkMetrics.guestRect, mobileAuthDarkMetrics.assistantRect) &&
      !rectsIntersect(mobileAuthDarkMetrics.panelRect, mobileAuthDarkMetrics.assistantRect);
    const authLightGuestClear =
      Boolean(mobileAuthLightMetrics.guestRect) &&
      mobileAuthLightMetrics.guestRect.bottom <= 640 &&
      !rectsIntersect(mobileAuthLightMetrics.guestRect, mobileAuthLightMetrics.assistantRect) &&
      !rectsIntersect(mobileAuthLightMetrics.panelRect, mobileAuthLightMetrics.assistantRect);

    const pillVsMotionGap = rectSeparationPx(mobileHome320Metrics.pillRect, mobileHome320Metrics.motionRect);
    const pillVsAssistantGap = rectSeparationPx(mobileHome320Metrics.pillRect, mobileHome320Metrics.assistantRect);
    const pillVsDockGap = rectSeparationPx(mobileHome320Metrics.pillRect, mobileHome320Metrics.dockRect);
    const motionVsDockGap = rectSeparationPx(mobileHome320Metrics.motionRect, mobileHome320Metrics.dockRect);
    const assistantVsDockGap = rectSeparationPx(mobileHome320Metrics.assistantRect, mobileHome320Metrics.dockRect);

    report.checks["REG-22"] = {
      pass:
        authDarkGuestClear &&
        authLightGuestClear &&
        !rectsIntersect(mobileHome320Metrics.pillRect, mobileHome320Metrics.motionRect) &&
        !rectsIntersect(mobileHome320Metrics.pillRect, mobileHome320Metrics.assistantRect) &&
        !rectsIntersect(mobileHome320Metrics.pillRect, mobileHome320Metrics.dockRect) &&
        pillVsMotionGap >= 6 &&
        pillVsAssistantGap >= 6 &&
        pillVsDockGap >= 6 &&
        motionVsDockGap >= 6 &&
        assistantVsDockGap >= 6 &&
        mobileHome320Metrics.pillScrollOverflowPx <= 1 &&
        mobileHome320Metrics.titleScrollOverflowPx <= 1 &&
        lib3dLightHeroControl.unlockBtnRemoved &&
        lib3dLightHeroControl.hasSubtab &&
        libToolbarBg.a >= 0.72 &&
        libToolbarContrast >= 7,
      authDarkGuestClear,
      authLightGuestClear,
      mobileAuthDarkMetrics,
      mobileAuthLightMetrics,
      mobileHome320Metrics,
      homeGapsPx: {
        pillVsMotionGap,
        pillVsAssistantGap,
        pillVsDockGap,
        motionVsDockGap,
        assistantVsDockGap,
      },
      lib3dLightHeroControl,
      libToolbarBg,
      libToolbarContrast: Math.round(libToolbarContrast * 100) / 100,
    };

    await gotoRoute(page, "library", { mode: "cinematic", theme: "dark", reload: true });
    await page.waitForTimeout(450);
    const lib3dDarkHero = await page.evaluate(() => {
      const hero = document.querySelector(".vault-hero-header");
      const cs = hero ? getComputedStyle(hero) : null;
      return {
        hasHero: Boolean(hero),
        bg: cs?.backgroundColor ?? "",
        borderTopWidth: cs?.borderTopWidth ?? "",
        boxShadow: cs?.boxShadow ?? "",
        backdropFilter: cs?.backdropFilter ?? "",
        paddingTop: cs ? parseFloat(cs.paddingTop) : 0,
      };
    });

    const isBorderlessHero = (h) =>
      h.hasHero &&
      (h.bg === "rgba(0, 0, 0, 0)" || h.bg === "transparent") &&
      h.borderTopWidth === "0px" &&
      h.boxShadow === "none" &&
      (h.backdropFilter === "none" || h.backdropFilter === "") &&
      h.paddingTop >= 6;

    report.checks["REG-19"] = {
      pass:
        isBorderlessHero(lib3dLightHero) &&
        isBorderlessHero(lib3dDarkHero) &&
        lib3dLightMobileOverflow.overflowPx === 0,
      lib3dLightHero,
      lib3dDarkHero,
      lib3dLightMobileOverflow,
    };

    await gotoRoute(page, "rankings", { mode: "basic", theme: "dark", reload: true });
    await page.waitForTimeout(400);
    const rankingsCheck = await page.evaluate(() => {
      const toolbar = document.querySelector(".ranking-focus-toolbar");
      const table = document.querySelector(".ranking-table");
      const rows = Array.from(document.querySelectorAll(".ranking-table tbody tr"));
      const dock = document.querySelector('[data-testid="basic-floating-dock"], [data-testid="spatial-control-pill"]');
      const rank3 = rows[2]?.getBoundingClientRect();
      const dockRect = dock?.getBoundingClientRect();
      const row0Rect = rows[0]?.getBoundingClientRect();
      const medals = [0, 1, 2].map((i) => {
        const badge = rows[i]?.querySelector(".medal-badge");
        const svg = badge?.querySelector("svg.medal-svg-icon");
        const cs = badge ? getComputedStyle(badge) : null;
        return {
          rank: i + 1,
          hasBadge: Boolean(badge),
          hasSvg: Boolean(svg),
          text: badge?.textContent?.trim() || "",
          bg: cs?.backgroundImage || cs?.backgroundColor || "",
        };
      });
      return {
        hasSlimToolbar: Boolean(toolbar),
        toolbarHeight: toolbar ? Math.round(toolbar.getBoundingClientRect().height) : 0,
        tableTop: table ? Math.round(table.getBoundingClientRect().top) : 9999,
        firstRowTop: row0Rect ? Math.round(row0Rect.top) : 9999,
        aboveFold: Boolean(row0Rect && row0Rect.bottom < window.innerHeight),
        rank3ClearOfDock: Boolean(!dockRect || !rank3 || rank3.bottom < dockRect.top - 4),
        medals,
      };
    });
    const rankingsFormIssues = await inspectFormIssues(page);
    report.checks["REG-08"] = {
      pass:
        rankingsCheck.hasSlimToolbar &&
        rankingsCheck.aboveFold &&
        rankingsCheck.rank3ClearOfDock &&
        rankingsCheck.medals.every((m) => m.hasBadge && m.hasSvg) &&
        rankingsFormIssues.length === 0,
      ...rankingsCheck,
      formIssues: rankingsFormIssues,
    };

    await gotoRoute(page, "practice", { mode: "basic", theme: "dark" });
    await page.waitForTimeout(400);
    const practiceCheck = await page.evaluate(() => {
      const left = document.querySelector(".practice-queue-card");
      const right = document.querySelector(".room-card");
      const pill = document.querySelector(".practice-anti-churn-pill");
      const lr = left?.getBoundingClientRect();
      const rr = right?.getBoundingClientRect();
      return {
        leftHeight: lr ? Math.round(lr.height * 10) / 10 : 0,
        rightHeight: rr ? Math.round(rr.height * 10) / 10 : 0,
        heightDeltaPx: lr && rr ? Math.round(Math.abs(lr.height - rr.height) * 10) / 10 : 999,
        hasNeutralPill: Boolean(pill),
        tourVisible: Boolean(document.querySelector('[data-testid="guided-tour-popover"], .guided-tour-popover')),
      };
    });
    const practiceFormIssues = await inspectFormIssues(page);
    report.checks["REG-09"] = {
      pass:
        practiceCheck.heightDeltaPx <= 1 &&
        practiceCheck.hasNeutralPill &&
        !practiceCheck.tourVisible &&
        practiceFormIssues.length === 0,
      ...practiceCheck,
      formIssues: practiceFormIssues,
    };

    await gotoRoute(page, "library", { mode: "basic", theme: "dark" });
    await page.waitForTimeout(450);
    const libraryCheck = await page.evaluate(() => {
      const hasCoursesBtn = Boolean(document.querySelector(".vault-ribbon-courses-btn"));
      const cards = Array.from(document.querySelectorAll(".vault-resource-card"));
      const rowsByTop = new Map();
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        const rowKey = Math.round(r.top / 20) * 20;
        const arr = rowsByTop.get(rowKey) || [];
        arr.push(r.height);
        rowsByTop.set(rowKey, arr);
      }
      let maxRowDelta = 0;
      for (const heights of rowsByTop.values()) {
        if (heights.length > 1) {
          maxRowDelta = Math.max(maxRowDelta, Math.max(...heights) - Math.min(...heights));
        }
      }
      const studyBtns = Array.from(document.querySelectorAll(".study-topic-btn, .save-resource-btn"));
      const minBtnHeight = studyBtns.length
        ? Math.min(...studyBtns.map((b) => Math.round(b.getBoundingClientRect().height)))
        : 0;
      const minPadY = studyBtns.length
        ? Math.min(...studyBtns.map((b) => parseFloat(getComputedStyle(b).paddingTop)))
        : 0;
      const minPadX = studyBtns.length
        ? Math.min(...studyBtns.map((b) => parseFloat(getComputedStyle(b).paddingLeft)))
        : 0;
      return {
        hasCoursesBtn,
        cardCount: cards.length,
        maxRowDeltaPx: Math.round(maxRowDelta * 10) / 10,
        minBtnHeight,
        minPadY,
        minPadX,
      };
    });
    const libraryFormIssues = await inspectFormIssues(page);
    report.checks["REG-10"] = {
      pass:
        !libraryCheck.hasCoursesBtn &&
        libraryCheck.cardCount >= 3 &&
        libraryCheck.maxRowDeltaPx <= 2 &&
        libraryCheck.minBtnHeight >= 36 &&
        libraryCheck.minPadY >= 8 &&
        libraryCheck.minPadX >= 14 &&
        libraryFormIssues.length === 0,
      ...libraryCheck,
      formIssues: libraryFormIssues,
    };

    await gotoRoute(page, "settings", { mode: "basic", theme: "dark" });
    await page.waitForTimeout(400);
    const settingsCheck = await page.evaluate(() => {
      const shell = document.querySelector('[data-testid="settings-page-shell"]');
      const unified = document.querySelector('[data-testid="settings-account-safety-card"]');
      const danger = document.querySelector(".settings-danger-zone-embedded");
      const sr = shell?.getBoundingClientRect();
      const leftMargin = sr ? sr.left : 0;
      const rightMargin = sr ? window.innerWidth - sr.right : 0;
      const centerDelta = Math.round(Math.abs(leftMargin - rightMargin) * 10) / 10;
      const divider = danger ? getComputedStyle(danger).borderTopWidth : "";
      const hasSettings3WayTheme = Boolean(document.querySelector('#main-content .theme-picker-segmented'));
      return {
        hasUnifiedCard: Boolean(unified),
        hasHairlineDivider: divider === "1px",
        centerDeltaPx: centerDelta,
        hasSettings3WayTheme,
        tourVisible: Boolean(document.querySelector('[data-testid="guided-tour-popover"], .guided-tour-popover')),
      };
    });
    const settingsFormIssues = await inspectFormIssues(page);
    report.checks["REG-11"] = {
      pass:
        settingsCheck.hasUnifiedCard &&
        settingsCheck.hasHairlineDivider &&
        settingsCheck.centerDeltaPx <= 16 &&
        settingsCheck.hasSettings3WayTheme &&
        !settingsCheck.tourVisible &&
        settingsFormIssues.length === 0,
      ...settingsCheck,
      formIssues: settingsFormIssues,
    };

    report.checks["REG-16"] = {
      pass:
        authDarkMetrics.centerOffsetPx <= 48 &&
        authDarkMetrics.showcaseCardCount === 0 &&
        authDarkMetrics.hasInlineGuestCta &&
        authDarkMetrics.themeIcon === "moon" &&
        authDarkMetrics.hasAuthPullCord &&
        authLightMetrics.centerOffsetPx <= 48 &&
        authLightMetrics.showcaseCardCount === 0 &&
        authLightMetrics.hasInlineGuestCta &&
        authLightMetrics.themeIcon === "sun" &&
        authLightMetrics.hasAuthPullCord &&
        Boolean(unifiedHeaderAudit) &&
        unifiedHeaderAudit.singleToggleCount === 1 &&
        unifiedHeaderAudit.segmentedPickerInTopbar === 0 &&
        unifiedHeaderAudit.themeIcon === "moon" &&
        settingsCheck.hasSettings3WayTheme,
      authDarkMetrics,
      authLightMetrics,
      unifiedHeaderAudit,
      settingsHas3WayTheme: settingsCheck.hasSettings3WayTheme,
    };

    await gotoRoute(page, "workshop", { mode: "basic", theme: "dark" });
    await page.waitForTimeout(400);
    const workshopTourVisible = await page.evaluate(() =>
      Boolean(document.querySelector('[data-testid="guided-tour-popover"], .guided-tour-popover')),
    );

    await gotoRoute(page, "pet", { mode: "basic", theme: "dark", reload: true });
    await page.waitForTimeout(450);
    const pet2d = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll(".pet-species-option img"));
      return imgs.map((i) => ({ src: i.getAttribute("src") || "", naturalWidth: i.naturalWidth }));
    });
    await gotoRoute(page, "pet", { mode: "cinematic", theme: "dark", reload: true });
    await page.waitForTimeout(550);
    const pet3d = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll(".pet-species-option img"));
      const input = document.querySelector(".pet-adopt-form-row input");
      const btn = document.querySelector(".pet-adopt-form-row > button");
      const ir = input?.getBoundingClientRect();
      const br = btn?.getBoundingClientRect();
      const empImg = imgs.find((i) => (i.getAttribute("src") || "").includes("dark_emperor_dragon"));
      let empTopLeftAlpha = -1;
      if (empImg && empImg.naturalWidth > 0) {
        const c = document.createElement("canvas");
        c.width = 4;
        c.height = 4;
        const ctx = c.getContext("2d");
        ctx.drawImage(empImg, 0, 0, 4, 4, 0, 0, 4, 4);
        empTopLeftAlpha = ctx.getImageData(0, 0, 1, 1).data[3];
      }
      return {
        imgs: imgs.map((i) => ({ src: i.getAttribute("src") || "", naturalWidth: i.naturalWidth })),
        empTopLeftAlpha,
        bottomDeltaPx: ir && br ? Math.round(Math.abs(ir.bottom - br.bottom) * 10) / 10 : 999,
      };
    });
    report.checks["REG-06"] = {
      pass:
        pet2d.length >= 4 &&
        pet2d.every((i) => i.src.includes("/pets/2d/") && i.naturalWidth > 0) &&
        pet3d.imgs.length >= 4 &&
        pet3d.imgs.every((i) => i.src.includes("/pets/3d/") && i.naturalWidth > 0) &&
        pet3d.empTopLeftAlpha === 0 &&
        pet3d.bottomDeltaPx <= 1.5,
      pet2d,
      pet3d,
    };

    await gotoRoute(page, "courses", { mode: "basic", theme: "dark", reload: true });
    const focusRoutes = [
      { route: "courses", selector: ".course-grid .course-card" },
      { route: "workshop", selector: ".workshop-grid .workshop-panel-card" },
      { route: "exams", selector: ".mock-catalog-grid .mock-exam-card" },
    ];
    const reg12Details = {};
    for (const item of focusRoutes) {
      await gotoRoute(page, item.route, { mode: "basic", theme: "dark" });
      await page.waitForTimeout(350);
      const metrics = await page.evaluate((sel) => {
        const primary = document.querySelector(sel);
        const toolbar = document.querySelector(".focus-toolbar-bar");
        const pr = primary?.getBoundingClientRect();
        return {
          hasToolbar: Boolean(toolbar),
          hasPrimary: Boolean(primary),
          primaryTop: pr ? Math.round(pr.top) : 9999,
          aboveFold: Boolean(pr && pr.top < window.innerHeight - 80),
        };
      }, item.selector);
      const formIssues = await inspectFormIssues(page);
      reg12Details[item.route] = { ...metrics, formIssues };
    }
    report.checks["REG-12"] = {
      pass:
        !workshopTourVisible &&
        Object.values(reg12Details).every(
          (d) => d.hasToolbar && d.hasPrimary && d.aboveFold && d.formIssues.length === 0,
        ),
      workshopTourVisible,
      routes: reg12Details,
    };

    const allTenRoutes = ["home", "courses", "srs", "pet", "practice", "workshop", "library", "exams", "rankings", "settings"];
    const dockClearanceResults = [];
    const popoverCheckResults = [];
    for (const [mode, theme] of [
      ["basic", "dark"],
      ["basic", "light"],
      ["cinematic", "dark"],
      ["cinematic", "light"],
    ]) {
      await gotoRoute(page, "courses", { mode, theme, reload: true });
      await page.waitForTimeout(320);
      const triggerSel = mode === "basic" ? ".basic-dock-more-btn" : ".celestial-moon-button";
      const itemSel = mode === "basic" ? ".basic-popover-grid > .basic-popover-item" : ".moon-menu-items > .moon-nav-item";
      await page.locator(triggerSel).first().click();
      await page.waitForTimeout(180);
      const popMetrics = await page.evaluate((sel) => {
        const items = Array.from(document.querySelectorAll(sel));
        const heights = items.map((el) => Math.round(el.getBoundingClientRect().height * 10) / 10);
        const delta = heights.length > 1 ? Math.max(...heights) - Math.min(...heights) : 0;
        return { count: items.length, maxRowHeightDeltaPx: Math.round(delta * 10) / 10 };
      }, itemSel);
      popoverCheckResults.push({ mode, theme, ...popMetrics });
      await page.keyboard.press("Escape");

      if (theme === "dark") {
        for (const r of allTenRoutes) {
          if (mode === "cinematic" && r === "home") continue;
          await gotoRoute(page, r, { mode, theme });
          await page.waitForTimeout(400);
          let prevHeight = -1;
          for (let attempt = 0; attempt < 5; attempt += 1) {
            const curHeight = await page.evaluate(() => {
              const maxY = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
              window.scrollTo({ top: maxY, behavior: "instant" });
              document.documentElement.scrollTop = maxY;
              document.body.scrollTop = maxY;
              return maxY;
            });
            await page.waitForTimeout(150);
            if (curHeight === prevHeight && attempt >= 1) break;
            prevHeight = curHeight;
          }
          const clear = await page.evaluate(() => {
            const maxY = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
            window.scrollTo({ top: maxY, behavior: "instant" });
            const footer = document.querySelector(".app-footer");
            const dock = document.querySelector('[data-testid="basic-floating-dock"], [data-testid="spatial-control-pill"]');
            const maxScrollY = Math.max(0, maxY - window.innerHeight);
            const scrollY = Math.round(window.scrollY);
            if (!footer || !dock) return { ok: true, gap: 999, scrollY, maxScrollY };
            const fr = footer.getBoundingClientRect();
            const dr = dock.getBoundingClientRect();
            const gap = Math.round(dr.top - fr.bottom);
            const overlap = !(fr.bottom <= dr.top + 1 || fr.top >= dr.bottom || fr.right <= dr.left || fr.left >= dr.right);
            return { ok: !overlap && gap >= 0, gap, scrollY, maxScrollY };
          });
          dockClearanceResults.push({ mode, route: r, ...clear });
        }
      }
    }
    report.checks["REG-07"] = {
      pass:
        popoverCheckResults.every((p) => p.count >= 3 && p.maxRowHeightDeltaPx <= 1) &&
        dockClearanceResults.every((c) => c.ok),
      popovers: popoverCheckResults,
      dockClearance: dockClearanceResults,
    };

    await gotoRoute(page, "home", { mode: "basic", theme: "dark", reload: true });
    const routeFormAudit = {};
    const mobileOverflows = {};
    for (const r of allTenRoutes) {
      await page.setViewportSize({ width: 1440, height: 955 });
      await gotoRoute(page, r, { mode: "basic", theme: "dark" });
      await page.waitForTimeout(200);
      routeFormAudit[r] = await inspectFormIssues(page);

      await page.setViewportSize({ width: 320, height: 640 });
      await page.waitForTimeout(160);
      mobileOverflows[r] = await inspectOverflow(page);
    }
    await page.setViewportSize({ width: 1440, height: 955 });

    const totalFormIssues = Object.values(routeFormAudit).reduce((s, arr) => s + arr.length, 0);
    const allMobileZeroOverflow =
      Object.values(mobileOverflows).every((o) => o.overflowPx === 0) &&
      home3dMobileOverflow.overflowPx === 0 &&
      lib3dLightMobileOverflow.overflowPx === 0 &&
      notFoundMobileOverflow.overflowPx === 0;
    report.checks["REG-13"] = {
      pass:
        allMobileZeroOverflow &&
        totalFormIssues === 0 &&
        report.pageErrors.length === 0 &&
        report.consoleErrors.length === 0,
      totalFormIssues,
      routeFormAudit,
      mobileOverflows,
    };

    report.passed =
      Object.values(report.checks).every((c) => c.pass) &&
      report.screenshots.length === 6 &&
      report.externalFontRequests.length === 0;
    await context.close();
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }

  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) {
    process.exitCode = 1;
  }
}

await main();
