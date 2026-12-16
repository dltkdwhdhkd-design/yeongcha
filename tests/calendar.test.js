/* node tests/calendar.test.js — 날짜·달의 위상에 따른 정답과 쳇바퀴 인계 */
'use strict';
const assert = require('node:assert/strict');
const { YC, Sim } = require('./harness.js');
const { scripts } = require('../js/ai.js');
const S = YC.SKY;

for (const [part, name, rise] of [[0,'삭',6], [1,'초승달',9], [2,'상현달',12], [4,'보름달',18], [6,'하현달',0], [7,'그믐달',3], [8,'삭',6]]) {
  const age = S.MONTH * part / 8;
  assert.equal(S.phaseName(age), name);
  assert.equal(S.hourStr(S.moonRise(age)), S.hourStr(rise));
}
assert.equal(S.southStar(S.dayOf(3,1), 24), 'leo');
assert.equal(S.southStar(S.dayOf(6,1), 24), 'sco');
assert.equal(S.southStar(S.dayOf(12,1), 24), 'tau');

function tick(W, riders, frames) {
  for (let i = 0; i < frames; i++) YC.simWorld(W, riders, 1 / 60);
}
for (const id of ['orbit', 'moon']) {
  const v = id === 'orbit' ? 'day' : 'lun';
  for (let seed = 0; seed < 50; seed++) {
    const W = new YC.World(YC.build(id, YC.lseed(seed, 0), seed % 2));
    for (const [i, d] of W.doors.entries()) {
      const k = W.skies[Math.floor(i / 2)], dial = k.vars[v];
      assert.ok(d.at > dial.lo && d.at < dial.hi);
      if (v === 'day') {
        const star = S.ZOD.find(s => d.goal === S.ZFIG[s].ko + ' 남중');
        assert.ok(Math.abs(S.hourAngle(S.lonOf(star), d.at, k.hr)) < 1e-6);
        if (i >= 2) {
          assert.equal(W.doors[i-2].goal, d.goal);
          assert.ok(Math.abs(d.at - W.doors[i-2].at - S.YEAR/12) < 1e-6);
        }
      } else assert.equal(d.goal, i < 2 ? S.phaseName(d.at) : S.hourStr(S.moonRise(d.at)) + '에 뜸');
      // 혼자서는 놓아도 유지된다. 맞춘 다리만 놓이고 옆 다리는 꺼져야 한다.
      k[v] = d.at - dial.snap * 0.25;
      tick(W, [], 60);
      assert.ok(Math.abs(k[v] - d.at) < 1e-6);
      assert.equal(d.open, 0);
      assert.equal(W.doors[i ^ 1].open, 1);
    }
  }
  const W = new YC.World(YC.build(id)), k = W.skies[0];
  const hold = i => [{ on: 1, gRef: W.wheels[i].id }];
  W.n = 2;
  k[v] = W.doors[0].at;
  tick(W, hold(0), 60);
  tick(W, hold(2), 60);
  assert.equal(W.doors[0].open, 0);
  tick(W, hold(1), 480); // 가운데 쳇바퀴는 1인 전용이므로 되감긴다.
  assert.equal(k[v], k.vars[v].home);
  assert.equal(W.doors[0].open, 1);

  for (const n of [1, 2, 6]) {
    const s = new Sim({ stages:[id], n, block:true, lseed:19, seed:7, delay:80, jitter:20, loss:0.01 });
    scripts[id](s);
    const used = new Set();
    assert.ok(s.run(200, () => {
      s.anchor().W.wheels.forEach((w,i) => { if (w.on) used.add(i); });
      return s.teams.every(t => t.TS.ph === YC.PH_DONE);
    }));
    assert.deepEqual([...used].sort(), n === 1 ? [0,1,3,4] : [0,2,3,4,5]);
  }
}
console.log('공전·달의 위상 100개 배치, 쳇바퀴 인계·되감기·완주 통과');
