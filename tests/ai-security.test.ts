import test from "node:test";
import assert from "node:assert/strict";
import {
  ALLOWED_REMOTE_AI_HOSTS,
  CircuitBreaker,
  assertAllowedRemoteAiUrl,
  assertLocalOllamaUrl,
  sanitizeTutorPayloadForExternalAi,
  scrubPiiForExternalAi,
} from "../apps/tutor/ai-security.js";

test("assertAllowedRemoteAiUrl enforces strict HTTPS allowlist and blocks SSRF targets", () => {
  assert.ok(ALLOWED_REMOTE_AI_HOSTS.has("api.groq.com"));
  assert.ok(ALLOWED_REMOTE_AI_HOSTS.has("generativelanguage.googleapis.com"));
  assert.ok(ALLOWED_REMOTE_AI_HOSTS.has("api.cloudflare.com"));
  assert.ok(ALLOWED_REMOTE_AI_HOSTS.has("api.openai.com"));

  assert.equal(
    assertAllowedRemoteAiUrl("https://api.groq.com/openai/v1/chat/completions").hostname,
    "api.groq.com",
  );
  assert.equal(
    assertAllowedRemoteAiUrl(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    ).hostname,
    "generativelanguage.googleapis.com",
  );
  assert.equal(
    assertAllowedRemoteAiUrl("https://api.cloudflare.com/client/v4/accounts/abc/ai/v1/audio/transcriptions").hostname,
    "api.cloudflare.com",
  );

  for (const blocked of [
    "http://api.groq.com/openai/v1/chat/completions",
    "http://169.254.169.254/latest/meta-data",
    "http://127.0.0.1:4101/v1/me",
    "https://[::1]/secret",
    "https://10.0.0.5/internal",
    "https://192.168.1.1/router",
    "https://172.16.0.10/api",
    "https://evil.example.com/steal",
    "https://user:pass@api.groq.com/openai/v1/chat/completions",
  ]) {
    assert.throws(
      () => assertAllowedRemoteAiUrl(blocked),
      (err: unknown) =>
        Boolean(err && typeof err === "object" && "code" in err && err.code === "AI_ENDPOINT_NOT_ALLOWED"),
      `Expected SSRF rejection for ${blocked}`,
    );
  }

  assert.equal(assertLocalOllamaUrl("http://127.0.0.1:11435").hostname, "127.0.0.1");
  assert.equal(assertLocalOllamaUrl("http://localhost:11435/api/chat").hostname, "localhost");
  assert.throws(
    () => assertLocalOllamaUrl("https://evil.example.com:11435"),
    (err: unknown) =>
      Boolean(err && typeof err === "object" && "code" in err && err.code === "AI_ENDPOINT_NOT_ALLOWED"),
  );
});

test("scrubPiiForExternalAi & sanitizeTutorPayloadForExternalAi redact emails, phones, paths, and tokens while preserving lesson text", () => {
  const dirty =
    "Email me at lan.nguyen@example.vn or +84 901 234 567. File at D:\\Desktop\\t-i-2\\secret.txt or /Users/alice/docs. Key Bearer abc.def.ghi sk-1234567890abcdef1234 gsk_abcdef1234567890abcdef AIzaSyDummyKey1234567890abcd.";
  const cleaned = scrubPiiForExternalAi(dirty);
  assert.ok(!cleaned.includes("lan.nguyen@example.vn"));
  assert.ok(!cleaned.includes("901 234 567"));
  assert.ok(!cleaned.includes("D:\\Desktop\\t-i-2\\secret.txt"));
  assert.ok(!cleaned.includes("/Users/alice"));
  assert.ok(!cleaned.includes("sk-1234567890abcdef1234"));
  assert.ok(!cleaned.includes("gsk_abcdef1234567890abcdef"));
  assert.ok(!cleaned.includes("AIzaSyDummyKey1234567890abcd"));
  assert.ok(cleaned.includes("[redacted-email]"));
  assert.ok(cleaned.includes("[redacted-phone]"));
  assert.ok(cleaned.includes("[redacted-path]"));
  assert.ok(cleaned.includes("[redacted-secret]"));

  const academic = "Tại sao 你好 dùng thanh 3 + 3 trong Hello, I am a student?";
  assert.equal(scrubPiiForExternalAi(academic), academic);

  const sanitized = sanitizeTutorPayloadForExternalAi({
    question: "Reach me at bob@site.org: what is cat?",
    email: "bob@site.org",
    phone: "+84901234567",
    birthDate: "2000-01-01",
    sessionToken: "secret-tok",
    password: "pw",
    locale: "vi",
  });
  assert.equal((sanitized as Record<string, unknown>).email, undefined);
  assert.equal((sanitized as Record<string, unknown>).phone, undefined);
  assert.equal((sanitized as Record<string, unknown>).birthDate, undefined);
  assert.equal((sanitized as Record<string, unknown>).sessionToken, undefined);
  assert.equal((sanitized as Record<string, unknown>).password, undefined);
  assert.ok(String((sanitized as Record<string, unknown>).question).includes("[redacted-email]"));
});

test("CircuitBreaker opens after 3 failures and enters half-open after cooldownMs", () => {
  let now = 1000;
  const breaker = new CircuitBreaker({ failureThreshold: 3, cooldownMs: 30_000, now: () => now });
  assert.equal(breaker.canAttempt(), true);
  breaker.recordFailure();
  breaker.recordFailure();
  assert.equal(breaker.canAttempt(), true);
  breaker.recordFailure();
  assert.equal(breaker.canAttempt(), false);

  now += 29_999;
  assert.equal(breaker.canAttempt(), false);
  now += 2;
  assert.equal(breaker.canAttempt(), true); // half-open probe allowed
  breaker.recordSuccess();
  assert.equal(breaker.canAttempt(), true);
});
