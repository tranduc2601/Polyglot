type Session = {id: string; leave: () => Promise<boolean>};
let active: Session | null = null;
let leaving: Promise<boolean> | null = null;
let flush: {id: string; run: () => Promise<void>} | null = null;

export function installExamFlush(id: string, run: () => Promise<void>) {
  const current = {id, run};
  flush = current;
  return () => {if (flush === current) flush = null;};
}
export async function flushExamEvents(id: string) {
  if (flush?.id === id) await flush.run();
}

export function installExamSession(session: Session) {
  active = session;
  return () => { if (active === session) active = null; };
}
export async function leaveActiveExam() {
  if (!active) return true;
  if (leaving) return leaving;
  const session = active;
  leaving = session.leave().then(allowed => {
    if (allowed && active === session) active = null;
    return allowed;
  }).finally(() => { leaving = null; });
  return leaving;
}
