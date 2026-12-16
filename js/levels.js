/* 영차영차 — levels.js : 스테이지
   한 칸 = 32픽셀. 캐릭터는 24×28, 혼자 뛰면 2칸(64)까지, 친구 머리를 밟으면 3칸(96)까지 오른다.
   글자: # 땅, I 얼음, S 모래, ^ 가시, s 혼자 연습할 때만 생기는 디딤돌, d 팀이 둘 이하일 때만 생기는 디딤돌
   장치는 누르고 있는 동안만 작동한다. 누르는 사람이 남아 버리면, 건너간 사람이 저쪽에서 다른 수로 길을 열어 주어야 한다.
   M: { hard, x } — hard: 장치(기믹)가 더 붙은 판 (지금은 노말·하드 모두). x: 하드에만 붙는 것 (색 단추, 불 꺼진 방).
   통신이 늦어도 할 수 있게, 시간을 더 짧게 조이지는 않는다
   need·eq에 배열을 주면 팀 인원마다 다르다 (배열[인원], 끝을 넘으면 마지막 값)  */
(function (root) {
'use strict';
const YC = (typeof module !== 'undefined' && module.exports) ? require('./core.js') : root.YC;
const T = YC.T, LB = YC.LB, S = YC.stages;
const X = c => c * T;
const GY = 13;                                   // 땅 윗면이 있는 줄
/* 판마다 조금씩 다른 배치: seed가 0이면 늘 기본값(d), 아니면 씨앗으로 고른다 (같은 팀은 같은 씨앗) */
function Rnd(seed) {
  let s = seed >>> 0; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return { on: !!seed, i: (a, b, d) => seed ? a + Math.floor(r() * (b - a + 1)) : d, b: d => seed ? r() < 0.5 : d,
    pick: (arr, d) => seed ? arr[Math.floor(r() * arr.length)] : d,
    perm: (arr) => { const a = arr.slice(); if (seed) for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    slots: (cands, k, d) => { if (!seed) return d; const a = cands.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a.slice(0, k).sort((x, y) => x - y); } };
}
const TWO3 = [1, 1, 1, 2];                       // 셋 이상이면 두 명 (둘 이하면 한 명)
/* 저쪽에서 받아 주는 단추: 받는 방법이 판마다 바뀐다 (원리는 같다). 고를 수 있는 것을 노말·하드로 따로 준다.
   'one' 한 명 · 'two' 셋 이상이면 두 명 · 'own' 정해진 한 친구만 (색 단추: 단추 위에 그 친구 얼굴. 누구 차례인지도 판마다 다르다)
   이쪽에서 누르는 사람이 많은 방(직렬·둘이 함께 누르는 방)은 'two'를 넣지 않는다 (건너간 사람이 모자라 받을 수 없다) */
function catchBy(M, R, nopt, hopt, d) {
  const k = M.x ? R.pick(hopt, hopt[0]) : R.pick(nopt, nopt[0]);
  return k === 'two' ? { need: TWO3 } : k === 'own' ? { need: 1, only: R.i(0, 5, d) } : { need: 1 };
}

/* 높은 선반: 노말은 친구 머리 하나를 밟고(3칸), 하드는 셋이 탑을 쌓아야(4칸) 오른다.
   하드에서 팀이 둘뿐이면 d 디딤돌 위에서 받쳐 주고, 혼자면 s 디딤돌 두 개를 밟고 오른다. 선반이 있는 줄을 돌려준다 */
function shelf(L, c0, c1, hard) {
  const row = hard ? 9 : 10; L.fill(c0, row, c1, row);
  if (hard) { L.fill(c0 - 1, 12, c0 - 1, 12, 'd'); L.fill(c0 - 2, 12, c0 - 2, 12, 's'); L.fill(c0 - 1, 11, c0 - 1, 11, 's'); }
  else L.fill(c0 - 1, 12, c0 - 1, 12, 's');
  return row;
}

/* 1. 영차! — 같은 방향으로 밀기 (알짜힘) */
S.push = (R, M) => {
  const L = new LB(92, 17), H = M.hard;
  L.fill(0, GY, 91, 16);
  L.spawn = { x: X(2), y: X(GY) };
  // A. 선반 위 단추를 밟는 동안만 문이 열린다. 건너간 사람들이 상자를 저쪽 단추(상자만 눌린다)로 밀어 올려야 선반 친구도 건너온다
  const r1 = shelf(L, 8, 10, H);
  L.add({ type: 'sign', x: X(4), y: X(GY), icon: H ? 'stack3' : 'stack' });
  const b1 = L.add({ type: 'btn', x: X(8) + 16, y: X(r1), w: 64, need: 1, soloLatch: true });
  L.fill(15, 0, 16, 10);
  const b2 = L.add({ type: 'btn', x: X(20), y: X(GY), w: 96, need: 1, boxOnly: true });
  L.add({ type: 'door', x: X(15) + 8, y: X(11), w: 48, h: 64, link: [b1, b2], fast: true });
  L.add({ type: 'flag', x: X(17), y: X(GY), idx: 1 });
  L.fill(19, 12, 19, 12);                         // 상자 멈춤턱: 밀어 붙이면 상자가 단추 위에 선다 (사람은 넘어 다닌다)
  L.add({ type: 'box', x: X(26), y: X(11), w: 64, h: 64, need: 'most', mat: 'wood' });
  // B. 굴 속의 무거운 상자: 모두가 밀어야 움직인다. 가시 구덩이에 밀어 넣어 다리로
  L.fill(30, 5, 39, 10);
  L.add({ type: 'box', x: X(31), y: X(11), w: 64, h: 64, need: 'all', mat: 'wood' });
  L.fill(40, 13, 41, 14, ' '); L.fill(40, 14, 41, 14, '^');
  L.fill(42, 12, 42, 12);
  L.add({ type: 'flag', x: X(44), y: X(GY), idx: 2 });
  // C. 문은 벽 양쪽 상자가 모두 단추에 있을 때만 열린다. 친구 머리를 밟고 벽을 넘어가 저쪽 상자를 민다
  //    (하드: 이쪽 상자는 한 명 빼고 모두가 밀어야 움직인다 → 벽을 넘기 전에 먼저 밀어 두지 않으면 사람이 모자란다)
  L.add({ type: 'box', x: X(47), y: X(11), w: 64, h: 64, need: H ? 'most' : 'rest', mat: 'wood' });
  const bq = L.add({ type: 'btn', x: X(51), y: X(GY), w: 96, need: 1, boxOnly: true });
  L.fill(54, 12, 54, 12);
  L.fill(58, 10, 59, 10);                         // 벽 꼭대기 (밑은 문)
  L.fill(56, 12, 56, 12, 's'); L.fill(57, 11, 57, 11, 's');
  L.fill(61, 12, 61, 12);
  const bp = L.add({ type: 'btn', x: X(62), y: X(GY), w: 96, need: 1, boxOnly: true });
  L.add({ type: 'box', x: X(67), y: X(11), w: 64, h: 64, need: 'half', mat: 'wood' });
  L.add({ type: 'door', x: X(58) + 8, y: X(11), w: 48, h: 64, link: [bq, bp], mode: 'all' });
  L.add({ type: 'flag', x: X(70), y: X(GY), idx: 3 });
  // D. 선반 위의 열쇠, 나가는 문 (하드는 한 칸 더 높아 셋이 탑을 쌓는다)
  const kr = shelf(L, 76, 78, H);
  if (H) L.add({ type: 'sign', x: X(73), y: X(GY), icon: 'stack3' });
  L.add({ type: 'key', x: X(77) + 4, y: X(kr) - 34 });
  L.add({ type: 'exit', x: X(86), y: X(GY) - 60, w: 44, h: 60, locked: true });
  return L.done({ id: 'push', name: '영차!', sub: '같은 방향으로 밀기', sci: '알짜힘' });
};

/* 2. 미끌미끌 — 마찰력: 모래 위에서는 다 같이, 얼음 위에서는 살살 */
S.ice = (R, M) => {
  const L = new LB(104, 17), H = M.hard;
  L.fill(0, GY, 19, 16);
  L.fill(9, GY, 19, GY, 'S');                     // 모래밭
  L.fill(8, 10, 8, 11);                           // 상자만 걸리는 턱 (사람은 아래로 지나간다)
  L.fill(20, 9, 103, 16);                         // 높은 땅
  L.fill(24, 9, 40, 9, 'I');                      // 얼음판 (오른쪽 턱 밑까지: 끝까지 미끄러져 간 쇠 상자도 한 명이 되밀 수 있게)
  L.spawn = { x: X(1), y: X(GY) };
  L.add({ type: 'sign', x: X(13), y: X(GY), icon: 'push', need: 'all' });
  L.add({ type: 'box', x: X(10), y: X(11), w: 64, h: 64, need: 'most', needS: 'all', mat: 'wood' });
  L.add({ type: 'flag', x: X(21), y: X(9), idx: 1 });
  // B. 쇠 상자가 받침판 위에 서 있는 동안만 문이 열린다 → 상자를 살살 세운 뒤, 건드리지 않게 위로 넘어간다
  if (H) { L.fill(28, 9, 30, 9, 'S'); L.add({ type: 'sign', x: X(29), y: X(9), icon: 'push', need: 'all' }); L.add({ type: 'sign', x: X(37), y: X(9), icon: 'ice' }); }   // 하드: 받침판 바로 앞에 모래 — 쇠 상자가 여기서 멈추면 다 같이 밀어야 한다
  else L.add({ type: 'sign', x: X(28), y: X(9), icon: 'ice' });
  L.add({ type: 'box', x: X(25), y: X(7), w: 64, h: 64, need: 'most', mat: 'iron', wt: 2 });
  const b = L.add({ type: 'btn', x: X(31), y: X(9), w: 96, need: 'w2', boxOnly: true, ov: 24 });
  L.fill(22, 7, 22, 7); L.fill(41, 7, 41, 7);     // 쇠 상자가 벼랑이나 문까지 못 가게 막는 턱 (사람은 아래로 지나간다)
  L.fill(43, 0, 44, 6);
  L.add({ type: 'door', x: X(43) + 8, y: X(7), w: 48, h: 64, link: [b], fast: true });
  // C. 얼음 위 가시 구덩이: 미끄러워서 멈추기 어렵다. 달려가며 뛰어 넘는다
  L.fill(48, 9, 71, 9, 'I');
  let gaps;
  if (H) { const g1 = R.i(50, 52, 51), g2 = g1 + R.i(5, 6, 5), g3 = g2 + R.i(5, 6, 6); gaps = [g1, g2, g3, g3 + R.i(5, 6, 5)]; }   // 하드: 구덩이 넷
  else gaps = R.on ? [R.i(51, 54), R.i(59, 61), R.i(66, 68)] : [53, 59, 65];
  // 6번째 친구가 복귀할 때 몸의 중심은 깃발에서 147px 오른쪽이다.
  // 문을 지난 자리에서 시작하고 첫 구덩이까지 152px 이상 남겨 둔다.
  L.add({ type: 'flag', x: Math.min(X(46), X(gaps[0]) - 152), y: X(9), idx: 2 });
  for (const g of gaps) { L.fill(g, 9, g + 1, 9, ' '); L.fill(g, 10, g + 1, 10, '^'); }
  L.add({ type: 'flag', x: X(73), y: X(9), idx: 3 });
  // D. 얼음 위 단추(사람)를 밟고 있는 동안 문이 열린다. 미끄러워서 단추 위에 멈춰 서기도 어렵다.
  //    건너간 사람이 널빤지 상자를 되밀어 저쪽 단추(상자만)에 세워야 이쪽 사람들이 건너오고, 그다음 상자를 밀어 구덩이를 메운다
  L.fill(74, 9, 100, 9, 'I');
  const bx = L.add({ type: 'btn', x: X(74), y: X(9), w: H ? 128 : 96, need: H ? 'most' : 'half', soloLatch: true });   // 하드: 한 명 빼고 모두가 얼음 위 단추에
  L.fill(80, 0, 81, 6);
  const by = L.add({ type: 'btn', x: X(85), y: X(9), w: 96, need: 1, boxOnly: true });
  L.add({ type: 'door', x: X(80) + 8, y: X(7), w: 48, h: 64, link: [bx, by], fast: true });
  L.fill(84, 7, 84, 7);                           // 되민 널빤지가 저쪽 단추 위에서 서게 하는 턱 (사람은 아래로 지나간다)
  L.add({ type: 'box', x: X(89), y: X(7), w: 96, h: 64, need: 'most', mat: 'wood' });
  L.fill(98, 9, 100, 9, ' '); L.fill(98, 10, 100, 10, '^');
  L.fill(101, 8, 101, 8);                         // 상자를 구덩이 바로 위에서 세우는 턱
  L.add({ type: 'exit', x: X(102) - 4, y: X(9) - 60, w: 44, h: 60 });
  return L.done({ id: 'ice', name: '미끌미끌', sub: '모래는 다 같이, 얼음은 살살', sci: '마찰력' });
};

/* 3. 하나 둘 셋! — 시소: 무거운 쪽이 내려가고, 뛰어내리면 반대쪽이 튄다 */
S.saw = (R, M) => {
  const L = new LB(62, 17), H = M.hard, D = 6;
  L.fill(0, GY, 12, 16);
  L.fill(22, GY, 61, 16);
  L.spawn = { x: X(2), y: X(GY) };
  // A. 구덩이 위 시소로 턱 위에 올라간다 (하드: 셋 이상이면 두 명. 누르는 사람은 끝에, 올라갈 사람은 조금 안쪽에 서야 들린다).
  //    턱 위 단추를 밟는 동안만 저 앞 문이 열린다 → 건너간 친구가 문 너머 단추를 밟아 주어야 턱 위 친구가 건너온다
  L.add({ type: 'saw', px: 560, py: 421, L: 136, max: 0.349, hi: 0, rest: 0, base: 560, solo: 1, launchV: 0, vref: 500 });   // 오른쪽 끝은 받침에 걸려 수평보다 내려가지 않는다
  L.fill(22, 10, 23, 10);
  L.fill(21, 12, 21, 12, 's');
  const b1 = L.add({ type: 'btn', x: X(22) + 6, y: X(10), w: 52, need: H ? TWO3 : 1, soloLatch: true });
  L.fill(27, 0, 28, 10);
  const b1f = L.add({ type: 'btn', x: X(30), y: X(GY), w: 64, need: 1, latchN: H ? 2 : undefined });   // 하드: 이 단추가 열쇠 앞 유리문도 연다 (둘이면 한 번 밟으면 고정)
  L.add({ type: 'door', x: X(27) + 8, y: X(11), w: 48, h: 64, link: [b1, b1f], fast: true });
  L.add({ type: 'flag', x: X(29) + 8, y: X(GY), idx: 1 });
  // B. 탑에서 여럿이 동시에 뛰어내려 반대쪽 친구를 열쇠 선반으로 쏘아 올린다
  L.fill(27 + D, 11, 27 + D, 12); L.fill(28 + D, 9, 28 + D, 12); L.fill(29 + D, 7, 31 + D, 12);
  L.add({ type: 'sign', x: X(29 + D) + 16, y: X(7), icon: 'drop' });
  L.add({ type: 'saw', px: 1160 + X(D), py: 370, L: 120, max: 0.3936, rest: 0.3936, base: 416, launchV: 1100, vref: 480, nsub: H ? 1 : undefined });   // nsub: 유리문 단추를 지키는 사람만큼 뛰어내릴 사람 수가 준다
  if (H) {
    L.add({ type: 'door', x: X(41 + D) + 8, y: X(2), w: 16, h: X(4), link: [b1f], style: 'glass' });
    L.add({ type: 'wire', pts: [[X(31), X(GY)], [X(31), X(1) + 16], [X(41 + D) + 16, X(1) + 16], [X(41 + D) + 16, X(2)]], link: [b1f] });
    L.fill(42 + D, 6, 43 + D, 6);                 // 하드: 선반이 좁다
  } else L.fill(41 + D, 6, 44 + D, 6);
  L.add({ type: 'key', x: X(42 + D) + 16, y: X(6) - 34 });
  L.fill(48 + D, 11, 48 + D, 11, 's'); L.fill(47 + D, 9, 47 + D, 9, 's'); L.fill(46 + D, 7, 46 + D, 7, 's');   // 혼자 연습용 디딤돌 (아래로는 지나다닌다)
  L.add({ type: 'exit', x: X(51 + D), y: X(GY) - 60, w: 44, h: 60, locked: true });
  return L.done({ id: 'saw', name: '하나 둘 셋!', sub: '시소로 친구 쏘아 올리기', sci: '무게와 시소' });
};

/* 4. 딱 맞게 — 용수철: 저울은 딱 맞는 인원만, 발사대는 다 같이 눌렀다가 한 번에 */
S.spring = (R, M) => {
  const L = new LB(50, 17), H = M.hard;
  L.fill(0, GY, 49, 16);
  L.spawn = { x: X(1), y: X(GY) };
  // A. 문 앞뒤 저울: 어느 한쪽에 정해진 인원이 딱 맞게 서 있는 동안 문이 열린다 (몇 명씩인지는 판마다: 반반, 한 명만 남기, 한 명만 받기…)
  const sp = R.pick([['half', 'rest'], ['rest', 'half'], ['most', 1], [1, 'most']], ['half', 'rest']);
  const p1 = L.add({ type: 'pad', x: X(8), y: 380, w: 96, fy: X(GY), maxc: 30, mode: 'scale', eq: sp[0] });
  L.fill(14, 0, 15, 10);
  const p2 = L.add({ type: 'pad', x: X(20), y: 380, w: 96, fy: X(GY), maxc: 30, mode: 'scale', eq: sp[1] });
  L.add({ type: 'door', x: X(14) + 8, y: X(11), w: 48, h: 64, link: [p1, p2], fast: true });
  L.add({ type: 'flag', x: X(24), y: X(GY), idx: 1 });
  // B. 발사대: 먼저 한 명을 왼쪽 높은 선반으로 쏘아 올린다. 그 친구가 단추를 밟고 있는 동안만 열쇠 앞 유리문이 열리므로, 남은 사람끼리 다시 쏘아 열쇠로
  //    (하드: 넷 이상이면 바닥 저울에도 한 명이 딱 서 있어야 유리문이 열린다)
  L.add({ type: 'pad', x: X(28), y: 376, w: 160, fy: X(GY), maxc: 36, mode: 'launch', launchV: 960, nsub: H ? [0, 0, 0, 1, 2] : [0, 0, 0, 1] });
  L.fill(22, 6, 25, 6);
  const bB = L.add({ type: 'btn', x: X(23), y: X(6), w: 64, need: 1, minN: 2, latchN: 2, style: 'sw' });   // 둘뿐이면 한 번 밟으면 고정
  const gl = [bB];
  if (H) gl.push(L.add({ type: 'pad', x: X(25), y: 384, w: 64, fy: X(GY), maxc: 24, mode: 'scale', eq: 1, minN: 4 }));
  L.add({ type: 'door', x: X(33) + 8, y: X(2), w: 16, h: X(4), link: gl, mode: 'all', style: 'glass' });
  L.add({ type: 'wire', pts: [[X(24), X(6)], [X(24), X(1) + 16], [X(33) + 16, X(1) + 16], [X(33) + 16, X(2)]], link: [bB] });
  L.fill(34, 6, 36, 6);
  L.add({ type: 'key', x: X(35) + 4, y: X(6) - 34 });
  L.fill(40, 11, 40, 11, 's'); L.fill(39, 9, 39, 9, 's'); L.fill(38, 7, 38, 7, 's');
  L.add({ type: 'exit', x: X(44), y: X(GY) - 60, w: 44, h: 60, locked: true });
  return L.done({ id: 'spring', name: '딱 맞게', sub: '용수철저울과 용수철 발사대', sci: '탄성력' });
};

/* 5. 둥둥 — 부력: 가벼우면 높이 떠서 벽에 걸리고, 너무 무거우면 가라앉는다 */
S.raft = (R, M) => {
  const L = new LB(44, 17), H = M.hard;
  L.fill(0, 12, 9, 16);                           // 이쪽 둑 (한 칸 높아 쇠 추를 뗏목으로 밀어 떨어뜨릴 수 있다)
  L.fill(10, 16, 27, 16);
  L.fill(28, GY, 43, 16);
  L.fill(18, 0, 19, 11);                          // 물 위로 내려온 벽
  L.spawn = { x: X(3), y: X(12) };
  L.fill(7, 10, 7, 10);                           // 떠 있는 턱: 사람과 쇠 추는 아래로 지나간다
  L.add({ type: 'key', x: X(7) + 4, y: X(10) - 34 });
  L.add({ type: 'box', x: X(1), y: X(12) - 28, w: 28, h: 28, need: 1, mat: 'iron', wt: 2 });   // 쇠 추: 사람 둘 무게
  L.add({ type: 'sign', x: X(1) - 18, y: X(12) - 30, txt: '쇠 추 = 2명', size: 12, w: 84 });
  L.add({ type: 'water', x: X(10), y: 423, w: X(18), h: 121 });
  L.add({ type: 'raft', x: X(10) + 12, w: 96, x2: X(28) - 108, wy: 423, rise: 30, per: 8, cap: 3, speed: 90, soloPer: 3 });   // 빈 뗏목 393, 1명 401, 2명 409(둘도 벽에 걸림), 3명 417 — 무게가 딱 3(사람 셋, 또는 한 명 + 쇠 추)이어야 지나간다
  if (H) {                                        // 하드: 물길을 막는 수문 — 이쪽 둑 단추나 건너편 단추를 누르는 동안만 열린다 (둘이면 한 번 밟으면 고정)
    const g1 = L.add({ type: 'btn', x: X(4), y: X(12), w: 64, need: 1, latchN: 2, soloLatch: true });
    const g2 = L.add({ type: 'btn', x: X(31), y: X(GY), w: 64, need: 1 });
    L.add({ type: 'door', x: X(23) + 8, y: 0, w: 16, h: 398, link: [g1, g2], fast: true, style: 'glass' });
    L.add({ type: 'wire', pts: [[X(5), X(12)], [X(5), X(1)], [X(23) + 16, X(1)]], link: [g1] });
    L.add({ type: 'wire', pts: [[X(32), X(GY)], [X(32), X(1)], [X(23) + 16, X(1)]], link: [g2] });
  }
  L.add({ type: 'exit', x: X(36), y: X(GY) - 60, w: 44, h: 60, locked: true });   // 건너편에는 깃발을 두지 않는다: 물에 빠지면 처음 나루로
  return L.done({ id: 'raft', name: '둥둥', sub: '뗏목에 몇 명이 타야 할까', sci: '부력' });
};

/* 6. 찌릿찌릿 — 전기 회로: 병렬은 스위치 하나만, 직렬은 모두 눌러야 전류가 흐른다 */
S.circuit = (R, M) => {
  const L = new LB(70, 17), H = M.hard;
  L.fill(0, GY, 69, 16);
  L.spawn = { x: X(1), y: X(GY) };
  // A. 병렬 회로 문: 문 앞뒤 스위치 가운데 하나만 눌려도 열린다 → 누를 사람을 바꿔 가며 모두 지나간다 (하드: 저쪽 스위치는 셋 이상이면 두 명)
  L.add({ type: 'sign', x: X(3), y: X(GY), txt: '병렬', size: 15 });
  const a1 = L.add({ type: 'btn', x: X(7), y: X(GY), w: 64, need: 1, style: 'sw', soloLatch: true, tag: 'pA' });
  L.fill(12, 0, 13, 10);
  const a2 = L.add(Object.assign({ type: 'btn', x: X(15), y: X(GY), w: 64, style: 'sw', tag: 'pB' }, catchBy(M, R, ['two', 'one'], ['two', 'own'], 3)));
  L.add({ type: 'door', x: X(12) + 8, y: X(11), w: 48, h: 64, link: [a1, a2], fast: true });
  L.add({ type: 'wire', pts: [[X(8), X(GY)], [X(8), X(9)], [X(12), X(9)]], link: [a1] });
  L.add({ type: 'wire', pts: [[X(16), X(GY)], [X(16), X(9)], [X(14), X(9)]], link: [a2] });
  L.add({ type: 'cell', x: X(12), y: X(8) });
  L.add({ type: 'flag', x: X(17) + 16, y: X(GY), idx: 1 });
  // B. 직렬 회로: 스위치를 모두 함께 누르고 있는 동안만 전구가 켜지고 문이 열린다 (팀 인원보다 하나 적다).
  //    건너간 사람이 저쪽의 '우회 스위치'(스위치들을 건너뛰어 전구로 바로 잇는 병렬 길)를 누르면 모두 건너온다
  //    (하드: 사이에 합선 스위치가 섞여 있다 — 밟으면 전류가 전구를 건너뛰어 불이 꺼진다)
  L.add({ type: 'sign', x: X(19) + 8, y: X(10), txt: '직렬', size: 15 });
  let sx, shx = -1;
  const P7 = [21, 23, 25, 27, 29, 31, 33];
  if (H) { const pos = R.perm(P7).slice(0, 6).sort((a, b) => a - b), k = R.i(0, 5, 5); shx = pos[k]; sx = pos.filter((c, j) => j !== k); }
  else sx = R.slots(P7, 5, [21, 24, 27, 30, 33]);
  const ss = [], ord = R.perm([1, 2, 3, 4, 5]);                                       // 몇 번째 스위치가 '인원이 많을 때만' 생기는지도 판마다 다르다
  sx.forEach((c, k) => ss.push(L.add({ type: 'btn', x: X(c), y: X(GY), w: 48, need: 1, style: 'sw', minN: ord[k] + 1, tag: 'ser' })));
  const sc = H ? L.add({ type: 'btn', x: X(shx), y: X(GY), w: 48, need: 1, style: 'sw', tag: 'short' }) : null, nl = sc ? [sc] : undefined;
  const rs = L.add({ type: 'relay', link: ss, mode: 'all', mom: true });
  L.fill(37, 0, 38, 10);
  const byp = L.add(Object.assign({ type: 'btn', x: X(40), y: X(GY), w: 64, style: 'sw', tag: 'byp' }, catchBy(M, R, ['one'], ['own', 'one'], 1)));
  L.add({ type: 'door', x: X(37) + 8, y: X(11), w: 48, h: 64, link: [rs, byp], nlink: nl, fast: true });
  L.add({ type: 'wire', pts: [[X(21) + 24, X(10)], [X(37), X(10)]], link: ss, mode: 'all', nlink: nl });
  L.add({ type: 'bulb', x: X(30), y: X(8), link: [rs, byp], nlink: nl });
  L.add({ type: 'wire', pts: [[X(41), X(GY)], [X(41), X(8) + 16], [X(30) + 32, X(8) + 16]], link: [byp], nlink: nl });
  if (sc) L.add({ type: 'wire', pts: [[X(shx) + 24, X(GY)], [X(shx) + 24, X(9) + 8], [X(30) + 16, X(9) + 8]], link: [sc] });
  L.add({ type: 'flag', x: X(43), y: X(GY), idx: 2 });
  // C. 병렬 다리: 낭떠러지 위 빛다리. 앞뒤 스위치 가운데 하나만 눌려도 놓인다 (하드: 다리 앞의 '끊는 스위치'를 밟으면 다리가 꺼진다 — 뛰어넘는다)
  const b1 = L.add({ type: 'btn', x: X(45), y: X(GY), w: 64, need: 1, style: 'sw', soloLatch: true, tag: 'bA' });
  const nc = H ? L.add({ type: 'btn', x: X(47), y: X(GY), w: 32, need: 1, style: 'sw', tag: 'cut' }) : null;
  L.fill(48, GY, 56, 16, ' ');
  const b2 = L.add(Object.assign({ type: 'btn', x: X(58), y: X(GY), w: 64, style: 'sw', tag: 'bB' }, catchBy(M, R, ['one', 'two'], ['own', 'two'], 2)));
  L.add({ type: 'door', x: X(48), y: X(GY), w: X(9), h: 14, link: [b1, b2], nlink: nc ? [nc] : undefined, inv: true, rate: 3, style: 'bridge' });
  L.add({ type: 'wire', pts: [[X(46), X(GY)], [X(46), X(11)], [X(60) - 12, X(11)], [X(60) - 12, X(GY)]], link: [b1, b2], nlink: nc ? [nc] : undefined });
  L.add({ type: 'flag', x: X(61), y: X(GY), idx: 3 });
  L.add({ type: 'exit', x: X(65), y: X(GY) - 60, w: 44, h: 60 });
  return L.done({ id: 'circuit', name: '찌릿찌릿', sub: '직렬은 모두, 병렬은 하나만', sci: '전기 회로', dark: !!M.x });   // 하드: 불 꺼진 공장 (전구가 켜지면 둘레가 밝아진다)
};

/* 7. 불을 꺼라 — 연소의 세 조건(탈 물질·산소·발화점) 가운데 하나만 없애도 꺼진다 */
S.fire = (R, M) => {
  const L = new LB(62, 17), H = M.hard;
  L.fill(0, GY, 61, 16);
  L.spawn = { x: X(1), y: X(GY) };
  // A. 산소 막기: 공기 구멍을 모두 막고 있는 동안만 불이 꺼져 있다 (구멍은 팀 인원보다 하나 적다).
  //    건너간 사람이 저쪽 공기 밸브를 잠그면 구멍을 막던 사람들도 지나온다 (하드: 사이에 풀무가 섞여 있다 — 밟으면 바람이 들어가 불이 살아난다)
  L.add({ type: 'sign', x: X(1), y: X(10), txt: '산소 차단', size: 13, w: 84 });
  const vx = H ? R.slots([2, 4, 6, 8, 10, 12, 14], 6, [2, 4, 6, 8, 10, 12]) : R.slots([2, 4, 6, 8, 10, 12], 5, [2, 4, 6, 8, 10]);
  const bel = H ? R.i(0, 5, 2) : -1, ordV = R.perm([1, 2, 3, 4, 5]), vs = [];
  let bw = null, k = 0;
  vx.forEach((c, j) => {
    if (j === bel) { bw = L.add({ type: 'btn', x: X(c), y: X(GY), w: 64, need: 1, style: 'heat', tag: 'bel' }); return; }
    const o = ordV[k++]; vs.push(L.add({ type: 'btn', x: X(c), y: X(GY), w: 64, need: 1, style: 'vent', soloLatch: o === 1, minN: o === 1 ? undefined : o + 1, tag: 'vent' }));
  });
  const rv = L.add({ type: 'relay', link: vs, mode: 'all', mom: true });
  L.fill(18, 0, 20, 8);
  const dm = L.add(Object.assign({ type: 'btn', x: X(22), y: X(GY), w: 64, style: 'vent', tag: 'damper' }, catchBy(M, R, ['one'], ['own', 'one'], 1)));
  L.add({ type: 'sign', x: X(22), y: X(10), txt: '공기 밸브', size: 12, w: 70 });
  L.add({ type: 'fire', x: X(18), y: X(9), w: 96, h: 128, link: [rv, dm], nlink: bw ? [bw] : undefined, rc: 4 });
  L.add({ type: 'flag', x: X(25), y: X(GY), idx: 1 });
  // B. 탈 물질 치우기: 장작 상자 위에서 불이 탄다. 상자를 밀어 내면 꺼진다
  L.add({ type: 'sign', x: X(27), y: X(GY), txt: '탈 물질', size: 13, w: 76 });
  L.fill(30, 0, 33, 8);
  const fp = L.add({ type: 'btn', x: X(31), y: X(GY), w: 64, need: 1, boxOnly: true, style: 'hide' });
  L.add({ type: 'box', x: X(31), y: X(11), w: 64, h: 64, need: H ? 'all' : 'most', mat: 'wood' });
  L.add({ type: 'fire', x: X(31), y: X(9), w: 64, h: 64, link: [fp], inv: true, stay: true });
  L.fill(35, 11, 35, 11);                         // 상자를 받침에서 조금만 밀어 내고 세우는 턱 (사람은 아래로, 상자 위에서는 걸어 넘는다)
  L.add({ type: 'flag', x: X(38), y: X(GY), idx: 2 });
  // C. 온도 낮추기: 높은 선반의 물 뿌리개는 밟는 동안만 물이 나온다. 건너간 사람이 저쪽 수도꼭지를 틀어 주면 선반 친구도 지나온다
  L.add({ type: 'sign', x: X(40), y: X(GY), txt: '발화점 아래로', size: 12, w: 96 });
  const sr = shelf(L, 44, 46, H);
  const sp = L.add({ type: 'btn', x: X(44) + 16, y: X(sr), w: 64, need: 1, soloLatch: true, style: 'water', tag: 'sp' });
  L.fill(50, 0, 52, 8);
  const sp2 = L.add({ type: 'btn', x: X(54), y: X(GY), w: 64, need: H ? TWO3 : 1, style: 'water', tag: 'sp2' });
  L.add({ type: 'fire', x: X(50), y: X(9), w: 96, h: 128, link: [sp, sp2], spray: true, rc: 4 });
  L.add({ type: 'exit', x: X(58), y: X(GY) - 60, w: 44, h: 60 });
  return L.done({ id: 'fire', name: '불을 꺼라', sub: '산소 · 탈 물질 · 온도', sci: '연소의 조건' });
};

/* 8. 두둥실 — 기체는 데우면 부피가 커져 가벼워진다: 버너를 켜면 열기구가 뜬다 (두 명까지) */
S.balloon = (R, M) => {
  const L = new LB(72, 17), H = M.hard, cap = 2, nd = H ? [1, 1, 1, 1, 2] : 1;      // 하드: 넷 이상이면 버너를 두 명이 함께 밟아야 켜진다
  L.fill(0, GY, 71, 16);
  L.spawn = { x: X(1), y: X(GY) };
  // A. 높은 언덕으로 올라가는 열기구. 아래 버너든 위 버너든 켜져 있으면 뜬다
  L.fill(17, 7, 30, 12);
  const h1 = L.add({ type: 'btn', x: X(R.i(6, 9, 8)), y: X(GY), w: 64, need: nd, style: 'heat' });          // 처음 서 있는 자리(1~5칸)와 겹치지 않게
  const h2 = L.add({ type: 'btn', x: X(19), y: X(7), w: 64, need: nd, style: 'heat' });
  L.add({ type: 'lift', x: X(13) + 16, y: X(GY) - 16, w: 112, h: 16, x2: X(13) + 16, y2: X(7), speed: 60, cap: cap, link: [h1, h2], solo: true, style: 'balloon' });
  L.add({ type: 'sign', x: X(10), y: X(GY), txt: '2명까지', size: 13, w: 70 });
  L.add({ type: 'flag', x: X(23), y: X(7), idx: 1 });
  // B. 낭떠러지를 건너는 열기구: 데우는 동안 비스듬히 떠올라 건너편 높은 땅에 닿는다
  L.fill(31, GY, 46, 16, ' ');
  L.fill(47, 5, 58, 16);
  const h3 = L.add({ type: 'btn', x: X(26), y: X(7), w: 64, need: nd, style: 'heat' });
  const h4 = L.add({ type: 'btn', x: X(R.i(49, 53, 50)), y: X(5), w: 64, need: nd, style: 'heat' });
  L.add({ type: 'lift', x: X(29) + 8, y: X(7) - 16, w: 112, h: 16, x2: X(43) + 8, y2: X(5), speed: 70, cap: cap, link: [h3, h4], solo: true, style: 'balloon' });
  L.add({ type: 'flag', x: X(53), y: X(5), idx: 2 });
  L.add({ type: 'exit', x: X(65), y: X(GY) - 60, w: 44, h: 60 });
  return L.done({ id: 'balloon', name: '두둥실', sub: '데우면 떠오르는 열기구', sci: '기체의 온도와 부피' });
};

/* 9. 꽁꽁 사르르 — 상태 변화: 물을 얼려 다리를 놓고, 얼음벽은 녹인다 (누르는 동안만) */
S.freeze = (R, M) => {
  const L = new LB(72, 17), H = M.hard;
  L.fill(0, GY, 71, 16);
  L.spawn = { x: X(1), y: X(GY) };
  // A. 얼음 다리: 앞뒤 냉각판 가운데 하나만 눌려 있어도 물이 언다. 떼면 녹는다 (하드: 건너편 냉각판은 셋 이상이면 두 명)
  L.fill(10, GY, 19, 15, ' ');
  L.add({ type: 'water', x: X(10), y: X(GY) + 7, w: X(10), h: 89 });
  const c1 = L.add({ type: 'btn', x: X(6), y: X(GY), w: 64, need: 1, style: 'cool', soloLatch: true, tag: 'cA' });
  const c2 = L.add(Object.assign({ type: 'btn', x: X(21), y: X(GY), w: 64, style: 'cool', tag: 'cB' }, catchBy(M, R, ['two', 'one'], ['two', 'own'], 2)));
  L.add({ type: 'door', x: X(10), y: X(GY), w: X(10), h: 14, link: [c1, c2], inv: true, rate: 1.6, style: 'ice' });
  L.add({ type: 'flag', x: X(23), y: X(GY), idx: 1 });
  // B. 얼음벽: 가열판을 모두 함께 누르고 있는 동안만 녹아 있다 (떼면 곧 다시 언다. 가열판은 팀 인원보다 하나 적다).
  //    건너간 사람이 저쪽 가열판을 밟아 주면 모두 지나온다 (하드: 사이에 냉각판이 섞여 있다 — 밟으면 식어 버린다)
  const P7 = [24, 26, 28, 30, 32, 34, 36];
  let hx, dcx = -1;
  if (H) { const pos = R.perm(P7).slice(0, 6).sort((a, b) => a - b), k = R.i(0, 5, 5); dcx = pos[k]; hx = pos.filter((c, j) => j !== k); }
  else hx = R.slots(P7, 5, [26, 28, 30, 32, 34]);
  const hs = [], ord = R.perm([1, 2, 3, 4, 5]);
  hx.forEach((c, k) => hs.push(L.add({ type: 'btn', x: X(c), y: X(GY), w: 48, need: 1, style: 'heat', soloLatch: ord[k] === 1, minN: ord[k] === 1 ? undefined : ord[k] + 1, tag: 'ser' })));
  const dc = H ? L.add({ type: 'btn', x: X(dcx), y: X(GY), w: 48, need: 1, style: 'cool', tag: 'dec' }) : null;
  const rl = L.add({ type: 'relay', link: hs, mode: 'all', mom: true, nlink: dc ? [dc] : undefined });
  L.fill(40, 0, 41, 6);
  const hf = L.add(Object.assign({ type: 'btn', x: X(43), y: X(GY), w: 64, style: 'heat', tag: 'hf' }, catchBy(M, R, ['one'], ['own', 'one'], 1)));
  L.add({ type: 'door', x: X(40), y: X(7), w: 64, h: X(6), link: [rl, hf], rate: 0.8, rc: 4, style: 'icewall' });
  L.add({ type: 'flag', x: X(46), y: X(GY), idx: 2 });
  // C. 더 넓은 물: 이번 얼음은 빨리 녹는다 (하드: 이쪽 냉각판 두 개를 함께 눌러야 언다. 셋 이상일 때)
  L.fill(52, GY, 63, 15, ' ');
  L.add({ type: 'water', x: X(52), y: X(GY) + 7, w: X(12), h: 89 });
  const c3 = L.add({ type: 'btn', x: X(48), y: X(GY), w: 64, need: 1, style: 'cool', soloLatch: true, tag: 'cC' });
  const c4 = L.add(Object.assign({ type: 'btn', x: X(65), y: X(GY), w: 64, style: 'cool', tag: 'cD' }, catchBy(M, R, ['one'], ['own', 'one'], 2)));
  const c5 = H ? L.add({ type: 'btn', x: X(50), y: X(GY), w: 64, need: 1, style: 'cool', minN: 3, tag: 'cE' }) : null;
  const rN = H ? L.add({ type: 'relay', link: [c3, c5], mode: 'all', mom: true }) : null;
  L.add({ type: 'door', x: X(52), y: X(GY), w: X(12), h: 14, link: H ? [rN, c4] : [c3, c4], inv: true, rate: 3, style: 'ice' });
  L.add({ type: 'exit', x: X(68), y: X(GY) - 60, w: 44, h: 60 });
  return L.done({ id: 'freeze', name: '꽁꽁 사르르', sub: '얼리면 다리, 데우면 녹는 벽', sci: '상태 변화' });
};

/* 10. 빛을 따라 — 빛의 반사: 거울 방향을 바꿔 빛을 감지기에 맞힌다 (빛이 닿아 있는 동안만 문이 열린다) */
S.light = (R, M) => {
  const L = new LB(80, 17), H = M.hard;
  L.fill(0, GY, 79, 16);
  L.spawn = { x: X(1), y: X(GY) };
  // A. 거울 하나: 발판을 밟는 동안 거울이 돌아가 빛이 감지기로 꺾인다.
  //    건너간 사람이 저쪽 발판을 밟으면, 위로 올라간 빛이 벽 위 틈을 지나 저쪽 거울에서 꺾여 저쪽 감지기에 닿는다
  L.add({ type: 'beam', x: X(2), y: X(6), dir: 0 });
  L.fill(1, 7, 3, 7);
  const p1 = L.add({ type: 'btn', x: X(8), y: X(GY), w: 64, need: 1, style: 'sw', soloLatch: true, tag: 'lA' });
  L.add({ type: 'mirror', x: X(13), y: X(6), d: 0, ok: 1, link: [p1] });
  const z1 = L.add({ type: 'sensor', x: X(13), y: X(11), mom: true });
  L.add({ type: 'mirror', x: X(13), y: X(2), d: 0 });                              // 고정 거울: 위로 간 빛을 벽 위 틈으로
  L.fill(16, 0, 17, 10); L.fill(16, 2, 17, 2, ' ');
  const p1f = L.add(Object.assign({ type: 'btn', x: X(21), y: X(GY), w: 64, style: 'sw', tag: 'lB' }, catchBy(M, R, ['one', 'two'], ['own', 'two'], 1)));
  L.add({ type: 'mirror', x: X(20), y: X(2), d: 0, ok: 1, link: [p1f] });
  const z1f = L.add({ type: 'sensor', x: X(20), y: X(11), mom: true });
  L.add({ type: 'door', x: X(16) + 8, y: X(11), w: 48, h: 64, link: [z1, z1f], fast: true });
  L.add({ type: 'flag', x: X(24), y: X(GY), idx: 1 });
  // B. 거울 둘 + 헷갈리게 하는 발판: 첫 거울은 늘 틀어져 있다. 가운데 발판을 밟으면 거울이 하나 더 나타나 빛을 가로챈다.
  //    문 너머에는 따로 빛이 있어, 저쪽 발판을 밟으면 저쪽 감지기에 닿는다
  L.add({ type: 'beam', x: X(27), y: X(4), dir: 0 });
  L.fill(26, 5, 28, 5);
  const px = H ? R.perm([29, 32, 35, 38]) : R.perm([29, 33, 37]);                        // 하드: 헷갈리게 하는 발판이 둘
  const d3 = R.b(false) ? 1 : 0;
  const p2 = L.add({ type: 'btn', x: X(px[0]), y: X(GY), w: 64, need: 1, style: 'sw', soloLatch: true });
  const p4 = L.add({ type: 'btn', x: X(px[1]), y: X(GY), w: 64, need: 1, style: 'sw' });
  const p3 = L.add({ type: 'btn', x: X(px[2]), y: X(GY), w: 64, need: 1, style: 'sw' });
  const p6 = H ? L.add({ type: 'btn', x: X(px[3]), y: X(GY), w: 64, need: 1, style: 'sw' }) : null;
  L.add({ type: 'mirror', x: X(41), y: X(4), d: 0, ok: 1, link: [p2] });
  L.add({ type: 'mirror', x: X(41), y: X(7), d: 0, link: [p4], opt: true });
  if (H) L.add({ type: 'mirror', x: X(41), y: X(8), d: 1, link: [p6], opt: true });
  L.add({ type: 'mirror', x: X(41), y: X(10), d: d3, ok: 1, link: [p3], okN: 2 });     // 둘 이하면 처음부터 맞다
  const z2 = L.add({ type: 'sensor', x: X(45), y: X(10), mom: true });
  L.fill(47, 0, 48, 10);
  L.add({ type: 'beam', x: X(53), y: X(9), dir: 2 }); L.fill(53, 10, 53, 10);
  const p2f = L.add(Object.assign({ type: 'btn', x: X(51), y: X(GY), w: 64, style: 'sw', tag: 'lD' }, catchBy(M, R, ['one'], ['own', 'one'], 2)));
  L.add({ type: 'mirror', x: X(50), y: X(9), d: 0, ok: 1, link: [p2f] });
  const z2f = L.add({ type: 'sensor', x: X(50), y: X(6), mom: true });
  L.add({ type: 'door', x: X(47) + 8, y: X(11), w: 48, h: 64, link: [z2, z2f], fast: true });
  L.add({ type: 'flag', x: X(54), y: X(GY), idx: 2 });
  // C. 높은 선반의 발판: 친구 머리를 밟고 올라가 밟는 동안 빛이 감지기에 닿는다. 문 너머에도 따로 빛이 있다 (하드: 저쪽 발판은 셋 이상이면 두 명)
  L.add({ type: 'beam', x: X(56), y: X(3), dir: 0 });
  L.fill(55, 4, 57, 4);
  const lr = shelf(L, 59, 61, H);
  const p5 = L.add({ type: 'btn', x: X(59) + 16, y: X(lr), w: 64, need: 1, style: 'sw', soloLatch: true, tag: 'lE' });
  L.add({ type: 'mirror', x: X(64), y: X(3), d: 0, ok: 1, link: [p5] });
  const z3 = L.add({ type: 'sensor', x: X(64), y: X(9), mom: true });
  L.fill(66, 0, 67, 10);
  L.add({ type: 'beam', x: X(73), y: X(9), dir: 2 }); L.fill(73, 10, 73, 10);
  const p3f = L.add({ type: 'btn', x: X(71), y: X(GY), w: 64, need: H ? TWO3 : 1, style: 'sw', tag: 'lF' });
  L.add({ type: 'mirror', x: X(70), y: X(9), d: 0, ok: 1, link: [p3f] });
  const z3f = L.add({ type: 'sensor', x: X(70), y: X(6), mom: true });
  L.add({ type: 'door', x: X(66) + 8, y: X(11), w: 48, h: 64, link: [z3, z3f], fast: true });
  L.add({ type: 'exit', x: X(75), y: X(GY) - 60, w: 44, h: 60 });
  return L.done({ id: 'light', name: '빛을 따라', sub: '거울로 빛 꺾기', sci: '빛의 반사', dark: !!M.x });   // 하드: 불 꺼진 방 (빛줄기와 켜진 감지기만 밝다)
};

/* ═══════════════════ 하늘 편 ═══════════════════
   하늘은 숫자 셋(시각·날짜·음력)으로 돈다 (sky.js). 쳇바퀴 위에서 걸으면 그 숫자가 바뀌고, 별자리는 밤에만 딛고 설 수 있는 발판이 되어 하늘에 실려 간다.
   아무도 쳇바퀴에 서 있지 않으면 하늘은 처음 시각으로 되감긴다 → 누가 남아 버티고, 건너간 사람이 저쪽 쳇바퀴로 받아 준다.
   남쪽 하늘 방: 가운데 칸 c를 중심으로 반지름 8칸 반(272)짜리 하늘 띠. 왼쪽 끝이 동쪽 지평선, 꼭대기가 남쪽, 오른쪽 끝이 서쪽 지평선.
     둑은 c-9칸까지, 그 사이는 바다, 건너편 둑은 c+8칸부터 (별은 둑 끝에서 뜨고 둑 끝으로 진다). 쳇바퀴는 띠 바깥(c-13, c+10)에 있다.
   쳇바퀴는 두 칸 높이 기둥 위에 있다: 밑에서 뛰면 올라서고, 그 위에서 걸으면 제자리걸음으로 하늘이 돈다(오른쪽 = 시간이 흐르는 쪽). 내려올 때는 뛴다. */
const SKY = YC.SKY, AR = 272;
const hrv = (home, lo, hi, o) => Object.assign({ home: home, lo: lo, hi: hi, rate: 1.2, back: 1.6 }, o);
function archSky(L, c, o) { return L.add(Object.assign({ type: 'sky', mode: 'arch', cx: X(c), gy: X(GY), rx: AR, ry: AR }, o)); }
/* 별자리 하나에 발판 셋 (가운데와 앞뒤 10°: 앞의 것이 40분 먼저 뜨고, 뒤의 것이 40분 늦게 뜬다) */
function conStars(L, k, ids) { for (const id of ids) for (const d of [-10, 0, 10]) L.add({ type: 'star', sky: k, con: id, lon: SKY.lonOf(id) + d, beta: 0, w: 56, h: 12 }); }
function wheel(L, k, x, base, o) { return L.add(Object.assign({ type: 'wheel', x: x, y: base - 64, w: 96, h: 14, base: base, sky: k, v: 'hr' }, o)); }
function sea(L, c0, c1) { L.fill(c0, GY, c1, 15, ' '); L.add({ type: 'water', x: X(c0), y: X(GY) + 7, w: X(c1 - c0 + 1), h: 89 }); }
const zAt = (id, k) => SKY.ZOD[(SKY.ZOD.indexOf(id) + k + 12) % 12];

function sunGate(L, R, c2, day, noon) {
  // B. 해 문: 해가 떠 있는 동안만 열린다. 별 다리는 밤에만 있다 → 밤에 건너고, 낮으로 돌려 문을 지난다.
  //    문 너머 쳇바퀴에 선 사람이 다시 밤으로 돌려 남은 사람을 건네고, 낮으로 돌려 문을 열어 준다
  const hB = noon ? R.pick([14, 15, 16], 15) : R.pick([11, 12, 13], 12);
  const kB = archSky(L, c2, { day0: day, vars: { hr: noon ? hrv(hB, 10, 34, { snap: 1 }) : hrv(hB, hB, hB + 24) }, all: 1 });
  conStars(L, kB, SKY.ZOD);
  sea(L, c2 - 8, c2 + 7);
  wheel(L, kB, X(c2 - 13), X(GY));
  wheel(L, kB, X(c2 + 10), X(GY), { maxN: 1 });                  // 혼자 연습: 건너온 뒤 낮으로 돌릴 쳇바퀴
  // 릴레이의 해 문은 태양이 가장 높은 정오 무렵에만 열린다.
  if (noon) {
    L.add({ type: 'sign', x: X(c2 - 15), y: X(GY), txt: '정오에 열림', size: 11, w: 68 });
    L.add({ type: 'sign', x: X(c2 + 14), y: X(9), txt: '낮 12시', size: 13, w: 86 });
  }
  const sun = L.add({ type: 'cond', sky: kB, v: 'hr', val: 12, tol: noon ? 0.49 : 6.18, mod: 24 });
  L.fill(c2 + 14, 0, c2 + 15, 10);
  L.add({ type: 'door', x: X(c2 + 14) + 8, y: X(11), w: 48, h: 64, link: [sun], fast: true, style: 'sun' });
  wheel(L, kB, X(c2 + 18), X(GY));
  L.zones.push({ x0: X(c2 - 17), x1: X(L.w), cx: X(c2), sky: kB });
  L.add({ type: 'exit', x: X(c2 + 23), y: X(GY) - 60, w: 44, h: 60 });
}

/* 11. 해야 져라 — 지구의 자전: 낮과 밤. 별은 낮에도 그 자리에 있지만 밤에만 보인다 (밤에만 딛고 설 수 있다) */
S.dusk = (R, M) => {
  const L = new LB(79, 17), c1 = 19, c2 = 52;
  L.fill(0, GY, 78, 16);
  L.spawn = { x: X(1), y: X(GY) };
  const day = R.pick([35, 126, 218, 310], 126);                 // 계절은 판마다 다르다 (밤하늘의 별자리가 달라진다)
  // A. 한낮이다. 쳇바퀴를 돌려 밤이 되면 별자리가 다리가 된다. 쳇바퀴에서 내려오면 하늘이 한낮으로 되감겨 다리가 사라진다
  //    → 한 명이 쳇바퀴에 남아 버티고, 건너간 사람이 저쪽 쳇바퀴에 올라서 받아 주어야 남은 사람도 건넌다
  const hA = R.pick([10, 12, 14], 12);
  const kA = archSky(L, c1, { day0: day, vars: { hr: hrv(hA, hA, hA + 24) }, all: 1 });
  conStars(L, kA, SKY.ZOD);
  sea(L, c1 - 8, c1 + 7);
  wheel(L, kA, X(c1 - 13), X(GY));
  wheel(L, kA, X(c1 + 10), X(GY));
  L.add({ type: 'sign', x: X(2), y: X(GY), txt: '올라가서 걷기 · 내릴 땐 점프', size: 12, w: 178 });
  L.add({ type: 'flag', x: X(c1 + 17), y: X(GY), idx: 1 });                 // 쳇바퀴에서 뛰어내리며 건너뛰지 못할 만큼 떨어뜨려 둔다
  L.zones.push({ x0: 0, x1: X(c1 + 16), cx: X(c1), sky: kA });
  sunGate(L, R, c2, day);
  return L.done({ id: 'dusk', name: '해야 져라', sub: '밤에만 놓이는 별 다리', sci: '지구의 자전 · 낮과 밤', pack: 'sky' });
};

/* 12. 별 타고 건너 — 별의 일주 운동: 동쪽에서 떠서 6시간 뒤 남쪽 하늘 가장 높이 오고(남중), 12시간 뒤 서쪽으로 진다 */
S.ride = (R, M) => {
  const L = new LB(73, 17), c1 = 19, c2 = 52;
  L.fill(0, GY, 72, 16);
  L.spawn = { x: X(1), y: X(GY) };
  const A = R.pick(['leo', 'sco', 'aqr', 'tau', 'vir', 'sgr', 'gem', 'psc'], 'leo'), day = SKY.dayOpp(A);   // A: 이날 해 질 때 뜨는 별자리 (판마다 다르다)
  // A. 자정이다. 지금 막 뜨는 별자리를 타면 해 뜰 때 하늘 꼭대기에서 떨어진다 (별은 밤에만 딛고 설 수 있다).
  //    시간을 저녁으로 되돌려, 해 질 때 뜨는 별자리를 타야 밤새 서쪽 끝까지 간다
  const kA = archSky(L, c1, { day0: day, vars: { hr: hrv(24, 17.5, 30.5, { auto: 1.2 }) }, cons: [A, zAt(A, 2), zAt(A, 3)] });
  conStars(L, kA, kA.cons);
  sea(L, c1 - 8, c1 + 7);
  wheel(L, kA, X(c1 - 13), X(GY));
  wheel(L, kA, X(c1 + 10), X(GY));
  L.add({ type: 'sign', x: X(2), y: X(GY), txt: '뜬 별은 12시간 뒤에 진다', size: 12, w: 150 });
  L.add({ type: 'flag', x: X(c1 + 17), y: X(GY), idx: 1 });                 // 쳇바퀴에서 뛰어내리며 건너뛰지 못할 만큼 떨어뜨려 둔다
  L.zones.push({ x0: 0, x1: X(c1 + 16), cx: X(c1), sky: kA });
  // B. 남중 바위: 하늘 꼭대기 바로 밑 바위 위에 열쇠가 있다. 별이 가장 높이 왔을 때 바위에 내려서 줍고, 다시 뛰어 올라타 서쪽으로 간다
  const kB = archSky(L, c2, { day0: day, vars: { hr: hrv(24, 17.5, 30.5, { auto: 1.2 }) }, cons: [A, zAt(A, 1), zAt(A, 3)] });
  conStars(L, kB, kB.cons);
  sea(L, c2 - 8, c2 - 3); sea(L, c2 + 2, c2 + 7);
  L.fill(c2 - 2, 6, c2 + 1, 12);                                 // 바위 윗면은 별이 지나는 길보다 한 칸 반쯤 낮다 (타고 지나가기만 해서는 열쇠에 닿지 않는다)
  L.add({ type: 'key', x: X(c2) - 11, y: X(6) - 34 });
  wheel(L, kB, X(c2 - 13), X(GY));
  wheel(L, kB, X(c2 + 10), X(GY));
  L.zones.push({ x0: X(c1 + 16), x1: X(73), cx: X(c2), sky: kB });
  L.add({ type: 'exit', x: X(c2 + 16), y: X(GY) - 60, w: 44, h: 60, locked: true });
  return L.done({ id: 'ride', name: '별 타고 건너', sub: '해 질 때 뜨는 별이 밤새 간다', sci: '별의 일주 운동', pack: 'sky' });
};

/* 13. 빙글빙글 — 북쪽 하늘: 별은 북극성을 중심으로 시계 반대 방향으로 1시간에 15°씩 돈다 */
S.polar = (R, M) => {
  const L = new LB(63, 17), U = SKY.PFIG.uma, C = SKY.PFIG.cas, opp = C.ref - U.ref;
  L.fill(0, GY, 62, 16);
  L.spawn = { x: X(1), y: X(GY) };
  // A. 북두칠성 관람차: 국자가 가장 낮을 때 올라타고, 쳇바퀴를 돌려 6시간(90°) 뒤 오른쪽 언덕 높이에 오면 내린다
  const cx = X(15) + 16, cy = X(GY) - 165, SC = 4.4, h0 = R.pick([20, 21, 22], 21);
  const kA = L.add({ type: 'sky', mode: 'polar', cx: cx, cy: cy, gy: X(GY), ring: 196, vars: { hr: hrv(h0, 18.5, 29.5, { auto: 1.2 }) },
    figs: [{ id: 'uma', a0: 270, sc: SC }, { id: 'cas', a0: 270 + opp, sc: SC }] });
  L.add({ type: 'star', sky: kA, con: 'uma', pa: 270, pr: U.rd * SC, w: 56, h: 12 });              // 국자
  L.add({ type: 'star', sky: kA, con: 'uma', pa: 246, pr: 34 * SC, w: 56, h: 12 });                // 손잡이
  sea(L, 16, 20);
  L.fill(21, 8, 28, 12); L.fill(29, 9, 29, 12); L.fill(30, 11, 30, 12);                               // 언덕. 오른쪽 끝은 계단: 내려갔다가도 다시 올라와 쳇바퀴를 잡아 줄 수 있다 (뒤에 남은 친구를 데리러)
  wheel(L, kA, cx - 288, X(GY));
  wheel(L, kA, cx + 256, X(8));
  L.add({ type: 'sign', x: X(2), y: X(GY), txt: '1시간에 15°', size: 13, w: 96 });
  L.add({ type: 'flag', x: X(34), y: X(GY), idx: 1 });                                               // 언덕에서 뛰어내리며 건너뛰지 못할 자리
  L.zones.push({ x0: 0, x1: X(32), cx: cx + 48, sky: kA });
  // B. 별시계 다리: 시계가 없다. 북두칠성 국자 끝 두 별이 가리키는 눈금으로 시각을 읽어, 다리에 적힌 시각에 맞춘다 (한 눈금 = 1시간, 처음은 밤 9시)
  const cB = X(46) + 16, SB = 2.8;
  const kB = L.add({ type: 'sky', mode: 'polar', cx: cB, cy: 170, gy: X(GY), ring: 124, ptr: 1, noClock: 1, vars: { hr: hrv(21, 18.5, 29.5, { snap: 1 }) },
    figs: [{ id: 'uma', a0: 262.25, sc: SB }, { id: 'cas', a0: 262.25 + opp, sc: SB }] });
  const TT = R.pick([[24, 22], [26, 23], [27, 24], [25, 20], [23, 26], [24, 27]], [24, 22]);            // 두 다리가 놓이는 시각 (판마다 다르다)
  sea(L, 39, 43); sea(L, 49, 53);
  const q1 = L.add({ type: 'cond', sky: kB, v: 'hr', val: TT[0], tol: 0.49 }), q2 = L.add({ type: 'cond', sky: kB, v: 'hr', val: TT[1], tol: 0.49 });
  L.add({ type: 'door', x: X(39), y: X(GY), w: X(5), h: 14, link: [q1], inv: true, rate: 3, style: 'bridge', at: TT[0] });
  L.add({ type: 'door', x: X(49), y: X(GY), w: X(5), h: 14, link: [q2], inv: true, rate: 3, style: 'bridge', at: TT[1] });
  wheel(L, kB, X(35), X(GY)); wheel(L, kB, X(45), X(GY)); wheel(L, kB, X(55), X(GY));
  L.zones.push({ x0: X(32), x1: X(63), cx: cB, sky: kB });
  L.add({ type: 'exit', x: X(59), y: X(GY) - 60, w: 44, h: 60 });
  return L.done({ id: 'polar', name: '빙글빙글', sub: '북극성 둘레를 도는 별', sci: '북쪽 하늘의 일주 운동', pack: 'sky' });
};

/* 14. 별빛 릴레이 — 두 다리를 양 끝의 쳇바퀴 두 대로 번갈아 놓고, 밤의 별 다리와 낮의 해 문을 지난다. */
S.relay = (R, M) => {
  const L = new LB(79, 17), cx = X(22) + 8, c2 = 52;
  L.fill(0, GY, 78, 16);
  L.spawn = { x: X(1), y: X(GY) };

  // A. 두 다리의 시각이 달라 동시에 놓일 수 없다. 가운데 섬에는 혼자 할 때만 쳇바퀴가 있다.
  //    이쪽 사람이 첫 다리, 다음 다리를 놓아 주고, 건너간 사람이 같은 순서로 두 다리를 놓아 준다.
  const h0 = R.pick([20, 21, 22], 21);
  const pair = R.pick([[3, 1], [4, 2], [2, 5], [1, 4], [5, 2], [3, -1]], [3, 1]);
  const k = L.add({ type: 'sky', mode: 'polar', cx: cx, cy: 173, gy: X(GY), ring: 114, ptr: 1, noClock: !!M.x,
    vars: { hr: hrv(h0, 18.5, 29.5, { snap: 1 }) },
    figs: [{ id: 'uma', a0: 262.25, sc: 2.55 }, { id: 'cas', a0: 262.25 + SKY.PFIG.cas.ref - SKY.PFIG.uma.ref, sc: 2.55 }] });
  for (let i = 0; i < 2; i++) {
    const col = 11 + i * 12, at = h0 + pair[i];
    sea(L, col, col + 4);
    const on = L.add({ type: 'cond', sky: k, v: 'hr', val: at, tol: 0.49 });
    L.add({ type: 'door', x: X(col), y: X(GY), w: X(5), h: 14, link: [on], inv: true, rate: 3, style: 'bridge', at: at });
  }
  wheel(L, k, X(7), X(GY));
  wheel(L, k, X(16.5), X(GY), { maxN: 1 });
  wheel(L, k, X(29), X(GY));
  L.add({ type: 'sign', x: X(4), y: X(GY), txt: '한 눈금은 1시간', size: 12, w: 106 });
  L.add({ type: 'flag', x: X(c2 - 16), y: X(GY), idx: 1 });
  L.zones.push({ x0: 0, x1: X(c2 - 17), cx: X(18), sky: k });

  // B. 이제는 다리를 건넌 뒤에야 해 문을 열 수 있다. 문 반대편에서 같은 순서로 받아 준다.
  sunGate(L, R, c2, R.pick([35, 126, 218, 310], 126), true);
  return L.done({ id: 'relay', name: '별빛 릴레이', sub: '두 다리를 차례로 놓고 정오에 해 문을 열자', sci: '낮과 밤 · 별의 일주 운동', pack: 'sky' });
};

/* 15·16. 첫 방은 양쪽 둑에서 두 다리를 번갈아 놓고, 둘째 방은 가운데 섬에서도 받아 준다.
   day는 실제 일수, lun은 삭부터 지난 일수다. 한 눈금은 각각 1년의 1/12, 삭망월의 1/8이다. */
function calendarStage(meta, rooms) {
  const L = new LB(67, 17);
  L.fill(0, GY, 66, 16);
  L.spawn = { x: X(1), y: X(GY) };
  L.add({ type: 'flag', x: X(35), y: X(GY), idx: 1 });
  rooms.forEach(({ v, hr, step, base, count, targets }, i) => {
    const start = i ? 35 : 0, cx = X(start + (i ? 14.5 : 19.5));
    const dial = { home: base, lo: base, hi: base + count * step, rate: step * 1.2, back: step * 1.6, snap: step, origin: base };
    const k = L.add({ type: 'sky', mode: v === 'day' ? 'orbit' : 'moon', cx, gy: X(GY), hr0: hr,
      vars: { [v]: dial } });
    const cols = i ? [42, 52] : [11, 23];
    targets.forEach(({ at, goal }, j) => {
      const col = cols[j];
      sea(L, col, col + 4);
      const on = L.add({ type: 'cond', sky: k, v, val: at, tol: step * 0.49 });
      L.add({ type: 'door', x: X(col), y: X(GY), w: X(5), h: 14, link: [on], inv: true, rate: 3, style: 'bridge', at, goal, sky: k });
    });
    const wheels = i ? [38, 48, 58] : [7, 18, 29];
    wheels.forEach((col, j) => wheel(L, k, X(col), X(GY), { v, maxN: !i && j === 1 ? 1 : 0 }));
    L.zones.push({ x0: X(start), x1: X(i ? L.w : 35), cx, sky: k });
  });
  L.add({ type: 'exit', x: X(63), y: X(GY) - 60, w: 44, h: 60 });
  return L.done({ ...meta, pack: 'sky' });
}

S.orbit = R => {
  // 자정에 남중한 별자리는 한 달 뒤 약 두 시간 일찍 남중한다. 두 방에서 같은 별자리를 찾는다.
  const step = SKY.YEAR / 12, base = 80 + SKY.zc(0) * SKY.YEAR / 360 - 3 * step;
  const pair = R.pick([[2, 5], [3, 6], [4, 7], [5, 8], [6, 9], [7, 10]], [2, 5]);
  const rooms = [24, 22].map((hr, i) => ({
    v: 'day', hr, step, base, count: 12,
    targets: pair.map(m => {
      const at = base + (m + i) * step;
      return { at, goal: SKY.ZFIG[SKY.southStar(at, hr)].ko + ' 남중' };
    })
  }));
  return calendarStage({ id: 'orbit', name: '계절을 돌려', sub: '지구를 공전시켜 남쪽 별자리를 맞추자', sci: '지구의 공전 · 계절별 별자리' }, rooms);
};

S.moon = R => {
  const step = SKY.MONTH / 8;
  const rooms = [[R.pick([1, 2], 2), 4], [6, R.pick([1, 4, 7], 7)]].map((pair, i) => ({
    v: 'lun', hr: 24, step, base: 0, count: 8,
    targets: pair.map(p => {
      const at = p * step;
      return { at, goal: i ? SKY.hourStr(SKY.moonRise(at)) + '에 뜸' : SKY.phaseName(at) };
    })
  }));
  return calendarStage({ id: 'moon', name: '달아 달아', sub: '달의 모양과 뜨는 시각으로 다리를 놓자', sci: '달의 위상 · 달이 뜨는 시각' }, rooms);
};

YC.order = ['push', 'ice', 'saw', 'spring', 'raft', 'circuit', 'fire', 'balloon', 'freeze', 'light', 'dusk', 'ride', 'polar', 'relay', 'orbit', 'moon'];
/* 묶음: 방을 만들 때 묶음째 고를 수 있다. 처음에는 첫 묶음만 골라져 있다 */
YC.packs = [{ id: 'sci', name: '힘과 물질', ids: YC.order.slice(0, 10) }, { id: 'sky', name: '하늘', ids: YC.order.slice(10) }];
const cache = {};
/* df: 0 노말, 1 하드. 같은 (스테이지, 씨앗, 난이도)면 늘 같은 판
   노말도 장치가 여럿 붙은 판(M.hard)이다. 하드(M.x)는 여기에 색 단추(정해진 친구만 누를 수 있다)·불 꺼진 방이 붙고,
   누가 한 명이라도 빠지면 다 같이 그 방 깃발부터 다시 한다(wipe, 연대 책임) */
YC.build = (id, seed, df) => {
  df = df === 1 ? 1 : 0; const k = id + ':' + (seed >>> 0) + ':' + df;
  if (!cache[k]) { const ks = Object.keys(cache); if (ks.length > 60) delete cache[ks[0]]; const d = S[id](Rnd(seed >>> 0), { hard: true, x: df === 1 }); d.df = df; d.hd = 1; d.wipe = df === 1; cache[k] = d; }
  return cache[k];
};
YC.DIFF = ['노말', '하드'];
})(typeof window !== 'undefined' ? window : globalThis);
