---
status: active
owner: platform-ops
last_verified: 2026-12-19
---

# Chiến lược Kiểm thử và Quy chuẩn Test (Testing Guide)

Polyglot Platform duy trì bộ kiểm thử tự động gồm các bộ **unit/integration test** (`tests/**/*.test.ts`, chạy qua `npm run test:ci`) và **E2E Playwright** (`tests/e2e/*.spec.ts`, chạy qua `npm run test:e2e`), đi kèm các cổng kiểm tra tĩnh (`guardrails`, `docs:check`, `audit:security`, `typecheck`). Để xem số lượng tệp test hiện hành theo thời gian thực, chạy `npm run guardrails` (trường `scannedTests`).

## 1. Các lớp kiểm thử và lệnh thực thi

| Lớp | Lệnh | Công cụ & Phạm vi | Khi nào chạy |
|---|---|---|---|
| Cổng tĩnh & Build | `npm run verify` | `guardrails` -> `audit:security` -> `typecheck` (root + `apps/web`) -> `build:server` -> `build` (Vite) | Mọi lần trước khi commit / mở PR |
| Unit & Integration (toàn bộ) | `npm test` | `tsx --test --test-concurrency=2 tests/**/*.test.ts` | Khi phát triển local (chạy 1 file: `npx tsx --test tests/<ten>.test.ts`) |
| Unit & Integration (chuẩn CI) | `npm run test:ci` | `scripts/run-ci-tests.mjs`: chia lô `BATCH_SIZE = 40` tệp, `--test-concurrency=2`, tự bỏ qua 2 bộ phụ thuộc `../../TaiLieu` nếu chạy trên runner không có Zone C | Bắt buộc trước khi đẩy PR |
| PostgreSQL 18 Native Gate | `npx tsx --test tests/checkpoint-repository.test.ts` | Chạy trực tiếp trên container `postgres:18-alpine` qua biến `CHECKPOINT_NATIVE_TEST_URL` | Khi sửa SQL, lock, transaction, checkpoint |
| E2E Trình duyệt | `npm run test:e2e` | Playwright (`playwright.config.ts`) trên `tests/e2e/*.spec.ts` | Khi sửa luồng UI, auth, placement, audio, WebRTC |

## 2. Chi tiết cách hoạt động của `test:ci` và `test:e2e`

### 2.1. `scripts/run-ci-tests.mjs` (`npm run test:ci`)

- Quét toàn bộ `tests/**/*.test.ts` theo thứ tự bảng chữ cái và chạy thành từng lô 40 tệp với `--test-concurrency=2` để kiểm soát mức dùng RAM trên Windows và GitHub Actions runner.
- Kiểm tra sự tồn tại của `../../TaiLieu/graded-readers/README.md`. Nếu đang chạy trong môi trường CI không gắn kho `TaiLieu/` bên ngoài, script tự động bỏ qua đúng 2 bộ test phụ thuộc kho ngữ liệu cục bộ (`tests/upgrade-content-dossiers.test.ts` và `tests/vault-quality-tiers.test.ts`) và ghi log rõ ràng; toàn bộ các bộ test còn lại vẫn chạy đầy đủ.

### 2.2. Playwright E2E (`playwright.config.ts`)

- Cấu hình mặc định: `timeout: 40000` (40s/test), `expect.timeout: 10000` (10s), `fullyParallel: false`, `workers: CI ? 1 : 2`, `trace: "retain-on-failure"`, lưu kết quả tại `.data/test-results/app`.
- Tự động khởi chạy backend bằng `npm run dev -- --postgres` (timeout 90s) nếu không truyền `E2E_BASE_URL`.
- Các biến điều khiển hữu ích khi chạy local:
  - `E2E_BASE_URL`: trỏ vào một phiên ứng dụng đã bật sẵn.
  - `E2E_BROWSER_PATH`: chỉ định đường dẫn trình duyệt Chromium/Chrome cục bộ.
  - `E2E_SOFTWARE_RENDERING=1`: thêm cờ `--disable-gpu` khi chạy trên máy không có GPU hoặc VM.

Chạy một file E2E cụ thể:

```powershell
npx playwright test tests/e2e/learning.spec.ts
```

## 3. Quy tắc Guardrails cấm gian lận và làm yếu Test (`scripts/ci-guardrails.mjs`)

`npm run guardrails` quét toàn bộ tệp được Git theo dõi (`git ls-files`) và chặn cứng build nếu vi phạm bất kỳ quy tắc nào sau đây:

1. **Cấm tập trung 1 test (`.only`):** mọi lệnh `test.only(`, `it.only(`, `describe.only(` trong `tests/` đều báo lỗi `FOCUSED_TEST_FORBIDDEN (.only)`.
2. **Cấm bỏ qua tĩnh (`.skip`):** mọi lệnh `test.skip("...")`, `it.skip("...")`, `describe.skip("...")` đều báo lỗi `STATIC_SKIP_FORBIDDEN (.skip)`.
3. **Cấm vượt rào không có test:** chuỗi `passWithNoTests` bị cấm tuyệt đối (`PASS_WITH_NO_TESTS_FORBIDDEN`).
4. **Cấm vi phạm ranh giới kiến trúc:**
   - `apps/community/` và `apps/tutor/` không được import giá trị trực tiếp từ `apps/learning/content.ts` (phải dùng `packages/contracts/starter-snippets.ts`).
   - `apps/web/src/` không được import giá trị từ backend services hoặc `packages/runtime/`.
   - `packages/contracts/` không được phụ thuộc ngược vào `apps/` hoặc `packages/runtime/`.
5. **Cấm commit dữ liệu runtime hoặc tệp quá khổ:** chặn `.data/`, `backups/`, `dist/`, `dist-server/`, `playwright-report/`, `test-results/`, `data/vault/`, `data/testbank/`, tệp `.env` (trừ `.env.example`), tệp `.dump/.pem/.key/.log` và tệp mã nguồn vượt `6 MiB` (ngoại trừ `apps/learning/content.ts`).

### Quy tắc viết test chuẩn (Zero-Fake Policy)

- Không sửa assertion, rubric hay verifier chỉ để ép test xanh khi phát hiện bug thật ở code nghiệp vụ.
- Không bọc `try/catch` nuốt lỗi trong hàm test hoặc hardcode giá trị trả về giả cho hàm đang cần kiểm chứng.
- Không mock toàn bộ tầng DB cho các bài kiểm tra tích hợp repository; ưu tiên PGlite độc lập trong thư mục tạm hoặc PostgreSQL 18 thật.

## 4. Hướng dẫn viết test mới

1. **Unit / Integration test (`tests/<feature>.test.ts`):**
   - Dùng `node:test` (`describe`, `test`) và `node:assert/strict` chạy qua `tsx --test`.
   - Khởi tạo ứng dụng Fastify bằng hàm `create<Service>App({ db, secret, ... })` và gọi `app.inject(...)` thay vì mở cổng TCP thật nếu không cần test mạng.
   - Đóng kết nối DB (`await db.close()`) và dọn thư mục tạm trong `after` / `finally` để không rò rỉ file handle trên Windows.
2. **E2E test (`tests/e2e/<flow>.spec.ts`):**
   - Kiểm tra cả 2 chế độ trình bày khi thay đổi giao diện lớn (`Basic` mặc định và `Cinematic3D`) cùng độ rộng di động (`375px` / `320px`, không tràn ngang).
   - Luôn dọn dữ liệu hoặc dùng tài khoản thử nghiệm sinh mới theo từng test để không phụ thuộc thứ tự chạy.
3. **Kiểm tra trước khi đẩy code:** chạy đúng file test vừa thêm, sau đó chạy `npm run verify` và `npm run test:ci`.

## Tài liệu liên quan

- [CI/CD và Cổng PR](ci-cd.md)
- [Bảo mật hệ thống](security.md)
- [Ma trận gia cố hệ thống](system-hardening-matrix.md)
- [Mục lục tài liệu](../README.md)
