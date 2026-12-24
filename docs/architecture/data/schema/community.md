---
status: active
owner: architecture
last_verified: 2026-12-24
---

# Physical Schema — Domain `community` (30 bảng)

> **Sinh tự động 100% từ PostgreSQL/PGlite catalog** (`pg_attribute`, `pg_constraint`, `pg_index`, `pg_trigger`) qua `npx tsx scripts/introspect-schema.ts --write-docs`. Không sửa tay các bảng bên dưới.

- **Phạm vi:** Ghép đôi 1:1, phòng chat, chống churn, an toàn/moderation, xếp hạng, WebRTC Media & ghi hình
- **Tổng số bảng:** 30 | **Non-constraint Index:** 36 | **Trigger:** 2
- **Quay lại:** [Tổng quan Kiến trúc Dữ liệu](../overview.md) | [Cổng Data Model](../../data-model.md)

## 1. Data Dictionary (Cột & Ràng buộc thực tế từ DDL)

### `blocks`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `target_id` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `CHECK (user_id <> target_id)`; `PRIMARY KEY (user_id, target_id)`

### `cancellations`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `device_fingerprint` | `TEXT` | NULL | — |
| `ip_fingerprint` | `TEXT` | NULL | — |

### `community_media_commands`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `response` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (length(payload_hash) = 64)`; `PRIMARY KEY (user_id, request_id)`

### `community_media_preferences`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `preferences` | `JSONB` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | — |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (jsonb_typeof(preferences) = 'object'::text)`; `CHECK (revision > 0)`; `PRIMARY KEY (user_id)`

### `community_media_warning_ack`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `device_id` | `UUID` | NOT NULL | — |
| `day` | `TEXT` | NOT NULL | — |
| `timezone` | `TEXT` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |

- **Ràng buộc:** `PRIMARY KEY (user_id, device_id)`

### `community_room_media`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/room-media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `room_id` | `UUID` | NOT NULL | — |
| `consent_revision` | `INTEGER` | NOT NULL | `1` |
| `signal_sequence` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `CHECK (consent_revision > 0)`; `CHECK (signal_sequence >= 0)`; `FOREIGN KEY (room_id) REFERENCES matches(id)`; `PRIMARY KEY (room_id)`

### `community_room_media_epochs`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/room-media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `room_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `session_epoch` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | — |

- **Ràng buộc:** `FOREIGN KEY (room_id) REFERENCES community_room_media(room_id)`; `PRIMARY KEY (room_id, user_id, session_epoch)`

### `community_room_media_sessions`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/room-media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `room_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `session_epoch` | `UUID` | NOT NULL | — |
| `auth_session_id` | `UUID` | NOT NULL | — |
| `lease_until` | `TIMESTAMPTZ` | NOT NULL | — |
| `closed` | `BOOLEAN` | NOT NULL | `false` |
| `epochs_used` | `INTEGER` | NOT NULL | — |
| `signal_count` | `INTEGER` | NOT NULL | `0` |
| `description_count` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `CHECK (description_count >= 0 AND description_count <= 8)`; `CHECK (epochs_used >= 1 AND epochs_used <= 16)`; `CHECK (signal_count >= 0 AND signal_count <= 128)`; `FOREIGN KEY (room_id, user_id, session_epoch) REFERENCES community_room_media_epochs(room_id, user_id, session_epoch)`; `PRIMARY KEY (room_id, user_id)`

### `community_room_media_signal_receipts`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/room-media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `room_id` | `UUID` | NOT NULL | — |
| `sender_id` | `UUID` | NOT NULL | — |
| `sender_epoch` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `sequence` | `INTEGER` | NOT NULL | — |
| `received_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |

- **Ràng buộc:** `CHECK (length(payload_hash) = 64)`; `FOREIGN KEY (room_id, sender_id, sender_epoch) REFERENCES community_room_media_epochs(room_id, user_id, session_epoch)`; `PRIMARY KEY (room_id, sender_id, sender_epoch, request_id)`

### `community_room_media_signals`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/room-media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `room_id` | `UUID` | NOT NULL | — |
| `sequence` | `INTEGER` | NOT NULL | — |
| `sender_id` | `UUID` | NOT NULL | — |
| `sender_epoch` | `UUID` | NOT NULL | — |
| `recipient_id` | `UUID` | NOT NULL | — |
| `recipient_epoch` | `UUID` | NOT NULL | — |
| `signal` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |

- **Ràng buộc:** `CHECK (jsonb_typeof(signal) = 'object'::text)`; `FOREIGN KEY (room_id) REFERENCES community_room_media(room_id)`; `PRIMARY KEY (room_id, sequence)`

### `community_room_recording_requests`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/room-media.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `room_id` | `UUID` | NOT NULL | — |
| `request_id` | `UUID` | NOT NULL | — |
| `requester_id` | `UUID` | NOT NULL | — |
| `kind` | `TEXT` | NOT NULL | — |
| `base_revision` | `INTEGER` | NOT NULL | — |
| `revision` | `INTEGER` | NOT NULL | — |
| `state` | `TEXT` | NOT NULL | — |
| `participants` | `JSONB` | NOT NULL | — |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `decision_base_revision` | `INTEGER` | NULL | — |
| `decision_allowed` | `BOOLEAN` | NULL | — |
| `start_base_revision` | `INTEGER` | NULL | — |

- **Ràng buộc:** `CHECK (base_revision > 0)`; `CHECK (kind = ANY (ARRAY['audio'::text, 'video'::text]))`; `CHECK (jsonb_typeof(participants) = 'array'::text AND jsonb_array_length(participants) = 2)`; `CHECK (revision > 0)`; `CHECK (state = ANY (ARRAY['requested'::text, 'approved'::text, 'recording'::text, 'denied'::text, 'stopped'::text]))`; `FOREIGN KEY (room_id) REFERENCES community_room_media(room_id)`; `PRIMARY KEY (room_id, request_id)`

### `cooldowns`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `until_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `level` | `INTEGER` | NOT NULL | `1` |
| `reason` | `TEXT` | NOT NULL | `'repeated_cancellation'::text` |
| `last_triggered_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `CHECK (level >= 1 AND level <= 3)`; `PRIMARY KEY (user_id)`

### `match_endings`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `match_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `reason` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (match_id) REFERENCES matches(id)`; `PRIMARY KEY (match_id)`

### `match_safety_events`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/safety.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `match_id` | `UUID` | NOT NULL | — |
| `actor` | `UUID` | NOT NULL | — |
| `reason` | `TEXT` | NOT NULL | — |
| `snapshot` | `JSONB` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (reason = ANY (ARRAY['report'::text, 'camera_off'::text]))`; `CHECK (jsonb_typeof(snapshot) = 'object'::text)`; `FOREIGN KEY (match_id) REFERENCES matches(id)`; `PRIMARY KEY (match_id)`

### `match_safety_pairs`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/safety.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_low` | `UUID` | NOT NULL | — |
| `user_high` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `clock_timestamp()` |

- **Ràng buộc:** `CHECK (user_low < user_high)`; `PRIMARY KEY (user_low, user_high)`

### `match_submissions`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `match_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `score` | `INTEGER` | NOT NULL | — |
| `payload_hash` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `observation_answered_ids` | `JSONB` | NULL | — |

- **Ràng buộc:** `CHECK (observation_answered_ids IS NULL OR jsonb_typeof(observation_answered_ids) = 'array'::text)`; `FOREIGN KEY (match_id) REFERENCES matches(id)`; `PRIMARY KEY (match_id, user_id)`

### `matches`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_a` | `UUID` | NOT NULL | — |
| `user_b` | `UUID` | NOT NULL | — |
| `mode` | `TEXT` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `state` | `TEXT` | NOT NULL | — |
| `ready_a` | `BOOLEAN` | NOT NULL | `false` |
| `ready_b` | `BOOLEAN` | NOT NULL | `false` |
| `questions` | `JSONB` | NOT NULL | — |
| `deadline` | `TIMESTAMPTZ` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `activated_at` | `TIMESTAMPTZ` | NULL | — |
| `exam_started_at` | `TIMESTAMPTZ` | NULL | — |

- **Ràng buộc:** `CHECK (state = ANY (ARRAY['offered'::text, 'active'::text, 'finished'::text, 'cancelled'::text]))`; `PRIMARY KEY (id)`

### `matchmaking_device_cooldowns`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/anti-churn.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `device_fingerprint` | `TEXT` | NOT NULL | — |
| `until_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `level` | `INTEGER` | NOT NULL | — |
| `reason` | `TEXT` | NOT NULL | — |
| `last_triggered_at` | `TIMESTAMPTZ` | NOT NULL | — |

- **Ràng buộc:** `CHECK (device_fingerprint ~ '^[a-f0-9]{64}$'::text)`; `CHECK (level >= 1 AND level <= 3)`; `PRIMARY KEY (device_fingerprint)`

### `matchmaking_ip_cooldowns`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/anti-churn.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `ip_fingerprint` | `TEXT` | NOT NULL | — |
| `until_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `level` | `INTEGER` | NOT NULL | — |
| `reason` | `TEXT` | NOT NULL | — |
| `last_triggered_at` | `TIMESTAMPTZ` | NOT NULL | — |

- **Ràng buộc:** `CHECK (ip_fingerprint ~ '^[a-f0-9]{64}$'::text)`; `CHECK (level >= 1 AND level <= 3)`; `PRIMARY KEY (ip_fingerprint)`

### `moderation_audit`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `actor` | `UUID` | NOT NULL | — |
| `action` | `TEXT` | NOT NULL | — |
| `resource` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`

### `practice_skips`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `match_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |

- **Ràng buộc:** `FOREIGN KEY (match_id) REFERENCES matches(id)`; `PRIMARY KEY (match_id, user_id)`

### `purged_chat_usage`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | — |

### `queue_tickets`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `mode` | `TEXT` | NOT NULL | — |
| `language` | `TEXT` | NULL | — |
| `state` | `TEXT` | NOT NULL | — |
| `match_id` | `UUID` | NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | `(now() + '00:05:00'::interval)` |
| `device_fingerprint` | `TEXT` | NULL | — |
| `ip_fingerprint` | `TEXT` | NULL | — |

- **Ràng buộc:** `CHECK (mode = ANY (ARRAY['practice'::text, 'ranked'::text]))`; `CHECK (state = ANY (ARRAY['queued'::text, 'offered'::text, 'accepted'::text, 'cancelled'::text, 'expired'::text, 'finished'::text]))`; `PRIMARY KEY (id)`

### `ranked_results`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `match_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `language` | `TEXT` | NOT NULL | — |
| `ruleset` | `TEXT` | NOT NULL | — |
| `score` | `INTEGER` | NOT NULL | — |
| `points` | `INTEGER` | NOT NULL | — |
| `settled_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (match_id, user_id)`

### `ranking_preferences`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `user_id` | `UUID` | NOT NULL | — |
| `opt_in` | `BOOLEAN` | NOT NULL | `false` |
| `display_name` | `TEXT` | NOT NULL | — |
| `display_mode` | `TEXT` | NOT NULL | `'named'::text` |
| `anonymous_label` | `TEXT` | NOT NULL | `('Learner-'::text \|\| substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 12))` |
| `revision` | `INTEGER` | NOT NULL | `1` |

- **Ràng buộc:** `CHECK (display_mode = ANY (ARRAY['named'::text, 'anonymous'::text]))`; `CHECK (revision >= 1)`; `PRIMARY KEY (user_id)`

### `ranking_ratings`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `language` | `TEXT` | NOT NULL | — |
| `ruleset` | `TEXT` | NOT NULL | `'foundation-v1'::text` |
| `user_id` | `UUID` | NOT NULL | — |
| `rating` | `INTEGER` | NOT NULL | `1200` |
| `rd` | `INTEGER` | NOT NULL | `200` |
| `matches` | `INTEGER` | NOT NULL | `0` |
| `wins` | `INTEGER` | NOT NULL | `0` |
| `draws` | `INTEGER` | NOT NULL | `0` |
| `losses` | `INTEGER` | NOT NULL | `0` |
| `win_streak` | `INTEGER` | NOT NULL | `0` |
| `best_streak` | `INTEGER` | NOT NULL | `0` |
| `recent_form` | `JSONB` | NOT NULL | `'[]'::jsonb` |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (language, ruleset, user_id)`

### `ranking_standings`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `language` | `TEXT` | NOT NULL | — |
| `ruleset` | `TEXT` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `points` | `INTEGER` | NOT NULL | `0` |
| `matches` | `INTEGER` | NOT NULL | `0` |

- **Ràng buộc:** `PRIMARY KEY (language, ruleset, user_id)`

### `reports`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `reporter` | `UUID` | NOT NULL | — |
| `target_id` | `UUID` | NOT NULL | — |
| `match_id` | `UUID` | NOT NULL | — |
| `reason` | `TEXT` | NOT NULL | — |
| `state` | `TEXT` | NOT NULL | `'open'::text` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`

### `restrictions`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `actor` | `UUID` | NOT NULL | — |
| `reason` | `TEXT` | NOT NULL | — |
| `until_at` | `TIMESTAMPTZ` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `PRIMARY KEY (id)`

### `room_messages`

- **Trạng thái:** Active | **Nguồn SQL:** `apps/community/repository.ts`

| Cột | Kiểu | Null | Mặc định |
|---|---|---|---|
| `id` | `UUID` | NOT NULL | — |
| `match_id` | `UUID` | NOT NULL | — |
| `user_id` | `UUID` | NOT NULL | — |
| `client_id` | `TEXT` | NOT NULL | — |
| `text` | `TEXT` | NOT NULL | — |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | `now()` |

- **Ràng buộc:** `FOREIGN KEY (match_id) REFERENCES matches(id)`; `PRIMARY KEY (id)`; `UNIQUE (match_id, user_id, client_id)`


## 2. Danh mục Index (36 non-constraint indexes — giữ nguyên biểu thức & `WHERE`)

| Bảng | Tên Index | Kiểu | Biểu thức cột | Điều kiện lọc (`WHERE`) |
|---|---|---|---|---|
| `blocks` | `blocks_target_user_idx` | BTREE | `target_id, user_id` | — |
| `cancellations` | `cancellations_device_time` | BTREE | `device_fingerprint, created_at` | — |
| `cancellations` | `cancellations_ip_time` | BTREE | `ip_fingerprint, created_at` | — |
| `cancellations` | `cancellations_user` | BTREE | `user_id, created_at` | — |
| `community_media_commands` | `community_media_commands_window` | BTREE | `user_id, created_at` | — |
| `community_room_media_signal_receipts` | `community_room_media_receipts_expires_idx` | BTREE | `expires_at` | — |
| `community_room_media_signals` | `community_room_media_signal_expiry` | BTREE | `room_id, expires_at, sequence` | — |
| `community_room_media_signals` | `community_room_media_signal_read` | BTREE | `room_id, recipient_id, recipient_epoch, sequence` | — |
| `community_room_media_signals` | `community_room_media_signals_expires_idx` | BTREE | `expires_at` | — |
| `community_room_recording_requests` | `community_room_recording_latest` | BTREE | `room_id, revision DESC` | — |
| `community_room_recording_requests` | `community_room_recording_requester` | BTREE | `room_id, requester_id` | — |
| `cooldowns` | `cooldowns_until_idx` | BTREE | `until_at` | — |
| `match_safety_events` | `match_safety_events_actor_created_idx` | BTREE | `actor, created_at DESC` | — |
| `matches` | `matches_active_deadline` | BTREE | `deadline` | `(state = ANY (ARRAY['offered'::text, 'active'::text]))` |
| `matches` | `matches_active_user_a` | BTREE | `user_a` | `(state = ANY (ARRAY['offered'::text, 'active'::text]))` |
| `matches` | `matches_active_user_b` | BTREE | `user_b` | `(state = ANY (ARRAY['offered'::text, 'active'::text]))` |
| `matches` | `matches_ranked_finished_pair_idx` | BTREE | `LEAST(user_a, user_b), GREATEST(user_a, user_b), language, created_at DESC` | `((mode = 'ranked'::text) AND (state = 'finished'::text))` |
| `matchmaking_device_cooldowns` | `matchmaking_device_cooldowns_until_idx` | BTREE | `until_at` | — |
| `matchmaking_ip_cooldowns` | `matchmaking_ip_cooldowns_until_idx` | BTREE | `until_at` | — |
| `moderation_audit` | `moderation_audit_created_idx` | BTREE | `created_at DESC` | — |
| `purged_chat_usage` | `purged_chat_usage_created_idx` | BTREE | `created_at` | — |
| `purged_chat_usage` | `purged_chat_usage_user` | BTREE | `user_id, created_at` | — |
| `queue_tickets` | `queue_candidates` | BTREE | `mode, language, created_at` | `(state = 'queued'::text)` |
| `queue_tickets` | `queue_one_active` | UNIQUE BTREE | `user_id` | `(state = ANY (ARRAY['queued'::text, 'offered'::text, 'accepted'::text]))` |
| `queue_tickets` | `queue_tickets_match_idx` | BTREE | `match_id` | — |
| `queue_tickets` | `queue_tickets_queued_expires` | BTREE | `expires_at` | `(state = 'queued'::text)` |
| `queue_tickets` | `queue_tickets_user_recent` | BTREE | `user_id, created_at DESC, id DESC` | — |
| `ranking_preferences` | `ranking_anonymous_label` | UNIQUE BTREE | `anonymous_label` | — |
| `ranking_preferences` | `ranking_preferences_optin_idx` | BTREE | `user_id INCLUDE (display_mode, display_name, anonymous_label)` | `(opt_in = true)` |
| `ranking_ratings` | `ranking_ratings_board` | BTREE | `language, ruleset, rating DESC, wins DESC, user_id` | — |
| `ranking_standings` | `ranking_standings_board` | BTREE | `language, ruleset, points DESC, matches DESC, user_id` | — |
| `reports` | `reports_recent` | BTREE | `created_at DESC` | — |
| `reports` | `reports_reporter_time` | BTREE | `reporter, created_at` | — |
| `restrictions` | `restrictions_user_until` | BTREE | `user_id, until_at` | — |
| `room_messages` | `room_messages_match_recent` | BTREE | `match_id, created_at DESC, id DESC` | — |
| `room_messages` | `room_messages_user_time` | BTREE | `user_id, created_at` | — |

## 3. Triggers PostgreSQL (2)

| Bảng | Tên Trigger | Định nghĩa thực tế (`pg_get_triggerdef`) |
|---|---|---|
| `match_safety_events` | `immutable_match_safety_event` | `CREATE TRIGGER immutable_match_safety_event BEFORE DELETE OR UPDATE ON match_safety_events FOR EACH ROW EXECUTE FUNCTION immutable_match_safety_event()` |
| `ranked_results` | `immutable_ranked_result` | `CREATE TRIGGER immutable_ranked_result BEFORE DELETE OR UPDATE ON ranked_results FOR EACH ROW EXECUTE FUNCTION immutable_ranked_result()` |

## 4. Biểu đồ phụ thuộc Khóa ngoại (Physical FK Graph — 11 cạnh)

Mũi tên `cha --> con` thể hiện bảng cha phải tồn tại trước khi chèn bảng con, và khi xóa phải xóa bảng con trước bảng cha.

```mermaid
flowchart LR
  community_room_media --> community_room_media_epochs
  community_room_media --> community_room_media_signals
  community_room_media --> community_room_recording_requests
  community_room_media_epochs --> community_room_media_sessions
  community_room_media_epochs --> community_room_media_signal_receipts
  matches --> community_room_media
  matches --> match_endings
  matches --> match_safety_events
  matches --> match_submissions
  matches --> practice_skips
  matches --> room_messages
```
