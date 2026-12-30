import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const REPO_ROOT = resolve(".");
const AGENTS_DIR = join(REPO_ROOT, ".agents");
const HOOKS_JSON_PATH = join(AGENTS_DIR, "hooks.json");

type HookEntry = {
  type?: string;
  command: string;
  timeout?: number;
};

type HookGroup = {
  matcher: string;
  hooks: HookEntry[];
};

type HooksConfig = {
  "polyglot-pre-edit": { PreToolUse: HookGroup[] };
  "polyglot-pre-command": { PreToolUse: HookGroup[] };
  "polyglot-post-edit": { PostToolUse: HookGroup[] };
  "polyglot-stop-gate": { Stop: HookEntry[] };
};

function readHooksConfig(): HooksConfig {
  assert.equal(existsSync(HOOKS_JSON_PATH), true, "missing .agents/hooks.json");
  return JSON.parse(readFileSync(HOOKS_JSON_PATH, "utf8")) as HooksConfig;
}

function runCommandHook(
  command: string,
  stdinPayload: string | Record<string, unknown>,
  cwd = AGENTS_DIR,
): { status: number | null; stdout: string; stderr: string; parsed: Record<string, unknown>; elapsedMs: number } {
  const parts = command.trim().split(/\s+/);
  const bin = parts[0] === "node" ? process.execPath : parts[0]!;
  const args = parts.slice(1);
  const input = typeof stdinPayload === "string" ? stdinPayload : JSON.stringify(stdinPayload);
  const start = Date.now();
  const res = spawnSync(bin, args, {
    cwd,
    input,
    encoding: "utf8",
    timeout: 25000,
    windowsHide: true,
  });
  const elapsedMs = Date.now() - start;
  assert.equal(res.error, undefined, `hook spawn failed: ${String(res.error)}`);
  assert.equal(res.status, 0, `expected exit 0, got ${String(res.status)} stderr=${res.stderr} stdout=${res.stdout}`);
  const trimmed = res.stdout.trim();
  const parsed = JSON.parse(trimmed) as Record<string, unknown>;
  assert.equal(typeof parsed, "object");
  assert.notEqual(parsed, null);
  return { status: res.status, stdout: trimmed, stderr: res.stderr, parsed, elapsedMs };
}

function makeTempDir(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function makePreEditPayload(filePath: string, extraArgs: Record<string, unknown> = {}, toolName = "write_file") {
  return {
    hookEventName: "PreToolUse",
    cwd: REPO_ROOT,
    workspacePaths: [REPO_ROOT],
    toolCall: {
      name: toolName,
      args: { Path: filePath, ...extraArgs },
    },
  };
}

function makePreCmdPayload(commandLine: string) {
  return {
    hookEventName: "PreToolUse",
    cwd: REPO_ROOT,
    workspacePaths: [REPO_ROOT],
    toolCall: {
      name: "run_command",
      args: { CommandLine: commandLine },
    },
  };
}

test("hooks.json schema, scripts, timeouts, and matchers conform to Antigravity contract", () => {
  const cfg = readHooksConfig();
  const expectedKeys = [
    "polyglot-pre-edit",
    "polyglot-pre-command",
    "polyglot-post-edit",
    "polyglot-stop-gate",
  ];
  assert.deepEqual(Object.keys(cfg).sort(), expectedKeys.sort());

  const preEditGroup = cfg["polyglot-pre-edit"].PreToolUse[0]!;
  assert.equal(preEditGroup.matcher, "write_file|edit_file");
  const preEdit = preEditGroup.hooks[0]!;
  assert.equal(preEdit.type, "command");
  assert.equal(preEdit.command, "node ./scripts/hook-pre-edit.mjs");
  assert.ok((preEdit.timeout ?? 99) <= 25);

  const preCmdGroup = cfg["polyglot-pre-command"].PreToolUse[0]!;
  assert.equal(preCmdGroup.matcher, "run_command");
  const preCmd = preCmdGroup.hooks[0]!;
  assert.equal(preCmd.type, "command");
  assert.equal(preCmd.command, "node ./scripts/hook-pre-command.mjs");
  assert.ok((preCmd.timeout ?? 99) <= 25);

  const postEditGroup = cfg["polyglot-post-edit"].PostToolUse[0]!;
  assert.equal(postEditGroup.matcher, "write_file|edit_file");
  const postEdit = postEditGroup.hooks[0]!;
  assert.equal(postEdit.type, "command");
  assert.equal(postEdit.command, "node ./scripts/hook-post-edit.mjs");
  assert.ok((postEdit.timeout ?? 99) <= 25);

  const stopEntries = cfg["polyglot-stop-gate"].Stop;
  assert.equal(Array.isArray(stopEntries), true);
  assert.equal(stopEntries.length, 1);
  const stop = stopEntries[0] as unknown as Record<string, unknown>;
  assert.equal("matcher" in stop, false);
  assert.equal("hooks" in stop, false);
  assert.equal(stop.type, "command");
  assert.equal(stop.command, "node ./scripts/hook-stop-gate.mjs");
  assert.ok(Number(stop.timeout ?? 99) <= 25);

  for (const [name, entry] of Object.entries(cfg)) {
    const postGroups = (entry as { PostToolUse?: HookGroup[] }).PostToolUse ?? [];
    for (const g of postGroups) {
      assert.equal(new RegExp(`^(?:${g.matcher})$`).test("run_command"), false, `${name} must not attach PostToolUse to run_command`);
    }
  }

  for (const cmd of [preEdit.command, preCmd.command, postEdit.command, String(stop.command)]) {
    const relScript = cmd.replace(/^node\s+/, "");
    assert.match(relScript, /^\.\/scripts\/hook-[a-z-]+\.mjs$/);
    assert.equal(existsSync(join(AGENTS_DIR, relScript)), true, `missing script ${relScript}`);
  }
});

test("polyglot-pre-edit blocks forbidden paths on POSIX and Windows separators and allows safe paths", () => {
  const cfg = readHooksConfig();
  const cmd = cfg["polyglot-pre-edit"].PreToolUse[0]!.hooks[0]!.command;

  const blockedPaths = [
    ".env",
    ".env.local",
    "apps\\web\\.env",
    "apps/web/.env.local",
    "apps\\web\\..\\..\\.env",
    ".data/pg/state.db",
    ".data\\lock",
    "apps/web/public/audio/en/hello.mp3",
    "apps\\web\\public\\audio\\zh\\ni.mp3",
    "apps/web/public/audio-compressed/en/hello.opus",
    "data/vault/item.json",
    "data\\testbank\\bank.json",
    "TaiLieu/en/book.md",
    "TaiLieu\\zh\\notes.txt",
    "agent-bridge/locked-manifest.txt",
    "agent-bridge\\locked-manifest.txt",
  ];

  for (const p of blockedPaths) {
    const { parsed } = runCommandHook(cmd, makePreEditPayload(p, { Content: "x" }));
    assert.equal(parsed.decision, "deny", `expected deny for ${p}, got ${JSON.stringify(parsed)}`);
    assert.equal(typeof parsed.reason, "string");
    assert.ok(String(parsed.reason).length > 0);
  }

  const allowedPaths = [
    ".env.example",
    ".env.production.example",
    "apps/web/.env.example",
    "apps/web/src/App.tsx",
    "apps\\web\\src\\components\\Topbar.tsx",
    "apps/web/public/audio-v2/note.mp3",
    "docs/README.md",
  ];

  for (const p of allowedPaths) {
    const { parsed } = runCommandHook(cmd, makePreEditPayload(p, { Content: "export const ok = 1;\n" }));
    assert.deepEqual(parsed, {}, `expected allow for ${p}, got ${JSON.stringify(parsed)}`);
  }
});

test("polyglot-pre-edit blocks active test-weakening calls without false-blocking strings or non-tests", () => {
  const cfg = readHooksConfig();
  const cmd = cfg["polyglot-pre-edit"].PreToolUse[0]!.hooks[0]!.command;

  const weakenedSnippets = [
    `test` + `.skip("a", () => {});`,
    `it` + `.skip("a", () => {});`,
    `describe` + `.skip("a", () => {});`,
    `test` + `.only("a", () => {});`,
    `it` + `.only("a", () => {});`,
    `describe` + `.only("a", () => {});`,
    `xi` + `t("a", () => {});`,
    `xde` + `scribe("a", () => {});`,
  ];

  for (const snippet of weakenedSnippets) {
    const res1 = runCommandHook(cmd, makePreEditPayload("tests/sample.test.ts", { Content: snippet }, "write_file"));
    assert.equal(res1.parsed.decision, "deny", `expected deny for write_file ${snippet}`);

    const res2 = runCommandHook(cmd, makePreEditPayload("apps/foo.spec.ts", { Target: "a", Replacement: snippet }, "edit_file"));
    assert.equal(res2.parsed.decision, "deny", `expected deny for edit_file ${snippet}`);
  }

  const editArrayRes = runCommandHook(
    cmd,
    makePreEditPayload(
      "tests/multi.test.ts",
      { Edits: [{ Target: "ok", Replacement: `it` + `.only("x", () => {});` }] },
      "edit_file",
    ),
  );
  assert.equal(editArrayRes.parsed.decision, "deny");

  const stringLiteralInTest = `const sample = "${`test` + `.skip(`}";\n`;
  const allowedTest = runCommandHook(cmd, makePreEditPayload("tests/sample.test.ts", { Content: stringLiteralInTest }));
  assert.deepEqual(allowedTest.parsed, {});

  const nonTestCode = `const obj = { run: () => ${`test` + `.skip("x")`} };\n`;
  const allowedNonTest = runCommandHook(cmd, makePreEditPayload("apps/web/src/helper.ts", { Content: nonTestCode }));
  assert.deepEqual(allowedNonTest.parsed, {});

  const badJson = runCommandHook(cmd, "{not-valid-json");
  assert.deepEqual(badJson.parsed, {});
});

test("polyglot-pre-command blocks destructive git, dev/watch servers, bare npm/npx, and allows safe commands", () => {
  const cfg = readHooksConfig();
  const cmd = cfg["polyglot-pre-command"].PreToolUse[0]!.hooks[0]!.command;

  const blocked = [
    "git push --force",
    "git push -f",
    "git push origin main --force",
    "git reset --hard",
    "git clean -fd",
    "git clean -fdx",
    "Set-Location 'D:\\repo'; git reset --hard HEAD~1",
    "npm run dev",
    "npm.cmd run dev",
    "npm.cmd run dev:lan",
    "vite",
    "npx.cmd --yes vite",
    "npm.cmd test -- --watch",
    "tsc -w",
    "tsx watch scripts/a.ts",
    "npm test",
    "npm run typecheck",
    "npx tsc --noEmit",
    "npx.cmd some-uninstalled-pkg",
  ];

  for (const line of blocked) {
    const { parsed } = runCommandHook(cmd, makePreCmdPayload(line));
    assert.equal(parsed.decision, "deny", `expected deny for "${line}", got ${JSON.stringify(parsed)}`);
    assert.equal(typeof parsed.reason, "string");
  }

  const allowed = [
    "npm.cmd run typecheck",
    "npm.cmd run build",
    "npm.cmd test",
    "npm.cmd run docs:check",
    "node scripts/ci-guardrails.mjs",
    "git status",
    "git --no-pager status --short",
    "git diff",
    "git diff -w",
    "git push --force-with-lease",
    "npx.cmd --yes vite build",
    "npx.cmd --no-install tsc --noEmit",
  ];

  for (const line of allowed) {
    const { parsed } = runCommandHook(cmd, makePreCmdPayload(line));
    assert.deepEqual(parsed, {}, `expected allow for "${line}", got ${JSON.stringify(parsed)}`);
  }

  const badJson = runCommandHook(cmd, "");
  assert.deepEqual(badJson.parsed, {});
});

test("polyglot-post-edit flags comments, forbidden color token, and unprefixed backdrop-filter with no false positives", () => {
  const cfg = readHooksConfig();
  const cmd = cfg["polyglot-post-edit"].PostToolUse[0]!.hooks[0]!.command;
  const tmp = makeTempDir("agy-hook-post-");
  const badColor = "am" + "ber";

  try {
    const badTs = join(tmp, "bad.ts");
    writeFileSync(badTs, `const a = 1; /` + `/ bad\nconst c = "${badColor}-500";\n`, "utf8");
    const r1 = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "write_file", args: { Path: badTs } },
      result: "File written.",
    });
    assert.equal(typeof r1.parsed.overwriteResult, "string");
    const text1 = String(r1.parsed.overwriteResult);
    assert.ok(text1.startsWith("File written.\n\n[POLYGLOT HOOK POST-EDIT VIOLATION]"));
    assert.match(text1, /comment/i);
    assert.match(text1, new RegExp(badColor, "i"));

    const r1NoResult = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "edit_file", args: { Path: badTs } },
    });
    assert.ok(String(r1NoResult.parsed.overwriteResult).startsWith("[POLYGLOT HOOK POST-EDIT VIOLATION]"));
    assert.equal(String(r1NoResult.parsed.overwriteResult).includes("undefined"), false);

    const badCss = join(tmp, "bad.css");
    writeFileSync(badCss, `/* note */\n.card {\n  color: var(--${badColor});\n  backdrop-filter: blur(8px);\n}\n`, "utf8");
    const rCss = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "edit_file", args: { Path: badCss } },
    });
    const textCss = String(rCss.parsed.overwriteResult);
    assert.match(textCss, /\[POLYGLOT HOOK POST-EDIT VIOLATION\]/);
    assert.match(textCss, /comment/i);
    assert.match(textCss, new RegExp(badColor, "i"));
    assert.match(textCss, /-webkit-backdrop-filter/i);

    const cleanCss = join(tmp, "clean.css");
    writeFileSync(cleanCss, `.card {\n  -webkit-backdrop-filter: blur(8px);\n  backdrop-filter: blur(8px);\n}\n`, "utf8");
    const rCleanCss = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "write_file", args: { Path: cleanCss } },
    });
    assert.deepEqual(rCleanCss.parsed, {});

    const cleanTs = join(tmp, "clean.ts");
    const cleanSource = [
      `export const urls = ["https:/` + `/example.com", "http:/` + `/localhost:3000", "file:/` + `//tmp/a", "ws:/` + `/x", "wss:/` + `/y"];`,
      `export const re = /foo\\/\\/bar/;`,
      `export const word = "chamber";`,
    ].join("\n");
    writeFileSync(cleanTs, cleanSource, "utf8");
    const rCleanTs = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "write_file", args: { Path: cleanTs } },
    });
    assert.deepEqual(rCleanTs.parsed, {});

    const mdFile = join(tmp, "notes.md");
    writeFileSync(mdFile, `http:/` + `/x /` + `/ comment ${badColor}\n`, "utf8");
    const rMd = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "write_file", args: { Path: mdFile } },
    });
    assert.deepEqual(rMd.parsed, {});

    const jsonFile = join(tmp, "data.json");
    writeFileSync(jsonFile, `{"k":"${badColor}"}\n`, "utf8");
    const rJson = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "write_file", args: { Path: jsonFile } },
    });
    assert.deepEqual(rJson.parsed, {});

    const missingFile = join(tmp, "does-not-exist.ts");
    const rMissing = runCommandHook(cmd, {
      hookEventName: "PostToolUse",
      cwd: tmp,
      workspacePaths: [tmp],
      toolCall: { name: "write_file", args: { Path: missingFile } },
    });
    assert.deepEqual(rMissing.parsed, {});

    const outsideDir = makeTempDir("agy-hook-outside-");
    try {
      const outsideTs = join(outsideDir, "outside.ts");
      writeFileSync(outsideTs, `const z = 1; /` + `/ comment\n`, "utf8");
      const rOut = runCommandHook(cmd, {
        hookEventName: "PostToolUse",
        cwd: tmp,
        workspacePaths: [tmp],
        toolCall: { name: "write_file", args: { Path: outsideTs } },
      });
      assert.deepEqual(rOut.parsed, {});
    } finally {
      rmSync(outsideDir, { recursive: true, force: true });
    }

    const rBadJson = runCommandHook(cmd, "not-json");
    assert.deepEqual(rBadJson.parsed, {});
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("polyglot-stop-gate enforces executionNum cap, fast-path skip, continue on failure, and fail-open JSON", () => {
  const cfg = readHooksConfig();
  const cmd = cfg["polyglot-stop-gate"].Stop[0]!.command;

  const capped = runCommandHook(cmd, {
    hookEventName: "Stop",
    continuationActive: true,
    executionNum: 2,
    cwd: REPO_ROOT,
  });
  assert.deepEqual(capped.parsed, {});
  assert.ok(capped.elapsedMs < 3000);

  const canceled = runCommandHook(cmd, {
    hookEventName: "Stop",
    continuationActive: false,
    executionNum: 0,
    terminationReason: "USER_CANCELED",
    cwd: REPO_ROOT,
  });
  assert.deepEqual(canceled.parsed, {});

  const badJson = runCommandHook(cmd, "{broken");
  assert.deepEqual(badJson.parsed, {});

  const tmp = makeTempDir("agy-hook-stop-");
  try {
    execFileSync("git", ["init", "-q"], { cwd: tmp });
    mkdirSync(join(tmp, "scripts"), { recursive: true });
    writeFileSync(
      join(tmp, "scripts", "ci-guardrails.mjs"),
      `console.log(JSON.stringify({ ok: false, errors: ["FAKE_ERR: broken"] }));\nprocess.exitCode = 1;\n`,
      "utf8",
    );
    execFileSync("git", ["add", "scripts/ci-guardrails.mjs"], { cwd: tmp });
    execFileSync(
      "git",
      ["-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-q", "-m", "init"],
      { cwd: tmp },
    );

    const cleanRes = runCommandHook(cmd, {
      hookEventName: "Stop",
      continuationActive: false,
      executionNum: 0,
      terminationReason: "NO_TOOL_CALL",
      cwd: tmp,
      workspacePaths: [tmp],
    });
    assert.deepEqual(cleanRes.parsed, {});

    writeFileSync(join(tmp, "dirty.ts"), "export const x = 1;\n", "utf8");
    const failRes = runCommandHook(cmd, {
      hookEventName: "Stop",
      continuationActive: false,
      executionNum: 0,
      terminationReason: "NO_TOOL_CALL",
      cwd: tmp,
      workspacePaths: [tmp],
    });
    assert.equal(failRes.parsed.decision, "continue");
    assert.match(String(failRes.parsed.reason), /FAKE_ERR: broken/);

    writeFileSync(
      join(tmp, "scripts", "ci-guardrails.mjs"),
      `console.log(JSON.stringify({ ok: true, errors: [] }));\n`,
      "utf8",
    );
    const passRes = runCommandHook(cmd, {
      hookEventName: "Stop",
      continuationActive: false,
      executionNum: 1,
      terminationReason: "NO_TOOL_CALL",
      cwd: tmp,
      workspacePaths: [tmp],
    });
    assert.deepEqual(passRes.parsed, {});
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("all hook scripts themselves pass polyglot-post-edit cleanly", () => {
  const cfg = readHooksConfig();
  const postCmd = cfg["polyglot-post-edit"].PostToolUse[0]!.hooks[0]!.command;
  const scriptNames = [
    "hook-utils.mjs",
    "hook-pre-edit.mjs",
    "hook-pre-command.mjs",
    "hook-post-edit.mjs",
    "hook-stop-gate.mjs",
  ];
  for (const name of scriptNames) {
    const abs = join(AGENTS_DIR, "scripts", name);
    assert.equal(existsSync(abs), true, `missing ${name}`);
    const r = runCommandHook(postCmd, {
      hookEventName: "PostToolUse",
      cwd: REPO_ROOT,
      workspacePaths: [REPO_ROOT],
      toolCall: { name: "write_file", args: { Path: abs } },
    });
    assert.deepEqual(r.parsed, {}, `self-check failed for ${name}: ${JSON.stringify(r.parsed)}`);
  }
});
