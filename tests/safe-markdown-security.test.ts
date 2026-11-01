import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { isSafeUrl, parseInlineTokens, SafeMarkdown } from "../apps/web/src/safe-markdown.js";

test("SafeMarkdown URL validator blocks dangerous schemes", () => {
  // Dangerous schemes must be blocked
  assert.equal(isSafeUrl("javascript:alert(1)"), false);
  assert.equal(isSafeUrl("JAVASCRIPT:alert(document.cookie)"), false);
  assert.equal(isSafeUrl("javascript :alert(1)"), false);
  assert.equal(isSafeUrl("java\u0000script:alert(1)"), false);
  assert.equal(isSafeUrl("data:text/html,<script>alert(1)</script>"), false);
  assert.equal(isSafeUrl("DATA:text/html;base64,PHNjcmlwdD4="), false);
  assert.equal(isSafeUrl("vbscript:msgbox(1)"), false);
  assert.equal(isSafeUrl("file:///etc/passwd"), false);
  assert.equal(isSafeUrl("blob:https://example.com/uuid"), false);

  // Safe schemes must be allowed
  assert.equal(isSafeUrl("https://polyglot.local/research"), true);
  assert.equal(isSafeUrl("http://localhost:3000/docs"), true);
  assert.equal(isSafeUrl("mailto:support@polyglot.local"), true);
  assert.equal(isSafeUrl("/courses/en-everyday"), true);
  assert.equal(isSafeUrl("#section-2"), true);
});

test("SafeMarkdown escapes raw HTML and scripts completely (zero XSS)", () => {
  const malicious = `<script>alert('XSS')</script>
<img src="x" onerror="alert(1)">
<iframe src="javascript:alert(1)"></iframe>`;

  const rendered = renderToStaticMarkup(
    React.createElement(SafeMarkdown, { content: malicious }),
  );

  // Must escape all HTML tags into HTML entities
  assert.ok(!rendered.includes("<script>"));
  assert.ok(!rendered.includes("<iframe"));
  assert.ok(!rendered.includes("<img"));
  assert.ok(rendered.includes("&lt;script&gt;alert(&#x27;XSS&#x27;)&lt;/script&gt;"));
  assert.ok(rendered.includes("&lt;img src=&quot;x&quot; onerror=&quot;alert(1)&quot;&gt;"));
});

test("SafeMarkdown neutralizes dangerous javascript: links", () => {
  const markdownWithMaliciousLink = `Click here: [Evil Link](javascript:alert(document.domain)) and [Safe Link](https://example.com).`;

  const rendered = renderToStaticMarkup(
    React.createElement(SafeMarkdown, { content: markdownWithMaliciousLink }),
  );

  // No dangerous javascript: anchor tag can be rendered
  assert.ok(!rendered.includes('href="javascript:'));
  // Evil link must be rendered with safe-blocked-link class
  assert.ok(rendered.includes('class="safe-blocked-link"'));
  assert.ok(rendered.includes("Evil Link"));

  // Safe link is preserved as a legitimate anchor
  assert.ok(rendered.includes('href="https://example.com"'));
  assert.ok(rendered.includes('rel="noopener noreferrer"'));
});

test("SafeMarkdown parses Markdown tables with column alignments", () => {
  const tableMarkdown = `| Thuật ngữ | Chữ Hán | Tiếng Việt |
| :--- | :---: | ---: |
| Semiconductor | 半导体 | Bán dẫn |
| Artificial Intelligence | 人工智能 | Trí tuệ nhân tạo |`;

  const rendered = renderToStaticMarkup(
    React.createElement(SafeMarkdown, { content: tableMarkdown }),
  );

  assert.ok(rendered.includes("<table"));
  assert.ok(rendered.includes("<thead>"));
  assert.ok(rendered.includes("<tbody>"));
  assert.ok(rendered.includes("Semiconductor"));
  assert.ok(rendered.includes("半导体"));
  assert.ok(rendered.includes("Trí tuệ nhân tạo"));
  assert.ok(rendered.includes("text-align:center"));
  assert.ok(rendered.includes("text-align:right"));
});

test("SafeMarkdown renders Provenance banners, code blocks, and math formulas", () => {
  const markdown = `[PROVENANCE: AI-SYNTHESIZED]

### Chuyên Đề Lượng Tử

\`\`\`python
def energy(freq):
    return 6.626e-34 * freq
\`\`\`

Công thức năng lượng: $E = h \\nu$

$$
\\Delta x \\Delta p \\ge \\frac{\\hbar}{2}
$$

- **Quantum State (Lượng tử thái / 量子态)** : Trạng thái vi mô`;

  const rendered = renderToStaticMarkup(
    React.createElement(SafeMarkdown, { content: markdown }),
  );

  assert.ok(rendered.includes('class="safe-provenance-banner"'));
  assert.ok(rendered.includes("NGUỒN GỐC TÀI LIỆU / PROVENANCE:"));
  assert.ok(rendered.includes("AI-SYNTHESIZED"));
  assert.ok(rendered.includes("<h3"));
  assert.ok(rendered.includes("Chuyên Đề Lượng Tử"));
  assert.ok(rendered.includes("<pre"));
  assert.ok(rendered.includes("def energy(freq):"));
  assert.ok(rendered.includes('class="safe-math-inline"'));
  assert.ok(rendered.includes("E = h \\nu"));
  assert.ok(rendered.includes('class="safe-math-block"'));
  assert.ok(rendered.includes('class="safe-vocab-item"'));
  assert.ok(rendered.includes("Quantum State"));
});
