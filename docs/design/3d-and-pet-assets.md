---
status: active
owner: design-ui
last_verified: 2026-12-19
---

# Quy chuẩn Tài nguyên 3D, Pet Companion và Quy trình `assets:sync`

Tài liệu này chuẩn hóa thông số kỹ thuật cho hệ thống thú cưng đồng hành 3D (Pet Companion), kiến trúc render trên `apps/web`, các hợp đồng kiểm thử bị khóa và quy trình đồng bộ gói tài nguyên nặng qua `npm run assets:sync`.

## 1. Chuẩn kỹ thuật mô hình 3D (Mốc V8 Master)

Toàn bộ mô hình 3D của hệ thống Pet lấy tệp `dragon_dark_emperor_v8_master.glb` (thuộc bộ `apps/web/public/pets/models/*_v8_master.glb`) làm chuẩn đối chiếu bắt buộc:

- **Định dạng đóng gói**: glTF 2.0 binary (`.glb`), xuất từ Blender `5.3.1` với Khronos glTF Blender I/O `v5.3.43`.
- **Không dùng phần mở rộng nén phụ thuộc decoder ngoài**: `extensionsUsed: []` (cấm Draco, Meshopt, BasisU) để đảm bảo tải trực tiếp bằng bộ phân tích glTF chuẩn trên mọi trình duyệt mà không cần WASM decoder bổ sung.
- **Ngân sách hình học và dung lượng**:
  - Mẫu chuẩn nặng `13,338,336` bytes (`12.72 MiB`), giới hạn cứng trên CI là `<= 20,000,000` bytes.
  - Mật độ lưới chuẩn: `41,534` đỉnh (`verts`) và `63,399` tam giác (`tris`).
  - Đủ 5 thuộc tính đỉnh (`vertex attributes`): `POSITION`, `NORMAL`, `TEXCOORD_0`, `JOINTS_0`, `WEIGHTS_0`.
- **Điểm tựa mặt đất (Grounding)**: Tọa độ đáy `minY == 0.0` xuyên suốt tư thế nghỉ (rest pose) và mọi khung hình animation để Pet không bị lơ lửng hoặc chìm sàn.
- **Vật liệu PBR và Texture**: Sử dụng 4 bản đồ PBR PNG kích thước `2048x2048` (baseColor, normal, metallicRoughness, emissive) kết hợp vật liệu nhấn khoang miệng (oral accent).
- **Hệ xương và Hoạt ảnh (Rig & Clips)**:
  - Bộ xương chuẩn `DarkDragon_Rig` có `15` khớp (`joints`).
  - Mọi mô hình giai đoạn trưởng thành bắt buộc có đủ 3 clip chạy ở `24 fps`: `Idle` (`4.0s`), `Pet` (`3.5833s`), `Play` (`3.0s`).

## 2. Danh mục 4 loài và 4 giai đoạn tiến hóa

Tệp khai báo trung tâm `apps/web/public/pets/models/manifest.json` quản lý đủ `16` cấu hình (4 loài x 4 giai đoạn: `egg`, `hatchling`, `scholar`, `guardian`):

| Mã loài (`species`) | Tên thiết kế | Hệ xương chuẩn | Đặc điểm hình thái chính |
| :--- | :--- | :--- | :--- |
| `dark_emperor_dragon` | Dark Emperor Dragon | `DarkDragon_Rig` (15 khớp) | Mốc chuẩn V8 Master, vảy tối kết hợp đường phát sáng emissive |
| `astra_fox` | Astral Kitsune | `AstraFox_Rig` (20 khớp) | Hồ ly đa đuôi, khớp đuôi uyển chuyển và ánh sáng tinh tú |
| `celestial_owl` | Astrolabe Sentinel | `CelestialOwl_Rig` (16 khớp) | Cú thiên văn kết hợp vòng hỗn thiên nghi xoay quanh trục |
| `ink_dragon` | Sumi-e Calligraphy Dragon | Rig thân uốn sóng | Rồng thủy mặc không cánh, thân chữ S liền mạch theo nét bút lông |

## 3. Kiến trúc Runtime Pet trong `apps/web`

Luồng hiển thị và tương tác Pet được tách thành các module độc lập trong `apps/web/src/`:

- **Điều phối trạng thái và tiến hóa**: `pet.tsx`, `pet-evolution.ts` và `pet-companion-3d.tsx` quản lý điểm kinh nghiệm, giai đoạn tiến hóa và tương tác chạm/chơi của người học.
- **Định tuyến tài nguyên**: `pet-assets.ts` cung cấp `getPetModelPath` và bảng ánh xạ clip mặc định `PET_3D_DEFAULT_CLIP_MAP`.
- **Tải tài nguyên an toàn CSP**: `pet-3d-loader.ts` bắt buộc dùng `THREE.TextureLoader`, tuyệt đối không dùng `ImageBitmapLoader` để tránh vi phạm chính sách Content Security Policy (CSP) với `blob:` worker.
- **Vật liệu và ánh sáng**: `pet-3d-shader.ts` cung cấp hàm `patchPetOrganicMaterial` giúp bảo toàn bản đồ PBR gốc từ Blender, thiết lập `envMapIntensity = 1.05` và giữ `emissiveIntensity >= 1.35` để các đường sáng nổi bật trên cả nền sáng và nền tối.
- **Biểu cảm mắt và chuyển động**: `pet-3d-eyes.ts` định nghĩa bảng cấu hình `PET_3D_EYE_SPECS` (9 mục cố định), còn `pet-3d-motion.ts` và `pet-3d-stage.ts` điều khiển chuyển tiếp mượt giữa các clip `Idle`, `Pet`, `Play`.
- **Chế độ dự phòng 2D**: `pet-2d-stage.tsx` phục vụ khi người dùng chọn `PresentationMode = basic` hoặc thiết bị không hỗ trợ WebGL.

## 4. Hợp đồng kiểm thử bị khóa và quy tắc bảng màu

Hai bộ test tự động khóa cứng chất lượng Pet 3D trên CI. Mọi chỉnh sửa mô hình hoặc shader đều phải vượt qua cả hai bộ này:

1. **`tests/pet-true-3d.test.ts` (`TRUE3D-01`, `04`, `05`, `06`)**:
   - Dung lượng tệp `.glb` chuẩn không vượt quá `20,000,000` bytes.
   - Bắt buộc tồn tại `emissiveTexture`.
   - Số khớp xương tối thiểu `>= 15` joints.
   - Bắt buộc chứa đủ 3 clip `["Idle", "Pet", "Play"]`.
   - Chiều cao mô hình chuẩn hóa `height >= 1.5`.
2. **`tests/ui-glass-dock-pet-polish.test.ts` (`UX5-07`)**:
   - Khóa số lượng đúng `9` mục trong `PET_3D_EYE_SPECS`. Không xóa bớt hoặc đổi cấu trúc khóa khi chưa cập nhật hợp đồng tương ứng.
3. **Danh sách mã màu hổ phách bị cấm**:
   - Cấm tuyệt đối 4 mã hex `#F59E0B`, `#D97706`, `#FBBF24`, `#FCD34D` trong mọi tệp `pet-*.ts` và CSS.
   - Thay thế bằng bảng màu vàng ấm đã duyệt: `#C9A45C`, `#E8B84B`, `#F0CA6E`.

## 5. Quy trình đồng bộ tài nguyên nặng (`npm run assets:sync`)

Do dữ liệu học liệu nén, bộ đề thi và tệp âm thanh có dung lượng lớn nên không lưu trực tiếp trong lịch sử Git. Script `scripts/sync-assets.mjs` tải và xác thực toàn bộ gói tài nguyên về máy cục bộ hoặc máy chủ triển khai.

### Cấu trúc các gói tài nguyên

| Gói dữ liệu | Dung lượng ước tính | Nội dung chính | Cờ chọn lọc |
| :--- | :--- | :--- | :--- |
| Gói mặc định (Full Standard) | `~329 MiB` | Vault + Testbank + Errata Overlay (`~35.4 MiB`) và Audio nén Opus `.ogg` + MFA JSON (`~293.5 MiB`) | `npm run assets:sync` |
| Chỉ dữ liệu Backend | `~35.4 MiB` | Chỉ Vault và Testbank, bỏ qua audio cho môi trường CI/backend nhẹ | `npm run assets:sync -- --only=vault,testbank` |
| Gói WAV gốc (Tùy chọn) | `~2.5 GiB` | Bản thu WAV không nén phục vụ tái biên dịch audio hoặc nghiên cứu âm học | `--only=audio-wav` hoặc `--include-optional` |

### Lệnh vận hành và biến môi trường

```bash
# Đồng bộ đầy đủ gói tiêu chuẩn (~329 MiB)
npm run assets:sync

# Chỉ tải Vault và Testbank cho máy chủ API không phục vụ tệp âm thanh cục bộ
npm run assets:sync -- --only=vault,testbank

# Tải thêm gói WAV gốc tùy chọn
npm run assets:sync -- --include-optional
```

- **Đổi nguồn mirror lưu trữ**: Thiết lập biến môi trường `POLYGLOT_ASSETS_BASE_URL` khi muốn kéo gói tài nguyên từ mirror nội bộ hoặc bộ nhớ cục bộ thay vì nguồn mặc định.

### Cơ chế bảo mật và kiểm tra toàn vẹn trong `sync-assets.mjs`

1. **Ràng buộc giao thức tải**: Chỉ cho phép tải qua HTTPS, hoặc `file:` và địa chỉ `localhost` khi kiểm thử cục bộ. Mọi chuyển hướng (redirect) hạ cấp từ HTTPS xuống HTTP đều bị từ chối ngay lập tức.
2. **Chống path traversal**: Kiểm tra nghiêm ngặt mọi đường dẫn trích xuất để đảm bảo tệp giải nén không bao giờ thoát khỏi `targetDir`.
3. **Xác thực SHA-256 và kích thước byte**: Mọi tệp nén đều được đối chiếu mã băm SHA-256 và dung lượng byte chính xác trước khi giải nén.
4. **Kiểm tra tệp sentinel (tránh tải lại dư thừa)**: Script kiểm tra sự tồn tại của các tệp mốc:
   - `vault/catalog.json`
   - `testbank/index.json`
   - `audio-compressed/audio-compressed-manifest.json` (hoặc `audio/manifest.json`)
   Nếu sentinel hợp lệ và khớp phiên bản, quá trình đồng bộ sẽ bỏ qua bước tải lại. Khi gặp lỗi thiếu tệp hoặc sai lệch đồng bộ audio/stroke, xem hướng dẫn xử lý tại [docs/runbooks/audio-and-stroke-sync.md](../runbooks/audio-and-stroke-sync.md).

## Tài liệu liên quan

- [Quy chuẩn giao diện (Design System)](design-system.md)
- [Kiến trúc Web Frontend](../architecture/services/web.md)
- [Hướng dẫn bắt đầu](../getting-started/getting-started.md)
