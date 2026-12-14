/* node tests/reconnect.test.js — 카운트다운 도중의 새로고침과 기준 기기 인계, 지난 경기 메시지 지연을 재현한다. */
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { YC } = require('./harness.js');
function team(opts = {}) {
  return new YC.Team({ slots:[0,1], slot:0, stages:['push'], seed:72, build:YC.build, spect:true, ...opts });
}
function packets(t, now) {
  t.out.length = 0;
  t.send(now);
  return Object.fromEntries(t.out);
}
test('출발 전에 새로 고쳐도 카운트다운이 끝날 때까지 이동 금지', () => {
  const a = team({ slots:[0] });
  a.start(0, true);
  a.TS.cd = 2.4;
  const b = team({ slots:[0], late:true });
  b.restore(a.snap(600), 50); b.start(50, false);
  assert.equal(b.TS.ph, YC.PH_READY);
  assert.equal(b.TS.cd, 2.4);
  const x = b.me.x;
  for (let i = 1; i <= 130; i++) b.tick({r:1}, 1/60, 50 + i*1000/60);
  assert.equal(b.me.x, x);
  for (let i = 131; i <= 165; i++) b.tick({r:1}, 1/60, 50 + i*1000/60);
  assert.ok(b.me.x > x);
});
test('기준 기기가 바뀌어도 이미 흐른 시간이 사라지지 않음', () => {
  const a = team(), b = team({slot:1});
  a.start(0,true); b.start(0,false);
  a.TS.ph = YC.PH_PLAY; a.TS.tm = 4123;
  b.onWorld(0, packets(a, 6000).w, 6100);
  const before = b.time(7900);
  b.role(7901);
  assert.equal(b.anchor, true);
  assert.ok(b.time(7901) >= before);
});
test('한 판 더 시작한 뒤 지난 경기의 마지막 구간이 늦게 도착해도 새 경기 유지', () => {
  const old = team({stages:['ice','relay'], seed:71});
  old.start(0,true); old.next();
  const {w, p} = packets(old, 8000);
  const b = team({slot:1}); b.start(0,false);
  b.onWorld(0, w, 55); b.onPlayer(0, p, 60);
  assert.equal(b.TS.stage, 0); assert.equal(b.heard, false);
  assert.equal(b.ghosts[0].rep, null);
});
test('지난 판 관전 정보가 현재 교사 화면의 스테이지를 바꾸지 않음', () => {
  const old = team({stages:['ice','relay'],seed:71}); old.start(0,true); old.next();
  const v = new YC.Viewer({stages:['push','saw'], seed:72, build:YC.build});
  const current = team({stages:['push','saw']}); current.start(0,true);
  v.onPacket(packets(current,500).v, 500);
  v.onPacket(packets(old,8500).v, 550);
  assert.equal(v.W.def.id, 'push');
});
test('직접 연결의 위치가 재접속 전에 보낸 늦은 패킷으로 돌아가지 않음', () => {
  const b = team({ slot:1 }), old = team({seq0:1000000}), fresh = team({seq0:1011000});
  old.pIvl = 33;
  let last;
  for (let n=0; n<300; n++) {
    old.me.x = 120 + n % 50;
    last = packets(old, n * 33.34).p;
    b.onPlayer(0, last, n * 33.34);
  }
  const updated = packets(fresh, 80).p;
  b.onPlayer(0, updated, 11000);
  b.onPlayer(0, last, 11025);
  assert.equal(b.ghosts[0].rep.x, fresh.me.x);
  assert.equal(b.ghosts[0].seq, updated[0]);
});
test('교사 중계는 새 기준 기기의 시계를 즉시 반영하고 직전 기기에서 늦게 온 정보는 거름', () => {
  const v = new YC.Viewer({stages:['push'], seed:72, build:YC.build});
  const a = team({ slots:[0] }); a.start(0,true);
  v.onPacket(packets(a,2800).v, 2800);
  const b = team({ slots:[0], late:true }); b.restore(a.snap(2800),50); b.start(50,false);
  v.onPacket(packets(b,150).v, 3000);
  assert.equal(v.q, 150);
  v.onPacket(packets(a,3200).v, 3010);
  assert.equal(v.q, 150);
});
