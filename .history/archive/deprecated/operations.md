---
status: deprecated
owner: platform-ops
last_verified: 2026-12-19
superseded_by:
  - docs/operations/deployment.md
  - docs/operations/observability.md
---

# Vận hành và kiểm chứng tích hợp

> **DEPRECATED:** Nội dung vận hành đã được tách và chuẩn hóa thành hai nguồn sự thật duy nhất: [Hướng dẫn triển khai](deployment.md) và [Giám sát và Cảnh báo](observability.md). Tài liệu này giữ lại để tham khảo lịch sử và đối chiếu các mốc trước đây.

## Tiến trình và dữ liệu

| Service | Local port | Database sở hữu | Khi lỗi |
|---|---:|---|---|
| Gateway | 4100 | Không có | Web nhận lỗi kết nối; không chấp nhận user-ID từ client |
| Identity | 4101 | identity | Request cần tài khoản fail closed; catalog vẫn truy cập được |
| Learning | 4102 | learning | Draft browser giữ riêng; không tự công nhận điểm offline |
| Community | 4103 | community | Phòng/queue báo gián đoạn; không tạo đối tác giả |
| Tutor + library | 4104 | tutor | Học/chấm chính vẫn chạy; UI báo unavailable |

`/health/live`, `/health/ready` từng service kiểm tra tiến trình/SQL. `/api/v1/status` trả khả năng kết nối, timeout 1s; không coi health check là chứng minh đủ tính năng hoặc chất lượng nội dung. Gateway có deadline 5s cho mỗi downstream call; domain auth lookup 1s, tutor handler budget 3.5s; OpenAI adapter 2.5s/500 output tokens; Azure 3.5s; policy/context 1s. API metadata không gồm password, token hoặc audio.

Mỗi pool PostgreSQL hiện giới hạn 10 connection, timeout chờ lấy connection 5 giây và statement timeout 10 giây. Statement timeout không phải deadline cho toàn transaction hoặc toàn HTTP request. Callback transaction lỗi phải rollback trước khi trả connection về pool. Hàng đợi trợ giúp kiểm tra hủy trước khi gọi callback; tác vụ đã chạy vẫn giữ slot đến khi thực sự kết thúc. Cần đo và điều phối riêng tổng connection khi tăng replica; các giới hạn này không chứng minh production capacity hoặc HA.

Ngày 25/10/2026, probe `tests/native/database-resource-limits.mts` chạy trên PostgreSQL 18 riêng với 512 MiB/1 CPU/tmpfs và root filesystem chỉ đọc: vi phạm unique 23505 rollback và transaction sau commit được; statement timeout 10 giây thực tế hủy truy vấn sau 10006,15 ms và phần ghi được rollback;10 connection độc lập giữ slot khiến lệnh ghi thứ 11 hết chờ sau 5009,48 ms, không thực thi muộn, rồi pool dùng lại được. Container QA được xóa sau kiểm tra owner; không phục hồi lên DB học viên. Đây là kiểm chứng cơ chế local, không phải RTO/RPO hoặc tải production. Receipt riêng: `polyglot-workspace/backlog-20261025/database-resource-native-verified/runner-evidence.json`.

## AI và phát âm

Tutor mặc định `TUTOR_PROVIDER=none`; `none`/`off` không kích hoạt provider dù còn credential trong môi trường. Chỉ `TUTOR_PROVIDER=openai` cùng `TUTOR_MAX_REMOTE_REQUESTS_PER_DAY` là số nguyên dương, `OPENAI_API_KEY` và `OPENAI_MODEL` hợp lệ mới bật gọi từ xa. Giới hạn ngày bằng 0 giữ provider tắt; bài học và câu trả lời đã soạn vẫn dùng được. Đây là hướng dẫn cấu hình, không tự cấp quyền bật dịch vụ trả phí. Endpoint cố định `https://api.openai.com/v1/responses`, không nhận URL tùy ý từ học viên, `store:false`, không cung cấp tools hay chức năng truy cập tài khoản. Không coi `store:false` là bảo đảm xóa mọi log của provider; quản trị cần xem chính sách dữ liệu của nhà cung cấp. [Hợp đồng tạo văn bản](https://developers.openai.com/api/docs/guides/text), [kiểm soát dữ liệu](https://developers.openai.com/api/docs/guides/your-data).

Tutor dùng tối đa 2 request đang chạy và 4 đang chờ trên mỗi instance (adapter local cũ dùng 1 slot chạy), một request mỗi tài khoản; thứ tự FIFO theo tài khoản, quota trợ giúp 20 lượt/phút lưu DB; circuit ngắt 30s sau 3 lỗi liên tiếp. Job chờ hết budget bị loại, provider nhận tín hiệu abort, không gọi khi budget còn dưới 500ms; không ghi history sau deadline. Provider đã nhận request có thể vẫn tính phí cho phần đã xử lý. Đây là giới hạn cho một instance. Khi chạy nhiều replica, phải đưa quota/budget/lease về bộ điều phối chung và kiểm tra fairness. Chưa benchmark cost, model quality hay on-device inference; không cho rằng thiết bị nào cũng chạy model. Context chỉ lấy bài public đúng phiên bản; lịch sử câu hỏi riêng theo user, giữ tối đa 100 và có quyền xóa. Policy chặn trợ giúp nếu đang placement/exam/ranked, kiểm tra lại trước khi trả kết quả; service policy lỗi thì từ chối hỗ trợ.

Adapter Azure cần `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`; chỉ nhận WAV PCM16 mono 16kHz, tối đa khoảng 30s, locale `en-US`/`zh-CN`. Audio không lưu vào DB. UI chỉ bật recorder khi provider được cấu hình và học viên đồng ý gửi; stream đóng khi dừng/rời bài, chuyển WAV tại thiết bị. Chưa gọi provider thật/chưa hiệu chuẩn; cần kiểm tra mic/codec/permission trên thiết bị thật. Không suy ra vị trí lưỡi từ audio; hướng dẫn cấu âm cần nội dung chuyên môn đã duyệt. [REST Speech](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short). Browser sample hiện dùng voice synthesis được cài trên thiết bị, hiển thị nguồn và lỗi; trước ra mắt cần asset đã duyệt cho mọi bài/giọng cần hỗ trợ.

## Thư viện

Search gồm ghi chú do project soạn và tùy chọn Wikimedia API. Nguồn ngoài được gắn nhãn tài liệu tham khảo chưa duyệt, không tự xuất bản vào giáo trình. Chỉ cho lưu ID `local-*` hoặc `wiki-(en|zh)-pageid`, endpoint HTTPS allowlist cố định, redirect không theo; không fetch URL nội bộ hoặc URL tự nhập. Tải về là ghi chú/bản trích văn bản mở đầu kèm nguồn/license, không hứa tải mọi PDF hoặc toàn bộ sách. [MediaWiki Search](https://www.mediawiki.org/wiki/API:Search). Cần bổ sung bộ nguồn ngôn ngữ, quyền tải và quy trình đánh giá trước vận hành tự động diện rộng.

## Backup và phục hồi

```powershell
node scripts/backup-check.mjs
```

Script xác minh Docker container thuộc project `polyglot-local`, dump cả bốn domain database (`identity`, `learning`, `community`, `tutor`) vào `backups/` (gitignored), phục hồi vào DB scratch có UUID, kiểm tra đúng target và các bảng/bản ghi, sau đó xóa đúng DB scratch và file tạm trong container. File dump local được giữ. Với backup định kỳ có lưu giữ theo ngày và checksum `.sha256`, dùng `npm run db:backup` (`scripts/scheduled-backup.mjs`). Production cần lưu object store phiên bản và mã hóa, kiểm tra consistent point giữa domain, retention, quyền truy cập, RPO/RTO đã thống nhất. Không xóa volume Docker để “reset” dữ liệu người dùng.

### Bản sao embedded local

Bản sao thư mục PGlite phải giữ cả thư mục rỗng và file. Chỉ đối chiếu hash file không chứng minh bản backup khởi động được. Dùng snapshot nhất quán do engine hỗ trợ hoặc sao chép khi toàn bộ writer đã đóng; không sao chép trực tiếp DB đang chạy rồi coi đó là backup hợp lệ. Phục hồi vào thư mục mới, kiểm tra inventory file/thư mục và dữ liệu trước khi cần dùng backup thật.

Ngày25/10 phát hiện bản sao trước khởi động thiếu14 thư mục rỗng mỗi domain và lỗi `pg_notify` khi mở. Bản gốc được giữ nguyên. Bản phục hồi riêng bổ sung cấu trúc thư mục từ cluster rỗng của cùng engine, không lấy file dữ liệu mới; cả54 bảng khớp hash từng dòng với snapshot khởi động. Sau khi đóng, bản phục hồi được sao chép và mở lại nguyên trạng cho cả4 domain. Đây là kiểm chứng phục hồi snapshot local, không chứng minh tính nhất quán liên miền của backup nóng, dữ liệu hiện tại, PostgreSQL production hay RPO/RTO. Evidence riêng tư nằm trong `polyglot-workspace/backlog-20261025`; không commit dump hoặc dữ liệu tài khoản.

## Migration, rollback và release

Mỗi service áp dụng migration checksum dưới transaction/advisory lock trước readiness. Release theo expand→backfill→switch→contract; snapshot lượt bài và revision giữ nguyên khi bản mới xuất hiện. Schema migrations không rollback bằng sửa file cũ. Tạo backup đã restore thử trước thay đổi dữ liệu; giữ bản ứng dụng trước và kiểm tra khả năng đọc cả schema cũ/mới. Local language publication kiểm tra số bài và checklist có evidence của admin; đây là attestation thủ công, chưa tự chứng minh chất lượng audio/curriculum.

Trước nhiều instance phải: tách secret theo service/audience hoặc workload identity; unique DB credentials; khóa/token giới hạn scope; quota phân tán; job leasing; outbox/consumer dedupe; SFU consent và storage retention; bổ sung structured telemetry/correlation/SLO alert. Không đưa JWT HMAC chung local hay một global queue lock thành thiết kế đa vùng không giới hạn.

## Trình duyệt

### Cấu hình ICE cho phòng luyện tập (P10)

Phần media vẫn có cổng nghiệm thu riêng; cấu hình dưới đây không chứng minh
TURN, thiết bị hoặc kết nối qua hai mạng đã hoạt động. Community đọc cấu hình
khi khởi động và chỉ khi `COMMUNITY_MEDIA_ENABLED=1`:

| Biến của Community | Giá trị |
|---|---|
| `COMMUNITY_MEDIA_ICE_URLS` | JSON array tối đa8 URL `stun:`, `stuns:`, `turn:` hoặc `turns:` đã được người vận hành cấp; mặc định `[]` |
| `COMMUNITY_MEDIA_ICE_POLICY` | `all` mặc định; `relay` đòi ít nhất một URL TURN |
| `COMMUNITY_MEDIA_TURN_SECRET` | Khóa32–256 ký tự, dùng chung với TURN hỗ trợ coturn REST `use-auth-secret`; bắt buộc nếu cấu hình TURN |

Không đưa khóa này vào biến `VITE_*`, mã trình duyệt hoặc log. Cấu hình sai làm
Community từ chối khởi động với lỗi tổng quát; media tắt thì bỏ qua cấu hình ICE.
Không có máy chủ STUN công cộng được tự thêm. Người dùng không gửi URL/policy
trong API. Chỉ phiên đã được Identity và quyền thành viên phòng hiện tại xác nhận
mới nhận cấu hình qua session response `no-store`; trình duyệt chỉ tạo kết nối sau
thao tác Connect. Mặc định hiện tại không mở dịch vụ mạng bên ngoài.

Thông tin TURN tạm dùng username hết hạn20phút tính từ thời gian DB và mật khẩu
HMAC-SHA1/Base64 theo [coturn TURN REST API](https://github.com/coturn/coturn/wiki/turnserver).
Suffix username được băm theo tài khoản/phòng/epoch; không gửi các ID gốc hay khóa
gốc cho trình duyệt. Phòng hiện kết thúc sau 10 phút; nếu tăng thời gian phòng cần
kiểm tra lại vòng đời thông tin TURN. Token tạm đã cấp không phải ACL thu hồi tức
thì tại TURN khi rời phòng. Giới hạn băng thông/allocation, đồng bộ đồng hồ TURN,
HTTPS của web và thử hai mạng/relay thực vẫn cần được cấu hình và xác minh riêng.
Không lưu token TURN vào DB, local storage hay lịch sử bản ghi.

### Kiểm thử trình duyệt

Trong lượt kiểm tra lại ngày03/10, chạy browser E2E nhiều worker đồng thời với suite PGlite đã làm Vite Windows thoát mã3221226505. Chưa xác định được nguyên nhân hoặc có kết luận sửa bug native. Lượt6browserworkers sau chạy riêng không làm Vite thoát; cấu hình mặc định mới giới hạn2browserworkers (CI1) và giữ2 service-testworkers, chạy các nhóm kiểm chứng theo lượt. Full browser suite 19/19 đạt ở native và Docker. Đây là giảm áp lực trên máy local, không phải benchmark tải hay bằng chứng loại bỏ mọi native crash. Nếu gặp lại, giữ log runner và dùng Docker 8088 để kiểm tra độc lập; không xóa dữ liệu để khắc phục.

Một lượt full suite trên Windows Node 24.16.0 đã abort native ở V8/WASM trong lúc nhiều worker PGlite/Docker chạy song song. Chưa chứng minh nguyên nhân; upstream có [báo cáo native crash khi khởi tạo PGlite đồng thời](https://github.com/electric-sql/pglite/issues/1053). Giới hạn test worker ở 2 và khởi tạo embedded domain lần lượt; các lượt giới hạn worker sau đạt 21/21, 22/22 rồi 30/30 sau sửa review. Đây là giảm áp lực/giảm tái hiện, không tuyên bố sửa bug upstream. PostgreSQL thật không dùng WASM backend và kiểm tra riêng vẫn đạt.

Đã thử Browser của ứng dụng; bootstrap lỗi native bridge “browser-client is not trusted”. Không điều khiển tab/profile khác để vượt lỗi. Bộ E2E repo dùng process headless Brave riêng với context tạm và đã chạy được. Tải Chromium mặc định timeout từ CDN; không coi đó là lỗi sản phẩm. [Playwright executablePath](https://playwright.dev/docs/api/class-browsertype#browser-type-launch-option-executable-path). CI nên cài browser chuẩn cùng version Playwright và chạy lại.

## Mục tiêu RPO/RTO & Diễn tập Khôi phục Thảm họa (Disaster Recovery Drill)

- **Targets (PostgreSQL 18 + Streaming Replication Overlay):**
  - **RPO <= 15 phút** (với streaming standby `infra/compose.replication.yaml` + snapshot định kỳ có SHA-256 & AES-256-GCM).
  - **RTO <= 60 phút** (phục hồi qua `scripts/db-restore.mjs` / promote standby `pg_ctl promote`).
- **Checklist Diễn tập DR định kỳ (Windows PowerShell):**
  1. Tạo backup có SHA-256 và mã hóa AES-256-GCM:
     `node scripts/db-backup.mjs --mode=postgres --encrypt --keep-days=14` (hoặc `--mode=pglite` cho local `.data/`).
  2. Kiểm chứng toàn vẹn SHA-256 & giải mã không đụng DB đang chạy:
     `node scripts/db-restore.mjs --file=backups/<file>.dump.enc --database=<domain> --verify-only`
  3. Diễn tập restore tự động vào scratch DB và đối chiếu số dòng:
     `node scripts/backup-check.mjs`
  4. Kiểm tra failover Read Replica / Gateway upstream: cấu hình `READ_DATABASE_URL` trỏ `127.0.0.1:5449`, ngắt `postgres-replica` và xác nhận `queryRead` tự chuyển về primary + Nginx `max_fails=3` ngắt upstream lỗi mà không retry `POST`.


---

## 4. Serverless Limits & Cost Optimization ($0 Baseline)

- **Bounded Runtime / Serverless Ceilings:**
  - **Payload & Body Caps:** Nginx `client_max_body_size 2m`, Gateway `bodyLimit 1.4 MB`, downstream domain services `256 KB`.
  - **Request & DB Timeouts:** HTTP `requestTimeout` `15s–35s` (Nginx `proxy_read_timeout 15s`, AI/Tutor `32s–35s`), PostgreSQL `statement_timeout` `10s` (`DB_STATEMENT_TIMEOUT_MS`), `lock_timeout` `5s`, `idle_in_transaction_session_timeout` `15s`.
  - **Connection Pool & Load Shedding:** `DB_POOL_MAX` `10–50`, Gateway/service backpressure `MAX_IN_FLIGHT=512`, `MAX_HEAP_MB=1536`, rolling `MAX_EVENT_LOOP_LAG_MS=2000`, ephemeral disk limited to build/temp dirs (`backups/`, `.data/`, `data/vault/`, `data/testbank/`, `apps/web/public/audio*/` stay external/volume-mounted).
- **Cost Optimization Levers ($0 Stack):**
  - **Audio Bandwidth Compression:** Active audio uses `48 kHz` Ogg Opus `32 kbps` (`-91.3%` byte reduction vs WAV) with `public, max-age=31536000, immutable` Edge Caching and optional zero-code CDN offload via `VITE_CDN_BASE_URL` (note: external CDN domains require either same-origin routing or extending Nginx CSP `connect-src`/`media-src`).
  - **Read-Through + Stampede-Coalesced Caching:** Public curriculum catalog/languages & OAuth provider lists use `createAppCache` (`packages/runtime/cache.ts`, `CACHE_BACKEND=memory` by default, Redis/Valkey adapter pluggable without app edits) and deterministic tag invalidation on admin writes.
  - **Cold-Start & Eager-Allocation Elimination:** Heavy local speech/ONNX providers (`apps/tutor/local-speech.ts`) lazy-load via dynamic `import()` only when `SPEECH_LOCAL=1` and cache binary SHA-256 verification per process.
  - **AI & Storage Cost Caps:** Hybrid AI routes enforce per-user daily quotas (`tutor-010`) + PII scrubbing + curriculum fallback before remote calls; expired sessions, idempotency keys, DLQ entries, and product feedback obey bounded retention pruning (`scripts/prune-expired-records.mjs`).

---

## 5. Horizontal vs Vertical Scaling & Stateless Verification

- **Stateless Verification in PostgreSQL 18 Mode (`SERVICE_DISCOVERY_MODE=docker|k8s`):**
  - `gateway` (stateless proxy, in-memory `UpstreamBreaker` + shared PG rate-limit fallback, scales horizontally `2..12` pods at `65-70%` CPU).
  - `identity` (JWT key-ring verification + PG `sessions`/`refresh_tokens`, stateless horizontally `2..8` pods).
  - `learning` (catalog cache auto-expiring 30s or pluggable `CACHE_BACKEND=external` + PG locks/idempotency, scales horizontally `2..12` pods; mount read-only `data/` + `audio/` volumes cleanly).
  - `community` (PG matchmaking locks + WebSocket/SSE sticky-session or external pub/sub, scales `2..8` pods).
  - `tutor` (scales **vertically** (`memory: 1536Mi`, `cpu: 1.5`) when local speech/Ollama models run; scales horizontally `1..6` pods for stateless remote hybrid quotas).
- **Leader-Elected Singletons:** Cron pruning and DLQ dispatchers acquire PG advisory leases (`packages/runtime/leader-election.ts`), preventing duplicate execution across replicas.
