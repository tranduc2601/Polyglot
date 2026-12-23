---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Physical Schema — Domain `runtime` (13 bảng)

> **Sinh tự động 100% từ PostgreSQL/PGlite catalog** (`pg_attribute`, `pg_constraint`, `pg_index`, `pg_trigger`) qua `npx tsx scripts/introspect-schema.ts --write-docs`. Không sửa tay các bảng bên dưới.

- **Phạm vi:** 13 bảng hạ tầng dùng chung từ `packages/runtime/` (migrations, idempotency, exam observation, opt-in HA/outbox/jobs)
- **Tổng số bảng:** 13 | **Non-constraint Index:** 8 | **Trigger:** 3
- **Quay lại:** [Tổng quan Kiến trúc Dữ liệu](../overview.md) | [Cổng Data Model](../../data-model.md)

## 1. Data Dictionary (Cột & Ràng buộc thực tế từ DDL)

### `api_idempotency_keys`

- **Trạng thái:** Active | **Nguồn SQL:** `packages/runtime/idempotency.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `TEXT` | NOT NULL | — |
| `scope` | `TEXT` | NOT NULL | — |
| `idempotency_key` | `TEXT` | NOT NULL | — |
| `request_hash` | `TEXT` | NOT NULL | — |
| `status_code` | `INTEGER` | NOT NULL | — |
| `response_body` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `state` | `TEXT` | NOT NULL | `'completed'::text` |

- **Ràng buộc:** `CHECK (state = ANY (ARRAY['in_progress'::text, 'completed'::text]))`; `CHECK (status_code >= 200 AND status_code <= 599)`; `PRIMARY KEY (user_id, scope, idempotency_key)`

### `exam_observation_epochs`

- **Trạng thái:** Feature-gated | **Nguồn SQL:** `packages/runtime/observation-store.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `resource_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `session_epoch` | `UUID` | NOT NULL | — |
| `started_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `lease_until` | `TIMESTAMPTZ` | NOT NULL | — |
| `ended_at` | `TIMESTAMPTZ` | NULL | — |
| `reported_dropped` | `INTEGER` | NOT NULL | `0` |
| `takeover` | `BOOLEAN` | NOT NULL | `false` |

- **Ràng buộc:** `CHECK (lease_until >= started_at AND (ended_at IS NULL OR ended_at >= started_at))`; `CHECK (reported_dropped >= 0 AND reported_dropped <= 1000000)`; `FOREIGN KEY (resource_id, user_id) REFERENCES exam_observation_subjects(resource_id, user_id)`; `PRIMARY KEY (resource_id, user_id, session_epoch)`

### `exam_observation_events`

- **Trạng thái:** Feature-gated | **Nguồn SQL:** `packages/runtime/observation-store.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `resource_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `session_epoch` | `UUID` | NOT NULL | — |
| `event_id` | `UUID` | NOT NULL | — |
| `sequence` | `INTEGER` | NOT NULL | — |
| `input_hash` | `TEXT` | NOT NULL | — |
| `payload` | `JSONB` | NOT NULL | — |
| `clock_clamped` | `BOOLEAN` | NOT NULL | — |
| `received_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (sequence >= 1 AND sequence <= 1000000)`; `FOREIGN KEY (resource_id, user_id, session_epoch) REFERENCES exam_observation_epochs(resource_id, user_id, session_epoch)`; `PRIMARY KEY (resource_id, user_id, session_epoch, sequence)`; `UNIQUE (resource_id, user_id, event_id)`

### `exam_observation_retained_summaries`

- **Trạng thái:** Feature-gated | **Nguồn SQL:** `packages/runtime/observation-store.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `resource_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `source_hash` | `TEXT` | NOT NULL | — |
| `summary` | `JSONB` | NOT NULL | — |
| `retained_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |
| `retained_by` | `UUID` | NOT NULL | — |
| `policy` | `TEXT` | NOT NULL | — |

- **Ràng buộc:** `CHECK (policy = 'raw-90-days-v1'::text)`; `FOREIGN KEY (resource_id, user_id) REFERENCES exam_observation_subjects(resource_id, user_id)`; `PRIMARY KEY (resource_id, user_id)`

### `exam_observation_review_actions`

- **Trạng thái:** Feature-gated | **Nguồn SQL:** `packages/runtime/observation-review.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `actor_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `resource_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `actor_role` | `TEXT` | NOT NULL | — |
| `action` | `TEXT` | NOT NULL | — |
| `note` | `TEXT` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `response` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (action = ANY (ARRAY['open'::text, 'explain'::text, 'dismiss'::text, 'clarify'::text]))`; `CHECK (actor_role = ANY (ARRAY['learner'::text, 'editor'::text, 'admin'::text]))`; `CHECK (length(note) >= 1 AND length(note) <= 2000)`; `FOREIGN KEY (resource_id, user_id) REFERENCES exam_observation_reviews(resource_id, user_id)`; `PRIMARY KEY (actor_id, request_id)`; `UNIQUE (resource_id, user_id, revision)`

### `exam_observation_reviews`

- **Trạng thái:** Feature-gated | **Nguồn SQL:** `packages/runtime/observation-review.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `resource_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `source_hash` | `TEXT` | NOT NULL | — |
| `state` | `TEXT` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | — |
| `summary` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (revision >= 1 AND revision <= 16)`; `CHECK (state = ANY (ARRAY['open'::text, 'appealed'::text, 'dismissed'::text, 'clarified'::text]))`; `FOREIGN KEY (resource_id, user_id) REFERENCES exam_observation_subjects(resource_id, user_id)`; `PRIMARY KEY (resource_id, user_id)`

### `exam_observation_subjects`

- **Trạng thái:** Feature-gated | **Nguồn SQL:** `packages/runtime/observation-store.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `resource_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `source_hash` | `TEXT` | NOT NULL | — |
| `current_epoch` | `UUID` | NULL | — |
| `event_count` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `CHECK (event_count >= 0 AND event_count <= 256)`; `PRIMARY KEY (resource_id, user_id)`

### `leader_leases`

- **Trạng thái:** Unwired | **Nguồn SQL:** `packages/runtime/leader-election.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `lease_name` | `TEXT` | NOT NULL | — |
| `holder_id` | `TEXT` | NOT NULL | — |
| `fencing_token` | `BIGINT` | NOT NULL | `1` |
| `acquired_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `renewed_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (lease_name)`

### `rate_limit_buckets`

- **Trạng thái:** Unwired | **Nguồn SQL:** `packages/runtime/rate-limit.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `key` | `TEXT` | NOT NULL | — |
| `available_at_ms` | `DOUBLE PRECISION` | NOT NULL | — |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (key)`

### `runtime_feature_flags`

- **Trạng thái:** Opt-in | **Nguồn SQL:** `packages/runtime/feature-flags.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `flag` | `TEXT` | NOT NULL | — |
| `enabled` | `BOOLEAN` | NOT NULL | — |
| `rollout_percent` | `INTEGER` | NOT NULL | `100` |
| `kill_switch` | `BOOLEAN` | NOT NULL | `false` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (rollout_percent >= 0 AND rollout_percent <= 100)`; `PRIMARY KEY (flag)`

### `runtime_jobs`

- **Trạng thái:** Unwired | **Nguồn SQL:** `packages/runtime/queue-pubsub-cron.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `queue_name` | `TEXT` | NOT NULL | — |
| `payload` | `JSONB` | NOT NULL | — |
| `status` | `TEXT` | NOT NULL | `'queued'::text` |
| `attempts` | `INTEGER` | NOT NULL | `0` |
| `max_attempts` | `INTEGER` | NOT NULL | `5` |
| `run_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `last_error` | `TEXT` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `completed_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `CHECK (status = ANY (ARRAY['queued'::text, 'processing'::text, 'completed'::text, 'failed'::text, 'dead_letter'::text]))`; `PRIMARY KEY (id)`

### `schema_migrations`

- **Trạng thái:** Active | **Nguồn SQL:** `packages/runtime/database.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `version` | `TEXT` | NOT NULL | — |
| `checksum` | `TEXT` | NOT NULL | — |
| `applied_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (version)`

### `transactional_outbox`

- **Trạng thái:** Unwired | **Nguồn SQL:** `packages/runtime/outbox-saga.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `aggregate_type` | `TEXT` | NOT NULL | — |
| `aggregate_id` | `TEXT` | NOT NULL | — |
| `event_type` | `TEXT` | NOT NULL | — |
| `payload` | `JSONB` | NOT NULL | — |
| `status` | `TEXT` | NOT NULL | `'pending'::text` |
| `attempts` | `INTEGER` | NOT NULL | `0` |
| `max_attempts` | `INTEGER` | NOT NULL | `5` |
| `next_attempt_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `last_error` | `TEXT` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `dispatched_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `CHECK (status = ANY (ARRAY['pending'::text, 'dispatched'::text, 'failed'::text, 'dead_letter'::text]))`; `PRIMARY KEY (id)`


## 2. Danh mục Index (8 non-constraint indexes — giữ nguyên biểu thức & `WHERE`)

| Bảng | Tên Index | Kiểu | Biểu thức cột | Điều kiện lọc (`WHERE`) |
|---|---|---|---|---|
| `api_idempotency_keys` | `api_idempotency_keys_expires_idx` | BTREE | `expires_at` | — |
| `exam_observation_epochs` | `exam_observation_epochs_lookup_idx` | BTREE | `resource_id, user_id, started_at, session_epoch` | — |
| `exam_observation_epochs` | `exam_observation_epochs_started_idx` | BTREE | `started_at` | — |
| `exam_observation_reviews` | `exam_observation_reviews_queue` | BTREE | `updated_at DESC, resource_id, user_id` | — |
| `leader_leases` | `leader_leases_expires_idx` | BTREE | `expires_at` | — |
| `rate_limit_buckets` | `rate_limit_buckets_updated_idx` | BTREE | `updated_at` | — |
| `runtime_jobs` | `runtime_jobs_ready_idx` | BTREE | `queue_name, run_at, created_at` | `(status = ANY (ARRAY['queued'::text, 'failed'::text]))` |
| `transactional_outbox` | `transactional_outbox_pending_idx` | BTREE | `next_attempt_at, created_at` | `(status = ANY (ARRAY['pending'::text, 'failed'::text]))` |

## 3. Triggers PostgreSQL (3)

| Bảng | Tên Trigger | Định nghĩa thực tế (`pg_get_triggerdef`) |
|---|---|---|
| `exam_observation_retained_summaries` | `immutable_retained_observation` | `CREATE TRIGGER immutable_retained_observation BEFORE DELETE OR UPDATE ON exam_observation_retained_summaries FOR EACH ROW EXECUTE FUNCTION immutable_retained_observation_summary()` |
| `exam_observation_review_actions` | `immutable_observation_review_history` | `CREATE TRIGGER immutable_observation_review_history BEFORE DELETE OR UPDATE ON exam_observation_review_actions FOR EACH ROW EXECUTE FUNCTION immutable_observation_review_action()` |
| `exam_observation_reviews` | `protected_observation_review_case` | `CREATE TRIGGER protected_observation_review_case BEFORE UPDATE ON exam_observation_reviews FOR EACH ROW EXECUTE FUNCTION protect_observation_review_case()` |

## 4. Biểu đồ phụ thuộc Khóa ngoại (Physical FK Graph — 5 cạnh)

Mũi tên `cha --> con` thể hiện bảng cha phải tồn tại trước khi chèn bảng con, và khi xóa phải xóa bảng con trước bảng cha.

```mermaid
flowchart LR
  exam_observation_epochs --> exam_observation_events
  exam_observation_reviews --> exam_observation_review_actions
  exam_observation_subjects --> exam_observation_epochs
  exam_observation_subjects --> exam_observation_retained_summaries
  exam_observation_subjects --> exam_observation_reviews
```
