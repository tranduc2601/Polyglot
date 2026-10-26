# Polyglot — nền tảng học ngoại ngữ

Web học tiếng Anh và tiếng Trung với giao diện Việt/Anh/Trung, gồm React frontend và 5 tiến trình API độc lập: Gateway, Identity, Learning, Community và Tutor. Mỗi domain sở hữu database riêng, dùng PGlite local hoặc PostgreSQL server.

**Cập nhật: 26/10/2026. Dự án đang phát triển, chưa hoàn tất nghiệm thu toàn sản phẩm.** Hiện trạng dưới đây đối chiếu source và bản ghi kiểm chứng; các quan sát runtime có ngày ghi nhận, không bảo đảm tiến trình hiện vẫn chạy.

## Chức năng hiện có

| Phần | Phạm vi triển khai |
|---|---|
| Giao diện | UI Việt/Anh/Trung; **Basic / Cinematic3D** độc lập với **sáng / tối / theo hệ thống**. Cinematic dùng Three.js; Basic không cần cảnh WebGL. Frontend có thay đổi riêng chưa commit nên working tree có thể khác HEAD. |
| Tài khoản | Đăng ký learner, session, thiết lập cá nhân, phân quyền quản trị và xuất bản nội dung. |
| Học tập | Danh mục, placement, bài học theo phiên bản, kế hoạch học/ôn tập, lịch sử riêng; gõ và viết tay tách biệt, Pinyin→Hanzi, hoạt họa nét chữ. |
| Đánh giá | Autosave theo revision, tiếp tục lượt thi, thời hạn/chấm điểm từ server; checkpoint cuối khóa và quyền học khóa kế tiếp. **Checkpoint chưa bật trên main hiện có**; xem trạng thái tích hợp bên dưới. |
| Trợ lý và phản hồi | Hướng dẫn biên tập theo bài, trợ giúp tài liệu, phản hồi viết/nói và lịch sử riêng; AI, nhận dạng/chấm phát âm phụ thuộc cấu hình và không phải chứng nhận năng lực. |
| Cộng đồng | Ghép luyện tập, chat, bảng xếp hạng theo ngôn ngữ, chặn/báo cáo; có luồng WebRTC, đồng ý media và phụ đề/dịch tùy chọn. Thiết bị thật và TURN qua hai mạng còn cần nghiệm thu. |
| Thư viện/quản trị | Tìm/lưu tài liệu có nguồn, bản nháp, phản hồi sản phẩm, quản lý tài khoản và xuất bản giáo trình có kiểm tra điều kiện. |

## Giáo trình, audio và tích hợp hiện tại

Phân biệt **source/bản QA**, **bản sao thử tích hợp** và **database main của người học**:

- Checkpoint B44–B48 ngày 26/10 ghi nhận main có **17 khóa / 169 bài đã xuất bản**, **0 khóa bật checkpoint**. Phạm vi gồm tiếng Anh Foundation/A1–C2 và tiếng Trung Foundation/1–9; các khóa Trung hiện khai báo Giản thể.
- Giáo trình mở rộng có **17 × 20 = 340 bài**. Bản QA và bản sao backup main đã kiểm tra xuất bản/checkpoint, giữ enrollment và version pin cũ. Xuất bản/kích hoạt trên main vẫn chờ quyền thao tác rõ ràng; không tự nâng khóa người học hoặc khôi phục QA đè lên main.
- Manifest audio ghi nhận **5.753 asset**. Kiểm tra kỹ thuật trước đây không thay thế nghe duyệt: `reviewStatus` hiện vẫn `pending`. Chưa có bộ chọn nhiều giọng/vùng phát âm cho cùng văn bản.
- Có tài nguyên nét chữ cho các chữ Phồn thể được kiểm tra; chưa có giáo trình Phồn thể đầy đủ hay bộ chọn Giản thể/Phồn thể.

Chi tiết: [phạm vi chữ viết/giọng đọc](docs/script-voice-coverage.md), [giáo trình](docs/curriculum-release-progress.md), [checkpoint](docs/course-checkpoint-progress.md), [nhật ký tích hợp mới nhất](docs/backlog-continuation-2026-10-25.md).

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

Các lệnh có sẵn; đây **không phải kết quả vừa chạy** trong lần sửa README:

```powershell
npm.cmd test
npm.cmd run typecheck
npm.cmd run build
```

Kiểm tra có phụ thuộc riêng:

```powershell
npm.cmd run db:check
npm.cmd run test:e2e
```

- `db:check` cần PostgreSQL Docker ở `5448` và `.env`; dùng schema scratch trong `polyglot_test`, kiểm tra rồi xóa riêng schema đó.
- Playwright mặc định mở `npm run dev -- --postgres` ở `5173`, có thể dùng lại server ngoài CI. Dùng dữ liệu QA phù hợp, tránh chạy nhầm dữ liệu học thật.
- `E2E_BASE_URL` chọn stack đã chạy thì Playwright không mở web server. `E2E_BROWSER_PATH` chọn executable Chromium khi cần; không dùng profile cá nhân.
- Các probe `tests/native/` có điều kiện/launcher riêng; `npm test` không chứng minh đã chạy hết PostgreSQL native hoặc thiết bị thật.

Các mốc test/build trước đây và phạm vi nằm trong [bằng chứng tích hợp](docs/excellence-evidence.json) và [nhật ký gần nhất](docs/backlog-continuation-2026-10-25.md). Frontend chưa commit không được suy thành đã kiểm chứng toàn bộ ở HEAD.

## Quy tắc dữ liệu và phần còn mở

UI locale, ngôn ngữ giải thích, môn học, enrollment, kỹ năng gõ/viết tay và rating độc lập. Server quyết định thời hạn/chấm điểm; request lặp không cấp tiến độ hai lần. Lượt thi giữ snapshot phiên bản, không gửi đáp án hay gợi ý AI. Giáo trình mới không tự thay pin enrollment cũ.

Migration cộng thêm, có checksum/khóa; không sửa migration đã áp dụng. Giữ backup đã thử phục hồi và dữ liệu người học. Ngày sinh tự khai không phải xác minh tuổi. Report không tự ban vĩnh viễn hay khóa tất cả người cùng IP.

Còn mở: kích hoạt giáo trình/checkpoint trên main; hiệu chuẩn năng lực độc lập; Escape/fullscreen/IME và media/permission/TURN trên thiết bị thật; nghe duyệt/ngôn ngữ; cấu hình/nghiệm thu provider, tải/chi phí và vận hành production. QA riêng còn bị chặn bởi ngưỡng RAM và quyền kiểm tra cluster ở mốc gần nhất: [phục hồi QA](docs/private-qa-recovery-2026-10-26.md). Số lượng test và dữ liệu giả lập không đóng các cổng này.

## Tài liệu

- [Kiến trúc](docs/architecture.md), [kế hoạch triển khai](docs/implementation-plan.md), [sổ tiến độ](docs/progress.md).
- [Trạng thái workspace](../project-state.md), [queue đang áp dụng](../pending-task-queue.json), [queue chất lượng/giao diện](../post-task-excellence-queue.json). Ba liên kết này nằm ngoài repo ứng dụng, chỉ có trong workspace đầy đủ.
- [Ma trận ra mắt](docs/launch-readiness.md), [vận hành/backup](docs/operations.md), [hướng dẫn IDE](docs/ide-guide.md).
- [Luồng học/tổng kết khóa](docs/course-summary-and-learning-flow-repair.md), [trợ lý](docs/lesson-assistant.md), [lịch sử riêng](docs/private-learning-history.md), [quyền riêng tư bảng xếp hạng](docs/ranking-privacy.md).
- [Bàn giao lõi](docs/learning-core-delivery.md) và [trải nghiệm học](docs/learner-experience-delivery.md) là bằng chứng theo thời điểm/phạm vi; đối chiếu checkpoint mới nhất trước khi dùng làm hiện trạng.
