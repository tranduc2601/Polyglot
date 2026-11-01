# Polyglot — nền tảng học ngoại ngữ

Web học tiếng Anh và tiếng Trung với giao diện Việt/Anh/Trung, gồm React frontend và 5 tiến trình API độc lập: Gateway, Identity, Learning, Community và Tutor. Mỗi domain sở hữu database riêng, dùng PGlite local hoặc PostgreSQL server.

**Cập nhật: 31/10/2026 (Mốc V5B / QUEUE-86). Dự án đang phát triển, chưa hoàn tất nghiệm thu toàn sản phẩm.** Hiện trạng dưới đây đối chiếu source code thực tế và hồ sơ kiểm chứng V5A/V5B; các quan sát runtime có ngày ghi nhận, không bảo đảm tiến trình hiện vẫn chạy.

## Chức năng hiện có

| Phần | Phạm vi triển khai |
|---|---|
| Giao diện | UI Việt/Anh/Trung; **Basic / Cinematic3D** độc lập với **sáng / tối / theo hệ thống** (Cinematic dùng Three.js; Basic dùng CSS thuần). Hệ thống SVG vector `<AppIcon />` nội bộ (khử sạch AI emojis); hiệu ứng chuỗi học tập ngọn lửa sống `<LivingFlameEffect />`; Sidebar trượt linh hoạt (thu gọn giải phóng 100% viewport); bố cục **Bento Grid** 2 cột trên Desktop (giảm ~40% cuộn) & 1 cột trên Mobile (320px 0px overflow); Dark Mode chuẩn tương phản cao (`#0F172A`). |
| Tài khoản & Bảo mật | Đăng ký learner, session, thiết lập cá nhân, phân quyền quản trị và xuất bản nội dung. **Gateway Security Shield**: hạn mức request theo IP/token/account, CSP hash đồng bộ, chặn payload quá tải (JSON <= 262KB, media <= 1.4MB); Quản trị múi giờ canonical IANA với quy tắc khóa 720h (30 ngày), tính chuỗi học Streak 🔥 chuẩn UTC server (loại trừ xem lướt, tự chấm điểm, hoặc replay). |
| Học tập | Danh mục, placement, bài học theo phiên bản, kế hoạch học/ôn tập, lịch sử riêng; gõ và viết tay tách biệt, Pinyin→Hanzi, hoạt họa nét chữ. **Trọn bộ giáo trình thực tế Chu kỳ 27–30** (36 bài học mở rộng supplemental lessons); Lộ trình Luyện viết 3 bước (Micro-drill Hán tự Mễ tự cách 米字格, ghép câu mẫu, viết đoạn văn); Trạm khắc phục lỗi sai & mẹo nhớ (Error Clinic & Mnemonic Deck); Bộ chuyển đổi biến thể chữ Hán (Giản thể / Phồn thể / Song song); Modal tra cứu Hán-Việt & chiết tự (Morpheme Inspector); Studio đối chiếu tam ngữ Trilingual Contrastive Studio (16 thẻ chuyên ngành, không chấm điểm ngữ nghĩa ảo). |
| Đánh giá & Ngân hàng đề | Autosave theo revision, tiếp tục lượt thi, thời hạn/chấm điểm từ server. **248 file testbank đạt 100% playable** (4.941 forms, 0 partial, 0 unavailable), phục hồi **10.384 câu trắc nghiệm** từ `ungraded-choice` sang câu hỏi chấm điểm khách quan (đạt **55.826 câu trắc nghiệm**); Bảo mật **Pre-submit 100%** (không rò rỉ đáp án/bài mẫu qua active attempt hay GET endpoint); Liên kết rubric chính xác 1-1 đạt **2.468 task-solution models**, hỗ trợ Phần 3 bài toán khoa học chuyên ngành tiếng Việt và candidate defense; Bảng kết quả đánh giá 4 kỹ năng trung thực (Speaking skip minh bạch, không điểm ảo). **Checkpoint chưa bật trên main hiện có**. |
| Trợ lý và phản hồi | Hướng dẫn biên tập theo bài, trợ giúp tài liệu, phản hồi viết/nói và lịch sử riêng; Khung chat Trợ lý học tập đa lượt (Messenger/Linear style) với bubble kính mờ, typing indicator 3 chấm; Khử tiền tố hội thoại (`Alice:`, `Bác sĩ:`) trong pipeline TTS; Luyện nói Local Speaking với thước đo âm lượng Web Audio thực tế và hướng dẫn khẩu hình Sagittal trực quan. AI, nhận dạng/chấm phát âm phụ thuộc cấu hình và không phải chứng nhận năng lực. |
| Cộng đồng | Ghép luyện tập, chat, bảng xếp hạng theo ngôn ngữ, chặn/báo cáo; luồng WebRTC, đồng ý media và phụ đề/dịch tùy chọn. Cơ chế bảo vệ ghép cặp chống churn (phạt cooldown 60s/300s/900s khi hủy/rời sớm 3 lần trong 5 phút), bộ đếm thời gian hồi phục Monotonic chống lệch đồng hồ, đóng signaling 2 chiều và khóa cặp khi có báo cáo/rút quyền camera, quy tắc thi đấu minh bạch Fair-Play. Thiết bị thật và TURN qua hai mạng còn cần nghiệm thu. |
| Thư viện/quản trị | Tìm/lưu tài liệu có nguồn, bản nháp, phản hồi sản phẩm, quản lý tài khoản và xuất bản giáo trình có kiểm tra điều kiện. Kho học liệu TaiLieu Vault biên soạn lên **1.023 tài liệu** và **19.758 tài nguyên**, hỗ trợ SafeMarkdown AST chống 100% XSS, bộ lọc Facet đa chiều (OR ngôn ngữ/trình độ, AND kỹ năng) và Slide-over Drawer đọc tài liệu tam ngữ. |

## Giáo trình, audio và tích hợp hiện tại

Phân biệt **source/bản QA**, **bản sao thử tích hợp** và **database main của người học**:

- Checkpoint B44–B48 ghi nhận main có **17 khóa / 169 bài đã xuất bản**, **0 khóa bật checkpoint**. Phạm vi gồm tiếng Anh Foundation/A1–C2 và tiếng Trung Foundation/1–9; các khóa Trung hiện khai báo Giản thể.
- Giáo trình mở rộng có **17 × 20 = 340 bài**. Bản QA và bản sao backup main đã kiểm tra xuất bản/checkpoint, giữ enrollment và version pin cũ. Xuất bản/kích hoạt trên main vẫn chờ quyền thao tác rõ ràng; không tự nâng khóa người học hoặc khôi phục QA đè lên main.
- Kho học liệu TaiLieu Vault: Recompile đạt **1.023 source files**, **19.758 tài nguyên học liệu**, **36 supplemental lessons** bao gồm Chu kỳ 27, 28, Foundations, 29 và 30 (0 cảnh báo, revision `c22087be`).
- Ngân hàng đề thi Testbank: Recompile đạt **248 source files**, **4.941 forms 100% playable** (0 partial, 0 unavailable), **55.826 câu trắc nghiệm khách quan** được chấm điểm (revision `fd4e3788`). Đã khôi phục 10.384 câu từ `ungraded-choice` sang graded objective questions.
- Đáp án tự luận và Rubric: Liên kết chính xác **2.468 task-solution models** (+223 nhiệm vụ so với mốc cũ), 0 rò rỉ prompt qua active attempt (pre-submit privacy 100%).
- Manifest audio ghi nhận **5.753 asset**. Kiểm tra kỹ thuật trước đây không thay thế nghe duyệt: `reviewStatus` hiện vẫn `pending`. Chưa có bộ chọn nhiều giọng/vùng phát âm cho cùng văn bản.
- Có tài nguyên nét chữ cho các chữ Phồn thể được kiểm tra; bộ chuyển đổi biến thể chữ Hán (Giản thể / Phồn thể / Song song) đã hoạt động ở tầng UI; chưa có giáo trình Phồn thể đầy đủ riêng biệt.

Chi tiết: [hồ sơ nghiệm thu V5B](docs/v5b-evidence/completion-audit.md), [hồ sơ nghiệm thu V5A](docs/v5a-evidence/completion-audit.md), [cầu nối agent bridge](docs/agent-bridge.md), [bản đồ kiến trúc](docs/architecture-map.md), [phạm vi chữ viết/giọng đọc](docs/script-voice-coverage.md), [giáo trình](docs/curriculum-release-progress.md), [checkpoint](docs/course-checkpoint-progress.md), [nhật ký tích hợp gần nhất](docs/backlog-continuation-2026-10-25.md).

## Công nghệ và cấu trúc

Node.js **24+**, TypeScript, Fastify 5, React 19, Vite 8, PostgreSQL 18/PGlite và Playwright. Dependencies được khóa trong `package-lock.json`.

```text
apps/gateway/    Điểm vào /api/v1
apps/identity/   Tài khoản, session, quyền và preferences
apps/learning/   Giáo trình, placement, checkpoint và tiến độ
apps/community/ Ghép cặp, phòng, bảng xếp hạng và moderation
apps/tutor/     Trợ lý, phản hồi, provider và thư viện
apps/web/       React UI, Basic/Cinematic và browser assets
packages/       Contracts và runtime dùng chung
infra/          Docker Compose và cấu hình local
scripts/        Runner, quản trị, kiểm tra DB và chuẩn bị assets
tests/          Source tests, E2E và các probe native riêng
docs/           Kiến trúc, runbook và bằng chứng theo phạm vi
```

| Tiến trình | Cổng local mặc định | Database |
|---|---:|---|
| Web Vite | 5173 | — |
| Gateway | 4100 | — |
| Identity | 4101 | identity |
| Learning | 4102 | learning |
| Community | 4103 | community |
| Tutor + library | 4104 | tutor |

## Chạy local trên Windows

PowerShell, tại thư mục chứa `package.json`:

```powershell
Set-Location 'D:\Desktop\t-i-2\outputs\polyglot-platform'
npm.cmd ci
npm.cmd run dev
```

Mở [web local](http://localhost:5173). Runner tạo `.env` local với secret ngẫu nhiên nếu chưa có. Khi không cấu hình URL database, mỗi domain dùng PGlite riêng trong `.data/`; không cần Docker, dữ liệu giữ qua khởi động lại.

**PGlite và PostgreSQL là hai bộ dữ liệu riêng.** Không thấy tài khoản khi đổi chế độ không có nghĩa mất dữ liệu. Không chạy hai writer trên cùng thư mục PGlite. Dừng runner của mình bằng Ctrl+C trước khi mở lại. Sửa backend cần khởi động lại API; Vite cập nhật frontend khi lưu file.

Vite mặc định dùng `5173` với `strictPort`. Bản tích hợp main gần nhất được ghi nhận ở [cổng 5174](http://localhost:5174), khác cấu hình mặc định; xem [trạng thái workspace](../project-state.md) trước khi mở thêm runner. Các cổng QA `5196/5199` thuộc stack riêng, không tự khởi chạy theo lệnh dev.

### PostgreSQL local

Sau lần chạy đầu đã tạo `.env`, dừng runner rồi mở Docker Desktop:

```powershell
docker compose --env-file .env -f infra/compose.yaml up -d
npm.cmd run dev -- --postgres
```

PostgreSQL bind `127.0.0.1:5448`; bốn database domain có role sở hữu riêng. Password local dùng chung phục vụ khởi động; production cần credentials riêng. Không dùng `down -v` để dừng nếu cần giữ dữ liệu.

### Tạo quản trị viên mới

Đăng ký web chỉ tạo learner. CLI dành cho người có quyền quản trị máy:

```powershell
npm.cmd run admin:create -- --email=admin@polyglot.local --postgres
```

Với PGlite, bỏ `--postgres` và dừng Identity trước khi chạy. CLI không ghi đè tài khoản đã tồn tại hoặc nâng quyền tài khoản khác. Mật khẩu ngẫu nhiên lưu trong `.data/admin-<UUID>.txt`, không in terminal hay commit; chuyển sang nơi lưu riêng rồi xóa file credential. Không giả định checkout/database mới đã có admin.

### Docker toàn bộ ứng dụng

Sau khi có `.env` local và Docker Desktop:

```powershell
docker compose --env-file .env -f infra/compose.yaml -f infra/compose.app.yaml up -d --build
```

Cấu hình local được mô tả trong [hướng dẫn Docker](docs/ide-guide.md), với web ở [cổng 8088](http://localhost:8088). Đây không phải bằng chứng đã build/chạy lại Docker ngày cập nhật README. HTTPS, origin/cookie, secrets, backup và điều kiện ra mắt cần cấu hình/nghiệm thu riêng.

## AI, giọng nói và media

- Tutor mặc định `TUTOR_PROVIDER=none`. Gọi từ xa cần provider rõ ràng, cấu hình hợp lệ và hạn mức ngày dương; credential còn trong môi trường không tự bật `none/off`.
- Phụ đề/dịch mặc định `CAPTION_SPEECH_PROVIDER=off`, `CAPTION_TRANSLATION_PROVIDER=off`. Mỗi adapter cần cấu hình và hạn mức riêng; không tự dùng credential Tutor.
- Nhận dạng lời nói và chấm phát âm là hai khả năng khác nhau. Không có provider khả dụng thì UI báo giới hạn tương ứng; không giả điểm hoặc chất lượng đã hiệu chuẩn.
- Camera/mic bắt đầu tắt; recording/phụ đề tuân theo đồng ý của phiên. Source tích hợp không thay thế nghiệm thu permission, ASR/dịch hay media thật.

Xem [chính sách Tutor](docs/tutor-production-policy.md), [luyện nói đã lưu](docs/saved-speaking-production.md), [chấm phát âm](docs/pronunciation-production.md), [phụ đề/dịch](docs/production-captions.md), [ICE/TURN và vận hành](docs/operations.md). Không đưa provider key vào frontend hoặc Git.

## Kiểm chứng

Các lệnh kiểm thử và build có sẵn trong dự án:

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

Kiểm tra cơ sở dữ liệu và E2E:

```powershell
npm.cmd run db:check
npm.cmd run test:e2e
```

Biên dịch lại chỉ mục dữ liệu:

```powershell
node scripts/build-tailieu-vault-index.mjs
node scripts/build-testbank-index.mjs
```

**Kết quả kiểm chứng thực tế tại mốc V5B (QUEUE-86, ngày 31/10/2026):**
- `npm.cmd run typecheck`: Đạt **0 lỗi** trên cả Root và Web (`tsc --noEmit && tsc -p apps/web/tsconfig.json --noEmit`), Exit Code 0.
- `npm.cmd test`: **851 total tests**: **849 PASS**, **0 FAIL**, **2 SKIPPED** (PostgreSQL 18 native row-lock/deadline tests), **0 CANCELLED**, thời gian chạy 383.9s, Exit Code 0.
- `npm.cmd run build`: Vite v8.3.2 bundle thành công **4.699 modules** trong **26.12s**, Exit Code 0.
- `node scripts/build-tailieu-vault-index.mjs`: **1.023** source files, **19.758** resources, **36** supplemental lessons, 0 warnings (rev `c22087be`), Exit Code 0.
- `node scripts/build-testbank-index.mjs`: **248** source files, **4.941** forms (**100% playable**, 0 partial, 0 unavailable), **55.826** objective graded MCQs (rev `fd4e3788`), Exit Code 0.

Lưu ý:
- `db:check` cần PostgreSQL Docker ở `5448` và `.env`; dùng schema scratch trong `polyglot_test`, kiểm tra rồi xóa riêng schema đó.
- Playwright mặc định mở `npm run dev -- --postgres` ở `5173`, có thể dùng lại server ngoài CI. Dùng dữ liệu QA phù hợp, tránh chạy nhầm dữ liệu học thật.
- `E2E_BASE_URL` chọn stack đã chạy thì Playwright không mở web server. `E2E_BROWSER_PATH` chọn executable Chromium khi cần; không dùng profile cá nhân.
- Các probe `tests/native/` có điều kiện/launcher riêng; 2 test bỏ qua trong `npm test` (`checkpoint-native-deadline` và `checkpoint-native-row-lock`) yêu cầu instance PostgreSQL 18 thực tế với biến môi trường `TARGET_POSTGRES_URL`.
- Chi tiết hồ sơ nghiệm thu đối chiếu tại [hồ sơ nghiệm thu V5B](docs/v5b-evidence/completion-audit.md) và [bằng chứng V5A](docs/v5a-evidence/completion-audit.md).

## Quy tắc dữ liệu và phần còn mở

UI locale, ngôn ngữ giải thích, môn học, enrollment, kỹ năng gõ/viết tay và rating độc lập. Server quyết định thời hạn/chấm điểm; request lặp không cấp tiến độ hai lần. Lượt thi giữ snapshot phiên bản, không gửi đáp án hay gợi ý AI. Giáo trình mới không tự thay pin enrollment cũ.

Migration cộng thêm, có checksum/khóa; không sửa migration đã áp dụng. Giữ backup đã thử phục hồi và dữ liệu người học. Ngày sinh tự khai không phải xác minh tuổi. Report không tự ban vĩnh viễn hay khóa tất cả người cùng IP.

**Các giới hạn thực tế và phần còn mở (Part C - V5B Completion Audit):**
1. **Hiệu chuẩn ngôn ngữ từ chuyên gia bản xứ cho nội dung AI:** Toàn bộ học liệu thực tế bổ sung (Chu kỳ 27–30) và các master dossiers mang nhãn bắt buộc `[PROVENANCE: AI-SYNTHESIZED]`. Dù cân bằng cấu trúc CEFR/HSK, việc chứng nhận năng lực sư phạm và văn phong tự nhiên đòi hỏi giáo viên bản xứ thẩm định trước khi thương mại hóa.
2. **Hiệu chuẩn môi trường âm học & microphone vật lý:** Chấm điểm phát âm trong `local-speaking.tsx` sử dụng bộ phân tích Web Audio API và heuristics xác định. Độ nhạy microphone, lọc tiếng ồn nền, độ vang phòng chưa được chứng nhận trên thiết bị phần cứng vật lý.
3. **Cụm cơ sở dữ liệu PostgreSQL đa node ngoài:** Bộ test suite chạy với SQLite in-memory và mock repositories; 2 test native row-lock/deadline cần kết nối cụm PostgreSQL 18 độc lập để kiểm chứng khóa dòng đồng thời ở tải cao.
4. **Kích hoạt checkpoint trên main:** Checkpoint cuối khóa chưa kích hoạt trên database main người học; cần quyền vận hành rõ ràng.
5. **Escape/fullscreen/IME và media/permission/TURN trên thiết bị thật:** Chưa triển khai public deployment, chi tiêu API bên thứ ba, hay cấu hình TURN production qua 2 mạng riêng biệt. QA riêng còn bị chặn bởi ngưỡng RAM và quyền kiểm tra cluster: xem [phục hồi QA](docs/private-qa-recovery-2026-10-26.md).

## Tài liệu

- [Hồ sơ nghiệm thu V5B](docs/v5b-evidence/completion-audit.md), [Hồ sơ nghiệm thu V5A](docs/v5a-evidence/completion-audit.md).
- [Cầu nối Agent Bridge](docs/agent-bridge.md), [Bản đồ kiến trúc](docs/architecture-map.md).
- [Kiến trúc](docs/architecture.md), [kế hoạch triển khai](docs/implementation-plan.md), [sổ tiến độ](docs/progress.md).
- [Trạng thái workspace](../project-state.md), [queue đang áp dụng](../pending-task-queue.json), [queue chất lượng/giao diện](../post-task-excellence-queue.json). Ba liên kết này nằm ngoài repo ứng dụng, chỉ có trong workspace đầy đủ.
- [Ma trận ra mắt](docs/launch-readiness.md), [vận hành/backup](docs/operations.md), [hướng dẫn IDE](docs/ide-guide.md).
- [Luồng học/tổng kết khóa](docs/course-summary-and-learning-flow-repair.md), [trợ lý](docs/lesson-assistant.md), [lịch sử riêng](docs/private-learning-history.md), [quyền riêng tư bảng xếp hạng](docs/ranking-privacy.md).
- [Bàn giao lõi](docs/learning-core-delivery.md) và [trải nghiệm học](docs/learner-experience-delivery.md) là bằng chứng theo thời điểm/phạm vi; đối chiếu checkpoint mới nhất trước khi dùng làm hiện trạng.
