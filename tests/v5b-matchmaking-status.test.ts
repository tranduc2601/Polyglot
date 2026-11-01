import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {cooldownRemaining,isFresh,MatchmakingSafetyStatus} from '../apps/web/src/matchmaking-safety-status.js';

test('matchmaking cooldown follows server time and detects stale samples', () => {
  const deadline='2026-10-29T12:01:00Z', server='2026-10-29T12:00:00Z';
  assert.equal(cooldownRemaining(deadline,server,1_000,1_000),60);
  assert.equal(cooldownRemaining(deadline,server,1_000,11_000),50);
  assert.equal(cooldownRemaining(deadline,server,1_000,100_000),0);
  assert.equal(cooldownRemaining(deadline,server,1_000,0),60);
  assert.equal(cooldownRemaining(deadline,'invalid',1_000,1_000),null);
  assert.equal(cooldownRemaining(deadline,server,NaN,1_000),null);
  assert.equal(isFresh(1_000,10_999),true);
  assert.equal(isFresh(1_000,11_001),false);
  assert.equal(isFresh(NaN,11_001),false);
});

test('matchmaking status is localized and does not assert unverified safety operations', () => {
  for (const locale of ['vi','en','zh'] as const) {
    const loading=renderToStaticMarkup(createElement(MatchmakingSafetyStatus,{state:null,locale}));
    const unknown=renderToStaticMarkup(createElement(MatchmakingSafetyStatus,{state:{cooldownUntil:'bad',serverTime:'bad',sampledAt:performance.now(),match:null},locale}));
    assert.match(loading,/matchmaking-safety-status/);
    assert.doesNotMatch(unknown,/NaN|Invalid Date|snapshotFrozen|pairLocked|sessionsClosed/);
  }
});
