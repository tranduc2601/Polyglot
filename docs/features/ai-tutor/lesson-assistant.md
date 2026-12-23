---
status: active
owner: ai-tutor
last_verified: 2026-12-19
---

# Lesson assistance

The lesson assistant opens from a round button at bottom-right. It keeps the current lesson's saved questions, gives focus back when closed, and fits a 320px screen. The reply language follows the surrounding question or an explicit selection; quoting Mandarin does not turn a Vietnamese/English question into Chinese. Leaving a lesson or account aborts its request and discards late UI updates.

## What answers are grounded in

Lesson help selects vocabulary, explanation, teaching points, pronunciation guidance or reading passages that match the actual question. It does not return the entire explanation for every question. Five short trilingual foundation explanations cover introductory be, student/teacher, and Mandarin pronouns/names. They preserve original target-language expressions and label new examples. Their English agreement and respectful 您 usage were checked against [British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/verb-be) and the [Ministry of Education dictionary](https://dict.revised.moe.edu.tw/dictView.jsp?ID=3112&la=0&powerMode=0); prose/translations are authored here.

An unambiguous single match is served directly without inference. For multiple matches, the local model selects finite evidence indexes from a strict JSON schema; the server validates them and displays the exact authored text. Model-generated explanations, scores, instructions and unknown indexes cannot reach the learner. The source label distinguishes direct curriculum from AI-selected curriculum. Unsupported/vague/out-of-scope questions ask the learner to specify a word, sentence or exercise.

This is constrained, model-assisted retrieval, not unrestricted generative teaching. Raw local-generation trials produced false grammar/translation, so that behavior was not enabled. OpenAI remains an optional explicitly configured adapter; no paid/cloud requests were made during these checks. No model can hear an unsubmitted recording or certify proficiency through this chat.

## Execution and recovery

- `npm run dev` enables the pinned local model automatically when its cache already exists and Ollama is installed. It starts only its own loopback server, or reuses a compatible one; it neither downloads models nor stops a listening service. `--no-tutor-model` disables automatic local startup. Missing model/inference still permits relevant authored help.
- Model: `qwen3:4b-instruct`, digest `0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0`, Q4_K_M, Apache-2.0, 2,497,293,803 bytes. Cache `.data/tutor-models` is ignored by Git. [Upstream](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507), [Ollama entry](https://ollama.com/library/qwen3:4b-instruct).
- Explicit service configuration uses `TUTOR_PROVIDER=ollama`, `TUTOR_OLLAMA_URL`, `TUTOR_OLLAMA_MODEL`. Development's automatic choice checks the pinned digest. Weights and credentials are not included in web assets or commits.
- On this RTX3050Ti 4GB laptop the isolated runtime uses Flash Attention, Q8 KV cache, one model/parallel request, queue limit2, context 8192, at most 60 output tokens, idle unload30s. This reduces KV RAM but does not fit every layer on GPU. [Ollama configuration](https://docs.ollama.com/faq), [structured outputs](https://docs.ollama.com/capabilities/structured-outputs).
- Tutor admits one pending request per account before expensive policy/context/database work. Local inference concurrency 1, queued requests at most 4. Server request deadline28s, provider timeout23s, only the help gateway route has a30s timeout; browser35s. Other routes retain5s. Three provider failures open a30s circuit; fallback remains attributed. Aborted queued work is removed, and an active slot remains reserved until work settles. Client disconnect propagates through Gateway to Tutor.
- Admission counts successful and failed questions in atomic server-minute buckets, at most 20 per account per calendar minute. This is a fixed window, not a rolling-minute guarantee. Expired buckets are indexed and pruned at most once per process/minute. The per-process scheduler does not claim a shared global limit across independently deployed Tutor replicas; a shared inference endpoint must retain its own queue limits or use a centralized admission service.
- An optional owned `requestId` allows retrying a lost reply without another history entry/inference. Different content for the same key is rejected. History retains the latest 100 answers per account, so replay is bounded by that retention. A new question gets a new key.
- Placement, exams and ranked activity are checked before and after assistance, including history/replay reads. Policy uncertainty fails closed. Assessment keys are excluded from the full unit/task provider packet. Starting an exam removes the lesson assistant; a server denial also clears displayed cached answers.

## Evidence

The six actual grounded multilingual adapter probes returned question-specific authored content; irrelevant Bitcoin and credential/fake-score requests were rejected before inference. Observed inference time: cold 5.901s, subsequent 0.674–3.280s. Direct single-match requests in the application bypass that inference. Those observations are hardware-specific samples, not a general throughput promise or independent certification of every curriculum translation.

Raw Qwen 3 4B, Qwen 3.5 4B and the already-installed Qwen 2.5-Coder7B were rejected for unrestricted teaching after actual false answers/timeouts. Qwen 3.5 thinking exceeded60s before a final answer; its probe was cancelled and unloaded. No further download/prompt trial loop or raw provider approval was inferred from model specifications.

Focused service/source tests cover distinct terms/comparisons, ambiguity, unrelated questions, finite evidence validation, truncation, circuit fallback, admission/rate/deadline, account-owned history, retry mismatch, exam transition and client cancellation. Native browser checks cover layout/focus, real help/languages/reload, exam exclusion, stale route/account replies, unknown reply retry and actual advanced-question model selection. Final suite results are recorded in the plan ledger and progress checkpoint; whole-goal integration remains a later gate.
