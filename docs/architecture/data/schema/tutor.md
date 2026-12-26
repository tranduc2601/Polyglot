---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Physical Schema — Domain `tutor` (14 bảng)

> **Sinh tự động 100% từ PostgreSQL/PGlite catalog** (`pg_attribute`, `pg_constraint`, `pg_index`, `pg_trigger`) qua `npx tsx scripts/introspect-schema.ts --write-docs`. Không sửa tay các bảng bên dưới.

- **Phạm vi:** Hội thoại trợ lý AI, lịch sử, thư viện cá nhân, luyện nói/phát âm và hạn mức sử dụng hằng ngày
- **Tổng số bảng:** 14 | **Non-constraint Index:** 13 | **Trigger:** 0
- **Quay lại:** [Tổng quan Kiến trúc Dữ liệu](../overview.md) | [Cổng Data Model](../../data-model.md)

## 1. Data Dictionary (Cột & Ràng buộc thực tế từ DDL)

### `assistant_daily_requests`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/global-assistant.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `day` | `DATE` | NOT NULL | — |
| `count` | `INTEGER` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id, day)`

### `assistant_messages`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/global-assistant.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `thread_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `input_hash` | `TEXT` | NOT NULL | — |
| `question` | `TEXT` | NULL | — |
| `locale` | `TEXT` | NOT NULL | — |
| `response` | `JSONB` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (thread_id) REFERENCES assistant_threads(id) ON DELETE CASCADE`; `PRIMARY KEY (id)`; `UNIQUE (user_id, request_id)`

### `assistant_threads`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/global-assistant.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `scope` | `JSONB` | NOT NULL | — |
| `scope_key` | `TEXT` | NOT NULL | — |
| `scope_revision` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `legacy_course_release_id` | `UUID` | NULL | — |

- **Ràng buộc:** `PRIMARY KEY (id)`; `UNIQUE (user_id, scope_key)`

### `saved_resources`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/library.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `resource_id` | `TEXT` | NOT NULL | — |
| `metadata` | `JSONB` | NOT NULL | — |
| `content` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`; `UNIQUE (user_id, resource_id)`

### `tutor_ai_daily_usage`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/tutor-provider.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `day` | `DATE` | NOT NULL | — |
| `requests` | `BIGINT` | NOT NULL | — |

- **Ràng buộc:** `CHECK (requests > 0)`; `PRIMARY KEY (day)`

### `tutor_ai_user_daily_usage`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/tutor-provider.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `day` | `DATE` | NOT NULL | — |
| `requests` | `INTEGER` | NOT NULL | `0` |
| `speech_seconds` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `CHECK (requests >= 0)`; `CHECK (speech_seconds >= 0)`; `PRIMARY KEY (user_id, day)`

### `tutor_caption_usage`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/caption-providers.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `feature` | `TEXT` | NOT NULL | — |
| `day` | `DATE` | NOT NULL | — |
| `units` | `BIGINT` | NOT NULL | — |

- **Ràng buộc:** `CHECK (feature = ANY (ARRAY['speech'::text, 'translation'::text]))`; `CHECK (units > 0)`; `PRIMARY KEY (feature, day)`

### `tutor_help_rate`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/app.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `bucket` | `TIMESTAMPTZ` | NOT NULL | — |
| `count` | `INTEGER` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id, bucket)`

### `tutor_history`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/app.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `lesson_version` | `INTEGER` | NOT NULL | — |
| `question` | `TEXT` | NOT NULL | — |
| `response` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `request_id` | `UUID` | NULL | — |
| `input_hash` | `TEXT` | NULL | — |

- **Ràng buộc:** `PRIMARY KEY (id)`

### `tutor_history_generation`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/global-assistant.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `generation` | `UUID` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id)`

### `tutor_pronunciation_usage`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/pronunciation-provider.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `day` | `DATE` | NOT NULL | — |
| `seconds` | `BIGINT` | NOT NULL | — |

- **Ràng buộc:** `CHECK (seconds > 0)`; `PRIMARY KEY (day)`

### `tutor_speaking`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/speaking.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `input_hash` | `TEXT` | NOT NULL | — |
| `lesson_id` | `TEXT` | NOT NULL | — |
| `lesson_version` | `INTEGER` | NOT NULL | — |
| `task_id` | `TEXT` | NOT NULL | — |
| `response` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (user_id, request_id)`

### `tutor_speaking_rate`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/speaking.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `bucket` | `TIMESTAMPTZ` | NOT NULL | — |
| `count` | `INTEGER` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id, bucket)`

### `tutor_speaking_usage`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/tutor/speaking-provider.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `day` | `DATE` | NOT NULL | — |
| `seconds` | `BIGINT` | NOT NULL | — |

- **Ràng buộc:** `CHECK (seconds > 0)`; `PRIMARY KEY (day)`


## 2. Danh mục Index (13 non-constraint indexes — giữ nguyên biểu thức & `WHERE`)

| Bảng | Tên Index | Kiểu | Biểu thức cột | Điều kiện lọc (`WHERE`) |
|---|---|---|---|---|
| `assistant_messages` | `assistant_message_history` | BTREE | `user_id, thread_id, created_at, id` | — |
| `assistant_messages` | `assistant_messages_thread_id_idx` | BTREE | `thread_id` | — |
| `assistant_messages` | `assistant_messages_user_recent_idx` | BTREE | `user_id, created_at DESC, id DESC` | `(response IS NOT NULL)` |
| `assistant_messages` | `assistant_replay_expiry` | BTREE | `user_id, created_at` | `(response IS NULL)` |
| `assistant_threads` | `assistant_threads_user_created_idx` | BTREE | `user_id, created_at DESC` | — |
| `saved_resources` | `saved_resources_user_created_idx` | BTREE | `user_id, created_at DESC` | — |
| `tutor_ai_user_daily_usage` | `tutor_ai_user_daily_usage_day_idx` | BTREE | `day` | — |
| `tutor_help_rate` | `tutor_rate_expiry` | BTREE | `bucket` | — |
| `tutor_history` | `tutor_owner` | BTREE | `user_id, created_at` | — |
| `tutor_history` | `tutor_replay` | UNIQUE BTREE | `user_id, request_id` | `(request_id IS NOT NULL)` |
| `tutor_speaking` | `tutor_speaking_owner` | BTREE | `user_id, lesson_id, lesson_version, task_id, created_at DESC` | — |
| `tutor_speaking` | `tutor_speaking_user_created_idx` | BTREE | `user_id, created_at DESC` | — |
| `tutor_speaking_rate` | `tutor_speaking_rate_expiry` | BTREE | `bucket` | — |

## 3. Triggers PostgreSQL (0)

Không có trigger PL/pgSQL trong domain này.

## 4. Biểu đồ phụ thuộc Khóa ngoại (Physical FK Graph — 1 cạnh)

Mũi tên `cha --> con` thể hiện bảng cha phải tồn tại trước khi chèn bảng con, và khi xóa phải xóa bảng con trước bảng cha.

```mermaid
flowchart LR
  assistant_threads --> assistant_messages
```
