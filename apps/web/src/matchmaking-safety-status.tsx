import React, { useEffect, useState } from 'react';

type Locale = 'vi' | 'en' | 'zh';
type QueueStatus = { cooldownUntil: string | null; serverTime?: string; sampledAt: number; match: unknown | null } | null;

const copy = {
  vi: { title:'An toàn và ghép trận', unavailable:'Chưa có trạng thái ghép trận cập nhật.', ready:'Sẵn sàng ghép phòng (không bị giới hạn chờ).', cooldown:'Thời gian chờ còn lại', syncing:'Đang cập nhật trạng thái ghép trận.', unknown:'Đang áp dụng thời gian chờ; không thể tính thời gian còn lại.', tools:'Bạn có thể báo cáo hoặc chặn trong phiên luyện tập.', later:'Bạn có thể báo cáo hoặc chặn khi được ghép với bạn luyện tập.' },
  en: { title:'Safety and matchmaking', unavailable:'An up-to-date matchmaking status is unavailable.', ready:'No matchmaking cooldown is active.', cooldown:'Cooldown remaining', syncing:'Updating matchmaking status.', unknown:'A cooldown is active; the remaining time is unavailable.', tools:'You can report or block during a practice session.', later:'You can report or block when matched with a practice partner.' },
  zh: { title:'安全与匹配', unavailable:'暂时无法获取最新匹配状态。', ready:'当前没有匹配冷却时间。', cooldown:'剩余冷却时间', syncing:'正在更新匹配状态。', unknown:'冷却中，暂时无法计算剩余时间。', tools:'练习时可以举报或屏蔽。', later:'匹配到练习伙伴后可以举报或屏蔽。' },
} as const;

export function cooldownRemaining(cooldownUntil: string | null, serverTime: string | undefined, sampledAt: number, now: number): number | null {
  if (!cooldownUntil || !serverTime || !Number.isFinite(sampledAt) || !Number.isFinite(now)) return null;
  const deadline = Date.parse(cooldownUntil), server = Date.parse(serverTime);
  if (!Number.isFinite(deadline) || !Number.isFinite(server)) return null;
  return Math.max(0, Math.ceil((deadline - server - Math.max(0, now - sampledAt)) / 1000));
}

export function isFresh(sampledAt: number, now: number): boolean {
  return Number.isFinite(sampledAt) && Number.isFinite(now) && now >= sampledAt && now - sampledAt <= 10_000;
}

export function MatchmakingSafetyStatus({state, locale}: {state: QueueStatus; locale: Locale}) {
  const text = copy[locale], [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (!state) return;
    setNow(performance.now());
    const timer = setInterval(() => setNow(performance.now()), 1000);
    return () => clearInterval(timer);
  }, [state?.cooldownUntil, state?.serverTime, state?.sampledAt]);
  const fresh = state && isFresh(state.sampledAt, now);
  const remaining = state ? cooldownRemaining(state.cooldownUntil, state.serverTime, state.sampledAt, now) : null;
  const status = !state || !fresh ? text.unavailable : !state.cooldownUntil ? text.ready : remaining === null ? text.unknown : remaining === 0 ? text.syncing : `${text.cooldown}: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2,'0')}`;
  return <section className="practice-fairplay-notice" aria-label={text.title} data-testid="matchmaking-safety-status">
    <div className="notice-text"><strong>{text.title}</strong><p data-testid="matchmaking-cooldown-status">{status}</p>{fresh && <p>{state?.match ? text.tools : text.later}</p>}</div>
  </section>;
}
