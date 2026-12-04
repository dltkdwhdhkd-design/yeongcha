/* 하늘 편 시험: 하늘 계산(교과서 모형)과 쳇바퀴·별 발판의 움직임
   node tests/sky.test.js                                                                 */
'use strict';
const { YC, Sim } = require('./harness.js');
const SKY = YC.SKY;
let pass = 0, fail = 0;
const ok = (name, cond, info) => { if (cond) pass++; else { fail++; console.log('  실패: ' + name + (info !== undefined ? '  → ' + info : '')); } };
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.01);

/* ── 1. 하늘 계산 ── */
ok('정오에 해가 남쪽 꼭대기', near(SKY.sunH(12), 0) && near(SKY.sunH(18), 90) && near(SKY.sunH(6), -90));
ok('별은 1시간에 15°', near(SKY.hourAngle(100, 50, 21) - SKY.hourAngle(100, 50, 20), 15));
for (const id of SKY.ZOD) {
  const d = SKY.dayOpp(id), lon = SKY.lonOf(id);
  ok(id + ': 해의 반대편에 있는 날 저녁 6시에 뜬다', near(SKY.rise(lon, d), 18, 0.05), SKY.rise(lon, d));
  ok(id + ': 뜬 지 6시간 뒤 남중, 12시간 뒤 진다', near(SKY.transit(lon, d), 0, 0.05) || near(SKY.transit(lon, d), 24, 0.05), SKY.transit(lon, d));
  ok(id + ': 그날 자정에 남쪽 꼭대기', near(SKY.hourAngle(lon, d, 24), 0, 0.8), SKY.hourAngle(lon, d, 24));        // 날짜를 하루 단위로 잡으므로 1°(4분) 안쪽으로 어긋난다
}
{ const lon = SKY.lonOf('leo'), a = SKY.rise(lon, 61), b = SKY.rise(lon, 91), min = (a - b) * 60 / 30;
  ok('별은 하루에 약 4분씩 일찍 뜬다', near(min, 3.94, 0.05), min.toFixed(2) + '분');
  ok('한 달 뒤에는 약 2시간 일찍 뜬다', near(a - b, 1.97, 0.05), (a - b).toFixed(2) + '시간'); }
ok('밤: 해 진 뒤 ~ 해 뜨기 전에만 별이 보인다', !SKY.isNight(12) && !SKY.isNight(17.9) && SKY.isNight(18.3) && SKY.isNight(24) && SKY.isNight(29.7) && !SKY.isNight(30.1));
ok('시각 읽기', SKY.hourStr(24) === '자정' && SKY.hourStr(27) === '새벽 3시' && SKY.hourStr(21) === '밤 9시' && SKY.hourStr(18.5) === '저녁 6시 30분');
{ const k = { cx: 600, gy: 416, rx: 272, ry: 272 };
  const e = SKY.arch(k, -90, 0), t = SKY.arch(k, 0, 0), w = SKY.arch(k, 90, 0);
  ok('하늘 띠: 동쪽 지평선 → 꼭대기 → 서쪽 지평선', near(e.x, 328) && near(e.y, 416) && near(t.x, 600) && near(t.y, 144) && near(w.x, 872) && near(w.y, 416)); }
{ const k = { cx: 500, cy: 250, hr: 27, hr0: 21 }, g = { id: 'uma', a0: 270, sc: 4 }, U = SKY.PFIG.uma;
  let sx = 0; for (let i = 0; i < 4; i++) sx += SKY.polarStar(k, g, i).ang; 
  ok('북쪽 하늘: 6시간에 90° 시계 반대 방향으로', near(SKY.polarStar(k, g, 0).ang - (270 + U.p[0][0] - U.ref), 90)); }

/* ── 2. 쳇바퀴와 별 발판 (엔진) ── */
function game(id, n, lseed) { const s = new Sim({ n: n, stages: [id], seed: 3, lseed: lseed | 0 }); s.run(3, () => s.teams.every(t => t.TS.ph === 2)); return s; }
const put = (s, i, x, feet) => { const m = s.teams[i].me; m.x = x - 12; m.y = feet - 28; m.vx = m.vy = 0; m.gr = false; m.gRef = 0; };
const press = (s, i, o) => { const p = s.bots[i].inp; p.l = o.l ? 1 : 0; p.r = o.r ? 1 : 0; p.j = o.j ? 1 : 0; };
const run = (s, sec) => s.run(sec, () => false);
const sky0 = s => s.teams[0].W.skies[0];

{ // 한 명이 걸으면 1초에 1.2시간, 둘이 같은 쪽이면 1.5배, 서로 반대면 0 (알짜힘)
  const s = game('dusk', 3), w = s.teams[0].W.wheels[0], wc = w.x + w.w / 2;
  put(s, 0, wc - 20, w.y); put(s, 1, wc + 20, w.y); run(s, 0.3);
  ok('쳇바퀴 위에 올라선다', s.teams[0].me.gRef === w.id && s.teams[1].me.gRef === w.id, s.teams[0].me.gRef);
  const x0 = s.teams[0].me.x, h0 = sky0(s).hr; press(s, 0, { r: 1 }); run(s, 2);
  ok('쳇바퀴 위에서는 제자리걸음', near(s.teams[0].me.x, x0, 0.5), s.teams[0].me.x - x0);
  ok('한 명이 걸으면 1초에 1.2시간', near(sky0(s).hr - h0, 2.4, 0.08), sky0(s).hr - h0);
  const h1 = sky0(s).hr; press(s, 1, { r: 1 }); run(s, 2);
  ok('둘이 같은 쪽으로 걸으면 1.5배', near(sky0(s).hr - h1, 3.6, 0.12), sky0(s).hr - h1);
  const h2 = sky0(s).hr; press(s, 1, { l: 1 }); run(s, 1.5);
  ok('서로 반대로 걸으면 돌지 않는다', near(sky0(s).hr, h2, 0.08), sky0(s).hr - h2);
  press(s, 0, {}); press(s, 1, {}); run(s, 1);
  const h3 = sky0(s).hr; run(s, 1.5);
  ok('한 명이라도 서 있으면 하늘이 그대로다', near(sky0(s).hr, h3, 0.02));
  press(s, 0, { j: 1, l: 1 }); press(s, 1, { j: 1, l: 1 }); run(s, 0.4); press(s, 0, { l: 1 }); press(s, 1, { l: 1 }); run(s, 0.8); press(s, 0, {}); press(s, 1, {}); run(s, 8);
  ok('뛰어서 내려온다', s.teams[0].me.gRef !== w.id && s.teams[1].me.gRef !== w.id);
  ok('아무도 없으면 처음 시각으로 되감긴다', near(sky0(s).hr, sky0(s).vars.hr.home, 0.02), sky0(s).hr);
}
{ // 혼자: 놓아도 그대로
  const s = game('dusk', 1), w = s.teams[0].W.wheels[0];
  put(s, 0, w.x + 48, w.y); run(s, 0.3); press(s, 0, { r: 1 }); run(s, 3); press(s, 0, { j: 1, l: 1 }); run(s, 0.5); press(s, 0, { l: 1 }); run(s, 0.6); press(s, 0, {});
  const h = sky0(s).hr; run(s, 2);
  ok('혼자 연습: 쳇바퀴에서 내려와도 하늘이 그대로다', s.teams[0].me.gRef !== w.id && near(sky0(s).hr, h, 0.01) && h > 15, h);
}
{ // 별 발판: 낮에는 못 딛고, 밤에는 딛는다. 떠오르는 자리에 서 있으면 태우고 올라간다. 날이 밝으면 사라진다
  const s = game('ride', 2), W = s.teams[0].W, k = W.skies[0], w = W.wheels[0], A = k.cons[0];
  const mine = () => W.stars.filter(q => q.sky === k.id && q.con === A).sort((p, q) => p.lon - q.lon);
  put(s, 1, w.x + 48, w.y); run(s, 0.3);
  press(s, 1, { l: 1 }); s.run(12, () => k.hr <= 17.9); press(s, 1, {}); run(s, 0.5);
  ok('해 지기 전: 별 발판을 딛을 수 없다', mine().every(q => !q.vis), k.hr);
  put(s, 0, k.cx - 272, 416); run(s, 0.3);
  press(s, 1, { r: 1 }); s.run(12, () => k.hr >= 20.5); press(s, 1, {}); run(s, 0.3);
  const me = s.teams[0].me, st = W.byId[me.gRef];
  ok('별이 뜨는 자리에 서 있으면 별이 태우고 올라간다', !!st && st.type === 'star' && st.con === A && me.y + 28 < 380, me.gRef + ' / ' + (me.y + 28).toFixed(0));
  press(s, 1, { r: 1 }); s.run(12, () => k.hr >= 24); press(s, 1, {}); run(s, 0.3);
  ok('6시간 뒤 하늘 가장 높은 곳(남중)', !!W.byId[me.gRef] && W.byId[me.gRef].type === 'star' && me.y + 28 < 150 && Math.abs(me.x + 12 - k.cx) < 70, (me.x + 12 - k.cx).toFixed(0) + ', ' + (me.y + 28).toFixed(0));
  press(s, 1, { r: 1 }); s.run(12, () => k.hr >= 30.2); press(s, 1, {}); run(s, 0.6);
  ok('12시간 뒤 서쪽 둑에 내려선다', me.gr && me.gRef <= 0 && me.dead <= 0 && me.x + 12 > k.cx + 240 && near(me.y + 28, 416, 1), (me.x + 12 - k.cx).toFixed(0) + ', ' + (me.y + 28).toFixed(0));
}
{ // 자정에 뜨는 별을 타면 해 뜰 때 하늘 한가운데에서 떨어진다
  const s = game('ride', 2), W = s.teams[0].W, k = W.skies[0], w = W.wheels[0], C = k.cons[2], me = s.teams[0].me;
  put(s, 1, w.x + 48, w.y); put(s, 0, k.cx - 272, 416); run(s, 0.3);
  press(s, 1, { r: 1 }); s.run(3, () => k.hr >= 25.5); press(s, 1, {}); run(s, 0.3);
  const st = W.byId[me.gRef];
  ok('자정에 뜨는 별자리에 탄다', !!st && st.type === 'star' && st.con === C, st && st.con);
  press(s, 1, { r: 1 }); let died = false, off = 0, offX = 0; s.run(8, () => { if (!off && me.gRef === 0) { off = k.hr; offX = me.x + 12 - k.cx; } if (me.dead > 0) died = true; return died; }); press(s, 1, {});
  ok('해가 뜨면(5시 49분) 하늘 한가운데에서 발판이 사라져 바다에 빠진다', died && off > 29.75 && off < 29.9 && Math.abs(offX) < 80, off.toFixed(2) + ' / ' + offX.toFixed(0));
}
{ // 해 문: 낮에만 열린다
  const s = game('dusk', 1), W = s.teams[0].W, k = W.skies[1], d = W.doors[0], w = W.wheels[2];
  run(s, 0.5); ok('해 문: 낮에는 열려 있다', d.open > 0.9, d.open);
  put(s, 0, w.x + 48, w.y); run(s, 0.3); press(s, 0, { r: 1 }); s.run(12, () => k.hr >= 20); press(s, 0, {}); run(s, 0.8);
  ok('해 문: 밤에는 닫힌다', d.open < 0.1, d.open);
}
{ // 별시계 다리: 적힌 시각에만 놓인다. 멈추면 가까운 눈금에 맞는다
  const s = game('polar', 1), W = s.teams[0].W, k = W.skies[1], d = W.doors[0], w = W.wheels[2];
  ok('별시계 다리: 처음에는 없다', d.open > 0.9);
  put(s, 0, w.x + 48, w.y); run(s, 0.3);
  const dir = d.at > k.hr ? { r: 1 } : { l: 1 }; press(s, 0, dir); s.run(12, () => Math.abs(k.hr - d.at) < 0.3); press(s, 0, {}); run(s, 1.5);
  ok('별시계 다리: 적힌 시각에 맞추면 놓인다', d.open < 0.1 && near(k.hr, d.at, 0.02), k.hr.toFixed(2) + ' / ' + d.at);
  press(s, 0, { r: 1 }); run(s, 1.2); press(s, 0, {}); run(s, 1.5);
  ok('별시계 다리: 시각이 어긋나면 사라진다', d.open > 0.9 && near(k.hr, Math.round(k.hr), 0.02), k.hr.toFixed(2));
}
{ // 북두칠성 관람차: 6시간 돌면 국자 발판이 오른쪽 언덕 높이에 온다
  const s = game('polar', 2), W = s.teams[0].W, k = W.skies[0], w = W.wheels[0], bowl = W.stars[0], me = s.teams[0].me;
  put(s, 0, bowl.x + 28, bowl.y); put(s, 1, w.x + 48, w.y); run(s, 0.3);
  ok('국자 발판에 올라선다', me.gRef === bowl.id);
  const h0 = k.hr; press(s, 1, { r: 1 }); s.run(12, () => k.hr >= h0 + 6); press(s, 1, {}); run(s, 0.3);
  ok('6시간 뒤 국자는 북극성의 오른쪽(동쪽), 언덕 높이', me.gRef === bowl.id && Math.abs(bowl.y + 6 - k.cy) < 12 && bowl.x > k.cx + 100, (bowl.x - k.cx).toFixed(0) + ', ' + (bowl.y + 6 - k.cy).toFixed(0));
}
console.log('하늘 편 시험: 통과 ' + pass + ' / 실패 ' + fail);
process.exit(fail ? 1 : 0);
