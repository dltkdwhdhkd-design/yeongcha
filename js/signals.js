/* 영차영차 — 같은 팀끼리 쓰는 신호. 위치는 이미 받는 팀원 좌표를 따라간다. */
(function () {
'use strict';
const YC = window.YC, A = window.YCAudio;
const WORDS = ['여기로!', '발판 맡을게', '같이 밀자!', '같이 점프', '고마워!'];
const JUMP = 4, GAP = 1300;
const play = document.getElementById('s-play');
const panel = document.createElement('div');
panel.id = 'team-signals';
panel.hidden = true;
panel.innerHTML = '<button type="button" id="b-signals" aria-controls="signal-list" aria-expanded="false" aria-keyshortcuts="Q" title="팀 신호 (Q)">' +
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d="M6 3h12a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-6l-6 4v-4a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Z" fill="#65e5bd" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M7 10.5h.1m4.9 0h.1m4.9 0h.1" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>' +
  '팀 신호<kbd>Q</kbd></button><div id="signal-list" role="group" aria-label="팀 신호 보내기" hidden></div>';
const button = panel.querySelector('#b-signals'), list = panel.querySelector('#signal-list');
const notes = document.createElement('div');
notes.id = 'signal-notes';
notes.setAttribute('role', 'status');
play.insertBefore(notes, play.querySelector(':scope > .hud'));
play.append(panel);
let game = null, world = null, ready = 0, repeat = null;
const seen = new Map(), calls = new Map();
function menu(show) {
  list.hidden = !show;
  button.setAttribute('aria-expanded', String(show));
}
button.onclick = () => { A.play('ui'); menu(list.hidden); };
WORDS.forEach((word, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-keyshortcuts', String(i + 1));
  b.innerHTML = '<kbd>' + (i + 1) + '</kbd>' + word + (i + 1 === JUMP ? ' <small>3·2·1</small>' : '');
  b.onclick = () => send(i + 1);
  list.append(b);
});
window.addEventListener('keydown', e => {
  if (panel.hidden || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyQ') button.click();
  else if (/^(Digit|Numpad)[1-5]$/.test(e.code)) send(+e.code.slice(-1));
  else if (e.code === 'Escape' && !list.hidden) menu(false);
  else return;
  e.preventDefault();
});
document.addEventListener('pointerdown', e => { if (!list.hidden && !panel.contains(e.target)) menu(false); });
window.addEventListener('blur', () => menu(false));

function stop() {
  game = world = repeat = null;
  ready = 0;
  seen.clear(); calls.clear(); notes.replaceChildren();
  menu(false); panel.hidden = true; button.disabled = false;
}
function active(G) {
  return G && G.on && !G.solo && G.send && G.team && G.team.slots.length > 1 && G.team.TS.ph === YC.PH_PLAY;
}
function sync(G) {
  if (!active(G)) { if (world) stop(); return false; }
  if (world !== G.team.W) { stop(); game = G; world = G.team.W; }
  return true;
}
function send(id) {
  const now = performance.now();
  if (!sync(game) || panel.hidden || now < ready) return;
  const T = game.team, ts = T.TS;
  menu(false);
  if (T.me.fin || T.me.dead > 0 || !show(T.slot, id, now)) return;
  ready = now + (id === JUMP ? 3900 : GAP);
  button.disabled = true;
  const data = [T.seed, ts.stage, ts.run, id, Math.round(now)];
  game.send('s', data);
  // 직접 연결은 유실된 메시지를 재전송하지 않는다. 점프 신호만 같은 시각으로 한 번 더 보낸다.
  if (id === JUMP) repeat = { at: now + 150, data };
}
function receive(G, slot, data) {
  if (!sync(G) || !Array.isArray(data) || data.length !== 5 || !data.every(Number.isSafeInteger)) return;
  const T = G.team, g = T.ghosts[slot], [seed, stage, run, id, sent] = data;
  if (seed !== T.seed || stage !== T.TS.stage || run !== T.TS.run || id < 1 || id > WORDS.length) return;
  if (!T.slots.includes(slot) || !g || !g.present || !g.rep || g.rep.sr !== T.sr() || !Number.isFinite(g.st.off)) return;
  // 기기마다 다른 performance.now() 기준점을 캐릭터 동기화와 같이 보정한다.
  const now = performance.now(), at = sent + g.st.off - T.selfDelay;
  const last = seen.get(slot);
  if (now - at > 1500 || at - now > 400 || (last && (now - last.time < 900 || sent === last.sent))) return;
  seen.set(slot, { time: now, sent });
  show(slot, id, Math.min(now, at));
}
function remove(s) { calls.get(s).node.remove(); calls.delete(s); }
function show(slot, id, at) {
  const jump = id === JUMP;
  for (const [s, c] of calls) {
    if (c.jump && at < c.until) {
      // 두 명이 거의 동시에 점프를 외쳐도 카운트다운은 하나만 유지한다.
      if (jump && Math.abs(at - c.at) < 400 && slot < s) remove(s);
      else if (jump || slot === s) return false;
    }
  }
  if (calls.has(slot)) remove(slot);
  // 여섯 명이 한꺼번에 보내도 앞을 가리지 않게 두 개까지만 띄운다.
  if (calls.size >= 2) for (const [s, c] of calls) if (!c.jump) { remove(s); break; }
  const node = document.createElement('div');
  node.className = 'signal-call' + (jump ? ' countdown' : '');
  node.innerHTML = '<i></i><span></span><strong></strong>' + (jump ? '<b></b>' : '');
  node.firstChild.style.backgroundColor = window.YCRender.COL[slot % 6];
  node.children[1].textContent = slot === game.team.slot ? '나' : game.names[slot] || '팀원';
  node.children[2].textContent = WORDS[id - 1];
  notes.append(node);
  calls.set(slot, { node, jump, at, until: at + (jump ? 3800 : 2550), beat: -1 });
  if (!jump) A.play('join', 300);
  return true;
}
function draw(G, now) {
  if (!sync(G)) return;
  const T = G.team, R = G.R;
  const hide = T.me.fin || T.me.dead > 0;
  if (panel.hidden !== hide) panel.hidden = hide;
  if (panel.hidden && !list.hidden) menu(false);
  if (button.disabled && now >= ready) button.disabled = false;
  if (repeat && now >= repeat.at) { if (now - repeat.at < 400) G.send('s', repeat.data); repeat = null; }
  if (!calls.size) return;
  const w = innerWidth, h = innerHeight, placed = [];
  const mates = document.getElementById('h-mates').getBoundingClientRect();
  const menuRect = (list.hidden ? button : list).getBoundingClientRect();
  for (const [slot, c] of calls) {
    const self = slot === T.slot, p = self ? T.me : T.ghosts[slot];
    if (!p || now >= c.until || (!self && !p.present)) { remove(slot); continue; }
    const n = c.node;
    if (c.jump) {
      const beat = Math.max(0, Math.ceil((c.at + 3000 - now) / 1000));
      if (beat !== c.beat) {
        c.beat = beat; c.w = 0;
        n.lastChild.textContent = beat || '지금!';
        n.classList.toggle('now', !beat);
        A.play(beat ? 'tick' : 'go', 400);
      }
    }
    const x = (p.x + YC.PW / 2 - R.cam.x) * w / R.vw;
    const y = (p.y - R.cam.y - 32) * h / R.vh;
    const side = x < 0 ? 'left' : x > w ? 'right' : '';
    if (n.dataset.side !== side) n.dataset.side = side;
    if (!c.w || c.vw !== w || c.vh !== h) {
      c.w = n.offsetWidth; c.h = n.offsetHeight; c.vw = w; c.vh = h;
    }
    const bw = c.w, bh = c.h, minTop = h > 520 ? 104 : 80;
    let left = YC.clamp(Math.round(x - bw / 2), 12, w - bw - 12);
    let top = YC.clamp(Math.round(y - bh - 10), minTop, h - bh - 80);
    for (const q of placed) if (left < q.r && left + bw > q.l && top < q.b && top + bh > q.t)
      top = q.t > bh + minTop + 10 ? q.t - bh - 10 : q.b + 10;
    // 이름표와 메뉴가 차지하는 양쪽 여백을 피해 띄운다.
    if (top < mates.bottom + 5) left = Math.max(left, Math.min(mates.right + 8, w - bw - 12));
    if (top < menuRect.bottom + 5) left = Math.min(left, Math.max(12, menuRect.left - bw - 8));
    placed.push({ l: left, r: left + bw, t: top, b: top + bh });
    n.style.transform = 'translate(' + left + 'px,' + top + 'px)';
    n.style.setProperty('--tip', YC.clamp(Math.round(x - left), 16, bw - 16) + 'px');
  }
}
window.YCSignals = { draw, receive, stop };
})();
