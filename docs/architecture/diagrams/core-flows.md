---
status: active
owner: architecture
last_verified: 2026-12-19
---

# Sơ đồ các luồng lõi (Core Flow Diagrams)

Tài liệu này tổng hợp 4 luồng nghiệp vụ quan trọng nhất của Polyglot Platform bằng Mermaid, bám sát mã nguồn trong `apps/gateway`, `apps/identity`, `apps/learning`, `apps/community` và `apps/tutor`.

## 1. Luồng xác thực và làm mới phiên qua Gateway

```mermaid
sequenceDiagram
    actor User as "Nguoi hoc (apps/web)"
    participant GW as "Gateway (4100)"
    participant ID as "Identity (4101)"
    participant DB as "DB identity"

    User->>GW: "POST /api/v1/auth/login"
    GW->>GW: "Shield: rate limit nhom auth + body <= 256KB"
    GW->>GW: "gatewayFingerprint: kiem tra/cap cookie polyglot_device"
    GW->>ID: "Chuyen tiep kem x-internal-key"
    ID->>DB: "Kiem tra auth_limits + mat khau"
    ID->>DB: "Tao session + refresh_token_families + refresh_tokens (SHA-256)"
    ID-->>GW: "Tra Access JWT (kid) + Refresh Token"
    GW-->>User: "200 OK + Set-Cookie (HttpOnly, SameSite=Lax)"

    Note over User,ID: "Khi Access JWT het han"
    User->>GW: "POST /api/v1/auth/refresh"
    GW->>ID: "Chuyen tiep kem x-internal-key"
    ID->>DB: "advisoryLock: kiem tra used_at cua refresh_token"
    alt "Token hop le, chua dung"
        ID->>DB: "Danh dau used_at + cap token moi cung family_id"
        ID-->>User: "200 OK + Cap token moi"
    else "Phat hien dung lai token cu (reuse)"
        ID->>DB: "Thu hoi toan bo refresh_token_families"
        ID-->>User: "401 Unauthorized"
    end
```

## 2. Luồng học bài, ôn tập FSRS-5 và Mistake Clinic

```mermaid
flowchart TD
    Start["Nguoi hoc mo bai hoc (apps/web)"] --> GW["Gateway (4100): Shield + Auth Principal"]
    GW --> Learn["Learning Service (4102)"]
    Learn --> Load["Tai noi dung theo uiLocale / explanationLocale / courseLanguage"]
    Load --> Mode{"Che do luyen tap"}

    Mode -->|"Go phim / Pinyin / Viet tay Hanzi"| Submit["Nop cau tra loi"]
    Mode -->|"Luyen noi / Dictation MFA"| Submit

    Submit --> Grade["Cham diem server-side + cap nhat learning_attempts"]
    Grade --> SRS["Cap nhat the FSRS-5 (learning_srs_cards + learning_srs_review_log)"]
    Grade --> Streak["Cap nhat chuoi ngay (learning_streak_events) + Pet XP"]
    Grade --> Err{"Co loi sai?"}

    Err -->|"Co"| Clinic["Ghi vao Mistake Clinic (learning_clinic_accounts)"]
    Clinic --> Rescue["De xuat Goi Giai Cuu 3 Phut (micro-drill)"]
    Err -->|"Khong"| Next["De xuat bai tiep theo (daily_study_plan)"]
```

## 3. Luồng thi thử (Mock Exam / Placement) và chấm điểm / trợ lý AI

```mermaid
sequenceDiagram
    actor User as "Nguoi hoc (apps/web)"
    participant GW as "Gateway (4100)"
    participant Learn as "Learning (4102)"
    participant Tutor as "Tutor (4104)"
    participant AI as "Ollama / Groq / Gemini"

    User->>GW: "Bat dau bai thi (examMode bat, tat Ctrl+K)"
    GW->>Learn: "Cap de thi (learning_mock_attempts, an dap an)"
    Learn-->>User: "Tra cau hoi + revision ban dau"

    loop "Trong luc lam bai"
        User->>GW: "Autosave bai lam kem revision"
        GW->>Learn: "Kiem tra revision + luu learning_mock_progress"
    end

    User->>GW: "POST .../submit (nhom forms)"
    GW->>Learn: "Khoa bai thi + cham diem server-side + tinh Exam Readiness"
    Learn-->>User: "Tra ket qua + phan tich loi"

    Note over User,AI: "Sau khi nop bai, nguoi hoc hoi giai thich bang AI Tutor"
    User->>GW: "POST /api/v1/tutor/help (nhom ai: 6 req / 5 phut)"
    GW->>Tutor: "Chuyen tiep kem explanationLocale"
    Tutor->>Tutor: "FairScheduler (toi da 1 req/account, 2 song song)"
    Tutor->>Tutor: "Kiem tra han muc ngay + scrubPiiForExternalAi"
    Tutor->>AI: "Goi local Ollama hoac cloud fallback qua safeFetch"
    AI-->>Tutor: "Phan hoi <= 100 tu theo explanationLocale"
    Tutor-->>User: "Tra loi kem trich dan bai hoc"
```

## 4. Luồng ghép đôi 1:1, WebRTC Media và Đóng băng an toàn

```mermaid
sequenceDiagram
    actor A as "Nguoi hoc A"
    actor B as "Nguoi hoc B"
    participant GW as "Gateway (4100)"
    participant Com as "Community (4103)"
    participant TURN as "TURN Server (ICE relay)"

    A->>GW: "Tham gia hang doi luyen noi"
    GW->>Com: "Gui kem deviceFingerprint + ipFingerprint"
    Com->>Com: "requireMatchmakingAvailable (check 3 bang cooldown)"
    Com->>Com: "Ghep A va B (loai tru blocks & match_safety_pairs)"
    Com-->>A: "Tao match + mo phong chat + Bilingual Cue Cards"
    Com-->>B: "Tao match + mo phong chat + Bilingual Cue Cards"

    A->>Com: "Xin cau hinh ICE/TURN (media-ice.ts)"
    Com-->>A: "Tra TURN credentials tam thoi (policy: relay)"
    A->>Com: "Gui SDP offer / ICE candidates (community_room_media_signals)"
    Com->>B: "Chuyen tiep tin hieu qua session_epoch hop le"
    A<-->TURN: "Luong am thanh / video WebRTC (an IP that)"
    B<-->TURN: "Luong am thanh / video WebRTC (an IP that)"

    alt "A bam Bao cao vi pham hoac tat camera bat thuong"
        A->>Com: "Trigger freezeRoomSafety"
        Com->>Com: "Luu snapshot bat bien vao match_safety_events"
        Com->>Com: "Them (A, B) vao match_safety_pairs + ngat media + huy match"
        Com-->>A: "Phong da dong bang an toan"
        Com-->>B: "Phien da ket thuc"
    end
```
