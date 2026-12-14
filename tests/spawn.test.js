/* node tests/spawn.test.js — 여섯 명이 각 깃발에서 다시 시작한 직후 아무 키도 누르지 않는 상황. */
'use strict';
const assert = require('node:assert/strict');
const { YC, Sim } = require('./harness.js');
const { scripts } = require('../js/ai.js');

function atFlag(s, idx) {
  for (const t of s.teams) {
    t.TS.ck = idx;
    t.TS.ph = YC.PH_PLAY;
    t.load(true);
  }
}

let count = 0;
const failures = [];
for (const id of YC.order) for (const df of [0, 1]) for (const lseed of [1, 15, 222, 3333, 44444, 555555]) {
  const flags = YC.build(id, YC.lseed(lseed, 0), df).objs.filter(o => o.type === 'flag');
  for (const f of flags) {
    const s = new Sim({ n: 6, stages: [id], block: true, seed: 15, df, lseed });
    atFlag(s, f.idx);
    // 0.8초의 충돌 유예와 0.9초의 개인 부활, 0.65초의 하드 단체 복귀가 끝날 때까지 확인한다.
    s.run(2.2, () => false);
    const bad = s.teams.filter(t => t.me.stat[2] || t.me.dead > 0 || !t.me.gr || t.me.ck !== f.idx);
    if (bad.length || s.anchor().TS.run) {
      failures.push([id, YC.DIFF[df], '배치 ' + lseed, '깃발 ' + f.idx,
        '이상 좌석 ' + bad.map(t => t.slot + 1), '단체 복귀 ' + s.anchor().TS.run + '회'].join(' · '));
    }
    count++;
  }
}
assert.equal(failures.length, 0, failures.join('\n'));
console.log('6인 팀 깃발 복귀 ' + count + '건 통과');

// 가장 가까운 구덩이에 한 명을 빠뜨린 뒤, 복귀한 AI가 닫힌 문으로 되돌아가지 않고 완주해야 한다.
for (const df of [0, 1]) {
  const s = new Sim({ n: 6, stages: ['ice'], seed: 15, df, lseed: 1, delay: 80, jitter: 20, loss: 0.01 });
  atFlag(s, 2);
  s.run(1, () => false);
  const me = s.teams[5].me;
  Object.assign(me, { x: 50 * YC.T + 12, y: 9 * YC.T, gr: false, gRef: 0 });
  s.run(2.75, () => false);
  assert.equal(me.stat[2], 1);
  assert.equal(s.anchor().TS.run, df);  // 하드만 한 번 단체 복귀
  assert.ok(s.teams.every(t => t.me.gr && t.me.ck === 2));
  scripts.ice(s);
  assert.ok(s.run(210, () => s.teams.every(t => t.TS.ph === YC.PH_DONE)), YC.DIFF[df] + ' 복귀 후 완주');
}
console.log('미끌미끌 6인 가시 구덩이 복귀 후 완주 2건 통과');
