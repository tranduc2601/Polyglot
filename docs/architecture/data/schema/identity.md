---
status: active
owner: architecture
last_verified: 2026-12-24
---

# Physical Schema — Domain `identity` (9 bảng)

> **Sinh tự động 100% từ PostgreSQL/PGlite catalog** (`pg_attribute`, `pg_constraint`, `pg_index`, `pg_trigger`) qua `npx tsx scripts/introspect-schema.ts --write-docs`. Không sửa tay các bảng bên dưới.

- **Phạm vi:** Tài khoản, phiên, refresh token family, OAuth, audit và góp ý sản phẩm
- **Tổng số bảng:** 9 | **Non-constraint Index:** 13 | **Trigger:** 0
- **Quay lại:** [Tổng quan Kiến trúc Dữ liệu](../overview.md) | [Cổng Data Model](../../data-model.md)

## 1. Data Dictionary (Cột & Ràng buộc thực tế từ DDL)

### `account_audit`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `actor` | `UUID` | NOT NULL | — |
| `target` | `UUID` | NOT NULL | — |
| `action` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`

### `auth_limits`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `key` | `TEXT` | NOT NULL | — |
| `attempts` | `INTEGER` | NOT NULL | — |
| `window_start` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (key)`

### `oauth_accounts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/oauth.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `provider` | `TEXT` | NOT NULL | — |
| `provider_subject` | `TEXT` | NOT NULL | — |
| `access_token_enc` | `TEXT` | NULL | — |
| `refresh_token_enc` | `TEXT` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (user_id) REFERENCES users(id)`; `PRIMARY KEY (id)`; `UNIQUE (provider, provider_subject)`

### `oauth_states`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/oauth.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `state_hash` | `TEXT` | NOT NULL | — |
| `provider` | `TEXT` | NOT NULL | — |
| `nonce` | `TEXT` | NOT NULL | — |
| `code_verifier_enc` | `TEXT` | NOT NULL | — |
| `redirect_uri` | `TEXT` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `consumed_at` | `TIMESTAMPTZ` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (state_hash)`

### `product_feedback`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/product-feedback.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `input_hash` | `TEXT` | NOT NULL | — |
| `category` | `TEXT` | NOT NULL | — |
| `message` | `TEXT` | NOT NULL | — |
| `page_ref` | `TEXT` | NULL | — |
| `status` | `TEXT` | NOT NULL | `'new'::text` |
| `revision` | `INTEGER` | NOT NULL | `1` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (category = ANY (ARRAY['bug'::text, 'suggestion'::text, 'content'::text, 'other'::text]))`; `CHECK (char_length(message) >= 10 AND char_length(message) <= 4000)`; `CHECK (revision >= 1)`; `CHECK (status = ANY (ARRAY['new'::text, 'triaged'::text, 'closed'::text]))`; `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`; `PRIMARY KEY (id)`; `UNIQUE (user_id, request_id)`

### `refresh_token_families`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/tokens.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `session_id` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `revoked_at` | `TIMESTAMPTZ` | NULL | — |
| `revoke_reason` | `TEXT` | NULL | — |

- **Ràng buộc:** `FOREIGN KEY (session_id) REFERENCES sessions(id)`; `FOREIGN KEY (user_id) REFERENCES users(id)`; `PRIMARY KEY (id)`

### `refresh_tokens`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/tokens.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `family_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `token_hash` | `TEXT` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `used_at` | `TIMESTAMPTZ` | NULL | — |
| `revoked_at` | `TIMESTAMPTZ` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (family_id) REFERENCES refresh_token_families(id)`; `FOREIGN KEY (user_id) REFERENCES users(id)`; `PRIMARY KEY (id)`; `UNIQUE (token_hash)`

### `sessions`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `token_hash` | `TEXT` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `revoked_at` | `TIMESTAMPTZ` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (user_id) REFERENCES users(id)`; `PRIMARY KEY (id)`; `UNIQUE (token_hash)`

### `users`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/identity/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `name` | `TEXT` | NOT NULL | — |
| `email` | `TEXT` | NOT NULL | — |
| `password_hash` | `TEXT` | NOT NULL | — |
| `role` | `TEXT` | NOT NULL | `'learner'::text` |
| `status` | `TEXT` | NOT NULL | `'active'::text` |
| `ui_locale` | `TEXT` | NOT NULL | `'vi'::text` |
| `timezone` | `TEXT` | NOT NULL | `'Asia/Saigon'::text` |
| `age_assurance` | `TEXT` | NOT NULL | `'unverified'::text` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `date_of_birth` | `TEXT` | NULL | — |
| `theme_mode` | `TEXT` | NOT NULL | `'system'::text` |
| `presentation_mode` | `TEXT` | NOT NULL | `'basic'::text` |
| `timezone_changed_at` | `TIMESTAMPTZ` | NULL | — |
| `timezone_revision` | `INTEGER` | NOT NULL | `0` |
| `totp_secret_enc` | `TEXT` | NULL | — |
| `totp_enabled` | `BOOLEAN` | NOT NULL | `false` |
| `totp_last_step` | `BIGINT` | NULL | — |

- **Ràng buộc:** `CHECK (age_assurance = ANY (ARRAY['unverified'::text, 'verified'::text]))`; `CHECK (date_of_birth IS NULL OR date_of_birth ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'::text AND date_of_birth::date <= CURRENT_DATE)`; `CHECK (presentation_mode = ANY (ARRAY['basic'::text, 'cinematic'::text]))`; `CHECK (role = ANY (ARRAY['learner'::text, 'editor'::text, 'admin'::text]))`; `CHECK (status = ANY (ARRAY['active'::text, 'disabled'::text, 'deleting'::text, 'deleted'::text]))`; `CHECK (theme_mode = ANY (ARRAY['light'::text, 'dark'::text, 'system'::text]))`; `CHECK (timezone_revision >= 0)`; `PRIMARY KEY (id)`; `UNIQUE (email)`


## 2. Danh mục Index (13 non-constraint indexes — giữ nguyên biểu thức & `WHERE`)

| Bảng | Tên Index | Kiểu | Biểu thức cột | Điều kiện lọc (`WHERE`) |
|---|---|---|---|---|
| `account_audit` | `account_audit_actor_idx` | BTREE | `actor, created_at DESC` | — |
| `auth_limits` | `auth_limits_window_idx` | BTREE | `window_start` | — |
| `oauth_accounts` | `oauth_accounts_user_idx` | BTREE | `user_id` | — |
| `product_feedback` | `product_feedback_owned` | BTREE | `user_id, created_at DESC, id DESC` | — |
| `product_feedback` | `product_feedback_queue` | BTREE | `status, created_at DESC, id DESC` | — |
| `product_feedback` | `product_feedback_recent_idx` | BTREE | `created_at DESC, id DESC` | — |
| `product_feedback` | `product_feedback_retention` | BTREE | `created_at` | — |
| `refresh_tokens` | `refresh_tokens_family_idx` | BTREE | `family_id` | — |
| `refresh_tokens` | `refresh_tokens_user_active_idx` | BTREE | `user_id, revoked_at` | — |
| `sessions` | `sessions_active_user_idx` | BTREE | `user_id, expires_at DESC` | `(revoked_at IS NULL)` |
| `sessions` | `sessions_expires_idx` | BTREE | `expires_at` | `(revoked_at IS NULL)` |
| `sessions` | `sessions_user_idx` | BTREE | `user_id` | — |
| `users` | `users_created_at_idx` | BTREE | `created_at DESC` | — |

## 3. Triggers PostgreSQL (0)

Không có trigger PL/pgSQL trong domain này.

## 4. Biểu đồ phụ thuộc Khóa ngoại (Physical FK Graph — 7 cạnh)

Mũi tên `cha --> con` thể hiện bảng cha phải tồn tại trước khi chèn bảng con, và khi xóa phải xóa bảng con trước bảng cha.

```mermaid
flowchart LR
  refresh_token_families --> refresh_tokens
  sessions --> refresh_token_families
  users --> oauth_accounts
  users --> product_feedback
  users --> refresh_token_families
  users --> refresh_tokens
  users --> sessions
```
