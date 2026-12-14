/* 별빛 릴레이의 다리·해 문 조건과 양쪽 쳇바퀴 인계 확인. node tests/relay.test.js */
'use strict';
const assert = require('node:assert/strict');
const { YC, Sim } = require('./harness.js');
const { scripts } = require('../js/ai.js');

for (const df of [0, 1]) for (let seed = 0; seed < 100; seed++) {
  const W = new YC.World(YC.build('relay', YC.lseed(seed, 0), df));
  const [sky, sun] = W.skies, [a, z] = W.doors;
  assert.equal(sky.noClock, !!df);
  assert.equal(W.wheels[1].maxN, 1);
  assert.equal(W.wheels[4].maxN, 1);
  assert.ok(Math.abs(a.at - z.at) >= 2);
  for (const d of [a, z]) {
    assert.notEqual(d.at, sky.hr);
    assert.ok(YC.SKY.isNight(d.at));
    assert.ok(sky.vars.hr.lo <= d.at && d.at <= sky.vars.hr.hi);
  }
  // 이 방에서는 해가 떠 있기만 하면 안 된다. 정오에만 해 문이 열린다.
  for (const hr of [11, 12, 13, 21]) {
    sun.hr = hr;
    for (let t = 0; t < 40; t++) YC.simWorld(W, [], 1 / 60);
    assert.equal(W.doors[2].open > 0.9, hr === 12);
    assert.equal(W.stars.some(star => star.vis), hr === 21);
  }
}

let passed = 0;
for (const df of [0, 1]) for (let n = 1; n <= 6; n++) {
  const s = new Sim({ stages: ['relay'], n, block: true, lseed: (n + 10 * df) * 1077, seed: 53, df, delay: 80, jitter: 20, loss: 0.01 });
  scripts.relay(s);
  const wheels = new Set();
  const done = s.run(300, () => {
    s.anchor().W.wheels.forEach((w, i) => { if (w.net) wheels.add(i); });
    return s.teams.every(t => t.TS.ph === YC.PH_DONE);
  });
  const tag = YC.DIFF[df] + ' ' + n + '인';
  assert.ok(done, tag + ' 완주');
  assert.deepEqual([...wheels].sort(), n === 1 ? [0, 1, 3, 4] : [0, 2, 3, 5], tag + ' 쳇바퀴 인계');
  passed++;
}
console.log('별빛 릴레이 다리·해 문 200개 배치, 인원별 인계·완주 ' + passed + '판 통과');
