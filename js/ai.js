/* 영차영차 — ai.js : 스테이지별 AI 대본
   AI는 정해진 순번대로 움직이지 않는다. 틈틈이 판을 보고(문이 열렸나, 단추에 누가 섰나, 누가 이미 건너갔나) 지금 비어 있는 일을 맡는다.
   일을 맡기는 차례는 AI 먼저, 번호가 큰 쪽부터. 혼자 연습의 0번 자리(사람)는 대본을 따르지 않을 수 있으므로,
   사람이 이미 하고 있는 일(단추 위에 서 있다, 먼저 건너갔다, 받침 자리에 서 있다…)은 그대로 쳐 주고 남은 일을 AI가 채운다.
   사람에게는 남은 일만 화살표·말풍선으로 알려 준다 (practice.js의 Guide). */
(function (root) {
'use strict';
const YC = (typeof module !== 'undefined' && module.exports) ? require('./core.js') : root.YC;
const T = 32;
const X = c => c * T + 16;                       // 칸 가운데
const ctr = o => o.x + o.w / 2;
const isH = o => !!o.tell;                       // 사람 자리
const live = o => o.me.dead <= 0 && !o.me.fin;
const isHard = b => !!(b.T.W.def && b.T.W.def.hd);              // 장치가 더 붙은 판 (노말·하드 모두)
const need = (s, n) => (s.minN && n < s.minN) ? 0 : YC.needOf(s.type === 'pad' ? s.eq : s.need, n);   // 이 장치에 서야 하는 사람 수
const pri = (a, b) => ((isH(a) ? 1 : 0) - (isH(b) ? 1 : 0)) || (b.i - a.i);            // 일을 맡길 차례
let curB = null, curW = null;                    // 지금 일을 고르는 팀 (머리 위에 선 사람을 아래 사람의 자리로 치기 위해)과 그 판
const footRef = (o, d) => { if (!o.me.gr) return 0; const r = o.me.gRef; if (r >= 0 || !curB || (d | 0) > 6) return r; const q = curB[-r - 1]; return q ? footRef(q, (d | 0) + 1) : r; };
const onIt = (o, s) => footRef(o) === s.id;      // 그 장치 위에 섰다 (친구 머리 위에 서서 함께 누르는 것도)
const okOf = s => s.type === 'pad' ? !!s.ok : !!s.on;
const tag = (b, t) => b.T.W.objs.filter(o => o.tag === t);
const need1 = (b, t) => tag(b, t).filter(p => need(p, b.sim.n) > 0).sort((p, q) => p.x - q.x);
const rk = (b, L) => { const a = (L || b.sim.bots).slice().sort((p, q) => p.i - q.i); return Math.max(0, a.indexOf(b)); };
const share = (sim, name) => sim.share ? sim.share(name) : {};
const hid = o => -(o.i + 1);                     // 그 사람 머리 위에 섰을 때의 gRef

/* ═══════════ 할 일 고르기 ═══════════
   decide()가 { k: 이름, go: function*(stop) }을 돌려준다 (null이면 끝). 하는 동안에도 틈틈이 다시 골라 보고, 바뀌면 그만두고 새 일을 한다 */
function* jobs(b, decide0) {
  const decide = () => { curB = b.sim.bots; curW = b.T.W; return decide0(); };
  for (let g = 0; g < 400000; g++) {
    const j = decide(); if (!j) { b.stop(); b.inp.j = 0; return; }
    b.job = j.k;
    let c = 0;
    const stop = () => (++c % 6 === 0) && !same(decide(), j);
    try { yield* j.go(stop); } catch (e) { if (e.fatal) throw e; b.lastErr = e.message; b.stop(); b.inp.j = 0; for (let t = 0; t < 12; t++) yield; }
    yield;
  }
}
const same = (a, j) => !!a && a.k === j.k;
/* 더는 깰 수 없게 꼬였다 (예: 한 사람이 혼자 앞서 가 버려 장치를 다시 못 쓴다): 혼자 연습에서는 다 같이 처음부터 다시 한다 */
const fatal = m => { const e = new Error(m); e.fatal = true; return e; };
const stuckFor = (sim, sh, k, bad, ms, msg) => { if (!bad) { sh[k] = 0; return; } sh[k] = sh[k] || sim.t; if (sim.t - sh[k] > ms) throw fatal(msg); };

/* ───── 몸 움직이기 ───── */
function* goto(b, x, stop, tol) { b.me.ride = false; yield* b.walkTo(x, tol || 6, 30, stop); }
function* still(b, stop, hint) { b.stop(); b.inp.j = 0; if (b.tell) b.tell(hint || { k: 'wait' }); for (let t = 0; t < 12; t++) { yield; if (stop && stop()) return; } }
/* x에 맨땅(또는 장치 위)으로 서서 버틴다 */
function* stay(b, x, stop, tol, dev) {                            // dev: 밟고 서야 하는 장치 (사람에게는 가까이 섰어도 장치를 밟을 때까지 '여기로')
  tol = b.tell ? Math.max(tol || 8, 22) : (tol || 8);
  if (b.me.gr && b.me.gRef < 0) { yield* offHead(b, b.cx() < x ? 1 : -1, stop); return; }
  if (b.tell && dev && !onIt(b, dev)) { b.tell({ k: 'go', x: x }); for (let t = 0; t < 12; t++) { yield; if (stop && stop()) return; } return; }
  if (Math.abs(b.cx() - x) > tol || !b.me.gr) { b.me.ride = false; yield* b.walkTo(x, Math.min(tol, 4), 30, stop); return; }
  yield* still(b, stop, { k: 'wait' });
}
/* 길을 막지 않는 자리에서 기다린다 */
function* idle(b, x, stop) {
  if (Math.abs(b.cx() - x) > (b.tell ? 40 : 24) || (b.me.gr && b.me.gRef < 0)) { yield* stay(b, x, stop, 12); return; }
  yield* still(b, stop, { k: 'idle' });
}
const idleJ = (b, k, x) => ({ k: k, go: stop => idle(b, x, stop) });
const gotoJ = (b, k, x, tol) => ({ k: k, go: stop => goto(b, x, stop, tol || 10) });

/* 남의 머리 위에 내려앉았으면 걸어 내려온다 */
function* offHead(b, dir, stop) {
  if (b.tell) { if (b.me.gr && b.me.gRef < 0) yield* b.walkTo(b.cx() + dir * 40, 8, 10, stop); return; }   // 사람: 머리 위에 서 있을 때만 알려 준다
  for (let k = 0; k < 200 && !b.me.gr; k++) yield;
  let t = 0, lx = b.cx(), st = 0;
  while (b.me.gRef < 0 && t++ < 300) {
    if (stop && stop()) break;
    b.inp.r = dir > 0 ? 1 : 0; b.inp.l = dir < 0 ? 1 : 0; yield;
    if (Math.abs(b.cx() - lx) < 0.3) { if (++st > 20) { dir = -dir; st = 0; } } else st = 0;   // 그쪽이 막혔으면 반대쪽으로 내려온다
    lx = b.cx();
  }
  b.stop();
  for (let k = 0; k < 120 && !b.me.gr; k++) yield;
  b.me.ride = false;
}
/* base의 머리 위로 올라간다 (왼쪽에서). 올라섰으면 true */
function* hopOn(b, base, stop) {
  b.me.ride = true;
  for (let k = 0; k < 6; k++) {
    if (b.me.gr && b.me.gRef === hid(base)) return true;
    if (stop && stop()) return false;
    yield* b.walkTo(base.cx() - 30, 4, 20, stop);
    if (stop && stop()) return false;
    yield* b.jump(base.cx(), 3);
    for (let t = 0; t < 15; t++) { if (b.me.gr && b.me.gRef === hid(base)) return true; yield; }
  }
  return b.me.gr && b.me.gRef === hid(base);
}
/* 얼음 위에서 미끄러지다 멈춘다 */
function* brake(b) { for (let t = 0; t < 60 && b.me.gr && b.me.mat === 'I' && Math.abs(b.me.vx) > 20; t++) { b.inp.l = b.me.vx > 0 ? 1 : 0; b.inp.r = b.me.vx < 0 ? 1 : 0; yield; } b.stop(); }
/* 상자를 밀지 않고 뛰어 넘어간다 (dir: 가려는 쪽) */
function* overBox(b, box, dir, stop) {
  if (b.tell) { yield* b.walkTo(dir > 0 ? box.x + box.w + 26 : box.x - 26, 10, 30, stop); return; }
  for (let k = 0; k < 6; k++) {
    const face = dir > 0 ? box.x : box.x + box.w, far = dir > 0 ? box.x + box.w + 16 : box.x - 16;
    if (dir > 0 ? b.cx() > far : b.cx() < far) break;
    if (stop && stop()) break;
    let t = 0;
    while (Math.abs(face - b.cx()) > 60 && t++ < 300) { b.inp.r = dir > 0 ? 1 : 0; b.inp.l = dir < 0 ? 1 : 0; yield; }
    b.inp.r = dir > 0 ? 1 : 0; b.inp.l = dir < 0 ? 1 : 0; b.inp.j = 1; yield;
    for (t = 0; t < 200; t++) { yield; if (b.me.vy >= 0) b.inp.j = 0; if (b.me.gr && t > 3) break; }
    b.inp.j = 0;
    for (t = 0; t < 200 && (dir > 0 ? b.cx() < far : b.cx() > far) && (b.me.gRef === box.id || !b.me.gr); t++) yield;
    b.stop();
    for (t = 0; t < 60 && !b.me.gr; t++) yield;
  }
  yield* brake(b);
}
/* 상자 위로 올라선다 */
function* onTop(b, box, stop) {
  if (b.tell) { yield* b.walkTo(ctr(box), 20, 30, stop); return; }
  for (let k = 0; k < 6 && !(b.me.gr && b.me.gRef === box.id); k++) {
    if (stop && stop()) return;
    const side = b.cx() < ctr(box) ? -1 : 1, from = side < 0 ? box.x - 40 : box.x + box.w + 40;
    if (Math.abs(b.cx() - from) > 30 && Math.abs(b.cx() - ctr(box)) > box.w / 2 + 10) yield* b.walkTo(from, 10, 20, stop);
    yield* b.jump(ctr(box), 6);
    yield* brake(b);
  }
  if (b.me.gr && b.me.gRef === box.id) yield* b.walkTo(ctr(box), 10, 6, stop);
}
/* 상자를 dir 쪽으로 민다: 상자 뒤(반대쪽)에 있지 않으면 먼저 뛰어 넘어간다 */
function pushJ(b, box, dir, done, k) {
  const o = box(), behind = dir > 0 ? b.cx() < o.x + 8 : b.cx() > o.x + o.w - 8;
  if (b.me.gr && b.me.gRef === o.id) return { k: (k || 'p') + 'off', go: stop => goto(b, dir > 0 ? o.x - 30 : o.x + o.w + 30, stop, 10) };
  if (!behind) return { k: (k || 'p') + 'over', go: stop => overBox(b, box(), -dir, stop) };
  return { k: (k || 'p') + 'push', go: stop => b.hold(dir, () => done() || stop(), 30, '상자 밀기') };
}
/* 나가는 문까지 가서 들어간다 */
function* goExit(b) {
  const e = b.obj('exit'), key = b.obj('key'); b.me.ride = false;
  for (let t = 0; t < 60 && key && key.hd < 0 && !key.used && b.me.want; t++) yield;    // 방금 집은 열쇠가 내 것이 될 때까지 잠깐
  if (!e.open && key && key.hd >= 0 && key.hd !== b.i) {             // 잠긴 문 앞은 열쇠 든 친구에게 비켜 준다
    yield* b.walkTo(e.x - 60 - b.i * 28, 8, 40); yield* offHead(b, -1);
    yield* b.until(() => e.open || key.hd < 0, 300, '나가는 문 열림');
    yield* b.wait(b.i * 0.25);
  }
  for (let k = 0; k < 400 && !b.me.fin; k++) {
    if (!e.open && key && key.hd < 0 && !key.used) return false;     // 열쇠를 든 친구가 빠져서 열쇠가 제자리로 돌아갔다
    yield* b.walkTo(e.x + e.w / 2, 9, 30);
    yield* offHead(b, k % 2 ? -1 : 1);
    if (!e.open) { yield* b.wait(0.3); continue; }
    if (b.me.atExit) yield* b.enter(); else yield* b.wait(0.2);
  }
  return true;
}

/* ═══════════ 공통 일감 ═══════════ */
/* 장치마다 설 사람을 정한다: 이미 서 있는 사람(사람이 먼저)을 먼저 치고, 모자라면 AI가(번호 큰 쪽부터) 채운다 */
function fill(cs, ppl, n, late) {                                // late: 될 수 있으면 맡기지 않을 사람 (저쪽 색 단추를 눌러야 할 친구)
  const m = new Map(), used = new Set(), lt = o => late && late.has(o) ? 1 : 0;
  for (const s of cs) {
    const k = need(s, n); if (!k) continue;
    if (s.only !== undefined) { const o = s.own >= 0 ? ppl.find(q => q.i === s.own) : null; if (o && !used.has(o)) { m.set(o, s); used.add(o); } continue; }   // 색 단추는 그 색 친구만
    const dir = o => o.me.gRef === s.id ? 1 : 0;                   // 장치를 직접 밟은 사람이 먼저 (그 머리 위에 선 사람은 아래 사람이 비키면 함께 밀려난다)
    const still0 = o => { for (let q = o, d = 0; q && d < 6; d++) { if (Math.abs(q.me.vx) >= 60) return false; if (!(q.me.gr && q.me.gRef < 0) || !curB) return true; q = curB[-q.me.gRef - 1]; } return true; };   // 머리 위에 선 사람은 아래 사람까지 멈춰 있어야
    const here = ppl.filter(o => onIt(o, s) && still0(o) && !used.has(o) && !lt(o)).sort((a, b) => (dir(b) - dir(a)) || ((isH(b) ? 1 : 0) - (isH(a) ? 1 : 0)) || (b.i - a.i));
    for (const o of here.slice(0, k)) { m.set(o, s); used.add(o); }
  }
  const free = ppl.filter(o => !used.has(o)).sort((a, b) => (lt(a) - lt(b)) || pri(a, b));
  for (const s of cs) {
    if (s.only !== undefined) continue;
    let k = need(s, n); for (const t of m.values()) if (t === s) k--;
    while (k-- > 0 && free.length) { const o = free.shift(); m.set(o, s); used.add(o); }
  }
  return m;
}
/* 한 장치에 여럿이 설 때 나란히 */
function spotOn(b, s, m) {
  const mates = []; for (const [o, t] of m) if (t === s) mates.push(o);
  mates.sort((p, q) => p.i - q.i);
  const r = Math.max(0, mates.indexOf(b)), k = mates.length;
  return ctr(s) + (r - (k - 1) / 2) * Math.min(16, (s.w - 24) / Math.max(1, k - 1));
}
/* 장치 위에 선다 (발판은 뛰어 올라탄다) */
function* standOn(b, s, x, stop) {
  if (s.type === 'pad' && !onIt(b, s)) {
    if (b.tell) { yield* b.walkTo(x, 10, 30, stop); return; }
    const tx = Math.max(s.x + 14, Math.min(s.x + s.w - 14, x)), out = b.cx() < s.x ? s.x - b.cx() : b.cx() - s.x - s.w;   // out: 판 가장자리에서 얼마나 떨어져 있나
    // 친구 머리 위: 판이 코앞이면 머리에서 바로 뛰어 오른다 (내가 머리 위에 있으면 밑의 친구는 못 뛰므로, 내려왔다 다시 오르기를 되풀이하지 않게)
    if (b.me.gr && b.me.gRef < 0) { if (out < 72) yield* b.jump(tx, 4); else yield* offHead(b, -1, stop); return; }
    if (out < 6 || out > 44) { yield* b.walkTo(b.cx() < s.x ? s.x - 24 : s.x + s.w + 24, 6, 30, stop); return; }   // 판 앞 한 자리로 몰리지 않게, 뛸 만한 거리면 어디서든 뛴다
    yield* b.jump(tx, 4); return;
  }
  if (s.type === 'pad') { if (Math.abs(b.cx() - x) > 6 && !b.tell) { yield* b.walkTo(x, 4, 10, stop); return; } yield* still(b, stop, { k: 'wait' }); return; }
  yield* stay(b, x, stop, Math.min(12, s.w / 2 - 10), s);
}

/* 릴레이: near(이쪽 장치)를 누르고 있는 동안 길이 열린다 → 나머지가 건너가고, 건너간 사람이 far(저쪽 장치)를 누르면 near를 누르던 사람도 건너온다.
   c: { near(b), far(b): 장치 목록, open(b): 지나갈 수 있음, x0·x1: 길의 이쪽·저쪽 끝, qx(b)·wx(b): 이쪽·저쪽에서 기다릴 곳, cross(b, stop) } */
function relayJob(b, sim, c) {
  const B = sim.bots, n = sim.n;
  const side = o => o.cx() < c.x0 ? -1 : o.cx() > c.x1 ? 1 : 0;
  const left = B.filter(o => !o.me.fin && (o.me.dead > 0 || side(o) <= 0));
  const s0 = side(b);
  const nearC = c.near(b).filter(s => need(s, n) > 0), farC = c.far(b).filter(s => need(s, n) > 0);
  const crossJ = { k: 'cross', go: stop => c.cross ? c.cross(b, stop) : goto(b, c.x1 + 40, stop, 16) };
  if (s0 > 0) {
    if (!left.length) return null;
    const m = fill(farC, B.filter(o => live(o) && side(o) > 0), n), s = m.get(b);
    if (s) return { k: 'f' + s.id, go: stop => standOn(b, s, spotOn(b, s, m), stop) };
    return idleJ(b, 'fw', c.wx(b));
  }
  if (s0 === 0) return crossJ;
  const farOn = farC.length > 0 && farC.every(okOf);
  const late = new Set(farC.filter(q => q.only !== undefined && q.own >= 0).map(q => B[q.own]).filter(Boolean));   // 저쪽 색 단추의 주인은 건너가야 하므로 이쪽 장치를 맡기지 않는다
  const m = fill(nearC, B.filter(o => live(o) && side(o) < 0), n, late), s = m.get(b);
  if (c.open(b)) {
    if (s && onIt(b, s) && !s.lat && farC.length && !farOn) return { k: "n" + s.id, go: stop => still(b, stop, { k: "wait" }) };   // 맡은 장치(한 번 밟아 고정된 것은 빼고): 저쪽이 받아 줄 때까지 그대로
    return crossJ;
  }
  // 열려 있어야 하는데(이쪽 장치가 다 눌렸거나 저쪽이 받아 주는데) 닫혔다 = 누가 '밟으면 안 되는 판'을 밟고 있다:
  // 그 판 위의 사람은 앞쪽으로 내려서고, 나머지는 되돌아가지 않고 그 자리에서 기다린다 (되돌아가다 또 밟으면 끝없이 오간다)
  if (b.avoid && b.avoid.length && (farOn || (nearC.length && nearC.every(okOf)))) {
    const trapOf = o => { const r = footRef(o); return r > 0 ? b.avoid.find(z => z.id === r) : null; };
    const z = trapOf(b);
    if (z) {                                                       // 바로 붙은 다음 판(이쪽 장치)이면 그 위로, 틈이 있으면 틈 가운데로 (사람에게는 넉넉히 앞을 가리킨다)
      let nx = Infinity; for (const q of b.T.W.btns) if (q.id !== z.id && q.x >= z.x1 - 1 && q.x < nx) nx = q.x;
      const gap = nx - z.x1, tx = z.x1 + (b.tell ? 30 : gap >= 8 ? Math.min(16, gap / 2) : 12);
      return gotoJ(b, 'toff' + z.id, tx, 4);
    }
    if (B.some(o => live(o) && side(o) < 0 && trapOf(o))) return { k: 'nh', go: stop => still(b, stop, { k: 'wait' }) };
  }
  if (s) return { k: 'n' + s.id, go: stop => standOn(b, s, spotOn(b, s, m), stop) };
  // 밟으면 안 되는 판을 이미 넘어와 맨바닥에 섰으면 되돌아가지 않고 그 자리에서 기다린다 (되돌아가려면 그 판을 또 넘어야 한다)
  if (b.avoid && b.me.gr && footRef(b) === 0 && b.avoid.some(z => z.x1 <= b.cx() && z.x0 > c.qx(b) - 12)) return { k: 'nh', go: stop => still(b, stop, { k: 'wait' }) };
  return idleJ(b, 'nw', c.qx(b));
}

/* 탑 쌓기 (그때그때 역할): 받침 자리(c.bx)에 맨땅으로 가만히 선 사람이 받침, (c.tall이면) 받침 머리 위에 선 사람이 가운데,
   맨 위에 오른 사람이 c.top으로 뛰어 오른다. c.more(): 더 올라야 할 사람 수 (0이면 끝), c.up(o): o가 높은 곳에 있다, c.solo(stop): 혼자일 때 */
function towerJob(b, sim, c) {
  const B = sim.bots, n = sim.n;
  if (c.more() <= 0) return null;
  if (n === 1) return { k: 'solo', go: stop => c.solo(stop) };
  if (c.up(b)) return { k: 'ttop', go: stop => c.atTop ? goto(b, c.atTop, stop, 6) : still(b, stop, { k: 'wait' }) };   // 위에 올랐다: 할 일을 한다
  const tall = !!c.tall && n >= 3, av = B.filter(o => live(o) && !c.up(o));
  const head = (o, q) => o.me.gr && o.me.gRef === hid(q);
  const wait = k => idleJ(b, 'tw' + k, c.wx - rk(b, av) * 26);
  const base = av.find(o => o.me.gr && o.me.gRef >= 0 && o.feet() > 378 && Math.abs(o.cx() - c.bx) < 10 && Math.abs(o.me.vx) < 30);   // 받침은 땅(또는 d 디딤돌) 위에
  const near = (L, x) => L.slice().sort((p, q) => ((isH(p) ? 1 : 0) - (isH(q) ? 1 : 0)) || (Math.abs(p.cx() - x) - Math.abs(q.cx() - x)) || (q.i - p.i))[0];   // 가장 가까운 AI (사람은 맨 나중)
  if (!base) {
    const cand = near(av.filter(o => !(o.me.gr && o.me.gRef < 0)), c.bx);
    return cand === b ? { k: 'tbase', go: stop => stay(b, c.bx, stop, 4) } : wait('b');
  }
  if (base === b) return { k: 'tbase', go: stop => still(b, stop, { k: 'wait' }) };
  const rest = av.filter(o => o !== base).sort(pri);
  let mid = null;
  if (tall) {
    mid = rest.find(o => head(o, base)) || null;
    if (!mid) return near(rest, base.cx() - 30) === b ? { k: 'tmid', go: stop => hopOn(b, base, stop) } : wait('m');
    if (mid === b) return { k: 'tmid', go: stop => still(b, stop, { k: 'wait' }) };
  }
  const tp = mid || base, rest2 = rest.filter(o => o !== mid);
  const cl = rest2.find(o => head(o, tp)) || near(rest2.filter(o => !(o.me.gr && o.me.gRef < 0)), tp.cx() - 30) || rest2[0];
  if (cl === b) return { k: 'tclimb', go: stop => climbUp(b, tp, c, stop) };
  return wait('c');
}
function* climbUp(b, tp, c, stop) {
  if (!(b.me.gr && b.me.gRef === hid(tp))) { if (!(yield* hopOn(b, tp, stop))) return; }
  if (b.tell) b.tell({ k: 'wait' });
  for (let t = 0; t < 18; t++) { if (stop()) return; yield; }        // 받침이 멈춰 설 때까지 잠깐
  if (c.edge && !b.tell) for (let t = 0; t < 12 && b.cx() + 12 > c.edge - 3 && b.me.gr && b.me.gRef === hid(tp); t++) { b.inp.l = 1; b.inp.r = 0; yield; }   // 선반 바로 밑이면 머리를 찧으니 조금 물러서서
  b.stop();
  yield* b.jump(c.top, 4);
  for (let t = 0; t < 30 && !b.me.gr; t++) yield;
  if (!c.up(b) && b.me.gr && b.me.gRef < 0 && !b.tell) yield* offHead(b, -1);   // 사람은 머리 위에서 다시 뛰면 된다
}
/* 혼자 연습: s 디딤돌을 밟고 선반으로 */
const soloShelf = (b, c0, tall) => function* (stop) {
  yield* b.walkTo(X(c0 - (tall ? 3 : 2)), 4, 30, stop); if (tall) yield* b.jump(X(c0 - 2));
  yield* b.jump(X(c0 - 1)); yield* b.jump(X(c0 + 1)); yield* b.walkTo(X(c0 + 1), 6, 10, stop);
};
const shelfUp = (o, c0, sy) => o.me.gr && o.feet() <= sy + 3 && o.cx() > c0 * T - 4 && o.cx() < (c0 + 3) * T + 4;

/* 높은 선반 위 장치를 누르는 동안만 길이 열린다 + 건너간 사람이 저쪽 장치로 받아 준다 (불·빛의 마지막 방)
   c: { c0: 선반 왼쪽 칸, tall, sw(b): 선반 위 장치, far(b): 저쪽 장치 목록, open(b), x0·x1: 길, goal: 건넌 뒤 갈 곳 } */
function shelfRelayJob(b, sim, c) {
  const B = sim.bots, n = sim.n, sy = (c.tall ? 9 : 10) * T;
  const up = o => shelfUp(o, c.c0, sy), side = o => o.cx() < c.x0 ? -1 : o.cx() > c.x1 ? 1 : 0;
  const left = B.filter(o => !o.me.fin && (o.me.dead > 0 || side(o) <= 0));
  const farC = c.far(b).filter(s => need(s, n) > 0), farOn = farC.length > 0 && farC.every(okOf);
  if (side(b) > 0) {
    if (!left.length) return null;
    const m = fill(farC, B.filter(o => live(o) && side(o) > 0), n), s = m.get(b);
    if (s) return { k: 'f' + s.id, go: stop => standOn(b, s, spotOn(b, s, m), stop) };
    return idleJ(b, 'fw', c.goal + rk(b) * 16);
  }
  if (side(b) === 0) return gotoJ(b, 'cross', c.x1 + 40, 16);
  if (up(b)) {
    if (farOn || n === 1 || c.sw(b).lat) return gotoJ(b, 'down', c.x1 + 40, 16);       // 저쪽이 받아 주면 내려와 건넌다
    return { k: 'sh', go: stop => stay(b, ctr(c.sw(b)), stop, 12, c.sw(b)) };
  }
  if (c.open(b)) return gotoJ(b, 'cross', c.x1 + 40, 16);
  if (B.some(o => live(o) && up(o))) return idleJ(b, 'shw', X(c.c0 - 4) - rk(b) * 20);   // 선반에 오른 친구가 장치를 밟을 때까지
  return towerJob(b, sim, { bx: X(c.c0 - 1) - 4, top: X(c.c0 + 1), edge: c.c0 * T, tall: c.tall, up: up, more: () => B.some(o => live(o) && up(o)) ? 0 : 1, wx: X(c.c0 - 4), solo: soloShelf(b, c.c0, c.tall) })
    || idleJ(b, 'shw', X(c.c0 - 4));
}

const scripts = {};
const start = function* (b) { yield* b.until(() => b.T.TS.ph === 2, 10, '시작'); };
/* 밟으면 안 되는 판: 걸어가다 만나면 뛰어넘는다 */
const avoid = (b, L) => { b.avoid = L.filter(Boolean).map(o => ({ x0: o.x, x1: o.x + o.w, id: o.id })); };

/* ───────── 1. 영차! ───────── */
scripts.push = function (sim) {
  const B = sim.bots, n = sim.n;
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const hard = isHard(b), sy = (hard ? 9 : 10) * T;
    const b1 = () => b.obj('btn', 0), b2 = () => b.obj('btn', 1), bq = () => b.obj('btn', 2), bp = () => b.obj('btn', 3);
    const d1 = () => b.obj('door', 0), d3 = () => b.obj('door', 1), key = () => b.obj('key');
    const A = () => b.obj('box', 0), Tn = () => b.obj('box', 1), Q = () => b.obj('box', 2), P = () => b.obj('box', 3);
    // A. 선반 위 단추 + 상자 무게
    const upA = o => shelfUp(o, 8, sy), dX = 15 * T + 8;
    yield* jobs(b, () => {
      if (B.every(o => o.me.fin || (live(o) && o.cx() > A().x + A().w + 4))) return null;
      const set = b2().on, open = d1().open > 0.9;
      if (upA(b)) return set || b1().lat ? gotoJ(b, 'down', X(18)) : { k: 'hold', go: stop => stay(b, ctr(b1()), stop, 12, b1()) };
      if (b.cx() < dX) {
        if (open) return gotoJ(b, 'thru', X(18));
        if (B.some(o => live(o) && upA(o))) return idleJ(b, 'wsh', X(12) - rk(b) * 18);
        return towerJob(b, sim, { bx: X(7) - 4, top: X(9), tall: hard, up: upA, more: () => B.some(o => live(o) && upA(o)) ? 0 : 1, wx: X(4), solo: soloShelf(b, 8, hard) }) || idleJ(b, 'w', X(12));
      }
      if (!set) return pushJ(b, A, -1, () => b2().on, 'a');                     // 문 너머: 상자를 저쪽 단추로 밀어 올린다
      if (b.cx() < A().x + A().w + 8) return { k: 'aover', go: stop => overBox(b, A(), 1, stop) };
      return idleJ(b, 'aw', X(24) + rk(b) * 22);
    });
    // B. 굴 속 상자: 모두가 밀어 가시 구덩이에
    yield* jobs(b, () => {
      if (B.every(o => o.me.fin || (live(o) && o.cx() > X(42) + 10))) return null;
      if (b.cx() > X(42) + 10) return idleJ(b, 'bw', X(44) + rk(b) * 22);
      if (Tn().y < 12 * T && b.cx() < Tn().x) return { k: 'bpush', go: stop => b.hold(1, () => Tn().y >= 12 * T || stop(), 40, '굴 상자') };
      return gotoJ(b, 'bgo', X(44));
    });
    // C. 벽 양쪽 상자 (이쪽 상자를 먼저 밀어 두고, 친구 머리를 밟고 벽을 넘어가 저쪽 상자를 민다)
    const wl = 58 * T, overC = o => o.cx() > wl + 2 || (o.me.gr && o.feet() <= 10 * T + 3 && o.cx() > wl - 12);
    const soloWall = function* (stop) { yield* b.walkTo(X(55), 4, 30, stop); yield* b.jump(X(56)); yield* b.jump(X(57)); yield* b.jump(X(58) + 4); };
    yield* jobs(b, () => {
      if (B.every(o => o.me.fin || (live(o) && o.cx() > X(65)))) return null;
      if (!overC(b)) {
        if (d3().open > 0.9) return gotoJ(b, 'cthru', X(60), 8);
        if (!bq().on) return pushJ(b, Q, 1, () => bq().on, 'q');
        const got = () => B.filter(o => live(o) && overC(o)).length;                       // 받침 하나만 남기고 모두 벽을 넘는다 (저쪽 상자는 절반이 밀어야 움직인다)
        return towerJob(b, sim, { bx: wl - 14, top: wl + 18, up: overC, more: () => Math.max(1, n - 1) - got(), wx: X(52) + 10, solo: soloWall }) || idleJ(b, 'cw', X(56) - rk(b) * 14);
      }
      if (b.feet() < 11 * T && b.cx() < wl + 80) return gotoJ(b, 'cdrop', X(60) + 10, 4);
      if (!bp().on) return pushJ(b, P, -1, () => bp().on, 'p');
      if (b.cx() < P().x + P().w + 8) return { k: 'pover', go: stop => overBox(b, P(), 1, stop) };
      return idleJ(b, 'cw2', X(66) + rk(b) * 22);
    });
    // D. 선반 위 열쇠
    const upD = o => shelfUp(o, 76, sy);
    yield* jobs(b, () => {
      if (key().hd >= 0 || key().used) return null;
      return towerJob(b, sim, { bx: X(75) - 4, top: X(77), atTop: X(77) + 10, tall: hard, up: upD, more: () => (key().hd >= 0 || key().used) ? 0 : 1, wx: X(72), solo: soloShelf(b, 76, hard) }) || idleJ(b, 'dw', X(72));
    });
    while (!(yield* goExit(b))) yield* jobs(b, () => (key().hd >= 0 || key().used) ? null : towerJob(b, sim, { bx: X(75) - 4, top: X(77), atTop: X(77) + 10, tall: hard, up: upD, more: () => 1, wx: X(72), solo: soloShelf(b, 76, hard) }));
  }));
};

/* ───────── 2. 미끌미끌 ───────── */
/* 얼음 위에서 살살 x로 (빨리 달리면 미끄러져 지나친다) */
function* slide(b, x, stop, tol) {
  if (b.tell) { yield* b.walkTo(x, 10, 30, stop); return; }
  tol = tol || 8;
  for (let t = 0; t < 900; t++) {
    if (stop && stop()) break;
    const d = x - b.cx(), v = b.me.vx;
    if (Math.abs(d) <= tol && Math.abs(v) < 12) break;
    const want = Math.max(-1, Math.min(1, d / 110)) * 90;
    b.inp.r = v < want - 8 ? 1 : 0; b.inp.l = v > want + 8 ? 1 : 0;
    yield;
  }
  b.stop();
}
/* 쇠 상자를 얼음 위로 톡톡 밀어 받침판 위에 세운다 */
function* tapIron(b, box, btn, lag, stop) {
  yield* b.until(() => Math.abs(box().vx) < 2 || stop(), 25);
  if (stop()) return;
  for (let t = 0; t < (0.25 + lag) * 60; t++) { if (stop()) return; yield; }
  const o = box(), s = btn(), ov = s.ov || 6, lo = s.x + ov - o.w + 6, hi = s.x + s.w - ov - 6;
  if (s.on && Math.abs(o.vx) < 2) return;
  if (o.x >= lo && o.x <= hi) { yield* b.wait(0.5); return; }
  if (o.x < lo) {
    if (b.cx() > o.x - 6) { yield* overBox(b, o, -1, stop); return; }
    yield* b.hold(1, () => b.me.pu > 0 || stop(), 8, '쇠 상자에 닿기'); if (stop()) return;
    b.inp.r = 1; yield* b.wait(o.x < lo - 90 ? 0.42 : 0.14); b.stop();
  } else {
    if (b.cx() < o.x + o.w + 6) { yield* overBox(b, o, 1, stop); return; }
    yield* b.hold(-1, () => b.me.pu < 0 || stop(), 8, '쇠 상자에 닿기(오른쪽)'); if (stop()) return;
    b.inp.l = 1; yield* b.wait(o.x > hi + 90 ? 0.42 : 0.14); b.stop();
  }
}
/* 얼음 위 가시 구덩이를 달려가며 뛰어 넘는다 */
function* runGaps(b, gaps, endX) {
  if (b.tell) { yield* b.walkTo(endX + 20, 12, 60); return; }
  let t = 0, jt = 0;
  while (b.cx() < endX && b.me.dead <= 0 && t++ < 900) {
    b.inp.r = 1;
    for (const g of gaps) if (b.me.gr && b.cx() > g * T - 30 && b.cx() < g * T - 8) jt = 14;
    b.inp.j = jt-- > 0 ? 1 : 0;
    yield;
  }
  b.stop(); b.inp.j = 0;
  yield* brake(b);
}
scripts.ice = function (sim) {
  const B = sim.bots, n = sim.n, sh = share(sim, 'ice');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const hard = isHard(b), lag = (sim.delay || 0) * 0.003 + (sim.lag || 0);
    const wood = () => b.obj('box', 0), iron = () => b.obj('box', 1), slab = () => b.obj('box', 2);
    const ib = () => b.obj('btn', 0), bx = () => b.obj('btn', 1), by = () => b.obj('btn', 2), dx = () => b.obj('door', 1);
    const top = o => o.feet() < 300;
    // A. 모래밭 상자를 벼랑까지 밀고 딛고 오른다 → B. 쇠 상자를 받침판에 세우고(상자가 있는 동안만 문이 열린다) 건드리지 않게 넘어간다
    const climb = function* (stop) {
      if (b.tell) { yield* b.walkTo(X(21), 12, 30, stop); return; }
      const w = wood();
      if (b.me.gRef === w.id) yield* b.jump(X(21) + 6, 6);
      else { yield* b.hold(1, () => b.cx() > w.x - 16 || b.me.vx === 0 || stop(), 4); yield* b.jump(w.x + 34, 6); }
      yield* b.wait(0.1);
    };
    const crossIron = function* (stop) { if (b.cx() < iron().x + iron().w + 6) yield* overBox(b, iron(), 1, stop); yield* goto(b, X(46), stop, 12); };
    yield* jobs(b, () => {
      if (B.every(o => o.me.fin || (live(o) && o.cx() > X(45)))) return null;
      if (b.cx() > X(45)) return idleJ(b, 'aw', X(46) - rk(b) * 6);
      if (!top(b)) return wood().x < 575 ? pushJ(b, wood, 1, () => wood().x >= 575, 'w') : { k: 'aclimb', go: climb };
      const rest = ib().on && Math.abs(iron().vx) < 2, inB = B.filter(o => live(o) && top(o) && o.cx() < X(43));
      const qx = X(20) + rk(b, inB) * 8;
      if (rest) {                                                       // 한 사람씩 상자를 밟고 넘어간다
        const busy = B.some(o => o !== b && live(o) && top(o) && o.cx() > X(23) + 10 && o.cx() < X(44));
        if (busy && b.cx() < X(23) + 10) return idleJ(b, 'bq', qx);
        return { k: 'bx', go: crossIron };
      }
      const ci = iron().x + 32;
      if (hard && ci >= 892 && ci <= 994 && Math.abs(iron().vx) < 2) {   // 하드: 모래에 멈춘 쇠 상자는 다 같이 밀어야 한다
        if (B.some(o => live(o) && !top(o))) return b.cx() < iron().x - 8 ? idleJ(b, 'sq', iron().x - 14 - rk(b) * 6) : { k: 'sover', go: stop => overBox(b, iron(), -1, stop) };   // 아직 아래에 친구가 있다
        return pushJ(b, iron, 1, () => iron().x + 32 > 998 || ib().on, 's');
      }
      const placer = inB.slice().sort(pri)[0];
      if (placer === b) return { k: 'place', go: stop => tapIron(b, iron, ib, lag, stop) };
      if (b.cx() > X(23) && b.cx() < iron().x + iron().w + 40 && b.cx() > iron().x - 40) return gotoJ(b, 'bback', qx, 10);   // 상자 곁에서 비켜 선다
      return idleJ(b, 'bq', qx);
    });
    // C. 얼음 위 가시 구덩이 (한 사람씩)
    const gaps = []; for (let c = 46; c < 72; c++) if (b.T.W.ch(c, 10) === '^' && b.T.W.ch(c - 1, 10) !== '^') gaps.push(c);
    yield* jobs(b, () => {
      if (b.cx() > X(72)) return null;
      if (b.me.dead > 0) return { k: 'dead', go: stop => still(b, stop, { k: 'idle' }) };
      const running = B.some(o => o !== b && live(o) && o.cx() > X(47) && o.cx() < X(72));
      const q = B.filter(o => live(o) && o.cx() <= X(47)).sort(pri);
      if (running || (q[0] !== b && !isH(b) && !(isH(q[0]) && q.length > 1 && q[1] === b))) return idleJ(b, 'gw', X(46) - rk(b) * 6);
      return { k: 'grun', go: () => runGaps(b, gaps, X(72)) };
    });
    // D. 얼음 위 단추 ↔ 널빤지 상자 릴레이, 그다음 널빤지로 구덩이 메우기
    const dl = 80 * T + 8, dr = 82 * T, near = o => o.cx() < dl, far = o => o.cx() > dr;
    yield* jobs(b, () => {
      if (B.every(o => o.me.fin || (live(o) && o.cx() > X(100)))) return null;
      const sl = slab();
      if (sl.y > 260 && n > 1 && B.some(o => !o.me.fin && (o.me.dead > 0 || !far(o)))) { sh.dl = sh.dl || sim.t; if (sim.t - sh.dl > 4000) throw fatal('널빤지가 먼저 구덩이에 빠져 이쪽 친구가 못 건넌다 (처음부터)'); } else sh.dl = 0;
      if (sl.y > 260) return gotoJ(b, 'dgo', X(102), 10);               // 구덩이가 메워졌다
      const L = B.filter(o => !o.me.fin && (o.me.dead > 0 || !far(o)));
      if (far(b)) {
        const onSl = o => o.me.gr && o.me.gRef === sl.id;
        if (L.length && !by().on) return pushJ(b, slab, -1, () => by().on, 's');     // 이쪽에 친구가 남았다: 널빤지를 되밀어 저쪽 단추에 세운다
        if (L.length) {                                                 // 친구들이 건너올 때까지: 널빤지 오른쪽 사람은 위에 올라타 기다리고(밀려도 턱에 막힌다), 왼쪽 사람은 건드리지 않고 기다린다
          if (onSl(b)) return { k: 'dtop', go: stop => still(b, stop, { k: 'idle' }) };
          if (b.cx() > sl.x + sl.w - 4) return { k: 'dtop', go: stop => onTop(b, slab(), stop) };
          if (b.cx() > sl.x - 20 && b.feet() > 280) return gotoJ(b, 'dback', sl.x - 40, 6);
          return { k: 'dleft', go: stop => still(b, stop, { k: 'idle' }) };
        }
        // 모두 건너왔다: 널빤지 왼쪽의 한 명이 오른쪽으로 민다. 널빤지 위 사람은 가만히 타고 간다 (걸으면 앞으로 떨어진다)
        const lefts = B.filter(o => live(o) && far(o) && !onSl(o) && o.cx() < sl.x + 8 && o.feet() > 280).sort(pri);
        if (onSl(b)) {
          if (!lefts.length && B.filter(o => live(o) && onSl(o)).sort(pri)[0] === b) return gotoJ(b, 'doff', sl.x - 50, 6);   // 밀 사람이 없다: 내려가 민다
          return { k: 'dride', go: stop => still(b, stop, { k: 'idle' }) };
        }
        if (b.cx() > sl.x + sl.w) return { k: 'dtop2', go: stop => onTop(b, slab(), stop) };
        if (b.feet() < 280) return gotoJ(b, 'doff', sl.x - 50, 6);        // 턱 위에 올라섰다: 땅으로 내려간다
        if (lefts[0] === b) return pushJ(b, slab, 1, () => slab().y > 260, 'z');
        return { k: 'dbehind', go: stop => still(b, stop, { k: 'idle' }) };
      }
      if (!near(b)) return gotoJ(b, 'dthru', X(83), 6);
      const open = dx().open > 0.9, m = fill([bx()], B.filter(o => live(o) && near(o)), n), s = m.get(b);
      if (open) { if (s && onIt(b, s) && !by().on && n > 1 && !bx().lat) return { k: 'dh', go: stop => still(b, stop, { k: 'wait' }) }; return gotoJ(b, 'dthru', X(83), 6); }
      if (s) return { k: 'dh', go: stop => onIt(b, s) ? still(b, stop, { k: 'wait' }) : slide(b, spotOn(b, s, m), stop, 8) };
      return idleJ(b, 'dq', X(72) - rk(b) * 10);
    });
    yield* goExit(b);
  }));
};

/* ───────── 3. 하나 둘 셋! ───────── */
scripts.saw = function (sim) {
  const B = sim.bots, n = sim.n, sh = share(sim, 'saw');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const hard = isHard(b), D = 6 * T;
    const sawA = () => b.obj('saw', 0), sawB = () => b.obj('saw', 1), b1 = () => b.obj('btn', 0), bf = () => b.obj('btn', 1), d1 = () => b.obj('door', 0), key = () => b.obj('key');
    const ledge = o => o.me.gr && o.feet() <= 10 * T + 3 && o.cx() > 22 * T - 14 && o.cx() < 24 * T + 14;
    const dX = 27 * T + 8, past = o => o.cx() > dX + 56;
    const onSaw = (o, s) => o.me.gr && o.me.gRef === s.id;
    const cross = function* (stop) {                                    // 시소를 건너 오른쪽 둑으로
      if (b.tell) { yield* b.walkTo(X(25), 12, 30, stop); return; }
      let t = 0; while (!(b.cx() > 700 && b.me.gr && !b.me.saw && b.me.gRef >= 0 && b.feet() < 418) && b.me.dead <= 0 && t++ < 400) { if (stop()) break; b.inp.r = 1; yield; }
      b.stop();
    };
    const ride = function* (stop) {                                     // 시소 오른쪽 끝 조금 안쪽에 서 있다가, 들리면 턱으로 뛴다
      if (b.tell) { if (!onSaw(b, sawA())) { yield* b.walkTo(662, 20, 30, stop); return; } if (sawA().th < -0.3) { yield* b.jump(X(23)); return; } yield* still(b, stop, { k: 'wait' }); return; }
      if (!onSaw(b, sawA()) || Math.abs(b.cx() - 662) > 6) { yield* b.walkTo(662, 3, 20, stop); return; }
      let up = 0;
      for (let t = 0; t < 60 * 3; t++) { if (stop()) return; up = sawA().th < -0.3 && onSaw(b, sawA()) ? up + 1 : 0; if (up > 30) break; yield; }
      if (up > 30) { yield* b.jump(X(23), 6); for (let t = 0; t < 30 && !b.me.gr; t++) yield; }
    };
    const press = function* (stop) {                                    // 시소 왼쪽 끝에 올라탄다 (받침점에서 멀수록 힘이 세다: 올라갈 사람보다 바깥에)
      const end = () => 560 - 126 * Math.cos(sawA().th);
      if (onSaw(b, sawA()) && b.cx() < 480) { if (b.cx() > end() + 4 && !b.tell) { yield* b.walkTo(end(), 2, 6, stop); return; } yield* still(b, stop, { k: 'wait' }); return; }
      if (b.tell) { yield* b.walkTo(436, 14, 30, stop); return; }
      yield* b.walkTo(402, 3, 20, stop); if (stop()) return;
      // 올라갈 친구가 아직 시소 왼쪽 절반을 지나는 중이면 판이 기울며 흔들린다: 지나간 뒤 판이 멈추면 뛰어오른다 (흔들리는 끝을 놓치면 구덩이)
      for (let t = 0; t < 240 && (B.some(o => o !== b && live(o) && o.cx() > 370 && o.cx() < 600 && o.feet() > 380) || Math.abs(sawA().om || 0) > 0.05); t++) { if (stop()) return; yield; }
      yield* b.jump(437, 3);
    };
    // A. 시소로 턱 위 → 턱 위 단추(누르는 동안만 문) → 건너간 친구가 문 너머 단추로 받아 준다
    yield* jobs(b, () => {
      if (B.every(o => o.me.fin || (live(o) && past(o)))) return null;
      const open = d1().open > 0.9;
      if (past(b)) {
        if (!B.some(o => !o.me.fin && (o.me.dead > 0 || !past(o)))) return null;
        const m = fill([bf()], B.filter(o => live(o) && past(o)), n), s = m.get(b);
        return s ? { k: 'af', go: stop => stay(b, ctr(s), stop, 14, s) } : idleJ(b, 'aw', X(32) - rk(b) * 6);
      }
      if (ledge(b)) return bf().on || b1().lat ? gotoJ(b, 'adown', dX + 80, 14) : { k: 'ahold', go: stop => stay(b, ctr(b1()) + (rk(b, B.filter(ledge)) ? 14 : -10), stop, 12, b1()) };
      if (b.cx() > 21 * T && b.cx() < dX) return open ? gotoJ(b, 'athru', dX + 80, 14) : gotoJ(b, 'aback', X(8), 14);   // 오른쪽 둑: 문이 닫혔으면 시소로 돌아간다
      if (b.cx() >= dX) return gotoJ(b, 'athru', dX + 80, 14);
      if (open) return { k: 'across', go: cross };
      // 누르던 사람: 다 쏘아 올렸으면 시소 왼쪽 끝(구덩이 위로 내려가 있다)에서 그대로 기다렸다가 문이 열리면 시소를 건너간다
      // (왼쪽으로 걸어 나가면 구덩이에 빠진다 — 하드는 다 같이 깃발부터)
      if (onSaw(b, sawA()) && b.cx() < 520 && B.filter(o => live(o) && ledge(o)).length >= need(b1(), n)) return { k: 'aon', go: stop => still(b, stop, { k: 'wait' }) };
      if (n === 1) return { k: 'asolo', go: function* (stop) { yield* b.walkTo(640, 6, 20, stop); yield* b.jump(X(21), 5); yield* b.jump(X(23), 6); yield* b.walkTo(ctr(b1()), 6, 10, stop); } };
      const K = need(b1(), n);
      if (B.filter(o => live(o) && ledge(o)).length >= K) return idleJ(b, 'aw2', X(6) - rk(b) * 20);
      const av = B.filter(o => live(o) && !ledge(o) && o.cx() <= 21 * T);
      const riderNow = av.find(o => onSaw(o, sawA()) && o.cx() > 600), pressNow = av.find(o => onSaw(o, sawA()) && o.cx() < 470 && Math.abs(o.me.vx) < 40);   // 시소를 건너가는 중인 사람은 누르는 사람으로 치지 않는다
      const order = av.slice().sort(pri), rider = riderNow || order.find(o => o !== pressNow), presser = pressNow || order.find(o => o !== rider);
      if (b === rider) return { k: 'aride', go: ride };
      if (b === presser) return { k: 'apress', go: press };
      return idleJ(b, 'aw3', X(5) - rk(b) * 22);
    });
    // B. 탑에서 동시에 뛰어내려 열쇠 선반으로 쏘아 올린다 (하드: 문 너머 단추를 한 명이 계속 밟아 유리문을 열어 둔다)
    const sB = 1160 + D, endB = sB + 120, rideX = sB + 97, topY = 7 * T, onTower = o => o.me.gr && o.feet() <= topY + 3 && o.cx() > 35 * T && o.cx() < 38 * T + 12;
    const glass = hard && n >= 3, nd = Math.min(3, Math.max(1, n - 1 - (hard ? 1 : 0)));
    const keyed = () => key().hd >= 0 || key().used;
    yield* jobs(b, () => {
      if (keyed()) return null;
      if (n === 1) return { k: 'bsolo', go: function* (stop) { yield* b.walkTo(X(49 + 6) + 14, 4, 40, stop); yield* b.jump(X(54)); yield* b.jump(X(53)); yield* b.jump(X(52)); yield* b.jump(X(50), 6); yield* b.walkTo(X(48) + 26, 5, 10, stop); } };
      const av = B.filter(o => live(o));
      let holder = null;
      if (glass) { const m = fill([bf()], av.filter(o => o.cx() < 33 * T - 8 && o.feet() > 380), n); for (const [o] of m) holder = o; if (holder === b) return { k: 'bh', go: stop => stay(b, ctr(bf()), stop, 14, bf()) }; }
      const pool = av.filter(o => o !== holder);
      const rightSide = o => o.cx() > 38 * T + 4 && o.feet() > 300;                     // 탑 오른쪽 아래 (여기서는 다시 탑에 못 오른다)
      const riderNow = pool.find(o => o.me.gr && o.cx() > sB + 50 && o.cx() < endB + 20 && o.feet() > 380 && (!isH(o) || !pool.some(q => !isH(q) && rightSide(q))));
      const order = pool.slice().sort(pri), rs = order.filter(rightSide);
      const rider = riderNow || rs[0] || order[0];                                        // 이미 탑 아래로 내려간 사람이 있으면 그 사람이 날아간다 (사람이 앞서 갔어도)
      const drop = order.filter(o => o !== rider && !rightSide(o)).slice(0, nd);
      const spotOK = (o, k) => onTower(o) && Math.abs(o.cx() - (38 * T - 14 - k * 26)) < 26;
      if (b === rider) return { k: 'brider', go: function* (stop) {
        if (!rightSide(b)) {                                                              // 뛰어내릴 친구들이 다 모이면 탑에서 내려가 시소 오른쪽 끝으로
          if (!onTower(b)) { yield* climbTower(b, X(37), stop); return; }
          if (!drop.every(spotOK)) { yield* idle(b, X(37), stop); return; }
        }
        if (!b.tell && onSaw(b, sawB()) && b.cx() < sB && !(b.sawT > 0)) { b.sawT = 1; yield* still(b, stop); yield* b.wait(0.5); return; }   // 시소 위에 내려서면 잠깐 멈춘다 (걸어가며 내 무게로 시소가 튀지 않게)
        if (!onSaw(b, sawB())) b.sawT = 0;
        if (Math.abs(b.cx() - (rideX)) > (b.tell ? 22 : 8)) { yield* b.walkTo(rideX, b.tell ? 20 : 3, 30, stop); return; }
        if (!b.tell && !onSaw(b, sawB()) && b.me.gr) { yield* b.jump(rideX, 3); return; }   // 시소 판 밑(땅)에 서 있다: 판 위로
        if (b.tell) b.tell({ k: 'wait' });
        for (let t = 0; t < 60 * 4; t++) { if (b.me.vy < -400) break; if (stop()) return; yield; }
        if (b.me.vy < -400) { if (b.tell) b.tell({ k: 'go', x: X(48) + 16 }); else yield* airTo(b, X(48) + 16); for (let t = 0; t < 120 && !b.me.gr; t++) yield; }
      } };
      if (pool.filter(o => o !== rider && !rightSide(o)).length < nd) { sh.lost = sh.lost || sim.t; if (sim.t - sh.lost > 4000) throw fatal('탑에서 떨어져 시소를 다시 못 쏜다 (처음부터)'); } else sh.lost = 0;
      const q = drop.indexOf(b);
      if (q < 0) return onTower(b) ? idleJ(b, 'bw', X(36) - rk(b) * 8) : { k: 'bup', go: stop => climbTower(b, X(36), stop) };
      // 뛰어내릴 사람: 탑 꼭대기 끝에 줄 서서, 모두 준비되면 하나 둘 셋!
      const spot = 38 * T - 14 - q * 26;
      return { k: 'bdrop' + q, go: function* (stop) {
        if (!onTower(b)) { yield* climbTower(b, spot, stop); return; }
        if (Math.abs(b.cx() - spot) > (b.tell ? 22 : 4)) { yield* b.walkTo(spot, b.tell ? 20 : 2, 20, stop); return; }
        sh['up' + q] = sim.t;
        const ready = () => drop.every(spotOK) && rider.me.gr && Math.abs(rider.cx() - (rideX)) < 26 && rider.me.gRef === sawB().id;
        if (b.tell) { if (!ready()) { yield* still(b, stop, { k: 'wait' }); return; } yield* b.jump(sB - 58 - q * 26, 3, stop); yield* b.wait(1); return; }   // 사람: 다 모이면 '점프!' — 내가 뛰면 AI가 따라 뛴다
        const hum = drop.find(isH), go = !hum && sh.goT > sim.t - 1500;          // 누가 "하나 둘 셋" 했으면 내 화면이 조금 늦어도 따른다
        if (!go && !ready()) { yield* still(b, stop, { k: 'wait' }); return; }
        if (hum) { for (let t = 0; t < 600 && hum.me.gr; t++) { if (!ready()) return; yield; } if (hum.me.gr) return; }   // 사람이 뛰는 순간 같이 뛴다
        else { if (!go) sh.goT = sim.t + 700; while (sim.t < sh.goT) yield; }
        yield* b.jump(sB - 58 - q * 26, 3);
        yield* b.wait(1.2);
      } };
    });
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};
/* 공중에서 몸을 틀어 x 위에 내려앉는다 (지나치면 되돌린다) */
function* airTo(b, x) {
  for (let t = 0; t < 240 && !b.me.gr; t++) {
    const d = x - b.cx(), v = b.me.vx, want = Math.max(-170, Math.min(170, d * 4));
    b.inp.r = v < want - 20 ? 1 : 0; b.inp.l = v > want + 20 ? 1 : 0;
    yield;
  }
  b.stop();
}
/* 탑(시소 탑)을 계단처럼 올라 x로 */
function* climbTower(b, x, stop) {
  if (b.tell) { yield* b.walkTo(x, 16, 40, stop); return; }
  for (let k = 0; k < 14 && b.feet() > 230; k++) { if (stop && stop()) return; const f = b.feet(); yield* b.jump(f > 400 ? X(33) : f > 340 ? X(34) : X(35) + 10, 4); yield* b.wait(0.05); }
  yield* b.walkTo(x, 3, 20, stop);
}

/* ───────── 4. 딱 맞게 ───────── */
scripts.spring = function (sim) {
  const B = sim.bots, n = sim.n, sh = share(sim, 'spring');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const hard = isHard(b);
    const pad = k => b.obj('pad', k), door = k => b.obj('door', k), key = () => b.obj('key');
    // A. 문 앞뒤 저울 릴레이 (딱 맞는 인원). 건널 사람은 저울과 문 사이에서 기다린다 (저울을 다시 밟으면 무게가 틀어진다)
    yield* jobs(b, () => relayJob(b, sim, { near: () => [pad(0)], far: () => [pad(1)], open: () => door(0).open > 0.9, x0: door(0).x - 4, x1: door(0).x + door(0).w + 4,
      qx: b => X(12) + rk(b) * 6, wx: b => X(24) + rk(b) * 8 }));
    // B. 발사대: 먼저 왼쪽 높은 선반 단추로 한 명, 그다음 열쇠로 한 명 (하드: 넷 이상이면 바닥 저울에도 한 명)
    const lp = () => pad(2), gb = () => b.T.W.objs.find(o => o.type === 'btn' && o.y === 6 * T), pk = () => (hard && n >= 4) ? pad(3) : null, gl = () => door(1);
    const shelfL = o => o.me.gr && o.feet() <= 6 * T + 3 && o.cx() > 22 * T - 6 && o.cx() < 26 * T + 6;
    const keyed = () => key().hd >= 0 || key().used;
    yield* jobs(b, () => {
      if (keyed()) return null;
      if (n === 1) return { k: 'solo', go: function* (stop) { yield* b.walkTo(X(41) + 14, 6, 40, stop); yield* b.jump(X(40), 4); yield* b.jump(X(39), 4); yield* b.jump(X(38), 4); yield* b.jump(X(36), 6); yield* b.walkTo(X(35) + 16, 5, 10, stop); } };
      const av = B.filter(live), latched = gb().lat;
      // 왼쪽 선반에 오른 사람은 단추를 밟고 있는다 (둘이라 고정되었으면 내려온다)
      if (shelfL(b)) return latched ? gotoJ(b, 'sdown', X(27), 10) : { k: 'shold', go: stop => stay(b, ctr(gb()), stop, 14, gb()) };
      let ph = null;
      if (pk()) { const m = fill([pk()], av.filter(o => !shelfL(o)), n); for (const [o] of m) ph = o; if (ph === b) return { k: 'pk', go: stop => standOn(b, pk(), ctr(pk()), stop) }; }
      const shelfer = av.find(shelfL);
      const second = gl().open > 0.9 || latched;                     // 유리문이 열려 있으면 열쇠로 쏜다
      if (!second && shelfer) return idleJ(b, 'gw', X(27) + rk(b) * 8);   // 선반 친구가 단추를 밟을 때까지
      const pool = av.filter(o => o !== ph && !shelfL(o)), order = pool.slice().sort(pri), rider = order[0];
      const spot = o => { const r = order.indexOf(o) - 1, m = Math.max(1, order.length - 2); return o === rider ? (second ? 1040 : 910) : Math.round((second ? 900 : 945) + 95 * r / m); };   // 판 너비를 다 써서 고르게 (붙어 서면 서로 머리 위로 올라탄다)
      if (!onIt(b, lp())) return { k: 'lon', go: stop => standOn(b, lp(), spot(b), stop) };
      const allOn = () => pool.every(o => onIt(o, lp()) && (o.me.gRef === lp().id || isH(o))) && lp().load === pool.length && lp().comp > Math.min(lp().maxc, lp().load * lp().maxc / n) - 2;
      // 발사대 위에서 친구 머리에 올라섰다: 밑의 친구가 못 뛰므로 판 위로 내려선다
      if (b.me.gr && b.me.gRef < 0 && !b.tell) return { k: 'loff', go: stop => offHead(b, spot(b) >= b.cx() ? 1 : -1, stop) };
      if (b === rider) return { k: 'lride' + second, go: function* (stop) {
        if (Math.abs(b.cx() - spot(b)) > 6 && !b.tell) { yield* b.walkTo(spot(b), 4, 10, stop); return; }
        if (b.tell) b.tell({ k: 'wait' });
        for (let t = 0; t < 60 * 5; t++) { if (b.me.vy < -400) break; if (stop()) return; yield; }
        if (b.me.vy < -400 && !b.tell) { yield* airTo(b, second ? X(35) : X(23) + 16); for (let t = 0; t < 120 && !b.me.gr; t++) yield; }
      } };
      return { k: 'ljump' + second, go: function* (stop) {
        if (Math.abs(b.cx() - spot(b)) > 8 && !b.tell) { yield* b.walkTo(spot(b), 4, 10, stop); return; }
        if (b.tell) { yield* b.jump(b.cx()); yield* b.wait(1); return; }   // 사람: 내가 뛰면 AI가 따라 뛴다
        const kk0 = second ? 'go2' : 'go1', hum0 = pool.find(o => isH(o) && o !== rider), go = !hum0 && sh[kk0] > sim.t - 1500;
        if (!go && !allOn()) { yield* still(b, stop, { k: 'wait' }); return; }
        const hum = hum0;
        if (hum) { for (let t = 0; t < 600 && hum.me.gr && onIt(hum, lp()); t++) { if (!allOn()) return; yield; } if (!(hum.me.vy < -100)) return; }   // 사람이 뛰는 순간 같이 뛴다
        else { if (!go) sh[kk0] = sim.t + 800; while (sim.t < sh[kk0]) yield; }
        b.inp.j = 1; yield* b.wait(0.25); b.inp.j = 0;
        for (let t = 0; t < 90 && !b.me.gr; t++) yield;
        yield* b.wait(0.6);
      } };
    });
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};

/* ───────── 5. 둥둥 ───────── */
scripts.raft = function (sim) {
  const B = sim.bots, n = sim.n, sh = share(sim, 'raft');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const hard = isHard(b);
    const raft = () => b.obj('raft'), cube = () => b.obj('box', 0), key = () => b.obj('key'), g1 = () => hard ? b.obj('btn', 0) : null, g2 = () => hard ? b.obj('btn', 1) : null, gate = () => hard ? b.obj('door', 0) : null;
    const crossed = o => o.cx() > X(28), aboard = o => footRef(o) === raft().id;
    const atDock = () => raft().st === 0 && Math.abs(raft().x - raft().x1) < 2;
    const cubeOn = () => cube().sup === raft().id;
    const keyFree = () => key().hd < 0 && !key().used;
    yield* jobs(b, () => {
      const near = B.filter(o => !o.me.fin && (o.me.dead > 0 || !crossed(o)));
      if (!near.length) {
        if (!keyFree()) return null;
        // 열쇠가 이쪽 나루에 남았다 (든 사람이 물에 빠졌다): 한 명이 일부러 물에 뛰어들어 이쪽 나루로 돌아가 열쇠를 가져온다
        return B.filter(o => live(o)).sort(pri)[0] === b ? gotoJ(b, 'kback', X(24), 6) : idleJ(b, 'fw', X(34) + rk(b) * 14);
      }
      if (keyFree() && !crossed(b) && !aboard(b) && live(b) && B.filter(o => live(o) && !crossed(o) && !aboard(o)).sort(pri)[0] === b)
        return { k: 'key', go: function* (stop) { yield* b.walkTo(X(6) - 4, 5, 20, stop); if (stop()) return; yield* b.jump(X(7), 4); } };   // 열쇠는 건너기 전에 줍는다
      if (crossed(b)) {
        if (hard && near.length) { const m = fill([g2()], B.filter(o => live(o) && crossed(o)), n); if (m.get(b)) return { k: 'g2', go: stop => stay(b, ctr(g2()), stop, 14, g2()) }; }
        return idleJ(b, 'fw', X(34) + rk(b) * 14);
      }
      if (aboard(b)) {
        if (raft().st === 2) return { k: 'off', go: stop => leaveRaft(b, raft, stop) };   // 건너편에 닿았다: 내린다
        return { k: 'ride', go: stop => still(b, stop, { k: 'wait' }) };
      }
      if (b.me.dead > 0) return { k: 'dead', go: stop => still(b, stop, { k: 'idle' }) };
      if (b.me.gr && b.me.gRef === cube().id && !cubeOn()) return gotoJ(b, 'coff', X(8), 10);   // 쇠 추 위에 올라섰다: 둑으로 내려온다 (위에 사람이 있으면 쇠 추를 못 민다)
      if (b.cx() > 10 * T) return b.cx() > 18 * T ? gotoJ(b, 'tfwd', X(30), 10) : { k: 'tair', go: stop => still(b, stop, { k: 'idle' }) };   // 물 위(뛰는 중·뗏목에서 내리는 중): 건너편으로 마저 간다
      // 수문 (하드): 건너편 단추가 눌릴 때까지 이쪽 단추를 지킨다
      const eligible = B.filter(o => live(o) && !crossed(o) && !aboard(o));
      let gh = null;
      if (hard && !(g2().on) && !g1().lat) { const m = fill([g1()], eligible, n); for (const [o] of m) gh = o; if (gh === b) return { k: 'g1', go: stop => stay(b, ctr(g1()), stop, 14, g1()) }; }
      const R = raft();
      if (!atDock() || R.st !== 0) return idleJ(b, 'nw', X(3) + rk(b) * 18);
      // 이번에 탈 사람: 이미 탄 사람 + 모자라면 차례대로 (남은 사람이 셋 이상이면 사람 셋, 아니면 한 명 + 쇠 추)
      const ppl = eligible.filter(o => o !== gh), on = B.filter(o => live(o) && aboard(o));
      const left = ppl.length + on.length, useCube = n > 1 && (cubeOn() || left < 3), k = useCube || n === 1 ? 1 : 3;   // 혼자면 한 명이 무게 3
      const order = on.concat(ppl.slice().sort(pri)), grp = order.slice(0, Math.max(k, on.length)).sort(pri);   // 줄 서는 자리는 차례(번호)로 정해 바뀌지 않게
      if (grp.indexOf(b) < 0) return idleJ(b, 'nw', X(3) + rk(b) * 18);
      if (useCube && !cubeOn() && !(cube().rs > 0)) {                    // 쇠 추를 둑 끝까지 밀어 뗏목에 떨어뜨린다 (빈 뗏목일 때)
        if ((R.load | 0) > 0) return idleJ(b, 'cw', X(5));
        if (b.cx() > cube().x - 4) return { k: 'cover', go: stop => overBox(b, cube(), -1, stop) };
        return { k: 'cpush', go: stop => b.hold(1, () => cubeOn() || b.cx() > 316 || stop(), 20, '쇠 추를 뗏목으로') };
      }
      if (cube().rs > 0) return idleJ(b, 'cw', X(5));
      const sp = grp.slice().sort((p, q) => ((isH(q) ? 1 : 0) - (isH(p) ? 1 : 0)) || pri(p, q)), hum = sp.find(isH);   // 사람은 둑 끝 자리(가장 뛰기 쉬운 곳)
      const kk = sp.indexOf(b), spot = [306, 276, 244][kk] || 306;
      const gateOk = () => !hard || g1().on || g2().on || gate().open > 0.9;
      const ready = () => sp.every((o, j) => aboard(o) || (Math.abs(o.cx() - ([306, 276, 244][j] || 306)) < (isH(o) ? 24 : 10) && o.me.gr && live(o))) && gateOk();
      return { k: 'board' + kk, go: function* (stop) {
        if (Math.abs(b.cx() - spot) > (b.tell ? 22 : 5)) { if (b.cx() < X(7) - 16 && !b.tell) { yield* b.walkTo(X(6) - 4, 5, 20, stop); yield* b.jump(X(7), 4); } yield* b.walkTo(spot, b.tell ? 20 : 3, 10, stop); return; }
        if (b.tell) { yield* b.jump(R.x + 48); return; }
        // 사람이 같이 탈 차례면 사람이 먼저 올라타는 걸 보고 곧바로 따라 탄다 (AI가 먼저 탔는데 사람이 머뭇거리면 모자란 인원으로 떠나 벽에 부딪힌다)
        if (hum && !(grp.some(aboard) && gateOk())) { yield* still(b, stop, { k: 'wait' }); return; }
        const now = grp.some(aboard) || sh.go > sim.t - 2500;             // 누가 먼저 탔으면 곧바로 따라 탄다
        if (!now && !ready()) { yield* still(b, stop, { k: 'wait' }); return; }
        if (!now) sh.go = sim.t + 500;
        while (sim.t < sh.go && !grp.some(aboard)) yield;
        let land = R.x1 + [64, 34, 8][kk];
        if (cubeOn()) { const cb = cube(), rr = R.x + R.w - (cb.x + cb.w), ll = cb.x - R.x; land = rr >= 34 ? cb.x + cb.w + rr / 2 : R.x + ll / 2; }   // 쇠 추를 피해 빈 쪽에
        yield* b.jump(land, 3);
        if (aboard(b) && !cubeOn()) { const tx = () => raft().x + [84, 48, 12][kk]; for (let t = 0; t < 45 && aboard(b) && Math.abs(b.cx() - tx()) > 3; t++) { b.inp.r = b.cx() < tx() ? 1 : 0; b.inp.l = b.cx() > tx() ? 1 : 0; yield; } b.stop(); }   // 고르게 벌려 선다
        yield* b.wait(0.3);
      } };
    });
    yield* b.walkTo(X(31) + b.i * 22, 8, 20);
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};
function* leaveRaft(b, raft, stop) {
  if (b.tell) { yield* b.walkTo(X(30), 14, 30, stop); return; }
  yield* b.wait(0.1 + (raft().x + raft().w - b.cx()) / 300);         // 오른쪽에 선 사람부터 차례로
  for (let t = 0, jt = 0; t < 600 && !(b.cx() > X(28) + 6 && b.me.gr && b.me.gRef !== raft().id) && b.me.dead <= 0; t++) {
    b.inp.r = 1;
    if (b.me.gr && b.me.gRef === raft().id && (b.cx() > raft().x + 78 || b.me.pu)) jt = 18;
    b.inp.j = jt-- > 0 ? 1 : 0;
    yield;
  }
  b.stop(); b.inp.j = 0;
}

/* ───────── 6. 찌릿찌릿 ───────── */
scripts.circuit = function (sim) {
  const B = sim.bots, n = sim.n;
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const hard = isHard(b), door = k => b.obj('door', k);
    avoid(b, tag(b, 'short').concat(tag(b, 'cut')));
    const R = (k, o) => Object.assign({ open: () => door(k).open > 0.9, x0: door(k).x - 4, x1: door(k).x + door(k).w + 4 }, o);
    // A. 병렬 문
    yield* jobs(b, () => relayJob(b, sim, R(0, { near: b => tag(b, 'pA'), far: b => tag(b, 'pB'), qx: b => X(10) + rk(b) * 5, wx: b => X(18) + rk(b) * 12 })));
    // B. 직렬 + 우회 스위치 (하드: 합선 스위치는 밟지 않는다)
    yield* jobs(b, () => relayJob(b, sim, R(1, { near: b => need1(b, 'ser'), far: b => tag(b, 'byp'), qx: b => X(19) - rk(b) * 5, wx: b => X(43) + rk(b) * 12 })));
    // C. 병렬 다리 (하드: 다리 앞 끊는 스위치는 뛰어넘는다)
    const br = door(2), cut = tag(b, 'cut')[0];
    const cross = function* (stop) {
      if (b.tell) { yield* b.walkTo(br.x + br.w + 40, 16, 30, stop); return; }
      if (cut && b.cx() < cut.x + cut.w + 4) { yield* b.walkTo(cut.x - 18, 4, 20, stop); if (stop()) return; yield* b.jump(cut.x + 70, 6); }
      yield* goto(b, br.x + br.w + 40, stop, 16);
    };
    yield* jobs(b, () => relayJob(b, sim, { near: b => tag(b, 'bA'), far: b => tag(b, 'bB'), open: () => door(2).open < 0.1, x0: br.x - 4, x1: br.x + br.w + 4, cross: (b, stop) => cross(stop),
      qx: b => X(44) - rk(b) * 6, wx: b => X(61) + rk(b) * 10 }));
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};

/* ───────── 7. 불을 꺼라 ───────── */
scripts.fire = function (sim) {
  const B = sim.bots, n = sim.n;
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const hard = isHard(b), fire = k => b.obj('fire', k), fuel = () => b.obj('box', 0);
    avoid(b, tag(b, 'bel'));
    // A. 공기 구멍 막기 + 저쪽 공기 밸브 (하드: 풀무는 밟지 않는다)
    const f0 = fire(0);
    yield* jobs(b, () => relayJob(b, sim, { near: b => need1(b, 'vent'), far: b => tag(b, 'damper'), open: () => fire(0).out > 0.99, x0: f0.x - 8, x1: f0.x + f0.w + 8,
      qx: b => X(16) - rk(b) * 3, wx: b => X(25) + rk(b) * 12 }));
    // B. 장작 상자 밀어 내기
    yield* jobs(b, () => {
      if (B.every(o => o.me.fin || (live(o) && o.cx() > fuel().x + fuel().w + 8))) return null;
      if (b.cx() > fuel().x + fuel().w + 8) return idleJ(b, 'bw', X(38) + rk(b) * 10);
      if (fire(1).out < 0.99) return { k: 'fpush', go: stop => b.hold(1, () => fire(1).out > 0.99 || stop(), 40, '장작을 밀어 냄') };
      return { k: 'fover', go: stop => overBox(b, fuel(), 1, stop) };
    });
    // C. 선반 위 물 뿌리개 + 저쪽 수도꼭지
    const f2 = fire(2);
    yield* jobs(b, () => shelfRelayJob(b, sim, { c0: 44, tall: hard, sw: b => tag(b, 'sp')[0], far: b => tag(b, 'sp2'), open: () => fire(2).out > 0.99, x0: f2.x - 8, x1: f2.x + f2.w + 8, goal: X(56) }));
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};

/* ───────── 8. 두둥실 ───────── */
/* 열기구 (그때그때): 아래 버너를 밟는 사람, 탈 사람(두 명까지)을 정해 여러 번 나눠 올라가고, 마지막에는 위에 오른 사람이 위 버너로 끌어올린다 */
function balloonJob(b, sim, c) {
  const B = sim.bots, n = sim.n, L = c.lift(b), h1 = c.h1(b), h2 = c.h2(b), cap = L.cap || 99;
  const onL = o => footRef(o) === L.id, up = o => o.cx() > c.landX - 24 && o.me.gr && !onL(o) && o.feet() < c.topY + 8;
  const past = o => o.cx() > c.landX && o.feet() > c.topY + 40;     // 높은 땅을 지나 아래로 내려가 버렸다 (다시 못 올라와 위 버너를 못 밟는다)
  const low = B.filter(o => !o.me.fin && !up(o) && !past(o));
  if (!low.length) return null;
  if (past(b)) return null;
  if (n === 1) return { k: 'solo', go: function* (stop) { if (!onL(b)) { yield* boardLift(b, L, c, stop); return; } if (L.t > 0.995) { yield* b.hold(1, () => up(b) || stop(), 8); return; } yield* still(b, stop, { k: 'wait' }); } };
  const k1 = need(h1, n), k2 = need(h2, n), ups = B.filter(o => live(o) && up(o));
  const final = low.length <= cap && ups.length >= k2;               // 남은 사람이 다 탈 수 있고, 위에서 끌어올려 줄 사람이 있다
  const wx = L.x1 - 20;                                              // 열기구 바로 옆 (버너를 밟지 않는 자리)
  if (up(b)) {
    if (final && low.every(o => live(o) && onL(o))) { const m = fill([h2], ups, n), s = m.get(b); if (s) return { k: 'h2', go: stop => stay(b, spotOn(b, s, m), stop, 10, s) }; }
    if (final) { const m = fill([h2], ups, n); if (m.get(b)) return idleJ(b, 'h2w', h2.x - 34); }   // 버너 바로 옆 (밟지 않고)
    return idleJ(b, 'uw', Math.max(c.goal, h2.x + h2.w + 24) + rk(b) * 14);          // 위 버너를 밟지 않는 자리에서
  }
  if (b.me.dead > 0) return { k: 'dead', go: stop => still(b, stop, { k: 'idle' }) };
  // 버너 지기(k1명)와 이번에 탈 사람(cap명). 마지막에는 남은 사람이 다 탄다
  const lowL = low.filter(live), riding = lowL.filter(onL);
  stuckFor(sim, c.sh, 'lost', !final && low.length <= k1, 5000, '위에서 버너를 밟아 줄 사람이 없다 (처음부터)');
  const holders = final ? [] : [...fill([h1], lowL.filter(o => !onL(o)), n).keys()];
  const rest = lowL.filter(o => !onL(o) && holders.indexOf(o) < 0).sort(pri), riders = final ? lowL : riding.concat(rest).slice(0, cap);
  if (onL(b)) {
    if (L.t > 0.995) return { k: 'off', go: stop => b.hold(1, () => up(b) || stop(), 8, '내리기') };
    if (riders.indexOf(b) < 0 && L.t < 0.02) return gotoJ(b, 'loff', L.x1 - 24, 6);   // 너무 많이 탔다: 내린다
    return { k: 'ride', go: stop => still(b, stop, { k: 'wait' }) };
  }
  if (holders.indexOf(b) >= 0) {
    const go = riders.length > 0 && riders.every(onL);
    if (go && (L.t < 0.995 || riders.some(o => !up(o) && onL(o)))) return { k: 'h1', go: stop => stay(b, spotOn(b, h1, new Map(holders.map(o => [o, h1]))), stop, 10, h1) };
    return idleJ(b, 'h1w', h1.x - 24 - rk(b, holders) * 10);
  }
  if (riders.indexOf(b) >= 0) {
    if (L.t > 0.02) return idleJ(b, 'rw', wx);
    return { k: 'board', go: stop => boardLift(b, L, c, stop) };
  }
  return idleJ(b, 'lw', h1.x - 40 - rk(b) * 14);
}
function* boardLift(b, L, c, stop) {
  if (b.tell) { yield* b.jump(c.boardX); return; }
  if (L.t > 0.02) { yield* still(b, stop); return; }
  yield* b.walkTo(L.x - 18, 6, 30, stop); if (stop()) return;
  yield* b.jump(c.boardX + (b.i % 3) * 14 - 14, 4); yield* b.wait(0.15);
}
scripts.balloon = function (sim) {
  const B = sim.bots, sh = share(sim, 'balloon');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const btn = k => b.obj('btn', k), lift = k => b.obj('lift', k);
    yield* jobs(b, () => balloonJob(b, sim, { lift: () => lift(0), h1: () => btn(0), h2: () => btn(1), boardX: 13 * T + 16 + 56, landX: 17 * T + 14, topY: 7 * T, goal: X(23), sh: sh }));
    yield* jobs(b, () => balloonJob(b, sim, { lift: () => lift(1), h1: () => btn(2), h2: () => btn(3), boardX: 29 * T + 8 + 40, landX: 47 * T + 14, topY: 5 * T, goal: X(54), sh: sh }));
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};

/* ───────── 9. 꽁꽁 사르르 ───────── */
scripts.freeze = function (sim) {
  const B = sim.bots;
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const door = k => b.obj('door', k), d0 = door(0), d1 = door(1), d2 = door(2);
    avoid(b, tag(b, 'dec'));
    // A. 얼음 다리 (앞뒤 냉각판)
    yield* jobs(b, () => relayJob(b, sim, { near: b => tag(b, 'cA'), far: b => tag(b, 'cB'), open: () => door(0).open < 0.1, x0: d0.x - 4, x1: d0.x + d0.w + 4,
      qx: b => X(9) - rk(b) * 3, wx: b => 752 - rk(b) * 2 }));
    // B. 얼음벽: 가열판(팀 인원보다 하나 적다) + 저쪽 가열판 (하드: 냉각판은 밟지 않는다)
    yield* jobs(b, () => relayJob(b, sim, { near: b => need1(b, 'ser'), far: b => tag(b, 'hf'), open: () => door(1).open > 0.9, x0: d1.x - 4, x1: d1.x + d1.w + 4,
      qx: b => 752 - rk(b) * 2, wx: b => X(46) + rk(b) * 12 }));
    // C. 넓은 물 (하드: 이쪽 냉각판 둘)
    yield* jobs(b, () => relayJob(b, sim, { near: b => tag(b, 'cC').concat(tag(b, 'cE')), far: b => tag(b, 'cD'), open: () => door(2).open < 0.1, x0: d2.x - 4, x1: d2.x + d2.w + 4,
      qx: b => X(47) - rk(b) * 6, wx: b => X(67) + rk(b) * 4 }));
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};

/* ───────── 10. 빛을 따라 ───────── */
scripts.light = function (sim) {
  const B = sim.bots, n = sim.n;
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const door = k => b.obj('door', k), d0 = door(0), d1 = door(1), d2 = door(2);
    // A. 거울 하나 + 벽 위 틈으로 건너가는 빛
    yield* jobs(b, () => relayJob(b, sim, { near: b => tag(b, 'lA'), far: b => tag(b, 'lB'), open: () => door(0).open > 0.9, x0: d0.x - 4, x1: d0.x + d0.w + 4,
      qx: b => X(11) + rk(b) * 4, wx: b => X(24) + rk(b) * 12 }));
    // B. 거울 둘: 처음부터 틀어진 거울의 발판만 밟는다 (헷갈리게 하는 발판·처음부터 맞는 거울의 발판은 밟지 않는다)
    const W = b.T.W, wrong = W.objs.filter(o => o.type === 'mirror' && o.x === 41 * T && o.ok !== undefined && (o.d | 0) !== o.ok && !(o.okN && n <= o.okN) && !(o.soloOk && n <= 1)).map(m => W.byId[m.link[0]]);
    avoid(b, W.objs.filter(o => o.type === 'mirror' && o.x === 41 * T && o.link && wrong.indexOf(W.byId[o.link[0]]) < 0).map(m => W.byId[m.link[0]]));
    yield* jobs(b, () => relayJob(b, sim, { near: () => wrong, far: b => tag(b, 'lD'), open: () => door(1).open > 0.9, x0: d1.x - 4, x1: d1.x + d1.w + 4,
      qx: b => X(27) - rk(b) * 6, wx: b => X(54) + rk(b) * 10 }));
    // C. 높은 선반의 발판 + 저쪽 빛
    avoid(b, []);
    yield* jobs(b, () => shelfRelayJob(b, sim, { c0: 59, tall: isHard(b), sw: b => tag(b, 'lE')[0], far: b => tag(b, 'lF'), open: () => door(2).open > 0.9, x0: d2.x - 4, x1: d2.x + d2.w + 4, goal: X(73) }));
    while (!(yield* goExit(b))) yield* b.wait(0.5);
  }));
};

/* ═══════════════════ 하늘 편 ═══════════════════
   쳇바퀴: 기둥 밑에서 뛰어 올라서고, 그 위에서 걸으면 하늘이 돈다(오른쪽 = 시간이 흐르는 쪽). 걸어서는 못 내려오므로 뛰어서 내려온다.
   역할은 그때그때 판을 보고 정한다: 쳇바퀴를 맡을 사람 하나(이미 올라선 사람이 먼저), 나머지는 건넌다. 건너간 사람이 저쪽 쳇바퀴를 맡으면 이쪽에 남은 사람도 건넌다 */
const SK = YC.SKY, TX = c => c * T, GYP = 13 * T;
const footObj = (o, type) => { const r = footRef(o); if (r <= 0) return null; const q = (o.T ? o.T.W : curW).byId[r]; return q && q.type === type ? q : null; };   // 브라우저 시험에서는 다른 팀원의 판이 따로 없다: 내 판에서 찾는다
const starOn = o => footObj(o, 'star'), wheelOn = o => footObj(o, 'wheel');     // 딛고 선 별 발판 · 쳇바퀴
const onObj = (q, s) => !!q && q.id === s.id;                                   // 같은 장치인가 (노드 시험에서는 봇마다 판이 따로라, 다른 봇이 딛고 선 것은 번호로 견준다)
const ground = o => o.me.gr && o.feet() > GYP - 3 && !starOn(o);              // 둑(땅) 위에 서 있다
const deadJ = b => ({ k: 'dead', go: stop => still(b, stop, { k: 'idle' }) });
/* 남쪽 하늘 방을 건넜다: 서쪽 둑(Wx부터)에 내려섰다. 별이 지는 자리(둑 끝 두 칸) 위에서 뛰고 있는 것은 아직 건너는 중이고, 그 너머에서는 뛰는 중이어도 건넌 것이다 */
const landed = (o, Wx) => !starOn(o) && ((o.cx() > Wx - 12.5 && (ground(o) || !!wheelOn(o))) || o.cx() > Wx + 56);   // 둑 끝에 걸터선 것도 건넌 것
const blk = () => !YC.opt.noBlock;                                             // 실제 게임처럼 서로 길을 막는다 (봇끼리의 브라우저 시험). 혼자 연습의 AI 친구는 서로 통과한다
/* 줄 설 자리의 차례. 혼자 연습(서로 통과)에서는 번호 순. 서로 길을 막을 때는 지금 서 있는 순서대로 선다 (서로 뚫고 지나가려고 뛰어넘다가 별·쳇바퀴에 올라앉지 않게).
   lineL: 왼쪽으로 늘어서는 줄 (맨 오른쪽 사람이 0번) · lineR: 오른쪽으로 늘어서는 줄 (맨 오른쪽 사람이 끝 번호) */
const rightOf = (b, who) => who.filter(o => o !== b && (o.cx() > b.cx() || (o.cx() === b.cx() && o.i < b.i))).length;
const lineL = (b, who) => blk() ? rightOf(b, who) : rk(b);
const lineR = (b, who, n) => blk() ? Math.max(0, n - 1 - rightOf(b, who)) : rk(b);
/* 쳇바퀴를 맡을 사람. 서로 길을 막을 때는 이미 올라선 사람, 없으면 가장 가까운 사람이 맡는다 (줄 선 친구들을 뚫고 가지 않게) */
const holderOf = (w, cand, n) => {
  if (!blk()) return [...fill([w], cand, n).keys()][0];
  const on = cand.filter(o => onObj(wheelOn(o), w)).sort(pri); if (on.length) return on[0];
  return cand.slice().sort((p, q) => (Math.abs(p.cx() - ctr(w)) - Math.abs(q.cx() - ctr(w))) || pri(p, q))[0];
};
/* 쳇바퀴에서 뛰어 내려온다: x 쪽으로, 쳇바퀴를 벗어난 자리에 내려앉게 */
function* offWheel(b, x, stop) {
  const w = wheelOn(b); let tx = Math.max(b.cx() - 104, Math.min(b.cx() + 104, x));
  if (w && tx > w.x - 18 && tx < w.x + w.w + 18) tx = x < ctr(w) ? w.x - 20 : w.x + w.w + 20;
  yield* b.jump(tx, 5, stop);
}
/* 걸어간다 (쳇바퀴 위에 있으면 먼저 뛰어 내려온다) */
function* skyGo(b, x, stop, tol) { if (wheelOn(b)) { yield* offWheel(b, x, stop); return; } yield* goto(b, x, stop, tol); }
const skyGoJ = (b, k, x, tol) => ({ k: k, go: stop => skyGo(b, x, stop, tol || 10) });
const skyIdleJ = (b, k, x) => ({ k: k, go: stop => wheelOn(b) ? offWheel(b, x, stop) : idle(b, x, stop) });
/* 쳇바퀴에 올라선다: 바로 밑에서 뛴다 (어쩌다 그 위에 내려앉았으면 그것으로 됐다) */
function* mount(b, w, stop) {
  const x = ctr(w) + ((b.i % 3) - 1) * 20, st = () => wheelOn(b) === w || (stop ? stop() : false);
  if (b.tell) { if (Math.abs(b.cx() - ctr(w)) > 44 || !b.me.gr) yield* b.walkTo(ctr(w), 30, 30, st); else yield* b.jump(ctr(w), 30, st); return; }
  if (b.me.gr && b.me.gRef < 0) { yield* offHead(b, b.cx() < x ? 1 : -1, st); return; }
  if (!b.me.gr) { b.stop(); for (let t = 0; t < 90 && !b.me.gr; t++) yield; return; }                 // 떨어지는 중이면 내려앉은 뒤에
  const m = blk() ? -26 : 10, in0 = blk() ? 30 : 16;                   // 서로 길을 막을 때는 쳇바퀴 옆에서도 바로 뛰어오른다 (밑에 줄 선 친구에게 막혀 못 들어간다). 끝에 걸터서면 별에서 내려오는 친구를 막으므로 안쪽으로
  if (b.cx() > w.x + m && b.cx() < w.x + w.w - m && b.feet() > w.y + 20) { yield* b.jump(Math.max(w.x + in0, Math.min(w.x + w.w - in0, b.cx())), 6, st); return; }   // 쳇바퀴 밑이면 그 자리에서 바로 뛴다
  yield* b.walkTo(x, 5, 30, st);
}
/* 쳇바퀴 w 위에서 걸어 하늘의 시각을 target에 맞추고, 맞으면 그대로 서서 버틴다.
   통신이 늦으면 내 걸음이 하늘에 닿고 그 모습이 돌아오기까지 시간이 걸리므로, 가까워지면 필요한 만큼만 톡톡 걷고 기다린다 */
function* turnTo(b, w, target, stop, tol) {
  const k = b.T.W.byId[w.sky], v = w.v || 'hr'; tol = tol || 0.15;
  if (!(wheelOn(b) === w)) { yield* mount(b, w, stop); return; }
  if (blk() && !b.tell && b.me.gRef > 0 && (b.cx() < w.x + 22 || b.cx() > w.x + w.w - 22)) { yield* b.jump(Math.max(w.x + 36, Math.min(w.x + w.w - 36, b.cx())), 4, stop); return; }   // 서로 길을 막을 때: 끝에 걸터서면 별에서 내려오는 친구를 막는다. 안쪽으로 옮겨 선다
  const step = k.vars[v].snap || 1, d = (target - k[v]) / step;
  if (Math.abs(d) <= tol) { yield* still(b, stop, { k: 'wait' }); return; }
  const sg = d > 0 ? 1 : -1, dir = sg * (w.dir || 1), rate = k.vars[v].rate / step;
  if (b.tell) { b.tell({ k: 'turn', dir: dir }); for (let t = 0; t < 12; t++) { yield; if (stop && stop()) return; } return; }
  const lag = 0.1 + (b.sim.delay || 0) * 0.0025 + (b.sim.lag || 0);
  if (Math.abs(d) > 0.7 + lag * rate * 2) {
    const short = lag * rate * 1.5 + 0.25;
    for (let t = 0; t < 3600 && (target - k[v]) * sg > short * step; t++) { b.inp.r = dir > 0 ? 1 : 0; b.inp.l = dir < 0 ? 1 : 0; yield; if (stop && stop()) break; }
  } else {
    const t = Math.max(2, Math.round(Math.abs(d) / rate * 60));
    for (let i = 0; i < t; i++) { b.inp.r = dir > 0 ? 1 : 0; b.inp.l = dir < 0 ? 1 : 0; yield; }
  }
  b.stop();
  for (let i = 0; i < (lag * 2 + 0.12) * 60; i++) { yield; if (stop && stop()) return; }
}
const turnJ = (b, w, t, tol) => ({ k: 'turn' + w.id + ':' + t, go: stop => turnTo(b, w, t, stop, tol) });
/* 별 발판에 올라탄다: 그 밑 땅에서 뛰어오른다. 막 떠오르는 발판은 그 자리에 서 있으면 태우고 올라간다. lim: 설 수 있는 땅의 범위.
   AI는 발판 오른쪽 끝에 선다: 사람은 친구 발밑에서는 뛰어 올라올 수 없으므로(머리를 받는다) 왼쪽을 비워 두고, 사람에게는 그 왼쪽을 가리킨다 */
function* board(b, s, stop, lim, side) {                                 // side: 서로 길을 막을 때(실제 게임) 발판 위에 나란히 설 자리 (0 오른쪽, 1 왼쪽)
  const G = x => lim ? Math.max(lim[0] + 14, Math.min(lim[1] - 14, x)) : x, tight = side !== undefined;
  let tx = b.tell || side === 1 ? s.x + 15 : s.x + s.w - 13;
  if (starOn(b) === s) { yield* still(b, stop, { k: 'wait' }); return; }
  if (tight) {                                                             // 먼저 탄 친구 발밑에서는 뛰어 올라설 수 없다 (머리를 받는다): 발판의 빈 자리 밑에서 뛴다
    const R = b.sim.bots.filter(o => o !== b && live(o) && onObj(starOn(o), s)), ok = x => R.every(o => Math.abs(o.cx() - x) > 27.5 && Math.abs(o.cx() - G(x)) > 27.5);
    let best = null;
    for (let x = s.x - 2; x <= s.x + s.w + 2; x++) if (ok(x) && (best === null || Math.abs(x - tx) < Math.abs(best - tx))) best = x;
    if (best === null) { yield* still(b, stop, { k: 'wait' }); return; }
    tx = best;
  }
  const gx = G(tx);
  if (wheelOn(b)) { yield* offWheel(b, gx, stop); return; }
  if (b.me.gr && b.me.gRef < 0) { yield* offHead(b, b.cx() < gx ? 1 : -1, stop); return; }
  if (Math.abs(b.cx() - gx) > (b.tell ? 16 : tight ? 2.5 : 10) || !b.me.gr) { yield* b.walkTo(gx, tight ? 2 : 5, 30, stop); return; }
  const up = b.feet() - s.y;
  if (s.vis && up > 4 && up < 76) { yield* b.jump(tx, tight ? 2 : 5, stop); for (let t = 0; t < 8; t++) yield; return; }
  yield* still(b, stop, { k: 'wait' });
}

/* 별 다리 건너기 (남쪽 하늘 방, 발판이 하늘 띠를 따라 죽 놓여 있을 때): 동쪽 끝에서 발판을 하나씩 밟아 올라 꼭대기를 넘고 서쪽으로 내려간다. 한 번에 한 걸음 */
function* crossBridge(b, k, cx, stop) {
  const E = cx - 256, Wx = cx + 256;
  if (wheelOn(b)) { yield* offWheel(b, E - 30, stop); return; }
  { const h0 = k.hr; b.stop(); yield; yield; if (Math.abs(k.hr - h0) > 0.004) { if (b.tell) b.tell({ k: 'wait' }); for (let t = 0; t < 8; t++) yield; return; } }   // 하늘이 도는 동안에는 발을 떼지 않는다 (발판이 움직인다)
  const P = b.T.W.stars.filter(s => s.sky === k.id && s.vis).map(s => ({ s: s, H: SK.hourAngle(s.lon, k.day, k.hr) })).sort((p, q) => p.H - q.H);
  const cur = starOn(b);
  if (!cur) {
    if (!b.me.gr) { for (let t = 0; t < 6; t++) yield; return; }
    if (b.me.gRef < 0) { yield* offHead(b, 1, stop); return; }
    if (b.cx() > Wx - 6) return;
    const p = P.find(q => q.H > -89.5 && q.H < -60 && b.feet() - q.s.y > 5 && b.feet() - q.s.y < 72);     // 땅에서 뛰어오를 수 있는 가장 낮은 발판
    if (!p) { yield* still(b, stop, { k: 'idle' }); return; }
    const gx = Math.min(E - 14, ctr(p.s));
    // 좁은 둑 끝에 둘이 붙어 있으면 앞사람부터 뛴다. 같은 자리로 걷기만 하면 서로 막힌다.
    if (blk() && b.T.W.def.id === 'relay' && Math.abs(b.cx() - gx) <= 45) {
      if (b.sim.bots.some(o => live(o) && o.cx() > b.cx() && o.cx() <= E + 13 && ground(o))) { yield* still(b, stop); return; }
      yield* b.jump(ctr(p.s), 5, stop); return;
    }
    if (Math.abs(b.cx() - gx) > 8) { yield* b.walkTo(gx, 5, 20, stop); return; }
    yield* b.jump(ctr(p.s), 5, stop); return;
  }
  const i = P.findIndex(q => q.s === cur), nx = i >= 0 ? P[i + 1] : null;
  if (i < 0) { if (cur.sky !== k.id) yield* b.walkTo(cur.x + cur.w + 22, 6, 6, stop); else for (let t = 0; t < 6; t++) yield; return; }   // 앞방의 별 위에 남았다: 걸어 내려온다
  if (P[i].H > 52 || !nx || nx.H - P[i].H > 14) { yield* b.walkTo(Math.max(Wx + 44, cur.x + cur.w + 22), 6, 20, stop); return; }       // 서쪽 둑 위까지 왔다: 걸어 내려선다
  if (nx.s.y < cur.y - 5) { yield* b.jump(ctr(nx.s), 5, stop); return; }                                  // 다음 발판이 더 높다: 뛰어오른다
  yield* b.walkTo(Math.max(ctr(nx.s), cur.x + cur.w + 18), 4, 10, stop);                                  // 같거나 낮다: 걸어 건너간다 (지금 발판에서 완전히 벗어나야 내려선다)
}

/* 방을 다 건넌 뒤: 아직 깃발을 못 밟은 사람은 깃발로, 밟은 사람은 깃발 너머에서 기다린다 (깃발 없이 다음 방에서 빠지면 맨 처음으로 돌아가 버린다) */
const gatherX = (b, f, o) => f.x + (o ? o[0] : 44) + lineR(b, b.sim.bots.filter(live), b.sim.n) * (o ? o[1] : 28);                       // o: [첫 자리, 간격] (깃발 바로 뒤가 바다인 방은 촘촘히 선다)
const gatherJob = (b, B, f, o) => B.every(q => q.me.fin || q.me.ck >= f.idx) ? null : b.me.ck >= f.idx ? skyIdleJ(b, 'gw', gatherX(b, f, o)) : skyGoJ(b, 'flag', f.x + 12, 5);
/* 뒤에 혼자 남았다 (깃발 없이 빠져 앞방으로 돌아갔다): 혼자 연습에서는 다 같이 처음부터 */
const behind = (b, sim, sh, x0) => stuckFor(sim, sh, 'behind' + b.i, live(b) && b.cx() < x0 - 160, 5000, '뒤에 혼자 남았다 (처음부터)');

/* 밤에 별 다리를 건넌 뒤, 낮으로 돌려 해 문을 연다 (해야 져라 · 별빛 릴레이 공통) */
function* sunGate(b, sim, sh) {
  const B = sim.bots, n = sim.n;
  const sky = i => b.T.W.skies[i], wh = i => b.T.W.wheels[b.T.W.wheels.length - 3 + i], flag = () => b.T.W.flags[0];
  const NIGHT = 21, DAY = b.T.W.def.id === 'relay' ? 12 : 17.4, isNight = k => SK.night(k.hr) >= 1 && k.hr > 19.2 && k.hr < 29;
  const keepJ = { k: 'keep', go: stop => still(b, stop, { k: 'wait' }) };
  // B. 해 문: 밤에 건너고, 낮으로 돌려 문을 지난다
  const cxB = sky(1).cx, EB = cxB - 256, WB = cxB + 256;
  yield* jobs(b, () => {
    const k = sky(1), near = wh(0), solo = wh(1), far = wh(2), door = b.T.W.objs.find(o => o.style === 'sun'), DX = door.x;
    const east = o => o.cx() < EB + 13 && !starOn(o);
    const land = o => o.cx() <= DX + door.w - 4 && landed(o, WB);                    // 바다를 건너 문 앞(문턱까지)에 왔다
    const past = o => o.cx() > DX + door.w - 4;
    const left = B.filter(o => !o.me.fin && !(live(o) && past(o)));
    if (!left.length) return null;
    if (b.me.dead > 0) return deadJ(b);
    behind(b, sim, sh, flag().x);
    const night = isNight(k), open = door.open > 0.9, crossJ = { k: 'cross', go: stop => crossBridge(b, k, cxB, stop) };
    const nearH = n === 1 ? null : holderOf(near, B.filter(o => live(o) && east(o)), n);
    const thruJ = skyGoJ(b, 'thru', DX + 96, 12), dockJ = skyIdleJ(b, 'dock', EB - 40 - lineL(b, B.filter(o => live(o) && east(o) && o !== nearH)) * 28);
    if (past(b)) {
      const wet = left.filter(o => !(live(o) && land(o)));           // 아직 바다를 못 건넌 사람이 있으면 밤으로, 다 건넜으면 낮으로 돌려 문을 열어 준다
      if (n > 1 && holderOf(far, B.filter(o => live(o) && past(o)), n) === b) return turnJ(b, far, wet.length ? NIGHT : DAY);
      return skyIdleJ(b, 'pw', DX + 236 + lineR(b, B.filter(o => live(o) && past(o)), n) * 28);
    }
    if (land(b)) {
      if (open) return thruJ;
      if (n === 1) return turnJ(b, solo, DAY);
      // 별이 지는 자리(둑 끝)까지 물러나지 않게 촘촘히 선다. 서로 길을 막을 때는 문 바로 앞부터, 온 순서대로 붙어 선다
      return skyIdleJ(b, 'lw', blk() ? DX - 14 - rightOf(b, B.filter(o => live(o) && land(o))) * 25 : DX - 34 - rk(b) * 19);
    }
    if (n === 1) return starOn(b) || night ? crossJ : turnJ(b, near, NIGHT);
    if (B.some(o => live(o) && past(o))) {                             // 문 너머 쳇바퀴가 맡는다
      if (nearH === b && wheelOn(b) === near && !far.on) return keepJ;
      return starOn(b) || (night && far.on) ? crossJ : dockJ;
    }
    if (nearH === b) {
      const others = left.filter(o => o !== b);
      return turnJ(b, near, others.length && others.every(o => live(o) && land(o)) ? DAY : NIGHT);
    }
    return starOn(b) || (night && near.on) ? crossJ : dockJ;
  });
  while (!(yield* goExit(b))) yield* b.wait(0.5);
}

/* ───────── 11. 해야 져라 ───────── */
scripts.dusk = function (sim) {
  const B = sim.bots, n = sim.n, sh = share(sim, 'dusk');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const sky = i => b.T.W.skies[i], wh = i => b.T.W.wheels[i], flag = () => b.T.W.flags[0];
    const NIGHT = 21, isNight = k => SK.night(k.hr) >= 1 && k.hr > 19.2 && k.hr < 29;
    const keepJ = { k: 'keep', go: stop => still(b, stop, { k: 'wait' }) };
    // A. 밤으로 돌려 별 다리를 놓는다. 한 명이 쳇바퀴에서 버티고, 건너간 사람이 저쪽 쳇바퀴에 올라서면 그 사람도 건넌다
    const cxA = TX(19), EA = cxA - 256, WA = cxA + 256;
    yield* jobs(b, () => {
      const k = sky(0), near = wh(0), far = wh(1);
      const east = o => o.cx() < EA + 13 && !starOn(o), west = o => landed(o, WA);
      const left = B.filter(o => !o.me.fin && !(live(o) && west(o)) && !(o.me.dead > 0 && o.me.ck >= flag().idx));
      if (!left.length) return gatherJob(b, B, flag());
      if (b.me.dead > 0) return deadJ(b);
      const crossJ = { k: 'cross', go: stop => crossBridge(b, k, cxA, stop) }, night = isNight(k);
      if (n === 1) return starOn(b) || night ? crossJ : turnJ(b, near, NIGHT);
      const westL = B.filter(o => live(o) && west(o)), nearH = holderOf(near, B.filter(o => live(o) && east(o)), n);
      if (west(b)) return holderOf(far, westL, n) === b ? turnJ(b, far, NIGHT) : skyIdleJ(b, 'ww', gatherX(b, flag()));
      if (nearH === b) { if (!westL.length) return turnJ(b, near, NIGHT); if (wheelOn(b) === near && !far.on) return keepJ; }   // 저쪽에서 받아 줄 때까지 버틴다
      if (starOn(b) || (night && (westL.length ? far : near).on)) return crossJ;
      return skyIdleJ(b, 'dock', EA - 40 - lineL(b, B.filter(o => live(o) && east(o) && o !== nearH)) * 28);
    });
    yield* sunGate(b, sim, sh);
  }));
};

/* 별 타고 건너기 (그때그때 역할): 쳇바퀴를 돌리는 사람 하나, 나머지는 별 발판에 탄다. 다 건너가면 건너간 사람이 저쪽 쳇바퀴로 마지막 사람을 태워 온다.
   c: { k(): 하늘, near(), far(): 쳇바퀴, east(o), west(o): 이쪽·저쪽 땅에 섰다, rides(): 지금 올라탈 수 있는 발판(좋은 것부터), lim: 타는 곳 땅의 범위, dockX, tBoard, tGo: 태울 때·내려 줄 때의 시각,
        off(o, s): 내릴 때가 됐다, offX, wx(b): 건넌 뒤 기다릴 곳, hold(pend): 가는 길에 멈춰 있을 시각 (없으면 null), extra(b): 따로 할 일이 있으면 그 일,
        farOk(o): 저쪽 쳇바퀴에 갈 수 있는 자리에 있다, ck(): 이 방 너머 깃발의 번호 (그 깃발을 밟고 빠진 사람은 건넌 것으로 친다),
        cap(): 서로 길을 막을 때 한 번에 태울 사람 수 (기본 2), stray(o): 엉뚱한 별에 실려 곧 내려올 사람 (가는 중으로 치지 않는다) }
   혼자 연습에서는 AI끼리 서로 통과하지만, 브라우저 시험의 봇은 실제 게임처럼 서로 길을 막는다(blk). 그때는 줄을 선 순서대로 한 명씩 타고, 먼저 탄 사람이 발판 끝으로 비켜 주고,
   쳇바퀴는 가장 가까운 사람이 맡는다 (서로 뚫고 지나가려다 뛰어넘어 엉뚱한 별·쳇바퀴에 올라앉지 않게) */
function ferryJob(b, sim, c) {
  const B = sim.bots, n = sim.n, k = c.k(), near = c.near(), far = c.far();
  const west = o => (live(o) && c.west(o)) || (!!c.ck && o.me.dead > 0 && o.me.ck >= c.ck());    // 이 방 너머 깃발을 밟고 빠진 사람은 깃발에서 다시 나온다: 건넌 것으로 친다
  const left = B.filter(o => !o.me.fin && !west(o));
  if (!left.length) return null;
  if (b.me.dead > 0) return deadJ(b);
  const ex = c.extra ? c.extra(b) : null; if (ex) return ex;
  const s = starOn(b), P = c.rides();
  const rideJ = () => c.off(b, s) ? { k: 'off', go: stop => goto(b, Math.max(c.offX, s.x + s.w + 22), stop, 6) } : { k: 'ride', go: stop => still(b, stop, { k: 'wait' }) };   // 내릴 때는 발판 끝을 완전히 벗어난다
  // 실제 게임처럼 서로 길을 막을 때는(봇끼리의 브라우저 시험) 발판 하나에 둘씩만 나눠 태운다. 줄은 별이 뜨는 자리에서 떨어져 선다 (엉뚱한 별에 실리지 않게)
  const stray = o => !!c.stray && c.stray(o);                           // 엉뚱한 별에 실려 곧 내려올 사람: 가는 중으로 치지 않는다
  const cap = !blk() ? 99 : c.cap ? c.cap() : 2, moving = left.filter(o => live(o) && !c.east(o) && !stray(o)).length;
  // 타고 가는 사람이 있는 동안은 이쪽 쳇바퀴를 놓지 않는다 (놓으면 하늘이 되감겨 타고 가던 사람이 되돌아온다)
  const westL = B.filter(o => live(o) && c.west(o)), transit = left.some(o => live(o) && !c.east(o));
  const useFar = westL.length > 0 && !(wheelOn(b) === near && transit && !far.on), w = useFar ? far : near;   // 이쪽 쳇바퀴에 선 사람은 저쪽에서 받아 줄 때까지 버틴다 (건너간 사람은 내리는 대로 저쪽 쳇바퀴를 맡는다)
  const farC = westL.filter(o => !c.farOk || c.farOk(o));                // 저쪽 쳇바퀴를 맡을 수 있는 사람 (없으면 건너간 사람 아무나: 돌아와서 맡는다)
  const holder = n === 1 ? null : holderOf(w, useFar ? (farC.length ? farC : westL) : B.filter(o => live(o) && c.east(o)), n);
  // 줄: 혼자 연습(서로 통과)에서는 번호 순. 서로 길을 막을 때는 타는 곳에 가까운 순 (서로 뚫고 지나가지 않게. 쳇바퀴를 맡지 않게 된 사람도 줄 끝에 선다)
  const queue = blk() ? B.filter(o => live(o) && c.east(o) && !starOn(o) && o !== holder).sort((p, q) => (q.cx() - p.cx()) || (p.i - q.i))
    : B.filter(o => live(o) && c.east(o) && !wheelOn(o) && !starOn(o)).sort((p, q) => p.i - q.i), turn = queue.indexOf(b);
  const waitJ = () => skyIdleJ(b, 'dock', c.dockX - 44 - (blk() ? Math.max(0, turn) : rk(b)) * 28);
  const boardJ = () => P.length && (blk() ? turn === 0 && moving < cap : true) ? { k: 'board' + P[0].id, go: stop => board(b, P[0], stop, c.lim, blk() ? moving % 2 : undefined) } : waitJ();   // 서로 길을 막을 때는 줄 맨 앞부터 한 명씩 탄다
  if (n === 1) {
    if (s) return rideJ();
    if (!c.east(b)) return { k: 'air', go: stop => still(b, stop, { k: 'idle' }) };
    return P.length && Math.abs(k.hr - c.tBoard) < 0.5 ? boardJ() : turnJ(b, near, c.tBoard, c.tol);
  }
  if (holder === b) {
    const pend = left.filter(o => o !== b), riding = pend.filter(o => live(o) && !c.east(o) && !stray(o)), waiting = pend.length - riding.length;   // 가는 중: 별 위에 있거나, 가는 길에 잠깐 내려 있거나, 뛰는 중
    let t;
    if (!pend.length) return { k: 'keep', go: stop => still(b, stop, { k: 'wait' }) };
    if (waiting && riding.length < cap && !(riding.length && k.hr > c.tBoard + 1)) t = c.tBoard;   // 다 탈 때까지 별이 떠오르는 때에 세워 둔다 (이미 떠났으면 탄 사람부터 건네고 돌아온다)
    else t = (c.hold && c.hold(pend)) || c.tGo;
    return turnJ(b, w, t, c.tol);
  }
  if (c.west(b)) return skyIdleJ(b, 'ww', c.wx(b, westL));
  if (s && s.sky !== k.id) return { k: 'offstar', go: stop => goto(b, ctr(s) > k.cx ? s.x - 18 : s.x + s.w + 18, stop, 4) };   // 옆방의 별에 올라앉았다 (친구를 뛰어넘다가): 걸어 내려온다
  if (s && blk() && !b.tell && P.indexOf(s) >= 0 && Math.abs(k.hr - c.tBoard) < 0.4 && !B.some(o => o !== b && live(o) && onObj(starOn(o), s) && o.cx() > b.cx())) {
    const tx = s.x + s.w - 13; if (Math.abs(b.cx() - tx) > 3) return { k: 'shift', go: stop => b.walkTo(tx, 2, 6, stop) };       // 서로 길을 막을 때: 먼저 탄 사람은 발판 오른쪽 끝으로 가 다음 사람 자리를 비워 준다
  }
  if (s) return rideJ();
  if (b.me.gr && b.me.gRef < 0) return { k: 'offhead', go: stop => offHead(b, 1, stop) };          // 별 위가 아닌 데서 친구 머리에 얹혀 있다: 내려온다 (밑의 친구가 뛰지 못한다)
  if (!c.east(b)) return { k: 'air', go: stop => still(b, stop, { k: 'idle' }) };
  return boardJ();
}

/* ───────── 12. 별 타고 건너 ───────── */
scripts.ride = function (sim) {
  const B = sim.bots, n = sim.n, sh = share(sim, 'ride');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const W0 = b.T.W, sky = i => b.T.W.skies[i], wh = i => b.T.W.wheels[i], key = () => b.obj('key'), flag = () => b.T.W.flags[0];
    const A = W0.skies[0].cons[0];                                     // 해 질 때 뜨는 별자리: 이것을 타야 밤새 서쪽 끝까지 간다
    const TB = 18.35, TG = 30.2;                                       // 태울 때: 해 진 바로 뒤 / 내려 줄 때: 해 뜬 뒤 (별이 서쪽 둑 끝에 내려 주고, 날이 밝으면 남은 사람도 내려선다)
    const room = (ki, cx, wn, wf, more) => {
      const k = () => sky(ki), E = cx - 256, Wx = cx + 256;
      const mine = () => b.T.W.stars.filter(s => s.sky === k().id && s.con === A);
      return Object.assign({ k: k, near: () => wh(wn), far: () => wh(wf), tBoard: TB, tGo: TG, lim: [E - 70, E], dockX: E - 12, offX: Wx + 46, wx: (b, who) => Wx + 190 + lineR(b, who, n) * 28,
        east: o => o.cx() < E + 13 && !starOn(o), west: o => landed(o, Wx),
        rides: () => mine().filter(s => s.vis && ctr(s) < cx - 220 && GYP - s.y > -10 && GYP - s.y < 74).sort((p, q) => q.y - p.y),
        off: (o, s) => !!s && ctr(s) > cx + 220 && s.y > GYP - 30, mine: mine,
        stray: o => { const q = starOn(o); return !o.tell && !!q && q.sky === k().id && strayOn(q, cx); } }, more);
    };
    // AI는 올라탄 뒤 한 칸씩 앞 발판으로 옮겨 가, 막 뜨는 발판을 다음 사람에게 비워 준다 (사람은 친구 발밑에서는 뛰어 올라올 수 없다)
    const strayOn = (s, cxr) => s.con !== A && s.y > GYP - 130 && ctr(s) < cxr - 190;
    const upLead = (b, c) => {
      const s = starOn(b), k = c.k(); if (b.tell || !s || s.sky !== k.id) return null;
      const M = b.T.W.stars.filter(q => q.sky === k.id && q.vis).sort((p, q) => SK.mod(p.lon - s.lon + 180, 360) - SK.mod(q.lon - s.lon + 180, 360)), at = M.indexOf(s);   // 앞(서쪽)에 있는 발판부터
      const nx = at > 0 ? M[at - 1] : null, cxr = k.cx;
      if (strayOn(s, cxr)) return gotoJ(b, 'getoff', Math.min(cxr - 256 - 40, s.x - 18), 4);                         // 엉뚱한 별자리에 실렸다 (아직 낮다): 둑으로 내려선다 (발판을 완전히 벗어난다)
      if (!nx || SK.mod(s.lon - nx.lon, 360) > 14) return null;                                                      // 바로 앞 발판과 이어져 있을 때만
      if (s.con === A && (nx.con !== A || !YC.opt.noBlock)) return null;                                             // 해 질 때 뜨는 별자리의 맨 앞 발판까지 왔다 (서로 길을 막을 때는 탄 자리에 그대로 있는다)
      if (nx.y < s.y - 5) return s.y - nx.y < 72 && Math.abs(ctr(nx) - b.cx()) < 64 ? { k: 'uplead' + nx.id, go: stop => b.jump(ctr(nx) + ((b.i % 3) - 1) * 9, 5, stop) } : null;
      return s.con === A ? null : { k: 'fwd' + nx.id, go: stop => b.walkTo(Math.max(ctr(nx), s.x + s.w + 18), 4, 10, stop) };   // 뒤따르는 별자리에 탔으면 앞 별자리로 건너간다
    };
    // A. 해 질 때 뜨는 별자리를 타고 밤새 서쪽 끝까지
    const cA = room(0, TX(19), 0, 1, { ck: () => flag().idx, wx: b => gatherX(b, flag()), extra: b => upLead(b, cA) });
    yield* jobs(b, () => ferryJob(b, sim, cA) || gatherJob(b, B, flag()));
    // B. 가는 길에 남중 바위에 내려 열쇠를 줍고 다시 탄다
    const cx = TX(52), TOP = 23.0, IY = 6 * T;                          // TOP: 맨 앞 발판의 앞 끝이 바위 한가운데에 오는 시각
    const isle = o => o.me.gr && Math.abs(o.feet() - IY) < 3 && Math.abs(o.cx() - cx) < 76;
    const free = () => { const q = key(); return !q.used && q.hd < 0; };
    const onA = o => { const q = starOn(o); return !!q && q.sky === sky(1).id && q.con === A; };
    const cB = room(1, cx, 2, 3, {
      cap: () => free() ? 1 : 2,                                         // 서로 길을 막을 때: 열쇠를 주울 사람은 혼자 태워 보낸다 (바위에서 다시 뛰어 탈 때 친구 발밑에 걸리지 않게)
      hold: pend => pend.some(o => live(o) && (isle(o) || (free() && onA(o)))) ? TOP : null,              // 열쇠를 주울 사람이 타고 있으면(또는 누가 바위에 내려 있으면) 꼭대기에서 멈춰 준다
      extra: b => {
        behind(b, sim, sh, flag().x);
        const k = sky(1), s = starOn(b), on = isle(b);
        if (!s && !on) return null;
        const cand = B.filter(o => live(o) && !o.me.fin && (onA(o) || isle(o))).sort((p, q) => ((isle(q) ? 1 : 0) - (isle(p) ? 1 : 0)) || (blk() ? q.cx() - p.cx() : 0) || pri(p, q));   // 열쇠는 바위에 내려 있는 사람이, 없으면 해 질 때 뜨는 별자리에 탄 사람(AI 먼저)이 줍는다. 서로 길을 막을 때는 맨 앞에 탄 사람이 (앞사람을 뚫고 갈 수 없다)
        const grab = free() && cand[0] === b;
        if (on) {
          if (grab) return gotoJ(b, 'kget', cx, 5);
          // 열쇠를 주웠다(또는 줍는 사람이 따로 있다): 머리 위를 지나는 발판 밑으로 가서 뛰어 다시 탄다
          let best = null;
          const tight = blk(), over = tight ? B.filter(o => o !== b && live(o) && starOn(o)) : [];     // 서로 길을 막을 때: 타고 있는 친구 발밑에서는 뛰어 올라설 수 없다
          for (const q of b.T.W.stars) {
            if (q.sky !== k.id || !q.vis || IY - q.y < 8 || IY - q.y > 76) continue;
            const lo = Math.max(q.x + (b.tell ? 16 : tight ? 2 : 12), cx - 52), hi = Math.min(q.x + q.w - (b.tell ? 24 : tight ? 2 : 12), cx + 52); if (lo > hi) continue;
            if (!tight) { const tx = Math.max(lo, Math.min(hi, b.cx())); if (best === null || Math.abs(tx - b.cx()) < Math.abs(best - b.cx())) best = tx; continue; }
            for (let x = Math.ceil(lo); x <= hi; x++) if (over.every(o => Math.abs(o.cx() - x) > 27) && (best === null || Math.abs(x - b.cx()) < Math.abs(best - b.cx()))) best = x;
          }
          if (best === null) return { k: 'iwait', go: stop => still(b, stop, { k: 'idle' }) };
          return Math.abs(best - b.cx()) <= (b.tell ? 12 : tight ? 2.5 : 6) ? { k: 'reboard', go: stop => b.jump(best, tight ? 2 : 4, stop) } : gotoJ(b, 'under', best, tight ? 2 : 4);
        }
        if (!grab || s.sky !== k.id) return upLead(b, cB);
        // 열쇠를 주울 사람: 맨 앞 발판의 앞 끝으로 가 있다가, 그 끝이 바위 위에 오면 내려선다
        const M = cB.mine().sort((p, q) => p.lon - q.lon), lead = M[0], xe = lead.x + lead.w, at = M.indexOf(s);
        if (xe > cx + 44) return null;                                   // 이미 지나쳤다: 그냥 타고 간다 (다음에 다시)
        if (at > 0) {                                                    // 앞 발판으로 한 칸씩 옮겨 간다 (더 높으면 뛰고, 같거나 낮으면 걸어서)
          const nx = M[at - 1];
          return nx.y < s.y - 5 ? { k: 'jlead' + at, go: stop => b.jump(ctr(nx), 5, stop) } : { k: 'wlead' + at, go: stop => b.walkTo(Math.max(ctr(nx), s.x + s.w + 18), 4, 10, stop) };
        }
        if (at < 0) return null;
        if (b.cx() < xe - 22) return { k: 'tolead', go: stop => b.walkTo(xe - 13, 5, 10, stop) };
        if (xe > cx - 12 && xe < cx + 24 && lead.y < IY - 8) return { k: 'kdrop', go: function* (stop) {   // 발판 앞 끝으로 걸어 나가 떨어지고, 바위 위에 내려앉게 공중에서 맞춘다
          if (b.tell) { yield* b.walkTo(cx + 48, 6, 6, stop); return; }
          for (let t = 0; t < 90 && starOn(b); t++) { b.inp.r = 1; b.inp.l = 0; yield; }
          const tx = Math.max(cx + 14, Math.min(cx + 48, b.cx() + 6));
          for (let t = 0; t < 60 && !b.me.gr; t++) { b.steer(tx, IY); yield; }
          b.stop();
        } };
        return { k: 'kready', go: stop => still(b, stop, { k: 'wait' }) };
      }
    });
    yield* jobs(b, () => ferryJob(b, sim, cB));
    while (!(yield* goExit(b))) yield* jobs(b, () => (key().hd >= 0 || key().used) ? null : ferryJob(b, sim, cB) || { k: 'nokey', go: stop => still(b, stop, { k: 'idle' }) });
  }));
};

/* 쳇바퀴로 시각을 맞춰야 놓이는 다리 (그때그때 역할): 이쪽 쳇바퀴에서 시각을 맞추고 버티는 동안 나머지가 건너가고, 건너간 사람이 저쪽 쳇바퀴에서 같은 시각을 맞춰 주면 남은 사람도 건넌다.
   c: { near(), far(): 쳇바퀴, t: 맞출 시각, open(): 다리가 놓였다, x0·x1: 다리의 이쪽·저쪽 끝, qx(b)·wx(b): 기다릴 곳 } */
function wheelRelayJob(b, sim, c) {
  const B = sim.bots, n = sim.n, near = c.near(), far = c.far();
  const side = o => o.cx() < c.x0 ? -1 : o.cx() > c.x1 ? 1 : 0;
  const left = B.filter(o => !o.me.fin && (o.me.dead > 0 || side(o) <= 0));
  if (!left.length) return null;
  if (b.me.dead > 0) return deadJ(b);
  const s0 = side(b), crossJ = skyGoJ(b, 'cross', c.x1 + 44, 14);
  if (s0 > 0) return holderOf(far, B.filter(o => live(o) && side(o) > 0), n) === b ? turnJ(b, far, c.t, 0.2) : skyIdleJ(b, 'fw', c.wx(b, B.filter(o => live(o) && side(o) > 0)));
  if (s0 === 0) return crossJ;
  if (n === 1) return c.open() ? crossJ : turnJ(b, near, c.t, 0.2);
  if (far.on && c.open()) return crossJ;                               // 저쪽에서 받아 주고 있다
  if (holderOf(near, B.filter(o => live(o) && side(o) < 0), n) === b) return turnJ(b, near, c.t, 0.2);
  return c.open() && near.on ? crossJ : skyIdleJ(b, 'nw', c.qx(b, B.filter(o => live(o) && side(o) < 0)));
}

function* islandBridges(b, sim, sh, firstDoor, firstWheel) {
  const door = i => b.obj('door', firstDoor + i), wh = i => b.T.W.wheels[firstWheel + i], flag = () => b.T.W.flags[0];
  // 섬에도 쳇바퀴가 있는 두 다리. 다리마다 적힌 시각이 다르다. 뒤에 남은 사람(빠져서 깃발로 돌아온 사람)이 있으면 첫 다리부터 다시 놓아 준다
  // 기다리는 자리. 서로 길을 막을 때는 몸이 겹치지 못하므로, 두 다리 사이 섬(다섯 칸)에서 밀려 빠지지 않게 섬 오른쪽 끝부터 온 순서대로 붙어 선다 (qb·wb: 그때의 첫 자리)
  const R = (i, wn, wf, qx, wx, qb, wb) => { const d = door(i); return { near: () => wh(wn), far: () => wh(wf), t: d.at, open: () => door(i).open < 0.1, x0: d.x - 4, x1: d.x + d.w + 4,
    qx: (b, who) => blk() ? qb - rightOf(b, who) * 25 : qx - rk(b) * 8, wx: (b, who) => blk() ? wb - rightOf(b, who) * 25 : wx + rk(b) * 5 }; };
  const isleR = door(1).x - 14;
  const r1 = R(0, 0, 1, wh(0).x - 30, wh(1).x + 18, wh(0).x - 30, isleR), r2 = R(1, 1, 2, wh(1).x + 62, wh(2).x + 118, isleR, wh(2).x + 230);
  yield* jobs(b, () => { behind(b, sim, sh, flag().x); return wheelRelayJob(b, sim, r1) || wheelRelayJob(b, sim, r2); });
  while (!(yield* goExit(b))) yield* b.wait(0.5);
}

/* ───────── 13. 빙글빙글 ───────── */
scripts.polar = function (sim) {
  const B = sim.bots, n = sim.n, sh = share(sim, 'polar');
  B.forEach(b => b.play(function* (b) {
    yield* start(b);
    const sky = i => b.T.W.skies[i], wh = i => b.T.W.wheels[i], flag = () => b.T.W.flags[0];
    // A. 북두칠성 관람차: 국자 발판에 타고 6시간(90°) 돌아 오른쪽 언덕으로
    const cx = sky(0).cx, h0 = sky(0).vars.hr.home, PY = 8 * T, bowl = () => b.T.W.stars[0], handle = () => b.T.W.stars[1];
    const GO = [30, 20], top = o => o.feet() < PY + 3 && o.cx() < cx + 436;                                                 // 깃발 바로 뒤가 B방 바다다: 깃발 너머에서는 촘촘히 서서 기다린다
    const cA = { k: () => sky(0), near: () => wh(0), far: () => wh(1), tBoard: h0, tGo: h0 + 6, lim: [cx - 110, cx + 16], dockX: cx - 24, offX: cx + 224, ck: () => flag().idx,
      wx: (b, who) => b.feet() > PY + 3 ? gatherX(b, flag(), GO) : cx + 350 + lineR(b, who.filter(top), n) * 12,   // 건넌 뒤에는 언덕 위에서 기다린다 (저쪽 쳇바퀴가 언덕 위에 있다). 이미 내려갔으면 깃발 너머에서
      farOk: top,                                                        // 언덕 위에 있는 사람이 먼저 맡는다 (다 내려갔으면 계단으로 다시 올라온다)
      east: o => o.cx() < cx + 29 && !starOn(o), west: o => o.cx() > cx + 170 && !starOn(o) && (o.feet() < PY + 3 || o.cx() > cx + 424),
      rides: () => Math.abs(sky(0).hr - h0) < 0.4 && bowl().vis ? [bowl()] : [],
      off: (o, s) => s === bowl() && ctr(s) > cx + 96 && s.y <= PY - 2 && s.y > PY - 90,
      extra: b => {                                                      // 손잡이 발판에 탔으면 국자 발판으로 옮겨 탄다 (국자가 언덕 높이까지 올라간다)
        const s = starOn(b), q = bowl();
        if (s !== handle() || !q.vis || s.y - q.y > 72) return null;
        return q.y < s.y - 5 ? { k: 'tobowl', go: stop => b.jump(ctr(q), 5, stop) } : { k: 'wbowl', go: stop => b.walkTo(Math.max(ctr(q), s.x + s.w + 18), 4, 10, stop) };
      } };
    yield* jobs(b, () => ferryJob(b, sim, cA) || gatherJob(b, B, flag(), GO));
    yield* islandBridges(b, sim, sh, 0, 2);
  }));
};

/* ───────── 14. 별빛 릴레이 ─────────
   두 다리 사이에 쳇바퀴가 없다. 한 사람이 두 다리를 모두 놓아 주고, 저쪽에서 받아 준다. */
function pairJob(b, sim, flag) {
  const B = sim.bots, n = sim.n, near = b.T.W.wheels[0], mid = b.T.W.wheels[1], far = b.T.W.wheels[2];
  const a = b.obj('door', 0), z = b.obj('door', 1);
  // 0 출발, 1 첫 다리, 2 섬, 3 둘째 다리, 4 도착. 딛고 건너는 중에는 절대 시각을 바꾸지 않는다.
  const where = o => o.cx() < a.x + 8 ? 0 : o.cx() < a.x + a.w + 8 ? 1 : o.cx() < z.x + 8 ? 2 : o.cx() < z.x + z.w + 8 ? 3 : 4;
  const alive = B.filter(live), start = alive.filter(o => where(o) === 0), end = alive.filter(o => where(o) === 4);
  if (B.every(o => o.me.fin || o.me.ck >= flag.idx || (live(o) && where(o) === 4))) return gatherJob(b, B, flag);
  if (!live(b)) return deadJ(b);
  const pos = where(b), d = pos <= 1 ? a : z;
  const cross = skyGoJ(b, 'bridge' + d.id, d.x + d.w + 44, 10);
  if (pos === 1 || pos === 3) return cross;
  if (n === 1) return d.open < 0.1 ? cross : turnJ(b, pos === 0 ? near : mid, d.at, 0.2);
  // 출발 때는 가장 앞선 친구가 바로 맡는다. 점프 중에 담당을 바꾸면 두 명이 겹친다.
  const left = blk() ? start.sort(pri)[0] : holderOf(near, start, n), right = holderOf(far, end, n);
  const holder = right || left, wheel = right ? far : near;
  if (holder === b) {
    const others = alive.filter(o => o !== holder);
    const first = others.some(o => where(o) === 1) || (!others.some(o => where(o) === 3) && others.some(o => where(o) === 0));
    return turnJ(b, wheel, first ? a.at : z.at, 0.2);
  }
  if (pos === 4) return skyIdleJ(b, 'past', gatherX(b, flag));
  if (right && left === b && wheelOn(b) === near && (!far.on || a.open >= 0.1)) return { k: 'keep', go: stop => still(b, stop, { k: 'wait' }) };
  if (d.open < 0.1 && wheel.on) return cross;
  // 6인 팀도 가운데 섬에서 다음 다리가 놓일 때까지 나란히 설 수 있게 한다.
  const who = alive.filter(o => where(o) === pos && o !== holder);
  return skyIdleJ(b, 'queue' + d.id, d.x - 48 - lineL(b, who) * 26);
}
scripts.relay = function (sim) {
  const sh = share(sim, 'relay');
  sim.bots.forEach(b => b.play(function* (b) {
    yield* start(b);
    yield* jobs(b, () => pairJob(b, sim, b.T.W.flags[0]));
    yield* sunGate(b, sim, sh);
  }));
};

scripts.orbit = scripts.moon = function (sim) {
  const sh = share(sim, 'calendar');
  sim.bots.forEach(b => b.play(function* (b) {
    yield* start(b);
    yield* jobs(b, () => pairJob(b, sim, b.T.W.flags[0]));
    yield* islandBridges(b, sim, sh, 2, 3);
  }));
};

/* 연대 책임(하드)으로 판이 깃발부터 다시 시작되면 대본도 새로 건다 (시험 도구가 sim.rerun을 부른다. 혼자 연습은 practice.js가 다시 건다) */
for (const id of Object.keys(scripts)) { const f = scripts[id]; scripts[id] = sim => { sim.rerun = () => f(sim); f(sim); }; }
const AI = { scripts, hopOn, offHead, goExit, stay, overBox, X, jobs, relayJob, towerJob };
if (typeof module !== 'undefined' && module.exports) module.exports = AI; else root.YCAI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
