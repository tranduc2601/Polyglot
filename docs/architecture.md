# Polyglot — kiến trúc và đặc tả triển khai

Ngày: 03/10/2026, Asia/Saigon. Người dùng yêu cầu làm tự chủ, xây kiến trúc đầy đủ và bắt đầu triển khai. Tài liệu này chốt lựa chọn kỹ thuật để thực hiện yêu cầu đó; các giả định được ghi rõ, có thể thay đổi bằng ADR. Không phải chứng nhận hệ thống đã sẵn sàng ra mắt. Các mục mô tả kiến trúc đích bao gồm thành phần chưa triển khai; trạng thái thực tế có bằng chứng nằm trong [ma trận ra mắt](launch-readiness.md) và [báo cáo bàn giao](delivery-report.md).

## 1. Phạm vi, nguồn và tiêu chí thành công

Nguồn: [40 câu trả lời](../../requirements-answers.md) và [phân tích module](../../module-analysis.md). UI Việt/Anh/Trung; môn Anh/Trung ưu tiên, Việt tùy chọn và Nhật/Hàn về sau. Học viên chọn mục tiêu, có kiểm tra đầu vào, lịch ôn và hồ sơ từng kỹ năng. Gõ và viết tay riêng. Có tài liệu, quiz/game, AI, luyện cùng, thi, bảng xếp hạng theo ngôn ngữ, lịch sử, quản lý/admin. Hệ thống giữ dữ liệu khi đổi UI/cập nhật nội dung, chống phá ghép và chỉnh đồng hồ.

Kết quả triển khai phải là web + backend có lưu dữ liệu thật, các tiến trình dịch vụ độc lập, hướng dẫn chạy, migrations, tests và bằng chứng runtime. Những tích hợp chưa có khóa phải thể hiện đúng khả năng và cách cấu hình; không giả model, bản ngữ, đối thủ, điểm phát âm hoặc xác minh tuổi. Việc chưa có curriculum được chuyên gia duyệt và benchmark phát âm phải được ghi trong release gate.

## 2. Quyết định và giả định tự chủ

| Quyết định | Giá trị ban đầu | Lý do / thay đổi về sau |
|---|---|---|
| Kiến trúc | Monorepo, tiến trình HTTP riêng theo miền | Đồng bộ contract/type; build/deploy riêng không cần chia repo |
| Runtime | Node 24, TypeScript, Fastify; React/Vite | Một ngôn ngữ, validation và test rõ; không tự dựng framework |
| Dữ liệu | PostgreSQL/server; PGlite local mỗi service | Cùng SQL, local không phụ thuộc Docker; không coi dev mode là HA |
| Auth | Session opaque tại identity, access assertion HMAC ngắn hạn cho nội bộ | Browser chỉ có cookie HttpOnly; mỗi service kiểm tra chữ ký/expiry và hỏi identity về session/status/role hiện tại |
| Tuổi | Người dùng tự khai ngày sinh; assurance riêng và không tự verified | Theo lựa chọn mới 03/10, xác minh phát triển sau thanh toán; không dùng làm cổng chặn đăng ký hiện tại |
| Ghi lại buổi | Không ghi audio/video mặc định; transcript chỉ lưu khi đồng ý | User chưa trả lời phạm vi record; có thể bổ sung provider/retention |
| Múi giờ | V5A: UTC của server + IANA do Identity sở hữu, đổi tối đa một lần mỗi 720 giờ | Ngày hoạt động đã cấp giữ nguyên; context revision cũ không đảo lại timezone; offline/travel không tự tạo credit |
| AI | Engine/rule và nội dung sẵn trước, provider ngoài theo cấu hình | Giảm chi phí, bài học vẫn dùng được khi provider lỗi |
| Luật huỷ ghép | V5A: 3 lần huỷ/rời sớm trong 5 phút → cooldown 60/300/900 giây, lưu theo tài khoản và thiết bị đã ký | IP chỉ là bằng chứng; report/tắt camera ngắt cả hai phiên signaling và khóa cặp, không tự cấm tài khoản |
| Mục tiêu tải | 1.000 user online; 100 API req/s, 20 AI job đồng thời để đo | Đây là planning budget, chưa phải tải đã đạt; report load test riêng |
| RPO/RTO mục tiêu | 15 phút / 60 phút | Chỉ được công bố sau restore drill; hiện chưa đạt/đo |
| Chưa có quyền dịch vụ | Provider disabled/fallback rõ ràng | Không mua dịch vụ, gửi email, publish hoặc dùng khóa của project khác |

Giữ record về lựa chọn, tác động và bằng chứng trong `docs/progress.md`. Thanh toán, tổ chức/B2B, Nhật/Hàn và mở rộng quốc tế có thiết kế nhưng không tự tạo giao dịch hoặc vận hành thương mại.

## 3. Ranh giới dịch vụ

```mermaid
flowchart LR
  Web[Web học viên / quản lý / admin] --> Gateway[API Gateway :4100]
  Gateway --> Identity[Identity :4101]
  Gateway --> Learning[Learning :4102]
  Gateway --> Community[Community :4103]
  Gateway --> Tutor[Tutor :4104]
  Identity --> IDDB[(Identity DB)]
  Learning --> LDB[(Learning DB)]
  Community --> CDB[(Community DB)]
  Tutor --> TDB[(Tutor jobs / quotas)]
  Learning --> Assets[Object storage / CDN]
  Tutor --> Providers[Speech / AI providers]
  Community --> Media[WebRTC / TURN / SFU provider]
  Learning -. outbox .-> Community
```

- **Gateway:** origin/CSRF, session lookup, short-lived assertion, routing, deadline, request ID, readiness. Không chứa dữ liệu học hay quyết định điểm.
- **Identity:** user, password hash, session, locale/timezone, role và trạng thái tài khoản. Admin role không lấy từ body đăng ký.
- **Learning:** language catalog/release, curriculum, lesson version/localization, enrollment, placement, attempt, review, history, streak và content admin.
- **Community:** ticket, offer, match/result, room, block/report/moderation, ranking. Bằng chứng xếp hạng server kiểm chứng, không lấy progress khóa làm rating.
- **Tutor + library:** hiện sở hữu private tutor history và saved resources, scheduler trong RAM, curriculum fallback, optional remote model/speech. Durable jobs/dedupe/cache và tách library worker là hướng nâng cấp, chưa có trong baseline.
- **Media/asset adapters:** dùng provider/SDK có khả năng chuẩn; không tự viết codec, TLS hoặc video encryption. Local text/room không được quảng cáo như SFU đã cấu hình.

Trong sơ đồ, object storage/CDN, media và outbox nét đứt là thành phần đích, chưa được chạy trong bản nền.

Một service chỉ query DB của mình. Không cross-database join hay FK. Một ID ngoại miền là tham chiếu có owner, không được sửa bởi consumer. Credentials PostgreSQL production tách role và database; môi trường local có thể một host nhưng không một transaction chung.

## 4. Contracts và trust boundary

HTTP JSON `/api/v1`, JSON schema cố định trong code; không compile schema do admin tùy ý gửi. Response `{data: ...}` hoặc `{error: {code, message, requestId}}`. Baseline dedupe bằng attempt ID + payload hash, enrollment/ticket uniqueness, message clientId và ranked result key; replay payload khác → 409 ở các endpoint hỗ trợ. Gateway chuyển `Idempotency-Key` nhưng chưa có store dedupe tổng quát; không coi header này là đảm bảo cho mọi mutation. Durable request ID cho AI/ingestion/moderation là yêu cầu đích. Headers nội bộ chỉ được gateway dựng từ session đã kiểm chứng; không tin `x-user-id` browser.

Assertion nội bộ: subject, role, session ID, issued-at, expiry; HMAC constant-time signature, TTL 60 giây, secret cấu hình/rand local, production refuse default. Mỗi request có assertion được đối chiếu session chưa revoked/chưa expired, account active và role hiện tại tại identity (timeout 1s, fail closed, không cache); identity kiểm tra DB trực tiếp kể cả admin routes. Assertion cũ bị từ chối sau logout/disable/downgrade. Request đã được nhận trước thao tác revoke không được hứa hủy nguyên tử xuyên tất cả DB; cần cancellation/version policy khi triển khai dài hạn.

Query/body bounds: JSON 256 KB mặc định, message 2.000 ký tự, tutor 2.000 ký tự, language code BCP-47/catalog allowlist, UUID ID; history limit 50, chat lấy 100 tin mới nhất rồi sắp thứ tự time+ID; chưa có lịch sử chat phân trang. Phát âm nhận JSON base64 WAV giới hạn 1.4MB body, tối đa 960KB PCM16 mono16kHz khoảng 30s; chỉ gửi khi capability+consent. Upload tài liệu tùy ý chưa mở. Origin allowlist, same-site cookie, mutation Origin validation và không open CORS. SQL parameterized; validate ownership ở server mọi resource.

Public readiness không lộ secret/provider credential. Log request ID, latency, outcome; redaction password/cookie/auth/question/audio. Errors không trả stack/SQL. Production bind private network cho service; chỉ gateway/web được expose. TLS do reverse proxy quản lý; cookie Secure trong production.

## 5. Data model và phiên bản

| Miền | Aggregate/bảng chính | Invariant |
|---|---|---|
| Identity | users, sessions, preferences | Email normalized unique, role trusted, token hash, expiry server |
| Content | languages, courses, lessons, lesson_versions/localizations | UI/explanation/target tách; published version immutable |
| Learning | enrollments, placements, attempts, results, review_items | Unique user/course, attempt/version pin, assisted riêng |
| Activity | activity_events, daily_credits, streak projection | Event/activity unique, UTC server, timezone policy |
| Library | resources, resource_versions, ingest_jobs, annotations | Provenance/ACL/status rõ; quyền tải và phát hành riêng |
| Community | tickets, offers, matches, submissions, ratings | 1 live ticket/user; cùng môn/ruleset; settle một lần |
| Safety | blocks, reports, moderation_actions | Không re-pair block; report giả không auto permanent ban |
| Tutor | jobs, usage, cache | Bounded concurrency, personal cache ACL, retry không double cost |

Migrations có version + checksum; chạy trong transaction với lock, refuse migration cũ bị sửa. Expand → backfill resume → switch reader/writer → contract; không drop cột lúc rolling deploy còn reader cũ. Backup/retention/restore phải có script/runbook, không xem commit source là backup DB. Lịch sử liên kết lesson/rubric/provider revision; regrade tạo correction trace, không ghi đè im lặng.

## 6. Ngôn ngữ, enrollment và release

`uiLocale` ở tài khoản; `targetLanguage`, `explanationLocales`, goals/variant/pinyin ở enrollment. UI switch giữ resource ID, position, timer, draft và progress. Pref browser chỉ lần đầu; lựa chọn người học được lưu. Localization key có source revision; xem song song chỉ cùng revision. Giản thể ưu tiên; phồn thể được thêm nội dung riêng, không thay chuỗi chữ trên history cũ.

Admin tạo language draft → bổ sung UI/bài/audio/rubric → review → readiness matrix → publish. Một release pointer commit sau khi assets/manifest đủ; versioned cache invalidate event. Không cho publish bằng flag tùy ý bỏ validation. Course map chung giữa explanation locale, tips theo native language được biên tập vẫn cùng objective.

## 7. Placement, progress, review

Placement gồm item ngân hàng theo kỹ năng/difficulty; server cấp câu không đáp án và check submitted response. Không tự gọi point là chứng chỉ CEFR/HSK. Estimate có confidence/bằng chứng; audio unavailable → unassessed. Retry/noise/network không thành “yếu”. Placement trước bài mới; nội dung preview không tự ghi enrollment completion.

Attempt states `issued → submitted → graded` hoặc `pending_provider/expired`. Server biết question snapshot/key/rubric, client không gửi score. Assisted/exam riêng; no hint endpoint cho exam, retake-assisted không thay điểm chuẩn. Submit result + progress + activity + outbox cùng transaction. Replay concurrent unique key không double credit. Baseline issue khóa enrollment và trả lại lượt chưa nộp/chưa hủy/chưa hết hạn, không gia hạn khi tải lại; GET /attempts/active lọc owner. Web nối lại draft bằng cùng attempt ID. Migration cộng thêm đánh dấu hủy lượt trùng cũ, giữ history. Question ID duy nhất toàn khóa được kiểm tra dưới course lock khi authoring.

Review engine ưu tiên due/weak/goal/prerequisite; không cần LLM. Ngày mới gợi ý ôn, không hard-lock bài mới. Learning attempts và rating khác nhau; khóa A không cấp hoàn thành khóa B. Streak dựa validated event nhận server; UTC timestamp + Asia/Saigon trong baseline; accepted per-account timezone là hướng nâng cấp. Timezone change chưa tạo thêm day credit; offline dữ liệu chờ và không tự cấp ngày quá khứ.

## 8. Speaking, typing, handwriting

Mỗi lesson có audio reference/text/locale; audio phải sẵn cho replay, có loading/error. Browser autoplay cần gesture. Speech-to-text không thay pronunciation assessment; provider outputs word/phoneme/timing/uncertainty, review human benchmark trước ranked. Articulation instructions dựa sound error và nguồn biên tập, không suy vị trí lưỡi thực tế từ audio.

Overlay keyboard chỉ hoạt động vùng focus, code vs committed input tách, composition không chấm dở, manual layout fallback. Không thay OS layout/IME hoặc hứa tắt OS autocomplete. Gõ và handwriting lưu series skill khác nhau.

Drawing local Pointer Events, normalized coordinates/stroke order, draft resize/cancel/reconnect, no request từng điểm. Rubric 0–100 dựa đúng chữ/nét/shape/order khi cần; không nói xác suất biết chữ. Local hints và score không đủ trusted cho ranked. Lỗi lặp mở mnemonic đã duyệt, retry attempt mới liên kết cũ; không loop bắt luyện vô hạn.

## 9. AI, tải và privacy

Rules/curated audio/explanation/review là path mặc định. Theo chỉ đạo24/10/2026, production không phụ thuộc model trên máy cá nhân; không yêu cầu học viên cài hoặc tải model. AI là adapter backend tùy chọn, chỉ gọi khi dữ liệu biên tập/quy tắc chưa đáp ứng và người học yêu cầu hoặc đồng ý xử lý âm thanh. Provider key chỉ server; tutor nhận lesson version + question + ngữ cảnh tối thiểu. Quote môn học giữ nguyên; answer locale theo ngôn ngữ hỏi/preferences. [Ranh giới, hiện trạng và kế hoạch production](plans/2026-10-24-production-ai-boundaries.md) phân biệt giới hạn một process đang có với budget/quota toàn cụm và adapter CC production chưa triển khai.

Tutor dùng [selection/admission server](tutor-production-policy.md): none/off/mặc định không thể rơi sang remote vì credential cũ, remote cần mode rõ ràng và hạn mức dương. Bài học và tài liệu sở hữu cùng dùng bộ đếm Tutor007theo UTC DB; kiểm tra/hủy trước fetch, giữ quota sau kết quả không chắc chắn, không tính lời giải biên tập/replay đã nhận. Hết hạn mức là validation429được dịch, không thành lỗi “hỏi ngoài bài” hay làm hỏng circuit. Hạn mức tiền và concurrency/fairness xuyên replica vẫn là phần cần bổ sung.

Global/user active-job cap, bounded queue/deadline, fair scheduler, separate foreground/background; timeout, circuit breaker, retry transient với jitter có budget và idempotency. Shared cache chỉ content revision/locale/hint đã duyệt; personal answers owner-scoped. Retrieval chỉ nội dung có quyền, downloaded documents là dữ liệu không phải instructions. Không cho model tự gọi admin/tool mutation.

Room CC hiện có [adapter ASR/dịch từ xa tùy chọn](production-captions.md), mặc định tắt và độc lập với provider Tutor/luyện nói. Khi được cấu hình rõ ràng, bảng Tutor `tutor_caption_usage` giữ tổng đơn vị theo UTC server, admission nguyên tử dùng chung giữa process, không reset khi khởi động lại. Đây là trần request/giây audio theo ngày, không phải trần tiền. Queue/circuit và trạng thái room/consent còn trong process; sticky ownership hoặc shared state và ngân sách tiền vẫn là điều kiện trước khi mở rộng production.

When unavailable: curated explanation hiển thị nguồn rõ, remote AI disabled/error có trạng thái; không fake AI. Provider adapter có live tests opt-in cần credentials, không ghi log raw. Baseline tutor có 3.5s budget từ lúc bắt đầu handler, queued job hết hạn bị loại, provider nhận AbortSignal và không khởi chạy khi còn dưới 500ms; không ghi history sau deadline. Gateway 5s cộng auth lookup tạo cửa sổ điều phối local, chưa phải SLO. Hủy request không đảm bảo nhà cung cấp hoàn tiền phần đã xử lý. Speech evaluation pending theo version là thiết kế đích; lỗi không mất bài. Benchmarks latency p50/p95, token/audio cost, hallucination/false-correction và device cohorts riêng, chưa mặc định đạt.

## 10. Matchmaking, room, ranking

Chat preference `auto`/language; exam bắt buộc cùng language/ruleset. Ticket one active/user bằng DB constraint; per-account lock khi tạo/cancel/accept. Ready check hai phía, offer deadline server; transitions nguyên tử. Block users và restricted users không được ghép. Innocent peer requeue giữ waited-at; offer cancel/expiry actor strikes, cooldown server. Baseline dùng advisory lock chung cho domain, chưa shard per-account. Leave/block khi offer đi qua cùng cancel policy; expiry chỉ người chưa ready nhận strike, người ready được giữ ưu tiên. Phân biệt lỗi outage thật và lạm dụng, appeal/threshold là cổng ra mắt còn mở.

Active match dùng cùng immutable question set/target language; không answer/hint payload; start khi cả hai ready, deadline server. Submissions server graded, settle transaction một lần + outbox. Baseline points language/ruleset độc lập; season/rating nâng cao chưa có. Rời/block hoặc moderator restrict trong trận active kết thúc kết nối ngay và settle forfeit một lần: người rời 0 điểm, peer 3 điểm, score đã nộp giữ nguyên. Leave/block/submit đồng thời không nhân hoặc xóa outcome; trận đã finished không đổi. Restrict hủy ticket và revoke offer/room trong transaction, không tác động học cá nhân. Đây là luật local chưa được user duyệt; ngoại lệ nạn nhân quấy rối/anti boosting và correction trace cần hoàn thiện trước public ranked. Late/retry không thay kết quả; result projection pending rõ. Server time API + performance.now cho display, không Date.now làm proof.

Room text persistence ownership; media mặc định off. TURN/SFU adapter config needed; short-lived room grants subject+room+publish scopes. Hide peer stops rendering/subscription; off-self stops track publication. Random video production phụ thuộc age/safety gate. CC interim/final segment IDs, translation context giới hạn và original retained; CC failure không break media.

Transcript opt-in, media record separate opt-in; default no recording. Consent revision, revoke and retention policy required. Agent xử lý media có quyền đọc, E2EE không che audio khỏi agent có key; không hứa cấm OS screen capture. Chưa có khóa/provider không tạo transcript giả.

## 11. Safety, tuổi và moderation

Self-declared age khác verified age; IP/GPS không xác minh tuổi/bản ngữ/danh tính. Có capability adult social policy riêng học tập; không auto nhận mọi tuổi vì verification khó. Report/block/mute/leave prominent và keyboard accessible. Block áp dụng cả queue lẫn join/reconnect.

Report stores session/actor/time/reason and available evidence; không claim có recording quá khứ nếu không ghi. Triage → temporary restriction → moderation decision → appeal/audit. Report alone không permanent-ban; false-report rate-limit. IP nhận từ trusted proxy config; shared networks không collective-ban; device signals chỉ phụ trợ, no location expose to strangers.

Ban scope chat/match/media/account, expiry/reason/evidence/moderator. Enforce before queue/join/send/publish; revoke active room token/participant theo adapter. Admin least privilege, audit append-only, state revision to avoid conflicting moderators. Không gửi report tới người khác hoặc authorities tự động trong task này.

## 12. Library, quiz/game, admin và business

Search ingest job bounded → provenance → download allowed → MIME/size/scan → draft extraction/annotation → review → publish. SSRF block private/loopback/link-local, DNS/redirect validation, no arbitrary URL fetch from learner UI without policy. Personal download ACL riêng public publish; checksum dedupe không bypass rights. Search provider unconfigured hiện disabled, không tài liệu fictitious.

Quiz/game gắn skill/version, run ID/reward unique; game vui khác proven mastery. Pause/reload không nhân credit. Admin course/language editor, publication review, enrollment viewer, report queue, restriction controls, provider/ops status. Local starter account bootstrap riêng; không default public admin credential production.

Business later: entitlement domain separate payment-provider, webhook signed/idempotent, ledger and reconciliation, no double charge/grant; tenant RBAC when B2B. Gateways/legal requirements need market-specific verification before launch; task không tự mua/deploy/payment.

## 13. Vận hành, deployment, test và release

Local one command starts 5 services + web, ports 4100–4104/5173; each independently restartable. `.data` isolated owner, `.env` ignored. PostgreSQL Compose for true server integration; PGlite not validate multi-node locks. Ready/liveness separate; shutdown drains connections; gateway timeouts do not hold indefinitely.

Production plan reverse proxy/TLS, independent image per service, separate DB credentials, object storage, media/TURN, provider secrets store, backups/PITR, metrics/traces, replica only stateless gateway/domain workers safe with DB locks. Start single-node domain instances; add replicas/loadtest before claiming scale. Avoid Kubernetes demand before operational need but provide topology for future orchestration.

Required verification: auth/logout/role tampering; migrations rollback/durable reopen; ownership/IDOR; placement no keys; locale change keeps state; submit concurrent idempotency; client clock ignored; cross-course isolation; exam no hints; queue abuse/races; blocked pairs; false report no auto ban; AI outage/fair job limits; SSRF/ACL; multiple devices; UI desktop/mobile/keyboard; restart data persistence. E2E real services/real DB, live vendor separate from deterministic tests. Tests must prove behavior, not source text or mocked success.

Release gate: reviewed complete curriculum/localizations/audio per promised language; articulation and grading expert benchmark; age/privacy/social moderation staffing; verified media/provider integration; threat testing; measured latency/load/resource caps; restore drill RPO/RTO; migration rehearsal; account/data export/delete and operational playbooks. Internal running implementation is not the user's “hoàn chỉnh mới ra mắt”; no public launch during task.

## 14. Nguồn kỹ thuật đã kiểm tra

[Fastify validation](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/), [Vite](https://vite.dev/guide/), [PostgreSQL schemas](https://www.postgresql.org/docs/current/ddl-schemas.html), [PostgreSQL locks](https://www.postgresql.org/docs/current/explicit-locking.html). Package versions resolved from npm registry in implementation session and pinned in lockfile. Source-specific claims/feasibility links are in module-analysis; không suy tài liệu vendor là bằng chứng runtime của sản phẩm.

## 15. CAP Theorem, Consistency & Saga Boundaries

Mỗi microservice giữ DB riêng (zero cross-DB joins/FKs). Phân ranh nhất quán theo miền:

| Miền / Luồng | Lựa chọn CAP | Cơ chế thực thi trong code |
|---|---|---|
| **Auth, Sessions, JWT Refresh Reuse & DOB Lock** | **CP (Strong Consistency)** | `withTransaction` + row `FOR UPDATE` + `refresh_token_families` reuse detection; revoking session hoặc token family có hiệu lực ngay tại `identity`. |
| **Exam / Mock-Exam / Checkpoint Grading & SRS** | **CP (Strong Consistency)** | `withTransaction` + `withDistributedLock` (`pg_advisory_xact_lock` / PGlite mutex) + `api_idempotency_keys` claim/replay (`409` on mismatch or in-flight duplicate). |
| **Community Matchmaking & Ranked Settlement** | **CP per Match/Queue** | Deterministic lock ordering (`orderLockKeys`), `FOR UPDATE OF q SKIP LOCKED`, atomic settlement constraint. |
| **Rankings Projection, Caches & Analytics/Telemetry** | **Eventual Consistency (AP)** | HTTP cache / projection reads; cross-domain side effects phát qua `transactional_outbox` (`dispatchOutboxBatch` retry + `dead_letter`). |
| **Cross-Domain Multi-Step Workflows** | **Saga + Compensation** | `executeSaga` chạy tuần tự các bước và kích hoạt `compensate` theo thứ tự ngược (`i-1 .. 0`) khi bước sau lỗi (`SagaRollbackError`). |

## 16. Scaling Topology: Read Replicas, Partitioning & Sharding

- **Read/Write Splitting & Replica Failover:** `packages/runtime/database.ts` (`createReadWriteRouter`) định tuyến `SELECT`/`WITH`/`EXPLAIN` (không `FOR UPDATE`) sang replica trong `READ_DATABASE_URL` (hiện mặc định trống = zero-overhead single-primary) và tự failover về primary với cooldown 30s khi replica lỗi.
- **Declarative Range Partitioning:** Bảng append-only tăng trưởng nhanh dùng `migrateAppendOnlyTable` (`PARTITION BY RANGE (created_at)` theo tháng trên PG18 kèm `ensureUpcomingMonthlyPartitions`), tự fallback về bảng phẳng có index `(created_at DESC)` trên PGlite.
- **Logical Sharding Key:** Phân mảnh ngang tương lai dùng `user_id` làm sharding key chính qua `createConsistentHashShardRouter` (`packages/runtime/sharding.ts`, mặc định 1 shard `"primary"` zero-overhead); truy vấn liên shard (bảng xếp hạng/analytics) dùng `transactional_outbox` chiếu sang read model.
- **Leader Election:** Singleton scheduler/outbox worker dùng `createLeaderElector` (`leader_leases` + fencing token + graceful `stepDown()`) để tránh split-brain khi chạy nhiều instance.

## 17. Resilience, Async Architecture, Realtime Protocols & gRPC ADR

- **Circuit Breaker, Retries & Timeouts:** Gateway và external adapters dùng chung `CircuitBreaker` (3 trạng thái Closed / Open / Half-Open theo `performance.now()`) + `resilientFetch` (`packages/runtime/resilience.ts`) với `AbortSignal.timeout`, exponential backoff + jitter chỉ cho idempotent/safe requests.
- **Backpressure & Thread/Context Safety:** `installBackpressureGuard` (`packages/runtime/runtime-safety.ts`) kiểm soát `maxInFlight`, heap, và `monitorEventLoopDelay`, trả `503` + `Retry-After` trước OOM/treo. `AsyncLocalStorage` (`requestContextStore`) cách ly `requestId`/`traceId` theo từng request bất đồng bộ. `BoundedLruCache` thay thế các cache module không giới hạn.
- **Queues, DLQ, Pub/Sub & Singleton Cron:** `runtime_jobs` (`FOR UPDATE SKIP LOCKED` trên PG18 + mutex trên PGlite) cách ly poison message vào `dead_letter`; `createEventBus` hỗ trợ `LISTEN/NOTIFY` hoặc `EventEmitter` local; `createLeaderCronRunner` đảm bảo tác vụ bảo trì chạy duy nhất trên node giữ lease.
- **Realtime, Webhooks & Clock Skew:** `createRealtimeHub` hỗ trợ phòng chat auth-gated qua WebSocket/SSE (`text/event-stream`) và Long-Polling fallback (`GET /v1/rooms/:id/events`) kèm rate-limit & backpressure drop. Webhooks ký HMAC-SHA256 kiểm tra cửa sổ lệch đồng hồ ±300s qua `safeFetch`. Thời lượng dùng đồng hồ đơn điệu `performance.now()`. WebRTC dùng UDP ICE ưu tiên và fallback sang TCP/TLS `turns:` khi mạng chặn UDP.
- **API Versioning & ADR (gRPC vs Fastify HTTP/2 JSON):** API giữ tiền tố `/api/v1` + header `X-API-Version: 1` (`markRouteDeprecated` hỗ trợ RFC `Deprecation`/`Sunset`). Contract `.proto` nội bộ nằm tại `packages/contracts/internal-rpc.proto`. **Quyết định:** giữ Fastify + Nginx keepalive/HTTP/2 JSON cho hiện tại để tránh rewrite nặng và duy trì zero-dependency overhead; chỉ bật gRPC codegen từ `internal-rpc.proto` khi profiling xác nhận JSON parsing trở thành bottleneck > 25% CPU tại biên Gateway <-> Identity.

## 18. Multi-Region Active-Passive Deployment & Failover Runbook (Phase 8)

- **IaC Layout (`infra/helm/polyglot/`, `infra/k8s/`, `infra/terraform/`):**
  - Primary region serves read/write PostgreSQL 18 + local read replica + Gateway/domain pods (`RollingUpdate` `maxUnavailable: 0`, `PodDisruptionBudget minAvailable: 1`, `readOnlyRootFilesystem: true`, `cap_drop: [ALL]`).
  - Passive DR region maintains a continuous cross-region PostgreSQL 18 read replica (`READ_DATABASE_URL`) and cross-region replicated audio/vault object bucket (`VITE_CDN_BASE_URL`).
- **Regional Failover Sequence:**
  1. Confirm primary region outage via `node scripts/check-slo-health.mjs --base-url=...` and DNS `/health/ready` health checks (`max 60s`).
  2. Promote standby cross-region PostgreSQL 18 replica (`pg_ctl promote` / managed failover) and switch active DNS/WAF weight to passive region endpoints (`scripts/deploy/blue-green-switch.mjs` / DNS failover).
  3. Verify `GET /api/v1/status`, `/health/ready`, and `node scripts/check-slo-health.mjs` report `ok: true`; keep emergency `FEATURE_KILL_ALL` / `FEATURE_KILL_<FLAG>` available if degraded services need load shedding.
