/* 영차영차 — render.js : 그리기 (학생 화면과 선생님 중계 화면이 같이 쓴다) */
(function (root) {
'use strict';
const YC = root.YC, T = YC.T, PW = YC.PW, PH = YC.PH, VW = YC.VIEW_W, VH = YC.VIEW_H;
const COL = ['#ff6869', '#60d2ff', '#ffdf36', '#a7e353', '#cf88ff', '#ff9b31'];
const COLD = ['#ce3753', '#498bd9', '#f39d20', '#55ad57', '#9850c6', '#e56c2c'];
const INK = '#162344', FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Nanum Gothic",sans-serif';
const TAU = Math.PI * 2;
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
function box(c, x, y, w, h, r, fill, line, lw) { rr(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 2; c.stroke(); } }
function label(c, s, x, y, size, fill, line, align) { c.font = '800 ' + size + 'px ' + FONT; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (line) { c.strokeStyle = line; c.lineWidth = Math.max(3, size / 4); c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); }
function arrow(c, x, y, len, dir, col, w) { w = w || 5; c.strokeStyle = INK; c.fillStyle = col; c.lineWidth = 1.5; c.beginPath(); const h = w + 3, x2 = x + dir * len; c.moveTo(x, y - w / 2); c.lineTo(x2 - dir * h, y - w / 2); c.lineTo(x2 - dir * h, y - h); c.lineTo(x2, y); c.lineTo(x2 - dir * h, y + h); c.lineTo(x2 - dir * h, y + w / 2); c.lineTo(x, y + w / 2); c.closePath(); c.fill(); c.stroke(); }

/* 작은 사람 모양(표지판·힘 표시용) */
function pip(c, x, y, s, fill, line) { c.fillStyle = fill; c.strokeStyle = line || INK; c.lineWidth = 1.2; rr(c, x - s / 2, y - s, s, s, s * 0.38); c.fill(); c.stroke(); }

/* ───────── 캐릭터 ───────── */
function oval(c, x, y, rx, ry, fill, edge, lw, rot) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 1.6; c.stroke(); }
}
function fillLine(c, fill, edge, lw) {
  c.fillStyle = fill; c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 1.6; c.stroke(); }
}
function topping(c, slot, t, speed) {
  c.save(); c.translate(0, -27);
  c.lineJoin = c.lineCap = 'round';
  c.rotate(Math.sin((t || 0) * 4 + slot) * .055 - (speed || 0) * .12);
  switch (slot % 6) {
    case 0: // 새싹
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1);
        c.beginPath(); c.moveTo(-.9, -.7); c.quadraticCurveTo(-.1, -11.5, 11, -10.2);
        c.bezierCurveTo(14, -9.7, 10, -2.1, 4.5, -3); c.quadraticCurveTo(.8, -3.4, 1, -.6);
        fillLine(c, '#92d42c', INK);
        c.beginPath(); c.moveTo(1, -4); c.quadraticCurveTo(3, -10.5, 10.6, -9.5);
        c.quadraticCurveTo(11.3, -6.5, 5.6, -6.2); fillLine(c, '#c9f333');
        oval(c, 8.7, -8.6, 1.35, .7, '#ffffbf');
        c.strokeStyle = '#539128'; c.lineWidth = .7; c.beginPath(); c.moveTo(.4, -2.2); c.quadraticCurveTo(2, -6.4, 7, -7.1); c.stroke();
        c.restore();
      }
      break;
    case 1: // 더듬이
      c.beginPath(); c.moveTo(0, -.4); c.quadraticCurveTo(1, -9, 8, -8); c.strokeStyle = INK; c.lineWidth = 3.3; c.stroke();
      c.strokeStyle = '#b1def0'; c.lineWidth = 1.35; c.stroke();
      oval(c, 8.5, -8.1, 4, 4, '#abcdeb', INK); oval(c, 7.8, -9, 3, 2.4, '#fff');
      break;
    case 2: // 리본
      for (const side of [-1, 1]) {
        c.save(); c.scale(side, 1);
        c.beginPath(); c.moveTo(0, -3); c.bezierCurveTo(6, -13, 12, -11, 12.5, -4);
        c.bezierCurveTo(13, 2, 8, .3, 1, 0); c.closePath(); fillLine(c, '#ff7aa5', INK);
        c.beginPath(); c.moveTo(2, -2); c.quadraticCurveTo(7, -5, 12, -3); c.quadraticCurveTo(12, 1, 3, -.8); fillLine(c, '#e43c81');
        oval(c, 8.6, -8.3, 1.5, .6, '#fff1f2', null, 0, .25); c.restore();
      }
      oval(c, 0, -1.7, 3.1, 2.9, '#ff8cb0', INK); oval(c, -.7, -2.9, 1, .5, '#fff5ed'); break;
    case 3: // 고깔
      c.beginPath(); c.moveTo(-8, .1); c.lineTo(1, -11.4); c.lineTo(8, .1); c.quadraticCurveTo(0, -2, -8, .1);
      fillLine(c, '#ffc847', INK); c.clip();
      c.strokeStyle = '#fff7cd'; c.lineWidth = 2; c.beginPath();
      for (const i of [-12, -7, -2]) { c.moveTo(-6, i); c.lineTo(6, i + 5); } c.stroke();
      c.restore(); oval(c, 1, -38, 2.7, 2.6, '#fff2ce', INK, 1.3); return;
    case 4: { // 프로펠러
      box(c, -1.4, -7.2, 2.8, 6.1, 1, '#eef8ff', INK, 1.5);
      const span = t ? .55 + .45 * Math.abs(Math.cos(t * (speed ? 15 : 3))) : 1;
      for (const side of [-1, 1]) oval(c, side * 6 * span, -7, 6.2 * span, 2.6, '#ffe066', INK, 1.5, -side * .14);
      oval(c, 0, -6.8, 2.6, 2.6, '#ff9963', INK); break;
    }
    default: // 별
      c.fillStyle = '#ffe642'; star5(c, 0, -5.3, 7.4); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke();
      c.fillStyle = '#fffadc'; star5(c, -.2, -5.9, 3.8);
  }
  c.restore();
}
/* 이동할 때에는 발을 번갈아 디디고, 탑을 쌓으면 머리 장식이 옆으로 눕는다. */
function guy(c, p, ci, t, o) {
  const col = COL[ci % 6], dark = COLD[ci % 6], id = p.slot % 6;
  const cx = p.x + PW / 2, by = p.y + PH, face = p.face || 1;
  const jumping = !p.gr, walking = !jumping && (Math.abs(p.vx) > 20 || p.wk);
  const pushing = p.push && p.gr, loaded = p.riders > 0, strain = pushing && o && o.strain;
  const ph = t * 16 + p.slot, step = walking ? Math.sin(ph) : 0;
  const land = YC.clamp(p.land / .16 || 0, 0, 1);
  const sy = loaded ? .91 : land ? 1 - .2 * land : jumping ? 1.05 : 1 + (walking ? .055 * Math.abs(step) : .014 * Math.sin(4 * t + id));
  c.save(); c.translate(cx, by); c.scale(face, 1);
  if (p.gr && o) oval(c, 0, 0, 13, 2.4, 'rgba(28,48,51,.23)');
  c.lineJoin = c.lineCap = 'round';
  for (const i of [-1, 1]) {
    const x = i * 5.9 + (jumping ? i * 3.3 : step * i * 4.5), y = -3.5 - (jumping ? (i > 0 ? 3 : 0) : Math.max(0, step * i) * 3.3);
    oval(c, x, y, 4.7, 3.35, dark, INK, 1.7, i * .14);
    oval(c, x + .2, y - 1, 3.3, 1.65, col);
  }
  c.rotate(pushing ? .12 : jumping ? -.065 : step * .05);
  c.scale(1 - (sy - 1) * .72, sy);
  if (!loaded) topping(c, id, o ? t : 0, jumping ? .7 : walking ? .48 : 0);
  // 몸과 유광 테두리
  box(c, -12.1, -28, 24.2, 24.1, 9.3, dark, INK, 1.9);
  box(c, -11.25, -27.15, 21.6, 20.15, 8.5, col);
  c.beginPath(); c.moveTo(-11, -18); c.quadraticCurveTo(-11.4, -28.4, 3, -26.6);
  c.quadraticCurveTo(-8.4, -26.9, -11, -18); fillLine(c, 'rgba(255,254,219,.8)');
  oval(c, -7.2, -24.1, 2.2, 1.1, '#fff9e2', null, 0, -.57);
  oval(c, -9.5, -21.6, .58, .58, '#fff9e2');
  // 표정
  c.save(); c.translate(o ? 1.3 : 0, 0);
  const blink = o && ((t * .7 + p.slot * .37) % 3) < .09;
  for (const i of [-1, 1]) {
    const x = i * 4.35;
    if (strain || blink) {
      c.strokeStyle = INK; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x + i * 1.3, -20.6 + (blink ? 2 : 0)); c.lineTo(x - i * 1.5, -18.8); c.lineTo(x + i * 1.3, -17.1 - (blink ? 1.6 : 0)); c.stroke();
    } else {
      oval(c, x, -18.9, 1.55, 3.45, '#141127', null, 0, .04);
      oval(c, x - .45, -20.5, .67, 1.08, '#fff');
    }
    for (const a of [-.9, .9]) oval(c, i * 7 + a, -14.9, .64, 1.36, id === 0 ? '#f0355b' : 'rgba(255,93,127,.83)', null, 0, .62);
  }
  if (pushing || loaded) {
    c.beginPath(); c.moveTo(-3, -11.8); c.quadraticCurveTo(0, -14.2, 3, -11.8);
    c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  } else if (jumping && p.vy > 140) oval(c, 0, -12, 1.9, 2.4, '#9e3356', INK, 1.1);
  else if (jumping || walking || id === 0 || id === 2 || id === 3) {
    c.save(); c.beginPath(); c.moveTo(-3.6, -14.7); c.quadraticCurveTo(0, -13.7, 3.6, -14.7);
    c.bezierCurveTo(4.5, -7, -4.5, -7, -3.6, -14.7); c.closePath(); fillLine(c, '#86274a', INK, 1.25);
    c.clip(); oval(c, .5, -9.7, 3.6, 2.5, '#ff8496'); c.restore();
  } else {
    c.strokeStyle = INK; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-2.9, -13.1);
    if (id === 4) { c.quadraticCurveTo(-1.7, -10.2, 0, -12.9); c.quadraticCurveTo(1.7, -10.2, 2.9, -13.1); }
    else c.quadraticCurveTo(0, -9.9, 2.9, -13.1);
    c.stroke();
  }
  c.restore();
  // 양팔
  for (const i of [-1, 1]) {
    const x = pushing ? (i < 0 ? 6.8 : 11.6) : i * (jumping ? 14.3 : 11.8) - 1.6 * step;
    const y = pushing ? (i < 0 ? -9 : -13) : jumping ? -19 - i * 2.1 : -10 - i * step * 2.5;
    if (jumping) { c.beginPath(); c.moveTo(i * 10, -14.9); c.lineTo(x, y); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); }
    oval(c, x, y, 3.85, 3.85, dark, INK, 1.6);
    oval(c, x - .3, y - .9, 3.2, 2.75, col);
    oval(c, x - 1.5, y - 2.1, 1.1, .55, '#fff5d7', null, 0, -.44);
  }
  if (loaded) { c.save(); c.scale(.8, .45); c.translate(0, -34); topping(c, id); c.restore(); }
  c.restore();
  if (strain || loaded) {
    const k = (t * 2 + p.slot * .3) % 1;
    oval(c, cx - face * (13 + 5 * k), p.y - k * 7, 2.25 - k, 3 - k, '#74daff', INK, 1, -.7 * face);
  }
}

/* ───────── 장치 ───────── */
function drawBox(c, o, n) {
  if (o.rs) return;
  const iron = o.mat === 'iron', w = o.w, h = o.h;
  c.save(); c.translate(o.x, o.y);
  const stuck = (o.fr || o.fl) && Math.abs(o.fr - o.fl) < o.nd;
  if (stuck) c.translate(Math.sin(performance.now() / 22) * 1.2, 0);
  box(c, 1, 1, w - 2, h - 2, 5, iron ? '#788fae' : '#975235', INK, 2.6);
  if (iron) {
    box(c, 2.5, 2.5, w-6, h-8, 4, '#b9cfe0');
    polygon(c,[3,h-7,w*.56,3,w*.85,3,w*.33,h-7],'#ecf7fc');
    box(c,6,6,w-12,h-12,3,null,'#68809b',1.6);
  } else {
    for (let i=0;i<4;i++) box(c,6+i*(w-12)/4,5,(w-12)/4-1,h-11,1,i%2?'#da8747':'#bc6638');
    c.lineCap = 'round';
    for (const s of [0,1]) {
      c.beginPath(); c.moveTo(7,s?h-7:7); c.lineTo(w-7,s?7:h-7);
      c.lineWidth=10; c.strokeStyle='#774027'; c.stroke();
      c.lineWidth=7; c.strokeStyle='#f5a961'; c.stroke();
    }
    for (const x of [2,w-10]) box(c,x,4,8,h-8,2,'#df8a4e','#73422c',1.7);
    for (const y of [2,h-10]) {
      box(c,2,y,w-4,8,2,'#f7ab64','#73422c',1.6);
      box(c,5,y+1,w-11,1.5,1,'#ffd386');
    }
  }
  for (const x of [6.5,w-6.5]) for (const y of [6,h-6]) {
    oval(c,x,y,2.2,2.2,'#a9bcd1','#394355',1.1); oval(c,x-.5,y-.6,.85,.85,'#fff');
  }
  // 필요한 힘: 사람 모양 칸. 지금 알짜힘만큼 채워진다
  const need = o.nd, net = Math.abs(o.fr - o.fl), s = need > 4 ? 9 : 11, gap = s + 3, x0 = w / 2 - (need - 1) * gap / 2;
  box(c, x0 - s / 2 - 5, h / 2 - s / 2 - 6, (need - 1) * gap + s + 10, s + 11, 6, 'rgba(255,255,255,.88)', INK, 1.5);
  for (let i = 0; i < need; i++) pip(c, x0 + i * gap, h / 2 + s / 2, s, i < net ? '#37b24d' : '#dee2e6', INK);
  c.restore();
  // 힘 화살표
  if (o.fr || o.fl) {
    const y = o.y - 12, cx = o.x + w / 2;
    if (o.fr) { arrow(c, o.x - 6 - 10 * o.fr, y, 10 * o.fr + 4, 1, '#ff6b6b', 6); label(c, String(o.fr), o.x - 12 - 10 * o.fr, y, 12, '#fff', INK); }
    if (o.fl) { arrow(c, o.x + w + 6 + 10 * o.fl, y, 10 * o.fl + 4, -1, '#4dabf7', 6); label(c, String(o.fl), o.x + w + 12 + 10 * o.fl, y, 12, '#fff', INK); }
    const nt = o.fr - o.fl;
    if (nt) { arrow(c, cx - Math.sign(nt) * 9, o.y - 30, 12 + Math.abs(nt) * 6, Math.sign(nt), Math.abs(nt) >= need ? '#37b24d' : '#ffd43b', 8); }
    else label(c, '0', cx, o.y - 30, 15, '#ffd43b', INK);
  }
}
const BTN_COL = { sw: ['#ffd43b', '#fab005'], vent: ['#ced4da', '#868e96'], heat: ['#ff8787', '#f03e3e'], cool: ['#a5d8ff', '#339af0'], water: ['#a5d8ff', '#1c7ed6'] };
let curCols = null;                                        // 그리는 동안의 팀원 색 (자리 번호 → 색 번호)
function drawBtn(c, o, n, t) {
  if (o.style === 'hide') return;
  if (o.only !== undefined) { drawOwnBtn(c, o, t); return; }
  if (o.minN && n < o.minN) { box(c, o.x - 3, o.y - 3, o.w + 6, 5, 2, '#adb5bd', '#868e96', 1.2); box(c, o.x + 2, o.y - 5, o.w - 4, 3, 1.5, '#d3f9d8', '#8ce99a', 1.2); okMark(c, o.x + o.w / 2, o.y - 15); return; }    // 이 인원에서는 필요 없는 단추: 눌린 것으로 친다 (✓)
  const need = YC.needOf(o.need, n), up = o.on ? 2 : 6, st = BTN_COL[o.style];
  box(c, o.x - 3, o.y - 3, o.w + 6, 5, 2, '#5c636b', INK, 1.5);
  box(c, o.x + 2, o.y - 3 - up, o.w - 4, up + 1, 2, st ? (o.on ? st[1] : st[0]) : (o.on ? '#40c057' : '#fa5252'), INK, 1.5);
  if (st) {
    const cx = o.x + o.w / 2, cy = o.y - 18 - (o.on ? 0 : 2);
    if (o.style === 'heat') { c.fillStyle = o.on ? '#ff922b' : '#ffc9c9'; c.beginPath(); c.moveTo(cx, cy - 9 - (o.on ? Math.sin(t * 20) * 2 : 0)); c.quadraticCurveTo(cx + 8, cy, cx, cy + 6); c.quadraticCurveTo(cx - 8, cy, cx, cy - 9); c.fill(); }
    else if (o.style === 'cool') { c.strokeStyle = o.on ? '#1c7ed6' : '#74c0fc'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; c.beginPath(); c.moveTo(cx - Math.cos(a) * 7, cy - Math.sin(a) * 7); c.lineTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7); c.stroke(); } }
    else if (o.style === 'vent') { c.strokeStyle = '#495057'; c.lineWidth = 1.5; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(o.x + 10 + k * (o.w - 20) / 3, o.y - 6); c.lineTo(o.x + 10 + k * (o.w - 20) / 3, o.y - 2); c.stroke(); } if (!o.on) for (let k = 0; k < 3; k++) { const yy = cy - ((t * 30 + k * 9) % 26); c.strokeStyle = 'rgba(134,142,150,.6)'; c.beginPath(); c.arc(cx - 8 + k * 8, yy, 3, 0, TAU); c.stroke(); } }
    else if (o.style === 'water') { c.fillStyle = '#1c7ed6'; c.fillRect(cx - 3, cy - 10, 6, 10); c.fillRect(cx - 3, cy - 10, 12, 5); }
  }
  if (o.boxOnly) { const cx = o.x + o.w / 2; box(c, cx - 8, o.y - 30, 16, 14, 3, '#e0a660', INK, 1.5); c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 8, o.y - 23); c.lineTo(cx + 8, o.y - 23); c.stroke(); }   // 상자만 눌리는 단추
  if (need > 1 || o.load) { const s = 9, gap = 12, x0 = o.x + o.w / 2 - (need - 1) * gap / 2; for (let i = 0; i < need; i++) pip(c, x0 + i * gap, o.y - 14, s, i < o.load ? '#37b24d' : '#f1f3f5', INK); }
}
/* 이 인원에서는 필요 없는 장치 표시 (이미 된 것으로 친다) */
function okMark(c, x, y) { c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = '#8ce99a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 7.5, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = '#2f9e44'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 3.5, y); c.lineTo(x - 0.8, y + 2.8); c.lineTo(x + 3.8, y - 2.6); c.stroke(); }
/* 사람 칸 줄: k칸 가운데 앞의 on칸을 초록으로 (몇 명 / 몇 개가 필요한지) */
function pipRow(c, cx, y, k, on, over, s) { s = s || 9; const gap = s + 3, x0 = cx - (k - 1) * gap / 2; box(c, x0 - s / 2 - 5, y - s - 5, (k - 1) * gap + s + 10, s + 10, 5, over ? '#ffc9c9' : 'rgba(255,255,255,.9)', INK, 1.5); for (let i = 0; i < k; i++) pip(c, x0 + i * gap, y, s, over ? '#fa5252' : i < on ? '#37b24d' : '#dee2e6', INK); }
/* 여러 장치를 '모두 함께' 눌러야 하는 곳(직렬 스위치·공기 구멍·가열판…): 이 인원에서 필요한 개수와 지금 눌린 개수.
   그 장치들이 켜는 전구·불·문 옆에 보여 준다. 밟으면 안 되는 판(합선·풀무·냉각판)을 누가 밟고 있으면 빨간 ✕ */
function drawNeedAll(c, W, n) {
  for (const z of W.relays) {
    if (z.mode !== 'all' || !z.link || z.link.length < 2) continue;
    const L = z.link.map(id => W.byId[id]).filter(q => q && !(q.minN && n < q.minN));
    if (!L.length) continue;
    let at = null;
    for (const o of W.objs) if (o.link && o.link.indexOf(z.id) >= 0) {
      if (o.type === 'bulb') { at = [o.x, o.y + 38]; break; }
      if (!at && o.type === 'fire') at = [o.x + o.w / 2, o.y - 14];
      if (!at && o.type === 'door') at = [o.x + o.w / 2, (o.inv ? o.y : o.y) - 16];
    }
    if (!at) continue;
    const on = L.filter(q => q.type === 'pad' ? q.ok : q.on).length, bad = !!(z.nlink && z.nlink.some(id => W.byId[id] && W.byId[id].on));
    pipRow(c, at[0], at[1], L.length, on, false, 9);
    if (bad) label(c, '✕', at[0] + (L.length - 1) * 6 + 18, at[1] - 4, 15, '#fa5252', '#fff');
  }
}
/* 색 단추: 그 색 친구만 누를 수 있다. 위에 그 친구 얼굴(색·머리 장식)을 띄운다 */
function drawOwnBtn(c, o, t) {
  const s = o.own, ci = s >= 0 ? (curCols ? curCols[s] : s) : -1, col = ci >= 0 ? COL[ci % 6] : '#ced4da', dk = ci >= 0 ? COLD[ci % 6] : '#868e96', up = o.on ? 2 : 6;
  box(c, o.x - 3, o.y - 3, o.w + 6, 5, 2, '#5c636b', INK, 1.5);
  box(c, o.x + 2, o.y - 3 - up, o.w - 4, up + 1, 2, o.on ? dk : col, INK, 1.5);
  c.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 3; k++) c.fillRect(o.x + 10 + k * (o.w - 20) / 2 - 3, o.y - 2 - up, 6, 2);
  const cx = o.x + o.w / 2, cy = o.y - 30 + (o.on ? 0 : Math.sin(t * 4) * 2);
  c.save(); c.translate(cx, cy + 14); c.scale(0.62, 0.62);
  if (s >= 0) guy(c, { x: -PW / 2, y: -PH, slot: s, face: 1, gr: true }, ci, 0, null);
  else { box(c, -12, -28, 24, 25, 9, col, INK, 2.5); label(c, '?', 0, -15, 16, '#fff', INK); }
  c.restore();
}
function bridgeLabel(c, s, x, y, active) {
  const w = 22 + s.length * 13;
  box(c, x - w / 2, y - 13, w, 26, 8, active ? '#fff3bf' : 'rgba(255,255,255,.9)', INK, 2.5);
  label(c, s, x, y, 14, INK, null);
}
function drawDoor(c, o, t) {
  const h = o.h * (1 - o.open);
  if (o.style === 'ice' || o.style === 'bridge') {                    // 얼음 다리 · 빛다리: 녹을수록 옅어진다
    const a = 1 - o.open; if (h < 1 && o.at === undefined) return;
    if (o.style === 'ice') { c.fillStyle = 'rgba(208,235,255,' + (0.55 + 0.4 * a) + ')'; c.fillRect(o.x, o.y, o.w, h); c.strokeStyle = 'rgba(116,192,252,' + a + ')'; c.lineWidth = 2; c.strokeRect(o.x, o.y, o.w, h); c.strokeStyle = 'rgba(255,255,255,.9)'; for (let x = o.x + 14; x < o.x + o.w; x += 46) { c.beginPath(); c.moveTo(x, o.y + 3); c.lineTo(x + 16, o.y + 3); c.stroke(); } }
    else if (o.at !== undefined) {                                       // 별빛 다리: 놓이는 시각이 적혀 있다 (없을 때도 자리는 보인다)
      c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2); c.setLineDash([]);
      if (h >= 1) { c.fillStyle = 'rgba(255,236,153,' + (0.35 + 0.55 * a) + ')'; c.fillRect(o.x, o.y, o.w, h); c.strokeStyle = 'rgba(250,176,5,' + a + ')'; c.lineWidth = 2; c.strokeRect(o.x, o.y, o.w, h); c.fillStyle = 'rgba(255,255,255,.9)'; for (let x = o.x + 10 + ((t * 30) % 28); x < o.x + o.w - 8; x += 28) star5(c, x, o.y + 7, 3.4); }
      bridgeLabel(c, o.goal || SKY.hourStr(o.at), o.x + o.w / 2, o.y - 39, a > 0.5);
      return;
    }
    else { c.fillStyle = 'rgba(102,217,232,' + (0.35 + 0.5 * a) + ')'; c.fillRect(o.x, o.y, o.w, h); c.strokeStyle = 'rgba(21,170,191,' + a + ')'; c.lineWidth = 2; c.strokeRect(o.x, o.y, o.w, h); c.fillStyle = 'rgba(255,255,255,.8)'; for (let x = o.x + ((t * 60) % 24); x < o.x + o.w - 4; x += 24) c.fillRect(x, o.y + 5, 8, 3); }
    return;
  }
  if (o.style === 'glass') {                                             // 유리문: 위로 걷히며 열린다
    if (h < 1) return;
    c.fillStyle = 'rgba(165,216,255,.5)'; c.fillRect(o.x, o.y, o.w, h); c.strokeStyle = '#4dabf7'; c.lineWidth = 2; c.strokeRect(o.x, o.y, o.w, h);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.5; c.beginPath(); for (let yy = o.y + 14; yy < o.y + h - 10; yy += 34) { c.moveTo(o.x + 4, yy + 10); c.lineTo(o.x + o.w - 4, yy); } c.stroke();
    return;
  }
  if (o.style === 'icewall') {
    if (h < 1) return;
    box(c, o.x, o.y + o.h - h, o.w, h, 6, '#d0ebff', '#74c0fc', 2.5);
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(o.x + 12, o.y + o.h - h + 12); c.lineTo(o.x + 20, o.y + o.h - h + 40); c.moveTo(o.x + 40, o.y + o.h - h + 20); c.lineTo(o.x + 46, o.y + o.h - h + 36); c.stroke();
    if (o.open > 0.02) { c.fillStyle = '#74c0fc'; for (let k = 0; k < 4; k++) { const yy = o.y + o.h - h + ((t * 70 + k * 23) % Math.max(10, h)); c.beginPath(); c.arc(o.x + 8 + k * 16, yy, 2.5, 0, TAU); c.fill(); } }
    return;
  }
  box(c, o.x - 4, o.y - 6, o.w + 8, 8, 2, '#495057', INK, 2);
  if (o.style === 'sun') {                                                // 해 문: 해가 떠 있는 동안만 열린다
    const lit = o.open > 0.5, ex = o.x + o.w / 2, ey = o.y - 30;
    box(c, ex - 19, ey - 19, 38, 38, 10, lit ? '#fff3bf' : '#ced4da', INK, 2.5); sunIcon(c, ex, ey, 9, lit ? '#fab005' : '#868e96', t);
    if (h < 1) return;
    box(c, o.x, o.y, o.w, h, 3, '#ffa94d', INK, 2.5); c.save(); rr(c, o.x, o.y, o.w, h, 3); c.clip(); sunIcon(c, ex, o.y + h - 32, 12, '#fff3bf', 0); c.restore();
    return;
  }
  if (h < 1) return;
  c.save(); rr(c, o.x, o.y, o.w, h, 3); c.clip();
  c.fillStyle = '#ffd43b'; c.fillRect(o.x, o.y, o.w, h);
  c.fillStyle = '#343a40'; for (let i = -6; i < 12; i++) { c.beginPath(); const yy = o.y + h - i * 16; c.moveTo(o.x, yy); c.lineTo(o.x + o.w, yy - 14); c.lineTo(o.x + o.w, yy - 22); c.lineTo(o.x, yy - 8); c.closePath(); c.fill(); }
  c.restore(); rr(c, o.x, o.y, o.w, h, 3); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
}
/* 머리 위에 친구가 있거나 표지판에 서면 이름표를 발밑으로 옮긴다.
   한곳에 여럿이 모이면 가까운 빈 줄에 겹치지 않게 놓는다. */
function drawNames(c, v, cx, cy, vw, vh, t) {
  const players = v.people, spots = [], pad = 4;
  for (const p of players) {
    spots.push([p.x-2,p.y-13,p.x+PW+2,p.y+PH]);
    if (p.slot===v.me && v.hint) spots.push([p.x-57,p.y-65,p.x+PW+57,p.y-32]);
  }
  for (const o of v.W.objs) {
    if (o.type !== 'sign') continue;
    const w = o.w || (o.icon === 'drop' ? 92 : 64);
    spots.push([o.x+32-w/2,o.y-61,o.x+32+w/2,o.y-20]);
  }
  const free = (x,y,r) => !spots.some(a => a[0] < x+r && a[2] > x-r && a[1] < y+7 && a[3] > y-7);
  for (let pass=0; pass<2; pass++) for (const p of players) {
    const mine = p.slot === v.me, name = v.names && v.names[p.slot];
    if (mine !== (pass === 0) || (!mine && !name) || p.x + PW < cx || p.x > cx+vw) continue;
    const mx = p.x + PW/2;
    if (mine) {
      const high = free(mx,p.y-22,8), y=(high?p.y-17:p.y+PH+5)+Math.sin(t*5)*1.35, side=high?-1:1;
      polygon(c,[mx-7,y+side*8, mx+7,y+side*8, mx,y],'#ffea4c',INK,1.9);
      spots.push([mx-8,y-9,mx+8,y+9]); continue;
    }
    c.font = '800 11px '+FONT;
    const r=c.measureText(name).width/2+pad, x=YC.clamp(mx,cx+r,cx+vw-r);
    const options = [p.y-22,p.y+PH+11,p.y-38,p.y+PH+27,p.y-54,p.y+PH+43];
    const y = options.find(d => d>cy+9 && d<cy+vh-9 && free(x,d,r));
    if (y === undefined) continue;
    label(c,name,x,y,11,'#fff',INK);
    spots.push([x-r,y-7,x+r,y+7]);
  }
}
/* 혼자 연습: 내가 할 일 표시 */
function drawHint(c, h, me, t, cx, vw) {
  if (!me) return;
  const bob = Math.sin(t * 6) * 3, hx = me.x + PW / 2, hy = me.y - 34 + bob;
  const say = s => {
    c.font = '800 14px '+FONT;
    const w=c.measureText(s).width+22, x=YC.clamp(hx,cx+w/2+3,cx+vw-w/2-3);
    box(c,x-w/2,hy-28,w,25,9,'#f4fff1','#147145',1.9);
    label(c,s,x,hy-15,14,'#155746',null);
  };
  if (h.k === 'go' || h.k === 'jump') {
    const x = Math.max(cx + 30, Math.min(cx + vw - 30, h.x)), y = me.y - 6 + bob;
    c.fillStyle = '#51cf66'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y + 18); c.lineTo(x - 12, y); c.lineTo(x - 5, y); c.lineTo(x - 5, y - 16); c.lineTo(x + 5, y - 16); c.lineTo(x + 5, y); c.lineTo(x + 12, y); c.closePath(); c.fill(); c.stroke();
    if (h.k === 'jump') say('점프!'); else if (Math.abs(h.x - hx) > 40) say(h.x > hx ? '여기로 →' : '← 여기로');
  } else if (h.k === 'push') say(h.dir > 0 ? '→ 밀어요!' : '← 밀어요!');
  else if (h.k === 'turn') say(h.dir > 0 ? '→ 걸어요! (시간이 흘러요)' : '← 걸어요! (시간을 되감아요)');
  else if (h.k === 'door') say('↓ 문으로!');
  else if (h.k === 'wait') say('그대로 서 있어요!');
  else if (h.k === 'idle') say('잠깐 기다려요');
}
function drawWire(c, o, W, t) {
  const on = YC.linkOn(W, o), P = o.pts;
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
  c.strokeStyle = on ? '#ffd43b' : '#868e96'; c.lineWidth = 3; c.stroke();
  if (on) { c.setLineDash([4, 10]); c.lineDashOffset = -t * 40; c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.setLineDash([]); }
}
function drawCell(c, o) {
  box(c, o.x - 18, o.y - 12, 36, 24, 4, '#495057', INK, 2); box(c, o.x + 18, o.y - 5, 5, 10, 1, '#adb5bd', INK, 1.5);
  label(c, '+', o.x + 9, o.y, 12, '#ff8787', null); label(c, '−', o.x - 9, o.y, 12, '#74c0fc', null);
}
function drawBulb(c, o, W, t) {
  const on = YC.linkOn(W, o);
  if (on) { c.fillStyle = 'rgba(255,236,153,.45)'; c.beginPath(); c.arc(o.x, o.y, 30 + Math.sin(t * 6) * 2, 0, TAU); c.fill(); }
  c.fillStyle = on ? '#ffe066' : '#e9ecef'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(o.x, o.y, 13, 0, TAU); c.fill(); c.stroke();
  box(c, o.x - 7, o.y + 11, 14, 8, 2, '#adb5bd', INK, 1.5);
}
function drawFire(c, o, t) {
  const k = 1 - o.out;
  if (k <= 0.02) { c.fillStyle = 'rgba(73,80,87,.5)'; for (let i = 0; i < 4; i++) { const yy = o.y + o.h - ((t * 25 + i * 17) % (o.h * 0.8)); c.beginPath(); c.arc(o.x + o.w * (0.2 + i * 0.2), yy, 5, 0, TAU); c.fill(); } return; }
  const base = o.y + o.h, count = Math.ceil(o.w / 19), step = o.w / count;
  for (let i=0;i<count;i++) {
    const fx=o.x+(i+.5)*step, ph=t*6+i*1.6, hgt=o.h*k*(.85+.15*Math.cos(ph));
    for (let j=0;j<3;j++) {
      const w=step*(.72-j*.19), h=hgt*[1,.74,.39][j], curl=Math.sin(ph+j*.47)*w*.62;
      c.beginPath(); c.moveTo(fx-w,base);
      c.bezierCurveTo(fx-1.3*w,base-h*.49,fx+curl-w,base-h*.56,fx+curl,base-h);
      c.bezierCurveTo(fx+curl,base-h*.76,fx+w*1.4,base-h*.42,fx+w,base);
      fillLine(c,['#f94e36','#ff9329','#ffe753'][j]);
    }
    if (hgt>23) oval(c,fx+3*Math.cos(ph),base-hgt+1.4*Math.sin(ph),1.5,2.6,'#ffcb40');
  }
  if (o.spray && o.out > 0.02) { c.fillStyle = 'rgba(77,171,247,.8)'; for (let i = 0; i < 12; i++) { const px = o.x + ((i * 37 + t * 90) % o.w), py = o.y + ((i * 53 + t * 260) % o.h); c.beginPath(); c.arc(px, py, 2.4, 0, TAU); c.fill(); } }
}
function drawMirror(c, o, W) {
  if (o.opt && !YC.mirrorOn(W, o)) { c.strokeStyle = 'rgba(134,142,150,.5)'; c.setLineDash([4, 4]); c.lineWidth = 2; c.strokeRect(o.x + 4, o.y + 4, 24, 24); c.setLineDash([]); return; }
  const f = YC.mirrorFlip(W, o), cx = o.x + 16, cy = o.y + 16;
  c.save(); c.translate(cx, cy); c.rotate(f === 0 ? -Math.PI / 4 : Math.PI / 4);
  box(c, -20, -4, 40, 8, 3, '#e7f5ff', INK, 2); c.fillStyle = '#a5d8ff'; c.fillRect(-16, -2, 32, 3);
  c.restore();
  c.fillStyle = INK; c.beginPath(); c.arc(cx, cy, 3, 0, TAU); c.fill();
}
function drawSensor(c, o, t) {
  const cx = o.x + 16, cy = o.y + 16;
  if (o.on || o.lit) { c.fillStyle = o.on ? 'rgba(105,219,124,.45)' : 'rgba(255,236,153,.5)'; c.beginPath(); c.arc(cx, cy, 22 + Math.sin(t * 8) * 2, 0, TAU); c.fill(); }
  box(c, o.x + 4, o.y + 4, 24, 24, 6, o.on ? '#69db7c' : o.lit ? '#ffe066' : '#868e96', INK, 2);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, 5, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(cx, cy, 2.4, 0, TAU); c.fill();
}
function drawSource(c, o) {
  box(c, o.x + 2, o.y + 4, 28, 24, 5, '#495057', INK, 2);
  c.fillStyle = '#ffe066'; const d = o.dir | 0; c.beginPath(); c.arc(o.x + 16 + [12, 0, -12, 0][d], o.y + 16 + [0, 10, 0, -10][d], 6, 0, TAU); c.fill(); c.stroke();
}
function drawLift(c, o, W, t) {
  if (o.style === 'balloon') {
    const cx = o.x + o.w / 2, top = o.y - 150, hot = YC.linkOn(W, o) || (o.solo && W.n <= 1 && o.t > 0 && o.t < 1);
    c.save(); c.translate(cx,top);
    c.strokeStyle=INK; c.lineWidth=1.8;
    for (const s of [-1,1]) {
      c.beginPath(); c.moveTo(s*(o.w/2-8),150); c.lineTo(34*s,112); c.stroke();
      c.beginPath(); c.moveTo(15*s,150); c.lineTo(13*s,112); c.stroke();
    }
    c.beginPath(); c.moveTo(-34,112); c.bezierCurveTo(-80,70,-70,0,0,0);
    c.bezierCurveTo(70,0,80,70,34,112); c.closePath(); fillLine(c,'#fe6472',INK,2.7);
    c.save(); c.clip();
    for (const s of [-1,1]) {
      c.save(); c.scale(s,1); c.beginPath();
      c.moveTo(14,0); c.bezierCurveTo(38,23,38,81,17,114); c.lineTo(30,114);
      c.bezierCurveTo(61,67,55,19,28,3); fillLine(c,'#ffe56c'); c.restore();
    }
    c.beginPath(); c.moveTo(39,8); c.bezierCurveTo(66,80,-12,92,-64,57); c.lineTo(-64,115); c.lineTo(65,115); c.lineTo(65,8); fillLine(c,'rgba(159,35,58,.27)');
    oval(c,-28,16,15,6,'rgba(255,255,237,.84)',null,0,-.58); oval(c,-45,29,3,3,'#ffffdc');
    c.fillStyle='#fff6c6'; star5(c,0,45,13);
    c.restore();
    box(c,-34,106,68,7,3,'#ffd270',INK,2);
    if (hot) {
      const f=10+Math.sin(t*25)*3;
      oval(c,0,105,17,21,'rgba(255,216,56,.32)');
      c.beginPath(); c.moveTo(0,112-f*2.2); c.quadraticCurveTo(12,116,0,124); c.quadraticCurveTo(-12,116,0,112-f*2.2); fillLine(c,'#ff922b','#a44316',1.2);
      oval(c,0,115,3,7,'#ffe979');
    }
    c.restore();
    box(c,o.x,o.y,o.w,o.h,4,'#bc723d',INK,2.5);
    box(c,o.x+2,o.y+2,o.w-4,4,2,'#ffc765');
    for (let x=o.x+9;x<o.x+o.w;x+=18) oval(c,x,o.y+8,2.4,2.4,'#fff0ac','#904524',1.2);
    return;
  }
  box(c, o.x, o.y, o.w, o.h, 4, '#adb5bd', INK, 2.5);
  c.fillStyle = '#868e96'; for (let x = o.x + 8; x < o.x + o.w - 8; x += 14) { c.beginPath(); c.moveTo(x, o.y + o.h - 4); c.lineTo(x + 4, o.y + 4); c.lineTo(x + 8, o.y + o.h - 4); c.closePath(); c.fill(); }
}
function drawSaw(c, o) {
  const base = o.base || (o.py + 40);
  c.fillStyle = '#868e96'; c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(o.px, o.py - 2); c.lineTo(o.px - 20, base); c.lineTo(o.px + 20, base); c.closePath(); c.fill(); c.stroke();
  c.save(); c.translate(o.px, o.py); c.rotate(o.th);
  box(c, -o.L, -YC.SAW_TH / 2, o.L * 2, YC.SAW_TH, 4, '#f0b55f', INK, 2.5);
  c.fillStyle = '#c98f3e'; for (let x = -o.L + 14; x < o.L - 6; x += 28) c.fillRect(x, -2, 12, 2.5);
  c.fillStyle = '#e03131'; c.fillRect(-o.L + 3, -YC.SAW_TH / 2 + 2, 10, YC.SAW_TH - 4); c.fillRect(o.L - 13, -YC.SAW_TH / 2 + 2, 10, YC.SAW_TH - 4);
  c.restore();
  c.fillStyle = '#495057'; c.beginPath(); c.arc(o.px, o.py, 4, 0, TAU); c.fill(); c.stroke();
}
function drawPad(c, o, n) {
  const top = o.y + o.comp, shake = o.relT > 0 ? Math.sin(performance.now() / 14) * 1.5 : 0;
  // 용수철
  c.strokeStyle = '#495057'; c.lineWidth = 3; c.lineJoin = 'round';
  for (const sx of [o.x + o.w * 0.28, o.x + o.w * 0.72]) { c.beginPath(); const y0 = top + 10, y1 = o.fy - 3, k = 7; for (let i = 0; i <= k; i++) c.lineTo(sx + (i === 0 || i === k ? 0 : (i % 2 ? 9 : -9)) + shake, y0 + (y1 - y0) * i / k); c.stroke(); }
  box(c, o.x - 2, o.fy - 5, o.w + 4, 5, 2, '#5c636b', INK, 1.5);
  box(c, o.x + shake, top, o.w, 11, 4, o.mode === 'scale' ? (o.ok ? '#40c057' : '#74c0fc') : '#ff922b', INK, 2.5);
  if (o.mode === 'scale' && o.minN && n < o.minN) { okMark(c, o.x + o.w / 2, o.y - 36); return; }   // 이 인원에서는 필요 없는 저울
  if (o.mode !== 'scale' && n > 1) {                                                      // 발사대: 태울 한 명을 뺀 나머지가 모두 '동시에' 뛰어야 한다 (판 위 사람이 많으면 칸도 는다, 초록 = 지금 판 위에서 뛸 사람)
    const j = Math.max(0, (o.load | 0) - 1), k = Math.max(YC.launchNeed(n, 99, o.nsub), j);
    pipRow(c, o.x + o.w / 2 - 22, o.y - 44, k, j, false, 9); label(c, '동시에!', o.x + o.w / 2 + (k - 1) * 6 + 18, o.y - 48, 12, INK, '#fff', 'left');
  }
  if (o.mode === 'scale') {                                                                // 저울: 필요한 무게만큼 사람 칸
    const want = o.want || YC.needOf(o.eq, n), s = 10, gap = 13, x0 = o.x + o.w / 2 - (want - 1) * gap / 2, y = o.y - 46;
    box(c, x0 - s / 2 - 6, y - s - 6, (want - 1) * gap + s + 12, s + 12, 6, o.load > want ? '#ffc9c9' : 'rgba(255,255,255,.9)', INK, 1.5);
    for (let i = 0; i < want; i++) pip(c, x0 + i * gap, y, s, o.load > want ? '#fa5252' : i < o.load ? '#37b24d' : '#dee2e6', INK);
    if (o.load > want) label(c, '+' + (o.load - want), x0 + (want - 1) * gap + 22, y - 5, 13, '#fa5252', '#fff');
  } else if (o.load) {                                                                     // 발사대: 얼마나 눌렸나
    const k = Math.min(1, o.comp / o.maxc), x = o.x + o.w + 7;
    box(c, x, o.y - 2, 7, o.maxc + 4, 3, '#fff', INK, 1.5); c.fillStyle = k > 0.95 ? '#37b24d' : '#ffa94d'; c.fillRect(x + 1.5, o.y + o.maxc - k * o.maxc, 4, k * o.maxc);
  }
}
function drawRaft(c, o) {
  const x = o.x, y = o.y, w = o.w;
  c.strokeStyle = INK; c.lineWidth = 2.5;
  for (let i = 0; i < 2; i++) { rr(c, x, y + i * 8, w, 9, 4.5); c.fillStyle = i ? '#b9772f' : '#d9944a'; c.fill(); c.stroke(); }
  c.fillStyle = '#8d5a22'; for (let lx = x + 14; lx < x + w - 8; lx += 26) c.fillRect(lx, y + 1, 4, 15);
  c.fillStyle = '#fff3bf'; c.beginPath(); c.arc(x + 5, y + 4.5, 2.5, 0, TAU); c.arc(x + w - 5, y + 4.5, 2.5, 0, TAU); c.fill();
  // 실은 무게 표시
  const cap = YC.raftCap(o, o._n || 2);
  { const s = 9, gap = 12, x0 = x + w / 2 - (cap - 1) * gap / 2; for (let i = 0; i < Math.max(cap, o.load | 0); i++) pip(c, x0 + i * gap, y + 32, s, i >= cap ? '#fa5252' : i < o.load ? '#37b24d' : '#dee2e6', INK); }   // 딱 맞아야 하는 무게 (늘 보이게)
}
function drawKey(c, o, t) {
  if (o.used) return;
  const bob = o.hd < 0 ? Math.sin(t * 3) * 3 : 0;
  c.save(); c.translate(o.x + 11, o.y + 14 + bob); c.rotate(o.hd < 0 ? Math.sin(t * 2) * 0.15 : -0.5);
  c.strokeStyle = INK; c.lineWidth = 2; c.fillStyle = '#ffd43b';
  c.beginPath(); c.arc(-6, 0, 6, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff9db'; c.beginPath(); c.arc(-6, 0, 2.2, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#ffd43b'; c.beginPath(); c.moveTo(0, -2.2); c.lineTo(13, -2.2); c.lineTo(13, 6); c.lineTo(10, 6); c.lineTo(10, 2.2); c.lineTo(7, 2.2); c.lineTo(7, 5); c.lineTo(4, 5); c.lineTo(4, 2.2); c.lineTo(0, 2.2); c.closePath(); c.fill(); c.stroke();
  c.restore();
  if (o.hd < 0) { c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1, r = 15 + Math.sin(t * 3 + i) * 3; c.beginPath(); c.arc(o.x + 11 + Math.cos(a) * r, o.y + 14 + Math.sin(a) * r * 0.7, 1.6, 0, TAU); c.fill(); } }
}
function drawExit(c, o, t) {
  const x = o.x, y = o.y, w = o.w, h = o.h, mx = x + w / 2;
  c.save(); c.lineJoin = 'round';
  const arch = (off, fill) => {
    c.beginPath(); c.moveTo(x+off,y+h); c.lineTo(x+off,y+17);
    c.quadraticCurveTo(x+off,y+off,mx,y+off); c.quadraticCurveTo(x+w-off,y+off,x+w-off,y+17);
    c.lineTo(x+w-off,y+h); c.closePath(); fillLine(c,fill,INK,2.25);
  };
  arch(-6, '#ed9c56'); arch(2, o.open ? '#193850' : '#a26145');
  for (const sx of [x-7, x+w-3]) box(c, sx, y+h-10, 10, 10, 2, '#ffe790', INK, 1.9);
  if (o.open) {
    const g = c.createLinearGradient(0,y+5,0,y+h); g.addColorStop(0,'#30406d'); g.addColorStop(1,'#43ddc6');
    arch(2,g);
    c.fillStyle = '#fff2a0';
    for (let i=0;i<5;i++) star5(c, mx + Math.cos(i*2.65+t)*13, y+h-7-((i*13+t*15)%(h-16)), i%2?3:2);
    polygon(c,[mx-7,y+29, mx+1,y+29,mx+1,y+24,mx+10,y+33,mx+1,y+42,mx+1,y+37,mx-7,y+37],'#fffde5',INK,1.6);
  } else {
    for (const dx of [-9,0,9]) box(c,mx+dx,y+8,1.6,h-10,1,'#804532');
    oval(c,mx,y+h*.54,12,12,'#ffe05c',INK,2);
    oval(c,mx,y+h*.54-2,3.8,3.8,INK); box(c,mx-2,y+h*.54,4,7,1,INK);
  }
  box(c,mx-6,y-8,12,13,3,'#ffd447',INK,2);
  c.restore();
}
function drawFlag(c, o, on, t) {
  c.save(); c.translate(o.x+10, o.y);
  box(c,-2.2,-47,4.4,47,2,'#fab365',INK,1.9);
  const dy = Math.sin(t*3 + o.idx)*2;
  c.beginPath(); c.moveTo(2,-46); c.quadraticCurveTo(12,-51,27,-41+dy);
  c.quadraticCurveTo(15,-40+dy,2,-28); c.closePath();
  fillLine(c,on?'#20cf85':'#ff5568',INK,2);
  if (on) {
    c.strokeStyle = '#fff'; c.lineWidth = 2.2; c.lineCap='round';
    c.beginPath(); c.moveTo(5,-38); c.lineTo(8,-36); c.lineTo(14,-43); c.stroke();
  } else { c.fillStyle='#fff6e2'; star5(c,9,-39.5,4.5); }
  oval(c,0,-49,4.3,4.3,'#ffca40',INK,1.8); oval(c,-1,-50,1.8,1.3,'#fffbda');
  c.restore();
}
function drawSign(c, o, n, W) {
  const w = o.w || (o.icon === 'drop' ? 92 : 64), x = o.x - (w - 64) / 2, y = o.y, h = 40;
  c.strokeStyle = INK; c.lineWidth = 2.5; c.fillStyle = '#a8703d'; c.fillRect(x + w / 2 - 3, y - 20, 6, 20); c.strokeRect(x + w / 2 - 3, y - 20, 6, 20);
  box(c, x, y - 20 - h, w, h, 6, '#fff4d6', INK, 2.5);
  const cx = x + w / 2, cy = y - 20 - h / 2;
  switch (o.icon) {
    case 'stack3': if (n >= 3) { pip(c, cx - 10, cy + 17, 10, '#74c0fc'); pip(c, cx - 10, cy + 7, 10, '#ffd43b'); pip(c, cx - 10, cy - 3, 10, '#ff8787'); arrow(c, cx + 8, cy + 10, 20, 1, '#40c057', 4); c.save(); c.translate(cx + 14, cy + 2); c.rotate(-Math.PI / 2); arrow(c, 0, 0, 14, 1, '#40c057', 4); c.restore(); break; }   // 셋이 탑 쌓기 (둘 이하면 아래 그림)
    // falls through
    case 'stack': pip(c, cx - 10, cy + 14, 12, '#74c0fc'); pip(c, cx - 10, cy + 2, 12, '#ff8787'); arrow(c, cx + 8, cy + 10, 20, 1, '#40c057', 4); c.save(); c.translate(cx + 14, cy + 2); c.rotate(-Math.PI / 2); arrow(c, 0, 0, 14, 1, '#40c057', 4); c.restore(); break;
    case 'push': { const k = YC.needOf(o.need || 'most', n); for (let i = 0; i < Math.min(k, 3); i++) pip(c, cx - 22 + i * 9, cy + 9, 9, '#ff8787'); arrow(c, cx - 2, cy + 3, 13, 1, '#fa5252', 4); box(c, cx + 13, cy - 7, 15, 15, 3, '#e0a660', INK, 1.5); break; }
    case 'drop': { const sw = W && W.saws.find(q => q.launchV), k = sw ? YC.launchNeed(n, sw.nmax, sw.nsub) : Math.max(1, n - 1); for (let i = 0; i < Math.min(k, 3); i++) { pip(c, cx - 34 + i * 11, cy - 2, 10, '#ff8787'); } c.save(); c.translate(cx - 23, cy + 1); c.rotate(Math.PI / 2); arrow(c, 0, 0, 13, 1, '#fa5252', 4); c.restore(); label(c, '동시에!', cx + 20, cy, 12, INK, null); break; }
    case 'ice': label(c, '미끌!', cx, cy, 15, '#1c7ed6', null); break;
    default: label(c, o.txt || '', cx, cy, o.size || 13, INK, null);
  }
}

/* ───────── 하늘 편 ───────── */
const SKY = YC.SKY, RAD = Math.PI / 180;
const mixc = (a, b, k) => 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * k) + ',' + Math.round(a[1] + (b[1] - a[1]) * k) + ',' + Math.round(a[2] + (b[2] - a[2]) * k) + ')';
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function star5(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
function sunIcon(c, x, y, r, col, t) { c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + (t || 0) * 0.5; c.beginPath(); c.moveTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3)); c.lineTo(x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7)); c.stroke(); } c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function moonIcon(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0.35 * Math.PI, 1.65 * Math.PI); c.arc(x + r * 0.55, y, r * 0.8, 1.42 * Math.PI, 0.58 * Math.PI, true); c.closePath(); c.fill(); }
/* 공전 모형은 북쪽에서 내려다본 모습이다. 오른쪽은 지구에서 본 모습. */
function earth(c, x, y, r, angle) {
  c.save(); c.translate(x, y);
  oval(c, 0, 0, r, r, '#50c8ff', '#c5f4ff', 2);
  oval(c, -r*.32, -r*.33, r*.48, r*.32, '#a9e873', null, 0, -.4);
  oval(c, r*.24, r*.28, r*.3, r*.55, '#80dd98', null, 0, .6);
  c.rotate(angle); c.beginPath(); c.arc(0, 0, r, Math.PI/2, Math.PI*1.5); fillLine(c, 'rgba(9,26,87,.6)');
  c.restore();
}
function phaseDisk(c, x, y, r, angle) {
  // 상현 쪽은 오른쪽, 하현 쪽은 왼쪽이 밝다. 경계는 태양과 달의 각도에 따라 타원이 된다.
  c.save(); c.translate(x, y);
  if (angle > 180) c.scale(-1, 1);
  oval(c, 0, 0, r, r, '#293567', '#afbae0', 1.5);
  const cos = Math.cos(angle * RAD);
  c.beginPath(); c.arc(0, 0, r, -Math.PI/2, Math.PI/2);
  c.ellipse(0, 0, r * Math.abs(cos), r, 0, Math.PI/2, -Math.PI/2, cos >= 0);
  fillLine(c, '#fff1b0');
  if (r > 20) {
    c.clip();
    for (const [u,v,s] of [[-.45,-.28,.23],[.31,.4,.18],[.53,-.36,.13],[-.21,.61,.09],[.07,-.6,.08]])
      oval(c, u*r, v*r, s*r, s*r, '#efda96');
  }
  c.restore();
}
function drawCalendar(c, k, x, y, t) {
  const solar = k.mode === 'orbit', gold = '#ffe072', pale = '#c4d9ff';
  const angle = solar ? SKY.sunLon(k.day) + 180 : SKY.moonAngle(k.lun);
  const pos = (a, r) => [r * Math.cos(a * RAD), -r * Math.sin(a * RAD)];
  const [px, py] = pos(angle, 62);
  c.save(); c.translate(x - 111, y);
  oval(c, 0, 0, 62, 62, null, '#7991cd', 1.6);
  const step = solar ? 30 : 45;
  for (let i = 0; i < 360; i += step) {
    const a = i + (solar ? SKY.zc(0) : 0);
    oval(c, ...pos(a, 62), 3, 3, pale);
    if (solar) { c.fillStyle = '#fff1bc'; star5(c, ...pos(a, 90), 4); }
  }
  // 공전 방향
  c.beginPath(); c.moveTo(-39,-49); c.lineTo(-28,-49); c.lineTo(-34,-58); fillLine(c, pale);
  let name, caption;
  if (solar) {
    const lon = angle + (k.hr - 24) * 15, fig = SKY.ZFIG[SKY.southStar(k.day, k.hr)];
    const [dx, dy] = pos(lon, 90);
    c.beginPath(); c.moveTo(px, py); c.lineTo(dx, dy); c.strokeStyle = gold; c.lineWidth = 2; c.stroke();
    c.fillStyle = gold; star5(c, dx, dy, 9);
    oval(c, 0, 0, 29, 29, 'rgba(255,185,66,.15)');
    sunIcon(c, 0, 0, 15, gold, t);
    earth(c, px, py, 12, Math.PI - angle * RAD);
    // 각 별자리의 실제 별들을 확대해 같은 크기 안에 그린다.
    const bounds = i => { const a = fig.p.map(p => p[i]); return [Math.min(...a), Math.max(...a)]; };
    const [l,r] = bounds(0), [b,h] = bounds(1), sc = Math.min(128/(r-l), 90/(h-b));
    const P = fig.p.map(([u,v]) => ({ x: 226 + ((l+r)/2-u)*sc, y: ((b+h)/2-v)*sc }));
    skyLines(c, P, fig.l, 1, true);
    P.forEach((p,i) => skyDot(c, p.x, p.y, fig.p[i][2], 1, true));
    name = fig.ko; caption = SKY.hourStr(k.hr) + '에 남중';
  } else {
    for (const dy of [-20,0,20]) arrow(c, 134, dy, 41, -1, gold, 3);
    label(c, '햇빛', 114, -40, 13, gold, INK);
    earth(c, 0, 0, 17, 0);
    phaseDisk(c, px, py, 11, 90);
    phaseDisk(c, 226, 0, 46, angle);
    name = SKY.phaseName(k.lun);
    caption = SKY.hourStr(SKY.moonRise(k.lun)) + '에 뜸';
  }
  label(c, solar ? '지구의 공전  ·  1년' : '달의 위상  ·  약 29.5일', 0, 104, 15, pale, INK);
  label(c, name, 226, 73, 21, gold, INK);
  label(c, caption, 226, 98, 16, '#fff', INK);
  c.restore();
}
/* 시각을 30분 단위로 (쳇바퀴 시계) */
function clockStr(hr) { return SKY.hourStr(Math.round(hr * 2) / 2); }
/* 지금 방의 낮·밤: nt 0 낮 ~ 1 밤, tw 노을 */
function skyAmb(k) {
  if (!k) return { nt: 0, tw: 0 };
  const nt = SKY.night(k.hr); if (k.mode === 'polar') return { nt: nt, tw: 0 };
  const alt = Math.cos((k.hr - 12) * 15 * RAD); return { nt: nt, tw: YC.clamp(1 - Math.abs(alt) / 0.3, 0, 1) };
}
/* 별 그림 한 점: 밤에는 밝게, 낮에는 흐리게 (낮에도 그 자리에 있다) */
function skyDot(c, x, y, mag, nt, hi) {
  const r = mag <= 1 ? 3.4 : mag === 2 ? 2.6 : 2;
  if (nt > 0.5) { c.fillStyle = 'rgba(255,247,214,' + (hi ? 1 : 0.55) * nt + ')'; if (hi && mag <= 2) { c.globalAlpha = 0.25 * nt; c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fill(); c.globalAlpha = 1; } }
  else c.fillStyle = 'rgba(60,84,130,' + (hi ? 0.34 : 0.18) + ')';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function skyLines(c, P, L, nt, hi) {
  c.strokeStyle = nt > 0.5 ? 'rgba(170,200,255,' + (hi ? 0.6 : 0.28) * nt + ')' : 'rgba(60,84,130,' + (hi ? 0.26 : 0.13) + ')'; c.lineWidth = 1.6; c.lineJoin = 'round';
  for (const ln of L) { c.beginPath(); let pen = false; for (const i of ln) { const p = P[i]; if (!p) { pen = false; continue; } if (pen) c.lineTo(p.x, p.y); else { c.moveTo(p.x, p.y); pen = true; } } c.stroke(); }
}
function compass(c, x, y, s) { box(c, x - 13, y - 13, 26, 26, 8, 'rgba(255,255,255,.92)', INK, 2.5); label(c, s, x, y + 0.5, 14, INK, null); }
/* 남쪽 하늘 방: 하늘 띠, 해, 황도 12궁 */
function drawArchSky(c, W, k, t, nt) {
  const cx = k.cx, gy = k.gy;
  c.save(); c.beginPath(); c.rect(cx - k.rx - 200, -200, k.rx * 2 + 400, gy + 200); c.clip();                 // 지평선 아래는 보이지 않는다
  c.setLineDash([3, 10]); c.lineWidth = 2; c.strokeStyle = nt > 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(43,33,24,.16)'; c.beginPath(); c.ellipse(cx, gy, k.rx, k.ry, 0, Math.PI, TAU); c.stroke(); c.setLineDash([]);
  // 해: 정오에 꼭대기, 저녁 6시에 서쪽 지평선
  const hs = SKY.sunH(k.hr);
  if (Math.abs(hs) < 100) {
    const p = SKY.arch(k, hs, 0);
    c.fillStyle = 'rgba(255,224,102,.28)'; c.beginPath(); c.arc(p.x, p.y, 44 + Math.sin(t * 2) * 2, 0, TAU); c.fill();
    sunIcon(c, p.x, p.y, 21, '#ffd43b', t); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x, p.y, 21, 0, TAU); c.stroke();
  }
  // 별자리 (발판이 있는 별자리는 또렷하게)
  for (const id of SKY.ZOD) {
    const f = SKY.ZFIG[id], lon = SKY.lonOf(id), Hc = SKY.hourAngle(lon, k.day, k.hr); if (Math.abs(Hc) > 118) continue;
    const hi = !!k.all || (k.cons && k.cons.indexOf(id) >= 0), P = [];
    for (const q of f.p) { const H = SKY.hourAngle(lon + q[0], k.day, k.hr); P.push(Math.abs(H) < 91 ? SKY.arch(k, H, q[1]) : null); }
    skyLines(c, P, f.l, nt, hi);
    f.p.forEach((q, i) => { if (P[i]) skyDot(c, P[i].x, P[i].y, q[2], nt, hi); });
    if (Math.abs(Hc) < 84 && (hi || nt > 0.5)) {
      const q = SKY.arch(k,Hc,-4.8);
      // 이름이 별 발판이나 해에 가려지면 하늘 띠 안쪽으로 비켜 쓴다.
      if (hi) {
        const side = Math.sign(cx-q.x);
        if (Math.abs(Hc-hs)<11) q.y+=20;
        for (let i=0;i<3 && W.stars.some(p => p.sky===k.id && p.up && Math.abs(p.x+p.w/2-q.x)<p.w/2+31 && Math.abs(p.y+p.h/2-q.y)<p.h/2+11);i++) {
          q.x+=side*14; q.y+=q.y<gy-36?14:-13;
        }
      }
      label(c,f.ko,q.x,q.y,12,nt>.5 ? (hi?'#fff':'rgba(255,255,255,.6)') : 'rgba(50,71,119,.68)', nt>.5 && hi?'rgba(11,20,55,.8)':null);
    }
  }
  c.restore();
  compass(c, cx - k.rx, gy - 18, '동'); compass(c, cx + k.rx, gy - 18, '서');
}
/* 북쪽 하늘 방: 북극성, 눈금 고리(한 눈금 = 15° = 1시간), 북두칠성과 카시오페이아자리 */
function drawPolarSky(c, W, k, t, nt) {
  const cx = k.cx, cy = k.cy, gy = k.gy, R = k.ring;
  c.save(); c.beginPath(); c.rect(cx - R - 120, -200, R * 2 + 240, gy + 200); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
  for (let i = 0; i < 24; i++) { const a = i * 15 * RAD, big = i % 6 === 0, r1 = R + (big ? 9 : 5); c.strokeStyle = 'rgba(255,255,255,' + (big ? 0.75 : 0.45) + ')'; c.lineWidth = big ? 3 : 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 5), cy - Math.sin(a) * (R - 5)); c.lineTo(cx + Math.cos(a) * r1, cy - Math.sin(a) * r1); c.stroke(); }
  { const low = cy + R + 24 < gy, a0 = (low ? 205 : 112) * RAD, a1 = (low ? 250 : 150) * RAD, rr0 = R + 20; c.strokeStyle = 'rgba(255,236,153,.8)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, rr0, -a0, -a1, true); c.stroke();        // 도는 방향 (시계 반대 방향)
    const ex = cx + Math.cos(a1) * rr0, ey = cy - Math.sin(a1) * rr0, d = a1 + Math.PI / 2; c.fillStyle = 'rgba(255,236,153,.9)'; c.beginPath(); c.moveTo(ex + Math.cos(d) * 9, ey - Math.sin(d) * 9); c.lineTo(ex + Math.cos(d + 2.5) * 8, ey - Math.sin(d + 2.5) * 8); c.lineTo(ex + Math.cos(d - 2.5) * 8, ey - Math.sin(d - 2.5) * 8); c.closePath(); c.fill(); }
  let ptr = null;
  for (const g of k.figs || []) {
    const f = SKY.PFIG[g.id], P = [];
    for (let i = 0; i < f.p.length; i++) { const q = SKY.polarStar(k, g, i), p = SKY.polar(k, q.ang, q.rad); p.ang = q.ang; P.push(p.y < gy - 2 ? p : null); }
    skyLines(c, P, f.l, 1, true);
    f.p.forEach((q, i) => { if (P[i]) skyDot(c, P[i].x, P[i].y, q[2], 1, true); });
    let sx = 0, sy = 0, m = 0; for (const p of P) if (p) { sx += p.x; sy += p.y; m++; }
    if (m) {
      const mx = sx / m, my = sy / m, dx = mx - cx, dy = my - cy, L = Math.hypot(dx, dy) || 1;
      let lx = mx + dx / L * 34, ly = my + dy / L * 26;
      if (ly > gy - 16) { lx = mx - dx / L * 20; ly = my - dy / L * 44; }            // 땅에 가려질 자리면 안쪽(북극성 쪽)에 쓴다
      label(c, f.ko, lx, ly, 12, 'rgba(255,255,255,.95)', 'rgba(11,20,55,.8)');
    }
    if (g.id === 'uma' && P[0] && P[1]) ptr = (P[0].ang + P[1].ang) / 2;
  }
  if (k.ptr && ptr !== null) {                                              // 국자 끝 두 별을 이으면 북극성: 그 줄이 시곗바늘이다
    const a = ptr * RAD; c.setLineDash([5, 7]); c.strokeStyle = 'rgba(255,236,153,.85)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx + Math.cos(a) * 12, cy - Math.sin(a) * 12); c.lineTo(cx + Math.cos(a) * (R - 8), cy - Math.sin(a) * (R - 8)); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#ffe066'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(cx + Math.cos(a) * R, cy - Math.sin(a) * R, 6, 0, TAU); c.fill(); c.stroke();
    const h = k.vars.hr.home, ha = (270 + 15 * (h - k.hr0)) * RAD, hx = cx + Math.cos(ha) * (R + 30), hy = cy - Math.sin(ha) * (R + 30), s = '처음 ' + SKY.hourStr(h);      // 처음 시각의 눈금
    box(c, hx - 44, hy - 12, 88, 24, 8, 'rgba(255,255,255,.92)', INK, 2); label(c, s, hx, hy + 0.5, 12, INK, null);
  }
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(cx, cy, 13 + Math.sin(t * 3) * 1.5, 0, TAU); c.fill();
  c.fillStyle = '#fff7d6'; star5(c, cx, cy, 8); label(c, '북극성', cx, cy - 20, 12, 'rgba(255,255,255,.95)', 'rgba(11,20,55,.8)');
  c.restore();
  compass(c, cx, gy - 18, '북');
}
/* 별 발판: 밤에 지평선 위에 있을 때만 딛고 설 수 있다. 낮에는 자리만 흐리게 보인다 */
function drawStarPad(c, o, k, t) {
  if (!o.up) return;
  const x = o.x, y = o.y, w = o.w, h = o.h;
  if (!o.vis) { c.setLineDash([5, 5]); c.strokeStyle = 'rgba(43,33,24,.3)'; c.lineWidth = 2; rr(c, x + 1, y + 1, w - 2, h - 2, 5); c.stroke(); c.setLineDash([]); return; }
  const d = SKY.mod(k.hr, 24), warn = k.mode !== 'polar' && ((d > 4.9 && d < 6) || (d > 18 && d < 18.5)) && Math.sin(t * 22) > 0;      // 해 뜨기 직전: 깜빡인다 (곧 사라진다)
  c.fillStyle = 'rgba(255,236,153,.3)'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2 + 10, h / 2 + 9, 0, 0, TAU); c.fill();
  box(c, x, y, w, h, 6, warn ? '#fff9db' : '#ffe066', INK, 2.5);
  c.fillStyle = '#fff'; star5(c, x + w / 2, y + h / 2, 4.4); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x + 7, y + 2.5, 9, 2.5); c.fillRect(x + w - 16, y + 2.5, 9, 2.5);
}
/* 쳇바퀴: 기둥 위의 발판. 그 위에서 걸으면 하늘이 돈다 */
function drawWheel(c, o, W, n, t) {
  if (o.maxN && n > o.maxN) return;
  const k = W.byId[o.sky], x = o.x, y = o.y, w = o.w, by = o.base, v = k ? k[o.v || 'hr'] : 0, cxw = x + w / 2;
  c.strokeStyle = INK; c.lineWidth = 2.5; c.lineJoin = 'round';
  for (const px of [x + 12, x + w - 18]) { c.fillStyle = '#a8703d'; c.fillRect(px, y + 10, 6, by - y - 10); c.strokeRect(px, y + 10, 6, by - y - 10); }
  c.beginPath(); c.moveTo(x + 15, y + 24); c.lineTo(x + w - 15, by - 8); c.moveTo(x + w - 15, y + 24); c.lineTo(x + 15, by - 8); c.strokeStyle = '#8d5a22'; c.lineWidth = 3; c.stroke();
  // 굴대 둘 (하늘이 도는 만큼 돈다)
  const dial = v / (k.vars[o.v].snap || 1);
  box(c, x, y, w, o.h, 7, '#d9944a', INK, 2.5);
  for (const gx of [x + 9, x + w - 9]) { c.fillStyle = '#f0b55f'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(gx, y + 7, 10, 0, TAU); c.fill(); c.stroke(); const a = dial * 2.4; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 3; i++) { const q = a + i * TAU / 3; c.moveTo(gx, y + 7); c.lineTo(gx + Math.cos(q) * 8, y + 7 + Math.sin(q) * 8); } c.stroke(); }
  c.fillStyle = '#8d5a22'; for (let i = 0; i < 4; i++) { const q = ((i * 16 - dial * 30) % 64 + 64) % 64; c.fillRect(x + 20 + q * (w - 46) / 64, y + 3, 3, o.h - 6); }      // 발판 위의 줄무늬가 흘러간다
  if (o.net) { const d = Math.sign(o.net) * (o.dir || 1); arrow(c, cxw - d * 15, y + o.h + 14, 30, d, o.on ? '#ffd43b' : '#ced4da', 6); }
  // 시계: 이 방의 시각
  if (k && !k.noClock) {
    const nt = SKY.night(k.hr), bx = cxw - 60, byy = y - 92;
    c.strokeStyle = nt >= 0.5 ? '#aab4d8' : INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + w - 4, y + 2); c.lineTo(x + w + 8, y - 6); c.lineTo(x + w + 8, byy + 16); c.stroke();
    box(c, bx, byy, 120, 30, 9, nt >= 0.5 ? '#1c2a5e' : '#fff9db', nt >= 0.5 ? '#aab4d8' : INK, 2.5);
    if (o.v === 'day') {
      const {m,d} = SKY.mdOf(k.day);
      earth(c, bx + 17, byy + 15, 8, 0);
      label(c, m + '월 ' + d + '일', bx + 70, byy + 16, 14, '#fff');
      return;
    }
    if (o.v === 'lun') {
      phaseDisk(c, bx + 17, byy + 15, 9, SKY.moonAngle(k.lun));
      label(c, '삭 이후 ' + (Math.round(k.lun * 10) / 10) + '일', bx + 70, byy + 16, 13, '#fff');
      return;
    }
    if (nt >= 0.5) moonIcon(c, bx + 17, byy + 15, 8, '#ffe066'); else sunIcon(c, bx + 17, byy + 15, 4.5, '#fab005', 0);
    label(c, clockStr(k.hr), bx + 72, byy + 16, 13, nt >= 0.5 ? '#fff' : INK, null);
  }
}

/* ───────── 원경 ─────────
   움직이는 구름은 따로 그리고, 산·마을·나무는 한 번만 그려서 카메라보다 느리게 흘려 보낸다.
   하늘 편에서는 실제로 계산한 해와 별이 또렷하게 보이도록 배경의 해와 장식을 생략한다. */
const LAND = {
  // 하늘 위·아래, 먼 산, 가까운 언덕, 나뭇잎의 밝은 면과 그늘
  push:    ['#49cafa','#ecfff0','#8ed5e1','#a3e8ac','#96db77','#4ab99c'],
  ice:     ['#74b5ee','#fffbf3','#a1c8ed','#b5e7ed','#e1fbfc','#739fbe'],
  saw:     ['#57d5f4','#fff8c9','#8bd6d0','#d4e795','#ffd363','#d9985f'],
  spring:  ['#69c5ff','#ffe8ec','#d5bfdf','#a0e4cb','#ffc0d3','#e094b6'],
  raft:    ['#40c4ee','#defff0','#86d9d4','#67cde2','#8ce096','#52b9ad'],
  circuit: ['#818ad4','#ffeaba','#b6afda','#95a8cf','#98dbcd','#729cb5'],
  fire:    ['#ff986b','#fff1b4','#f4bb80','#e79c77','#e6b26a','#cc7f6b'],
  balloon: ['#4ab8fc','#fff4d0','#79cde4','#a5e9d6','#a1df94','#57c1ab'],
  freeze:  ['#8578d7','#ebfaff','#b5b8e8','#bde3f2','#f7ffff','#8393bf'],
  light:   ['#689dec','#fffbc6','#abccdf','#90dcdb','#95dfb0','#5bafbc']
};
const VIEW_TILE = 1344;
function polygon(c, pts, fill, edge, lw) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); fillLine(c, fill, edge, lw);
}
function cloud(c, x, y, size) {
  c.save(); c.translate(x, y); c.scale(size, size);
  c.beginPath(); c.moveTo(-104, 3); c.quadraticCurveTo(-101, -2, -81, -3);
  c.quadraticCurveTo(-79, -23, -57, -20); c.quadraticCurveTo(-51, -40, -27, -35);
  c.bezierCurveTo(-14, -81, 54, -69, 55, -24);
  c.quadraticCurveTo(72, -24, 77, -11); c.quadraticCurveTo(95, -10, 99, 0);
  c.bezierCurveTo(70, 6, 31, 21, -104, 3); fillLine(c, '#fffcf0');
  c.clip(); c.beginPath(); c.moveTo(-104, 5);
  c.quadraticCurveTo(-75, -9, -67, -6); c.quadraticCurveTo(-62, -13, -49, -5);
  c.quadraticCurveTo(-31, -27, -10, -18); c.quadraticCurveTo(8, -47, 27, -32);
  c.quadraticCurveTo(35, -47, 54, -48); c.lineTo(81, -15);
  c.quadraticCurveTo(60, -19, 45, 0); c.quadraticCurveTo(59, -12, 89, -6); c.lineTo(112, 5);
  c.lineTo(112, 20); c.lineTo(-104, 20); fillLine(c, '#c0edff');
  oval(c, 22, 4, 31, 8, 'rgba(149,216,252,.48)', null, 0, -.16); c.restore();
  oval(c, x - 84 * size, y + 10 * size, 29 * size, 2 * size, '#fffcef');
  oval(c, x + 116 * size, y - 3 * size, 12 * size, 1.7 * size, '#fffcf0');
}
function distantTree(c, x, y, s, pal, snow) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (snow) {
    for (let i = 0; i < 3; i++) {
      const w = 13 - i * 2, b = -i * 11;
      polygon(c, [-w,b, 0,b-24, w,b], pal[5]); polygon(c, [-w,b-4, 0,b-24, w/2,b-4, 0,b-7], pal[4]);
    }
  } else {
    c.fillStyle = pal[5]; c.fillRect(-2, -20, 4, 22);
    for (let i = 0; i < 5; i++) {
      const dx = [9, -7, 2, -3, -12][i], dy = [-18, -16, -25, -31, -24][i];
      oval(c, dx, dy, 10, 11, pal[5]); oval(c, dx - 1, dy - 3, 9, 8, pal[4]);
    }
    oval(c, -7, -37, 4, 1.8, '#fff8ac', null, 0, -.5);
  }
  c.restore();
}
function panorama(id, pal) {
  const cv = document.createElement('canvas');
  cv.width = VIEW_TILE; cv.height = 406;
  const d = cv.getContext('2d'), snow = id === 'ice' || id === 'freeze', town = id === 'circuit' || id === 'fire';
  const h = cv.height, coast = id === 'raft';
  // 맨 뒤 봉우리와 명암
  for (let i = -1; i < 10; i++) {
    const x = i * 168 + 40, y = (snow ? 28 : 108) + 95 * hash((i + 8) % 8, 7);
    if (snow) {
      polygon(d, [x-180,h, x-84,y+86, x,y, x+135,y+171, x+210,h], pal[2]);
      polygon(d, [x,y, x+135,y+171, x+164,h, x-23,h, x+14,y+91, x-6,y+55], 'rgba(84,105,178,.26)');
      polygon(d, [x-72,y+74, x,y, x+49,y+62, x+8,y+31, x-2,y+61, x-14,y+42, x-46,y+82, x-39,y+56], '#efffff');
    } else {
      d.beginPath(); d.moveTo(x-150, h); d.lineTo(x-150,y+126);
      d.bezierCurveTo(x-54,y+92, x-73,y, x,y); d.bezierCurveTo(x+83,y, x+60,y+105, x+190,y+130);
      d.lineTo(x+190,h); fillLine(d, pal[2]);
      d.beginPath(); d.moveTo(x,y+3); d.bezierCurveTo(x+26,y+20,x-36,y+55,x-5,y+106);
      d.lineTo(x+100,y+119); d.quadraticCurveTo(x+47,y+4,x,y+3); fillLine(d,'rgba(81,151,194,.16)');
      oval(d, x-36,y+29,21,6,'rgba(242,255,208,.32)',null,0,-.84);
    }
  }
  if (town) {
    for (let i = 0; i < 42; i++) {
      const x = i * 32, y = 108 + Math.floor(hash(i, 89) * 135);
      const edge = id === 'fire' ? '#d8866d' : '#9397c9';
      box(d,x+4,y-7,18,10,2,edge); box(d,x,y,32,h-y,3,pal[3]); d.fillStyle = edge; d.fillRect(x+22,y+3,10,h-y);
      d.fillStyle = '#ffeebb';
      for (let k=0;k<9;k++) if (hash(i,k)>.42) d.fillRect(x+4+(k%2)*10, y+9+Math.floor(k/2)*12, 5,6);
    }
  }
  const ridge = x => 210 + 27 * Math.sin(x * TAU / 448) - 10 * Math.sin(x * TAU / 224);
  if (coast) {
    d.fillStyle = pal[3]; d.fillRect(0,212,VIEW_TILE,h-212);
    for (let i=0;i<120;i++) oval(d,hash(i,19)*VIEW_TILE, 217+hash(i,14)*157, 10+hash(i,34)*32,1.5,'#a2edee');
    for (let i=0;i<2;i++) {
      const x = 355+i*672;
      oval(d,x,223,108,36,pal[5]); oval(d,x-5,210,92,26,pal[4]);
      polygon(d,[x-19,197,x-12,111,x+12,111,x+19,197],'#fff8dc');
      for (const y of [133, 165]) box(d,x-15,y,30,12,3,'#ed9777');
      box(d,x-12,93,24,22,2,'#fffad1','#648d9c',3); box(d,x-21,111,42,6,2,'#668499');
      polygon(d,[x-18,93,x,76,x+18,93],'#e57a63');
    }
  } else {
    for (let x=14;x<VIEW_TILE;x+=28) if (hash(x,28)>.4) distantTree(d,x,ridge(x)+4,.48+hash(x,17)*.5,pal,snow);
    // 원경의 마을. 전경 장치와 구별하도록 옅은 색만 쓴다.
    if (!snow && !town) for (const x of [90,330,370,750,985,1020,1094]) {
      const y = ridge(x)+6;
      box(d,x-17,y-31,34,42,1,'#fff7d2');
      polygon(d,[x-23,y-27,x,y-49,x+22,y-27],'#e6977a');
      box(d,x-11,y-21,8,11,1,'#84c4cd'); box(d,x+3,y-20,8,20,1,'#80a8ae');
    }
    d.beginPath(); d.moveTo(0,h);
    for (let x=0;x<=VIEW_TILE;x+=6) d.lineTo(x,ridge(x)); d.lineTo(VIEW_TILE,h);
    fillLine(d,pal[3]);
    d.save(); d.clip();
    for (let i=0;i<16;i++) oval(d,i*84,ridge(i*84)+10,68,9,'rgba(255,255,192,.40)',null,0,-.24);
    d.restore();
  }
  const low = x => 256 + 18 * Math.cos(x * TAU / 336) + 13 * Math.sin(x * TAU / 672);
  for (let x=0; x<VIEW_TILE; x+=24) distantTree(d, x+9, low(x)+8, .68+hash(x,20)*.94, pal, snow);
  d.beginPath(); d.moveTo(0,h);
  for (let x=0;x<=VIEW_TILE;x+=6) d.lineTo(x,low(x)); d.lineTo(VIEW_TILE,h);
  fillLine(d,pal[5]);
  const haze=d.createLinearGradient(0,0,0,300);
  haze.addColorStop(0,'rgba(255,255,255,.06)'); haze.addColorStop(.6,'rgba(247,255,255,.18)'); haze.addColorStop(1,'rgba(236,255,255,.38)');
  d.globalCompositeOperation='source-atop'; d.fillStyle=haze; d.fillRect(0,0,VIEW_TILE,h);
  return cv;
}
function scenery(R, c, W, cx, t, nt, sky) {
  const id = W.def.id, vw = R.vw, vh = R.vh - Math.max(0, R.vh - W.h) * .36;
  c.save();
  if (!sky) {
    const sunX = vw * .8, sunY = vh * .25;
    const halo = c.createRadialGradient(sunX,sunY,18,sunX,sunY,138);
    halo.addColorStop(0,'rgba(255,253,188,.54)'); halo.addColorStop(1,'rgba(255,255,218,0)');
    oval(c,sunX,sunY,138,138,halo);
    oval(c,sunX,sunY,36,36,'rgba(255,254,211,.35)');
    oval(c,sunX,sunY,28,28,'#fffad2');
  }
  c.globalAlpha = sky ? .52 * (1-nt) : .94;
  if (c.globalAlpha > .03) for (let i=0;i<6;i++) {
    const x = ((i * 282 + 281 - cx * .09 - t * 5) % 1692 + 1692) % 1692 - 185;
    const y = vh * [.39, .2, .43, .32, .15, .28][i];
    if (x > -180 && x < vw + 180) cloud(c,x,y,[1.36,.69,1.0,1.6,.53,.8][i]);
  }
  if (!sky && (id==='push' || id==='balloon' || id==='raft')) {
    const flockX = ((t * 11 - cx * .16 + 90) % (vw + 220) + vw + 220) % (vw + 220) - 70;
    c.strokeStyle = 'rgba(57,124,155,.58)'; c.lineWidth = 1.8; c.lineCap = 'round';
    for (let i=0;i<3;i++) {
      const x=flockX+i*22, y=vh*.245+7*Math.sin(i*2.5+t*.7), d=4+2.6*Math.sin(i+t*3);
      c.beginPath(); c.moveTo(x-6,y-d); c.quadraticCurveTo(x-2,y-d,x,y); c.quadraticCurveTo(x+2,y-d,x+6,y-d); c.stroke();
    }
  }
  if (sky) {
    c.globalAlpha = 1;
    for (let L=0;L<2;L++) {
      const color = L ? mixc([104,190,168], [16,28,67], nt) : mixc([133,208,205], [38,48,100], nt);
      c.beginPath(); c.moveTo(0,vh);
      for (let x=-16;x<vw+16;x+=8) {
        const u=x+cx*(L ? .32 : .18);
        c.lineTo(x,vh-(L?128:159)-20*Math.sin(u/57)-9*Math.sin(u/26));
      }
      c.lineTo(vw,vh); fillLine(c,color);
    }
  } else {
    if (R.landId !== id) { R.landId = id; R.land = panorama(id, LAND[id] || LAND.push); }
    c.globalAlpha = .88;
    for (let x = -(cx * .25 % VIEW_TILE) - (cx < 0 ? VIEW_TILE : 0); x < vw; x += VIEW_TILE) {
      c.drawImage(R.land, x, vh - R.land.height, VIEW_TILE+.4, R.land.height);
    }
    if (id === 'ice' || id === 'freeze') {
      for (let i=0;i<44;i++) {
        const x=((hash(i,57)*vw + Math.sin(t+i)*9 - cx*.6) % vw + vw) % vw;
        oval(c, x, (hash(i,3)*vh+t*(7+i%9)) % vh, 1.65, 1.65,'rgba(255,255,255,.8)');
      }
    }
  }
  c.restore();
}

/* ───────── 그리는 사람 ───────── */
function Renderer(canvas) { this.cv = canvas; this.ctx = canvas.getContext('2d'); this.sc = 1; this.vw = VW; this.vh = VH; this.cache = null; this.ckey = ''; this.cam = { x: 0, y: 0, set: false }; this.fx = []; this.lastT = 0; }
/* 캔버스를 CSS 크기에 맞춘다. 화면 비율이 달라도 세로 544를 기준으로 하고 가로는 더 넓게 보여 준다 */
Renderer.prototype.fit = function (cssW, cssH, dpr) {
  dpr = Math.min(dpr || 1, 2);
  const w = Math.max(64, Math.round(cssW * dpr)), h = Math.max(36, Math.round(cssH * dpr));
  if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; this.cache = null; this.cam.set = false; }
  this.sc = h / VH; this.vw = w / this.sc; this.vh = VH;
  // 세로 화면에서도 다음 단추가 보이도록 시야를 넓히고 그만큼 땅을 아래로 그린다.
  if (this.vw < 500) { this.vw = 500; this.sc = w / this.vw; this.vh = h / this.sc; }
  if (this.vw > VW * 1.35) { this.vw = VW * 1.35; this.sc = w / this.vw; this.vh = h / this.sc; }      // 너무 넓으면 가로 기준
};
/* 바위의 밝은 면, 그늘과 금을 한 번에 그린다. */
function stone(c, x, y, w, h, seed, cold) {
  const a = 2 + seed * 4, b = 4 + (1 - seed) * 3;
  const face = cold ? ['#91b1ca','#8eb6d4','#a3c3d7','#b0cadd'] : ['#db8853','#e89e5c','#f4ac65','#f4b672'];
  polygon(c,[x,y+a,x+a,y,x+w-4,y+1,x+w,y+b,x+w-1,y+h-b,x+w-a,y+h,x+5,y+h-1,x,y+h-5],
    cold ? '#637fa0' : '#a7553e');
  polygon(c,[x,y+a,x+a,y,x+w-5,y+1,x+w-2,y+b,x+w-b,y+h-7,x+6,y+h-a,x+1,y+h-6],
    face[Math.floor(seed * face.length)]);
  polygon(c,[x+1,y+a,x+a,y,x+w-5,y+1,x+w-8,y+3,x+6,y+3,x+1,y+a+7],
    cold ? '#d6ebfc' : '#ffd18b');
  if (seed < .37) {
    polygon(c,[x+w,y+b,x+w-11,y+b+8,x+w-9,y+b+3,x+w-19,y+b+8,x+w-6,y+b], cold ? '#789cb3' : '#c67c45');
  } else {
    oval(c, x+9+(seed*13),y+h*.54,2.5,1.8, cold?'#789cb3':'#ce7d49',null,0,-.4);
    oval(c, x+14+(seed*13),y+h*.54-3,1.2,1.2, cold?'#def8ff':'#ffe2a4');
  }
}
function sprig(c, x, y, blossom) {
  for (const i of [-1,1]) oval(c,x+i*3,y-2,2.4,5.4,'#8cd544','#328357',1.1,i*.89);
  if (!blossom) return;
  for (let i=0;i<5;i++) oval(c,x+3*Math.sin(i*TAU/5),y-7+3*Math.cos(i*TAU/5),2.7,2.7,'#fffee8');
  oval(c,x,y-7,2.5,2.5,'#ffc139','#e08a23',.8);
}
function grass(c,x,y,r,over,flower) {
  c.fillStyle='#633938'; c.fillRect(x,y,T+.4,10);
  c.fillStyle='#81c735'; c.fillRect(x,y,T+.4,7);
  for (let i=0;i<4;i++) {
    const dx=x+i*7.8+4, dy=y+6, length=4.2+2*Math.sin(r*36+i*7);
    oval(c,dx,dy+2,4.7,length+1,'#35854e','#30513d',1.6,.52);
    oval(c,dx,dy,4.9,length,'#8ac82b',null,0,.52);
    oval(c,dx-1,dy,1.9,3.9,'#c4e936',null,0,.52);
  }
  c.fillStyle='#b1e536'; c.fillRect(x,y,T+.35,5);
  oval(c,x+11+r*8,y+2,8,1.7,'#edfa71',null,0,-.1);
  if (flower && r < .28) sprig(c,x+7+r*52,y+.8,r<.13);
  if (over && r>.64) {
    const stem=x+8+r*11;
    for (let i=0;i<3;i++) {
      const d=i%2?1:-1, yy=y+11+i*6;
      oval(c,stem+3*d,yy,3.9,6,'#66ac31','#325738',1.4,-d*.6);
      oval(c,stem+3*d-1,yy-2,1.7,3.1,'#b9dc2b',null,0,-d*.6);
    }
  }
}
Renderer.prototype.buildCache = function (W) {
  // 큰 화면에서 맵 전체를 기기의 픽셀 비율로 복제하지 않는다. 인물과 글자는 본 해상도로 그린다.
  const sc = this.tileScale = Math.min(this.sc, 2, 7680 / W.w);
  const cv = this.cache = document.createElement('canvas');
  const extra = 2 + Math.ceil(Math.max(0, this.vh - W.h) * .36 / T);
  cv.width = Math.ceil(W.w * sc); cv.height = Math.ceil((W.h + T * extra) * sc);
  const c = cv.getContext('2d'); c.scale(sc, sc); c.lineJoin=c.lineCap='round';
  const id=W.def.id, cold=id==='freeze'||id==='ice';
  const sol = (a,b) => { const q=W.ch(a,b); return q==='#'||q==='I'||q==='S'; };
  // 바위는 가로로 이어진 영역에만 그려 블록 사이 이음매가 드러나지 않게 한다.
  for (let ty=0;ty<W.rows+extra;ty++) {
    const row = Math.min(ty,W.rows-1), y=ty*T;
    for (let tx=0;tx<W.cols;tx++) {
      const ch=W.ch(tx,row), x=tx*T;
      if (ch === '#') {
        let end=tx+1; while (end<W.cols && W.ch(end,row)==='#') end++;
        const w=(end-tx)*T;
        c.fillStyle=cold?'#60708e':'#844534'; c.fillRect(x,y,w+.5,T+.5);
        let dx=0;
        for (let j=0;dx<w;j++) {
          const r=hash(j+tx+93,ty), step=32+Math.floor(hash(j+tx+21,ty)*25);
          const bw=w-dx<step+24?w-dx:step;
          stone(c,x+dx,y,bw,T,r,cold);
          dx+=bw;
        }
        // 연속된 그늘을 한 번에 칠해야 확대해도 칸 사이에 선이 생기지 않는다.
        c.fillStyle = cold ? 'rgba(48,49,116,.14)' : 'rgba(121,47,40,.19)';
        for (let col=tx;col<end;col++) if (sol(col,ty-1)) {
          const begin=col;
          while (col+1<end && sol(col+1,ty-1)) col++;
          c.fillRect(begin*T,y,(col+1-begin)*T,T);
        }
        tx=end-1;
      } else if (ch === 'S') {
        c.fillStyle='#ffd171'; c.fillRect(x,y,T+.4,T+.4);
        for (let i=0;i<13;i++) oval(c,x+hash(tx+3,i)*28+2,y+hash(ty+i,tx)*24+5,1.5,.9,i%2?'#e59739':'#fff4ac');
        c.fillStyle='#eaa24e'; c.fillRect(x,y+T-4,T+.4,4);
      } else if (ch === 'I') {
        c.fillStyle='#6ad5f4'; c.fillRect(x,y,T+.5,T+.4);
        polygon(c,[x,y+T,x+19,y,x+30,y,x+11,y+T],'#bdeefa');
        polygon(c,[x+17,y+T,x+31,y+8,x+31,y+15,x+21,y+T],'#def8ff');
        c.fillStyle='#3caadf'; c.fillRect(x,y+T-3,T+.4,3);
      } else if (ch === '^') {
        for (let i=0;i<3;i++) {
          const dx=x+i*10.5;
          polygon(c,[dx,y+T, dx+5.4,y+9, dx+11,y+T],'#ff6973',INK,1.8);
          polygon(c,[dx+2,y+T-2,dx+5.5,y+14,dx+5.5,y+T-2],'#fff0d2');
        }
      }
    }
  }
  // 윗면과 테두리
  for (let ty=0;ty<W.rows;ty++) for (let tx=0;tx<W.cols;tx++) {
    if (!sol(tx,ty)) continue;
    const x=tx*T,y=ty*T, ch=W.ch(tx,ty), r=hash(tx*3,ty);
    const exposed = !sol(tx,ty-1), over = !sol(tx,ty+1)&&ty<W.rows-1;
    if (exposed) {
      if (ch==='#' && !cold) grass(c,x,y,r,over,ty<=13 && W.ch(tx,ty-1)===' ' && !W.skies.length);
      else if (ch==='#') {
        c.fillStyle='#d5e8fd'; c.fillRect(x,y,T+.4,8); c.fillStyle='#fffdf7'; c.fillRect(x,y,T+.4,5);
        oval(c,x+8+r*16,y+6,6,6,'#d5e8fd');
      } else {
        c.fillStyle=ch==='I'?'#f4ffff':'#ffed9a'; c.fillRect(x,y,T+.4,5);
      }
    }
    if (over) { c.fillStyle='rgba(41,20,27,.25)'; c.fillRect(x,y+T-4,T+.4,4); }
    if (!sol(tx+1,ty)) { c.fillStyle='rgba(64,30,41,.17)'; c.fillRect(x+T-4,y,4,T+.4); }
    c.strokeStyle=INK; c.lineWidth=2.3; c.beginPath();
    if (exposed) { c.moveTo(x,y); c.lineTo(x+T,y); }
    if (over) { c.moveTo(x,y+T); c.lineTo(x+T,y+T); }
    if (!sol(tx-1,ty)&&tx>0) { c.moveTo(x,y); c.lineTo(x,y+T); }
    if (!sol(tx+1,ty)&&tx<W.cols-1) { c.moveTo(x+T,y); c.lineTo(x+T,y+T); }
    c.stroke();
  }
  this.ncache = null;
  if (W.skies && W.skies.length) {                                         // 하늘 편: 밤에 덮어 그릴 어두운 땅
    const nc = this.ncache = document.createElement('canvas'); nc.width = cv.width; nc.height = cv.height;
    const d = nc.getContext('2d'); d.drawImage(cv, 0, 0); d.globalCompositeOperation = 'source-atop'; d.fillStyle = 'rgba(16,22,60,.6)'; d.fillRect(0, 0, nc.width, nc.height);
  }
  this.cdef = W.def; this.csc = this.sc;
};
Renderer.prototype.spark = function (kind, x, y, n, col) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, sp = kind === 'dust' ? 30 + Math.random() * 50 : 80 + Math.random() * 160;
    this.fx.push({ k: kind, x: x, y: y, vx: Math.cos(a) * sp * (kind === 'dust' ? 1 : 0.8), vy: kind === 'dust' ? -Math.random() * 40 : Math.sin(a) * sp - 120, life: kind === 'dust' ? 0.35 : 0.6 + Math.random() * 0.3, t: 0, col: col, r: kind === 'dust' ? 4 + Math.random() * 3 : 2 + Math.random() * 2.5 });
  }
  if (this.fx.length > 220) this.fx.splice(0, this.fx.length - 220);
};
Renderer.prototype.ring = function (x, y, col) { this.fx.push({ k: 'ring', x: x, y: y, vx: 0, vy: 0, life: 0.4, t: 0, col: col, r: 6 }); };
Renderer.prototype.text = function (x, y, s, col) { this.fx.push({ k: 'txt', x: x, y: y, vx: 0, vy: -40, life: 1, t: 0, col: col || '#fff', s: s }); };

/* v: { W, people, me(자리 번호, 없으면 -1), names, cols, ck, t(초), focus:{x,y} 또는 null(모두 보이게), plain(중계용 간단히) } */
Renderer.prototype.draw = function (v) {
  const c = this.ctx, W = v.W, sc = this.sc, vw = this.vw, vh = this.vh, t = v.t, dt = Math.min(0.05, Math.max(0, t - this.lastT)); this.lastT = t;
  // 카메라
  let tx, ty;
  if (v.focus) { tx = v.focus.x - vw / 2; ty = v.focus.y - vh * 0.6; }
  else { let a = 1e9, b = -1e9, m = 0, k = 0; for (const p of v.people) { a = Math.min(a, p.x); b = Math.max(b, p.x); m += p.y; k++; } if (!k) { tx = this.cam.x; ty = this.cam.y; } else { tx = (a + b) / 2 + PW / 2 - vw / 2; ty = m / k - vh * 0.6; } }
  // 하늘 방: 하늘 띠가 다 보이게 방 가운데를 비추되, 내 캐릭터는 늘 화면 안에 둔다
  let zone = null;
  { const Z = W.def.zones, fx = tx + vw / 2; if (Z) for (const z of Z) if (fx >= z.x0 && fx < z.x1) { zone = z; break; }
    if (zone) { const m = Math.min(110, Math.max(86, vw * 0.14)); tx = YC.clamp(zone.cx - vw / 2, fx + m - vw, fx - m); } }
  tx = W.w <= vw ? (W.w - vw) / 2 : YC.clamp(tx, 0, W.w - vw);
  ty = W.h <= vh ? (W.h - vh) * .64 : YC.clamp(ty, 0, W.h - vh);
  if (!this.cam.set || Math.abs(tx - this.cam.x) > 600) { this.cam.x = tx; this.cam.y = ty; this.cam.set = true; }
  else { const k = 1 - Math.pow(0.0015, dt); this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * k; }
  const cx = this.cam.x, cy = this.cam.y;
  // 하늘
  c.setTransform(1, 0, 0, 1, 0, 0);
  const zsky = zone ? W.byId[zone.sky] : null, A0 = skyAmb(zsky), amb = this.amb || (this.amb = { nt: A0.nt, tw: A0.tw });
  { const ka = Math.min(1, dt * 7); amb.nt += (A0.nt - amb.nt) * ka; amb.tw += (A0.tw - amb.tw) * ka; if (!W.skies || !W.skies.length) { amb.nt = 0; amb.tw = 0; } }
  const nt = amb.nt, tw = amb.tw;
  const sky = !!(W.skies && W.skies.length), pal = LAND[W.def.id] || LAND.push;
  const top = sky ? mixc(mix3([94, 202, 249], [11, 19, 60], nt), [99, 90, 166], tw * .65) : pal[0];
  const bot = sky ? mixc(mix3([231, 255, 236], [42, 61, 123], nt), [255, 165, 111], tw * .87) : pal[1];
  const g = c.createLinearGradient(0, 0, 0, this.cv.height * .78); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(0, 0, this.cv.width, this.cv.height);
  c.setTransform(sc, 0, 0, sc, 0, 0);
  if (nt > 0.03) { for (let i = 0; i < 90; i++) { const x = hash(i, 7) * vw, y = hash(i, 13) * vh * 0.8, tk = 0.55 + 0.45 * Math.sin(t * (1 + hash(i, 3) * 2) + i); c.fillStyle = 'rgba(255,255,255,' + (nt * tk * (0.35 + hash(i, 5) * 0.5)) + ')'; c.fillRect(x, y, hash(i, 9) < 0.2 ? 2.4 : 1.6, hash(i, 9) < 0.2 ? 2.4 : 1.6); } }   // 잔별
  if (!v.plain) scenery(this, c, W, cx, t, nt, sky);
  c.translate(-cx, -cy);
  // 하늘 편: 보이는 방의 하늘 (땅보다 먼저 그려, 지평선 아래와 땅 뒤는 가려진다)
  if (W.skies) for (const k of W.skies) {
    if (k.mode === 'orbit' || k.mode === 'moon') {
      if (k === zsky) drawCalendar(c, k, YC.clamp(k.cx, cx + 225, cx + vw - 225), 143 + Math.min(0, cy * .3), t);
      continue;
    }
    // 고정된 별시계가 좁은 화면 밖으로 밀리지 않게 한다. 올라타는 별 발판은 월드 좌표 그대로 둔다.
    if (k.ptr && k === zsky) {
      const pad = k.ring + 65;
      const x = YC.clamp(k.cx, cx + pad, cx + vw - pad);
      const y = k.cy + Math.min(0, cy * .3);
      drawPolarSky(c, W, { ...k, cx: x, cy: y }, t, nt);
      continue;
    }
    const R = (k.mode === 'polar' ? k.ring : k.rx) + 140;
    if (k.cx + R < cx || k.cx - R > cx + vw) continue;
    if (k.mode === 'polar') drawPolarSky(c, W, k, t, nt);
    else drawArchSky(c, W, k, t, k === zsky ? nt : SKY.night(k.hr));
  }
  // 땅
  if (!this.cache || this.cdef !== W.def || this.csc !== sc) this.buildCache(W);   // 판(씨앗·난이도)마다 땅 모양이 다르므로 판 자체로 맞춘다
  c.drawImage(this.cache, 0, 0, this.cache.width / this.tileScale, this.cache.height / this.tileScale);
  if (nt > 0.01 && this.ncache) { c.globalAlpha = nt; c.drawImage(this.ncache, 0, 0, this.ncache.width / this.tileScale, this.ncache.height / this.tileScale); c.globalAlpha = 1; }
  if (W.n <= 2) for (let yy = 0; yy < W.rows; yy++) for (let xx = 0; xx < W.cols; xx++) { const q = W.ch(xx, yy); if ((q === 's' && W.n <= 1) || q === 'd') { box(c, xx * T + 1, yy * T + 1, T - 2, T - 2, 6, '#d0ebff', '#4dabf7', 2.5); label(c, q === 's' ? '혼자' : '둘이', xx * T + 16, yy * T + 16, 10, '#1c7ed6', null); } }
  const n = W.n, O = W.objs; curCols = v.cols || null;
  for (const o of O) if (o.type === 'exit') drawExit(c, o, t); else if (o.type === 'flag') drawFlag(c, o, v.ck >= o.idx, t); else if (o.type === 'sign') drawSign(c, o, n, W);
    else if (o.type === 'wire') drawWire(c, o, W, t); else if (o.type === 'cell') drawCell(c, o); else if (o.type === 'bulb') drawBulb(c, o, W, t);
    else if (o.type === 'mirror') drawMirror(c, o, W); else if (o.type === 'sensor') drawSensor(c, o, t); else if (o.type === 'beam') drawSource(c, o);
  for (const o of O) if (o.type === 'lift') drawLift(c, o, W, t); else if (o.type === 'door') drawDoor(c, o, t); else if (o.type === 'btn') drawBtn(c, o, n, t); else if (o.type === 'pad') drawPad(c, o, n); else if (o.type === 'saw') drawSaw(c, o); else if (o.type === 'raft') { o._n = n; drawRaft(c, o); } else if (o.type === 'wheel') drawWheel(c, o, W, n, t);
  for (const o of O) if (o.type === 'box' && o.x + o.w + 100 > cx && o.x < cx + vw + 100) drawBox(c, o, n);
  // 좁은 화면에서도 쳇바퀴를 맡은 친구가 반대쪽 다리의 조건을 읽을 수 있다.
  if (n > 1 && zsky && (zsky.mode === 'orbit' || zsky.mode === 'moon')) {
    let left, right;
    for (const d of W.doors) {
      if (d.sky !== zsky.id) continue;
      const x = d.x + d.w / 2, half = 11 + d.goal.length * 6.5;
      if (x - half < cx && (!left || d.x > left.x)) left = d;
      if (x + half > cx + vw && (!right || d.x < right.x)) right = d;
    }
    if (left) bridgeLabel(c, '← ' + left.goal, cx + 88, left.y - 102, left.open < 0.5);
    if (right) bridgeLabel(c, right.goal + ' →', cx + vw - 88, right.y - 102, right.open < 0.5);
  }
  if (W.stars) for (const o of W.stars) drawStarPad(c, o, W.byId[o.sky], t);
  drawNeedAll(c, W, n);
  for (const o of W.fires) drawFire(c, o, t);
  for (const src of W.beams) { const r = YC.traceBeam(W, src); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [lw, col] of [[10, 'rgba(255,236,153,.35)'], [4, 'rgba(255,212,59,.95)'], [1.5, '#fff']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); r.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } }
  // 사람
  const P = v.people;
  for (let pass = 0; pass < 2; pass++) for (const p of P) {
    if ((p.slot === v.me) !== (pass === 1) || p.x + PW + 10 < cx || p.x > cx + vw + 10) continue;
    let strain = false; if (p.push) for (const o of W.boxes) if ((o.fr || o.fl) && Math.abs(o.fr - o.fl) < o.nd) strain = true;
    guy(c, p, v.cols ? v.cols[p.slot] : p.slot, t, { strain: strain });
  }
  for (const o of O) if (o.type === 'key') drawKey(c, o, t);
  // 물 (사람 위에 덮어 그려 잠긴 것처럼)
  for (const o of W.waters) {
    if (o.x > cx+vw || o.x+o.w < cx) continue;
    const water=c.createLinearGradient(0,o.y,0,o.y+o.h);
    water.addColorStop(0,'rgba(53,219,242,.56)'); water.addColorStop(1,'rgba(34,104,208,.78)');
    c.fillStyle=water; c.fillRect(o.x,o.y+3,o.w,o.h-3);
    c.fillStyle='rgba(241,255,255,.92)'; c.beginPath(); c.moveTo(o.x,o.y+6);
    for (let x=o.x;x<=o.x+o.w;x+=8) c.lineTo(x,o.y+3+Math.sin(x/19+t*2.4)*2.2);
    c.lineTo(o.x+o.w,o.y+7);
    for (let x=o.x+o.w;x>=o.x;x-=8) c.lineTo(x,o.y+6.5+Math.sin(x/19+t*2.4)*2.2); c.closePath(); c.fill();
    for (let i=0;i<o.w/25;i++) {
      const dx=o.x+14+hash(i,22)*(o.w-28)+Math.sin(i+t*1.2)*4;
      const dy=o.y+11+hash(i,37)*Math.max(1,o.h-20);
      if (i%3===0) oval(c,dx,dy,2,2,null,'rgba(197,251,255,.68)',1.1);
      else oval(c,dx,dy,6+Math.sin(i+t)*5,1,'rgba(196,255,255,.51)');
    }
  }
  // 불 꺼진 방 (하드): 사람 둘레와 빛을 내는 것만 보인다
  if (W.def.dark && !v.plain && v.me >= 0) { this.dark(c, W, P, t, cx, cy); c.setTransform(sc, 0, 0, sc, 0, 0); c.translate(-cx, -cy); }
  if (!v.plain || v.names) drawNames(c, v, cx, cy, vw, vh, t);
  if (v.hint) drawHint(c, v.hint, P.find(p => p.slot === v.me), t, cx, vw);
  // 효과
  const F = this.fx; let w = 0;
  for (let i = 0; i < F.length; i++) {
    const f = F[i]; f.t += dt; if (f.t >= f.life) continue; F[w++] = f;
    const k = f.t / f.life; f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.k === 'dust') { c.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - k)) + ')'; c.beginPath(); c.arc(f.x, f.y, f.r * (1 + k), 0, TAU); c.fill(); }
    else if (f.k === 'ring') { c.strokeStyle = f.col; c.globalAlpha = 1 - k; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, 6 + k * 26, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    else if (f.k === 'txt') { c.globalAlpha = 1 - k * k; label(c, f.s, f.x, f.y, 16, f.col, INK); c.globalAlpha = 1; }
    else { f.vy += 700 * dt; c.fillStyle = f.col; c.globalAlpha = 1 - k; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill(); c.globalAlpha = 1; }
  }
  F.length = w;
  // 화면 밖 친구 표시. 같은 높이에 몰리면 색별로 위아래로 펼친다.
  if (v.me >= 0 && !v.plain) {
    c.setTransform(sc,0,0,sc,0,0);
    for (const side of [-1,1]) {
      const out = P.filter(p => p.slot!==v.me && (side<0 ? p.x+PW/2<cx-6 : p.x+PW/2>cx+vw+6)).sort((a,b) => a.y-b.y || a.slot-b.slot);
      let last=35;
      for (let i=0;i<out.length;i++) {
        const p=out[i], ci=v.cols?v.cols[p.slot]:p.slot, ax=side<0?18:vw-18;
        const ay=YC.clamp(p.y+PH/2-cy,last+25,vh-60-(out.length-i-1)*25);
        last=ay;
        oval(c,ax,ay,11,11,COL[ci%6],INK,1.8);
        polygon(c,[ax+side*6,ay,ax-side*3,ay-6,ax-side*3,ay+6],'#fff',INK,1.7);
      }
    }
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
};
/* 어둠: 화면을 덮고, 사람·켜진 전구·불·빛줄기·켜진 감지기 둘레만 구멍을 낸다. 빛줄기는 어둠 위에 다시 그려 빛나 보이게 */
Renderer.prototype.dark = function (c, W, P, t, cx, cy) {
  const cv = this.dk || (this.dk = document.createElement('canvas')), sc = this.sc;
  if (cv.width !== this.cv.width || cv.height !== this.cv.height) { cv.width = this.cv.width; cv.height = this.cv.height; }
  const d = cv.getContext('2d');
  d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, cv.width, cv.height);
  d.fillStyle = 'rgba(8,10,26,.94)'; d.fillRect(0, 0, cv.width, cv.height);
  d.globalCompositeOperation = 'destination-out'; d.setTransform(sc, 0, 0, sc, -cx * sc, -cy * sc);
  const vw = this.vw, vh = this.vh;
  const hole = (x, y, r, a) => { if (x + r < cx || x - r > cx + vw || y + r < cy || y - r > cy + vh) return; const g = d.createRadialGradient(x, y, r * 0.3, x, y, r); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, TAU); d.fill(); };   // 화면 밖은 건너뛴다
  for (const p of P) hole(p.x + PW / 2, p.y + PH / 2, 128 + Math.sin(t * 3 + p.slot) * 3, 1);
  for (const o of W.objs) {
    if (o.type === 'bulb' && YC.linkOn(W, o)) hole(o.x, o.y, 250, 1);
    else if (o.type === 'sensor' && (o.on || o.lit)) hole(o.x + 16, o.y + 16, 80, 0.9);
    else if (o.type === 'beam') hole(o.x + 16, o.y + 16, 56, 0.8);
    else if (o.type === 'exit') hole(o.x + o.w / 2, o.y + o.h / 2, 70, 0.55);
    else if (o.type === 'key' && !o.used) hole(o.x + 11, o.y + 11, 46, 0.7);
  }
  for (const f of W.fires) if (f.out < 0.6) hole(f.x + f.w / 2, f.y + f.h / 2, 150, 1 - f.out);
  const beams = W.beams.map(src => YC.traceBeam(W, src).pts);
  for (const pts of beams) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / 36)); for (let j = 0; j <= k; j++) hole(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k, 44, 0.75); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0);
  c.setTransform(sc, 0, 0, sc, -cx * sc, -cy * sc);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const pts of beams) for (const [lw, col] of [[10, 'rgba(255,236,153,.35)'], [4, 'rgba(255,212,59,.95)'], [1.5, '#fff']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
};
/* 대기실·결과 화면의 캐릭터 얼굴 */
Renderer.face = function (canvas, slot, ci) {
  const c = canvas.getContext('2d'), s = canvas.width / 44; c.setTransform(s, 0, 0, s, 0, 0); c.clearRect(0, 0, 44, 48);
  guy(c, { x: 10, y: 17, slot: slot, face: 1, gr: true, vx: 0, vy: 0, land: 0, riders: 0, push: false }, ci, 1.3, null);
  c.setTransform(1, 0, 0, 1, 0, 0);
};
Renderer.COL = COL; Renderer.COLD = COLD;
root.YCRender = Renderer;
})(window);
