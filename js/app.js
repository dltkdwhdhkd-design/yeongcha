/* 영차영차 — app.js : 화면 흐름 (학생 · 혼자 연습 · 선생님) */
(function () {
'use strict';
const YC = window.YC, Net = window.YCNet, A = window.YCAudio, RD = window.YCRender;
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const fmt = ms => { ms = Math.max(0, Math.round((ms || 0) / 100) * 100); const m = Math.floor(ms / 60000), s = (ms % 60000) / 1000; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
// 기기에서 저장을 막아 둔 경우에도 현재 창에서는 설정을 바꿀 수 있다.
const temporary = new Map();
const store = {
  get(k, d) {
    if (temporary.has(k)) return temporary.get(k);
    try { return localStorage.getItem(k) ?? d; } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem(k, v); temporary.delete(k); } catch { temporary.set(k, v); }
  }
};
const qs = new URLSearchParams(location.search);
const teamName = k => (k + 1) + '팀';
const MEDAL = ['🥇', '🥈', '🥉'];
function freshReload() { try { const k = 'yc-fresh', t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 20000) return; sessionStorage.setItem(k, String(Date.now())); } catch (e) {} location.replace(location.pathname + '?fresh=' + Date.now()); }
function show(id) { document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); }
function face(slot, size) { const c = el('canvas'); c.width = (size || 22) * 2; c.height = Math.round((size || 22) * 2 * 48 / 44); RD.face(c, slot, slot); return c; }
document.addEventListener('pointerdown', () => A.unlock(), { passive: true });
document.addEventListener('keydown', () => A.unlock());
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { A.play('ui'); show(b.dataset.go); }));

/* ═══════════════════ 게임 화면 (학생 · 혼자 연습 공통) ═══════════════════ */
const G = { team: null, R: new RD($('cv')), on: false, solo: false, names: {}, keys: {}, touch: {}, inp: { l: 0, r: 0, j: 0, jp: 0, en: 0 }, pj: 0, acc: 0, last: 0, hudT: 0, voteUntil: 0, pushT: 0, okey: '', send: null, rank: null, myTeam: 0, q: 1, slow: 0, rtt: 0, rttT: 0, toastT: 0, matesKey: '', onQuit: null, heavyT: 0 };
// 연습 중 멈춘 시간은 물리·타이머·AI가 모두 같은 시계에서 뺀다.
G.offset = 0;
const clock = () => (G.pausedAt ?? performance.now()) - G.offset;
const CODE = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyZ: 'j', ArrowDown: 'en', KeyS: 'en', KeyE: 'en', Enter: 'en', NumpadEnter: 'en' };

function fitCanvas() { G.R.fit(window.innerWidth, window.innerHeight, (window.devicePixelRatio || 1) * G.q); }
window.addEventListener('resize', () => { if (G.on) fitCanvas(); });
window.addEventListener('keydown', e => {
  if (!G.on || e.target.tagName === 'INPUT' || e.defaultPrevented) return;
  if (G.pausedAt != null || G.team.TS.ph === YC.PH_DONE || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape' && G.solo && !e.repeat) { e.preventDefault(); pause(); return; }
  if (e.code === 'KeyH' && !e.repeat) { $('b-guide').click(); return; }
  const k = CODE[e.code];
  if (k) { if (!e.repeat) press(k); G.keys[k] = 1; e.preventDefault(); $('touch').hidden = true; }
  else if (e.code === 'KeyR' && !e.repeat) vote();
  else if (e.code === 'KeyM' && !e.repeat) mute();
});
window.addEventListener('keyup', e => { const k = CODE[e.code]; if (k) G.keys[k] = 0; });
// 두 물리 갱신 사이에 눌렀다 뗀 점프·문 입력도 한 번은 반영한다.
function press(k) { if (!G.keys[k] && !G.touch[k] && (k === 'j' || k === 'en')) G.taps[k] = true; }
function releaseKeys() { G.keys = {}; G.touch = {}; G.taps = {}; G.pj = 0; document.querySelectorAll('.tb.down').forEach(b => b.classList.remove('down')); }
window.addEventListener('blur', releaseKeys);
document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && G.on) $('touch').hidden = false; }, { passive: true });
document.querySelectorAll('.tb').forEach(b => {
  const k = b.dataset.k;
  const down = e => { e.preventDefault(); press(k); G.touch[k] = 1; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (x) {} };
  const up = e => { e.preventDefault(); G.touch[k] = 0; b.classList.remove('down'); };
  b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
});
function vote() { if (!G.team || G.team.TS.ph !== YC.PH_PLAY) return; const now = clock(); G.voteUntil = now < G.voteUntil ? 0 : now + 7000; A.play('ui'); }
function soundButtons() {
  for (const id of ['title-mute', 'b-mute']) {
    const b = $(id);
    b.querySelector('use').setAttribute('href', A.on ? '#i-audio' : '#i-silent');
    b.title = (A.on ? '소리 끄기' : '소리 켜기') + (G.on ? ' (M)' : '');
    b.setAttribute('aria-label', b.title);
  }
}
function mute() { if (A.toggle()) A.play('ui'); soundButtons(); }
async function fullscreen() {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
  catch { if (G.on) toast('이 브라우저에서는 전체 화면을 사용할 수 없어요.'); }
}
$('b-vote').onclick = vote;
$('title-mute').onclick = $('b-mute').onclick = mute; soundButtons();
$('title-full').onclick = $('b-full').onclick = fullscreen;
if (!document.fullscreenEnabled) $('title-full').hidden = $('b-full').hidden = true;
$('title-help').onclick = () => { A.play('ui'); $('manual').showModal(); };
$('m-close').onclick = () => $('manual').close();
$('m-play').onclick = () => { $('manual').close(); $('b-solo').click(); };
$('b-quit').onclick = () => { if (G.onQuit) G.onQuit(); };
function toast(s) { const t = $('h-toast'); t.textContent = s; t.hidden = false; G.toastT = clock() + 2200; }
function guideText() {
  const T = G.team, entry = window.YCGuide[T.W.def.id], ck = T.me.ck;
  return (T.slots.length === 1 && entry.solo && entry.solo[ck]) || entry.tips[ck] || T.W.def.sub;
}
$('b-guide').onclick = () => {
  if (!G.team || G.team.TS.ph !== YC.PH_PLAY) return;
  A.play('ui');
  G.tipUntil = G.tipUntil > clock() ? 0 : clock() + 7500;
};
function pause() {
  if (!G.on || !G.solo || G.pausedAt != null || G.team.TS.ph >= YC.PH_CLEAR) return;
  G.pausedAt = performance.now(); releaseKeys();
  const T = G.team, def = T.W.def;
  $('pause-time').textContent = fmt(T.time(clock()));
  $('pause-stage').textContent = def.name + ' · ' + def.sci;
  $('pause-tip').textContent = guideText();
  $('pause-science').textContent = window.YCGuide[def.id].science;
  $('pause').showModal();
}
function resume() {
  if (G.pausedAt == null) return;
  G.offset += performance.now() - G.pausedAt; G.pausedAt = null;
  $('pause').close(); releaseKeys(); G.last = clock();
}
$('b-pause').onclick = pause; $('b-continue').onclick = resume;
$('pause').oncancel = e => { e.preventDefault(); resume(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* o: { slot, slots, stages, team, names, solo, first, send(type, payload), onQuit } */
function startGame(o) {
  stopGame();
  G.offset = 0; G.tipUntil = 0; G.progressKey = ''; G.hudT = -1000;
  G.solo = !!o.solo; G.names = o.names || {}; G.send = o.send || null; G.myTeam = o.team | 0; G.onQuit = o.onQuit || null; G.practice = o.practice || null; G.errShown = '';
  // 직접 연결에서는 1초에 30개 이상 보낼 수 있다. 재접속한 탭은 마지막 전송 번호보다 큰 값으로 시작한다.
  G.team = new YC.Team({ slot: o.slot, slots: o.slots, stages: o.stages, build: YC.build, team: o.team | 0, spect: !o.solo, late: !!o.late, seed: o.seed | 0, df: o.df | 0, seq0: Date.now() });
  if (o.solo) { G.team.cd0 = 1.4; G.rank = null; }
  if (o.restore) G.team.restore(o.restore, performance.now());
  G.snapKey = o.snapKey || null; G.snapT = 0;
  G.team.start(performance.now(), !!o.first);
  show('s-play'); fitCanvas();
  releaseKeys();
  G.on = true; G.last = performance.now(); G.acc = 0; G.okey = ''; G.voteUntil = 0; G.stageSeen = -1; G.rttT = 0; G.matesKey = ''; G.R.cam.set = false; G.R.fx.length = 0;
  soundButtons(); $('b-pause').hidden = !o.solo; $('h-rank').hidden = true; $('b-vote').hidden = false; $('h-mates').hidden = !!o.solo && !o.practice;
  $('touch').hidden = !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  G.animation = requestAnimationFrame(frame);
  return G;
}
function stopGame() {
  cancelAnimationFrame(G.animation);
  if ($('pause').open) $('pause').close();
  G.pausedAt = null; G.offset = 0;
  window.YCSignals.stop(); $('h-guide').hidden = true;
  if (G.practice) { G.practice.stop(); G.practice = null; } G.on = false; G.team = null; $('h-over').hidden = true; $('h-hint').hidden = true; $('h-vote').hidden = true; $('h-toast').hidden = true; }

function frame() {
  if (!G.on) return;
  G.animation = requestAnimationFrame(frame);
  if (G.pausedAt != null) return;
  const now = clock(); const dt = Math.min(0.12, (now - G.last) / 1000); G.last = now; G.acc += dt;
  // 느린 기기: 그림 해상도를 낮춘다
  if (dt > 0.03) { if (++G.slow > 90 && G.q > 0.55) { G.q = Math.max(0.55, G.q - 0.2); G.slow = 0; fitCanvas(); } } else if (G.slow > 0) G.slow--;
  let n = 0;
  while (G.acc >= 1 / 60 && n < 5) { G.acc -= 1 / 60; n++; tick(now - G.acc * 1000); if (!G.on) return; }
  if (n === 5) G.acc = 0;
  draw(now);
}
function tick(now) {
  const T = G.team, k = G.keys, t = G.touch, inp = G.inp, j = k.j || t.j ? 1 : 0;
  inp.l = k.l || t.l ? 1 : 0; inp.r = k.r || t.r ? 1 : 0;
  inp.j = j; inp.jp = G.taps.j || (j && !G.pj) ? 1 : 0; inp.en = k.en || t.en || G.taps.en ? 1 : 0;
  G.pj = j; G.taps.j = G.taps.en = false;
  if (G.bot) G.bot(inp);                                                                    // 시험용: 봇이 대신 누른다
  T.me.vote = now < G.voteUntil ? 1 : 0;
  if (G.practice) G.practice.step(now);                                                     // 연습 중 진행 불가 시 안내자도 재시작에 투표한다
  if (!G.solo && now - G.rttT > 1000) {                                                     // 통신 길에 맞춰 보내는 빠르기를 정한다
    G.rttT = now; const st = Net.status(), dir = st.want > 0 && st.direct >= st.want;
    let gd = 0, gn = 0; for (const s in T.ghosts) { const g = T.ghosts[s]; if (g && g.present && g.st.buf.length) { gd += g.st.delay; gn++; } }
    G.lag = gn ? Math.round((dir ? (st.drtt || 0) / 2 : (st.rtt || 0)) + gd / gn) : 0;      // 친구 모습이 내 화면에 늦게 보이는 정도: 가는 데 걸린 시간 + 부드럽게 잇는 몫
    G.rtt = st.rtt || 0; T.selfDelay = dir ? 20 : Math.min(400, G.rtt); T.pIvl = dir ? 33 : 66; T.wIvl = dir ? 50 : 83; T.vIvl = 250;   // 직접 연결이면 초당 30번
  }
  T.tick(inp, 1 / 60, now);
  if (G.snapKey && now - G.snapT > 1000) saveProgress(now);
  for (const e of T.ev) onEvent(e, now, T);
  T.ev.length = 0;
  if (G.send) for (const m of T.out) G.send(m[0], m[1]);
  T.out.length = 0;
  // 미는 소리 · 쳇바퀴 도는 소리
  const me = T.me;
  if (me.wk && now - (G.wheelT || 0) > 170) { G.wheelT = now; A.play('wheel'); }
  if (me.pu && now - G.pushT > 280) { const b = T.W.byId[Math.abs(me.pu)]; G.pushT = now; if (b) { if (Math.abs(b.vx) > 8) { A.play('push'); G.R.spark('dust', me.x + 12, me.y + 27, 1); } else A.play('stuck', 500); } }
}
function onEvent(e, now, T) {
  const me = T.me, R = G.R, W = T.W;
  switch (e[0]) {
    case 'jump': A.play('jump'); R.spark('dust', me.x + 12, me.y + 28, 3); break;
    case 'land': A.play('land'); R.spark('dust', me.x + 12, me.y + 28, 5); break;
    case 'heavy': A.play('heavy', 300); if (now - G.heavyT > 900) { G.heavyT = now; R.text(me.x + 12, me.y - 24, '무거워서 못 뛰어!', '#ffd43b'); } break;
    case 'die': if (e[1] === 'water') { A.play('water'); R.spark('drop', e[2], e[3] + 6, 16, '#74c0fc'); } else { A.play('die'); R.spark('drop', e[2], Math.min(e[3], W.h - 20), 10, '#ffa8a8'); } R.ring(e[2], Math.min(e[3], W.h - 30), '#fff'); break;
    case 'respawn': A.play('respawn'); R.ring(me.x + 12, me.y + 14, '#fff'); break;
    case 'flag': A.play('flag'); R.spark('drop', me.x + 12, me.y, 8, '#69db7c'); break;
    case 'enter': A.play('enter'); R.ring(me.x + 12, me.y + 14, '#ffd43b'); break;
    case 'launch': A.play('launch'); R.spark('dust', me.x + 12, me.y + 28, 8); break;
    case 'go':
      A.play('go');
      if (G.solo && T.TS.stage === 0 && !store.get('yc-instructions', '')) {
        G.tipUntil = now + 5300; store.set('yc-instructions', '1');
      }
      break;
    case 'clear': A.play('clear'); if (G.solo) training.record(T); break;
    case 'done': A.play('done'); break;
    case 'stage':
      G.tipUntil = 0; G.progressKey = ''; G.errShown = '';
      R.cam.set = false; R.fx.length = 0; G.voteUntil = 0;
      if (e[2]) { toast('누가 빠졌어요! 다 같이 깃발부터 다시'); A.play('die'); }
      else if (e[1] === G.stageSeen) toast('처음부터 다시!');
      else if (e[1] > 0 && G.stageSeen === e[1] - 1 && T.TS.sk[e[1] - 1]) toast('선생님이 다음 스테이지로 넘겼어요 (+1분 30초)');
      G.stageSeen = e[1]; break;
    case 'btn': A.play('btn'); break;
    case 'door': A.play('door'); break;
    case 'dusk': case 'dawn': { const k = W.byId[e[1]]; if (!k || Math.abs(k.cx - me.x) > 760) break;        // 내가 있는 방의 하늘만
      A.play(e[0]); if (k.mode !== 'polar') R.text(k.cx, k.gy - k.ry - 30, e[0] === 'dusk' ? '밤이 됐다! 별이 보인다' : '날이 밝았다! 별이 안 보인다', e[0] === 'dusk' ? '#ffe066' : '#fff'); break; }
    case 'kick': { A.play('kick'); const o = W.byId[e[1]]; if (o) { R.spark('dust', o.px - o.ks * o.L * 0.8, o.py + 20, 8); if (o.launchV && o.kp < 0.85) R.text(o.px, o.py - 60, '힘이 모자라요! 다 같이 동시에!', '#ffd43b'); } break; }
    case 'boing': { A.play('boing'); const o = W.byId[e[1]]; if (o && o.kp < 0.85) R.text(o.x + o.w / 2, o.y - 60, '힘이 모자라요! 한 번에 뛰어요!', '#ffd43b'); break; }
    case 'thud': { A.play('thud'); const o = W.byId[e[1]]; if (o) R.spark('dust', o.x + o.w / 2, o.y + o.h, 8); break; }
    case 'lost': A.play('die'); break;
    case 'pop': { A.play('respawn'); const o = W.byId[e[1]]; if (o) R.ring(o.x + o.w / 2, o.y + o.h / 2, '#fff'); break; }
    case 'sink': A.play('sink'); { const o = W.byId[e[1]]; if (o) R.text(o.x + o.w / 2, o.y - 40, '너무 무거워요!', '#ff8787'); } break;
    case 'sail': A.play('sail'); break;
    case 'key': if (e[1] >= 0) A.play('key'); break;
    case 'unlock': A.play('unlock'); break;
  }
}
function draw(now) {
  const T = G.team, me = T.me;
  G.R.draw({ W: T.W, people: T.people(), me: T.slot, names: G.names, ck: me.ck, t: now / 1000, focus: me.fin ? null : { x: me.x + 12 + (me.dead > 0 ? 0 : me.face * 26), y: me.y + 14 }, hint: G.practice && T.TS.ph === YC.PH_PLAY && !me.fin && !(me.dead > 0) ? G.practice.hint() : null });
  window.YCSignals.draw(G, now);
  if (now - G.hudT > 90) { G.hudT = now; hud(now); }
}
function hud(now) {
  const T = G.team, TS = T.TS, me = T.me, def = T.W.def;
  const state = [TS.stage, TS.ph, me.ck, me.fin, T.W.key && T.W.key.hd, T.W.key && T.W.key.used].join('/');
  if (G.progressKey !== state) {
    G.progressKey = state;
    const tag = (G.solo && training.daily()) ? '오늘의 도전' : (TS.stage + 1) + ' / ' + T.stages.length;
    $('h-stage').replaceChildren(el('b', null, tag), el('span', null, def.name + (T.df ? ' · 하드' : '')));
    const bar = $('h-progress'); bar.replaceChildren();
    const count = T.W.flags.length + 1;
    for (let i = 0; i < count; i++) bar.append(el('i', i < me.ck || me.fin ? 'done' : i === me.ck ? 'here' : ''));
    bar.append(el('small', null, me.fin ? '도착' : (me.ck + 1) + '/' + count + ' 구간'));
    if (T.W.key) bar.append(el('small', 'key', T.W.key.used ? '열림' : T.W.key.hd >= 0 ? '열쇠 ✓' : '열쇠 필요'));
    $('b-guide').disabled = $('b-vote').disabled = TS.ph !== YC.PH_PLAY;
    $('b-pause').disabled = TS.ph >= YC.PH_CLEAR;
  }
  const tips = $('h-guide');
  tips.hidden = !(G.tipUntil > now && TS.ph === YC.PH_PLAY && !me.fin);
  if (!tips.hidden && tips.textContent !== guideText()) tips.textContent = guideText();
  $('b-guide').classList.toggle('on', !tips.hidden);
  $('h-time').textContent = fmt(TS.ph === YC.PH_DONE ? T.total(now) : T.time(now));
  $('h-total').textContent = T.stages.length > 1 && TS.ph !== YC.PH_DONE ? '합계 ' + fmt(T.total(now)) : '';
  if (G.toastT && now > G.toastT) { $('h-toast').hidden = true; G.toastT = 0; }
  if (!G.solo && T.mism > 20) { toast('판이 서로 달라요. 새로 받아 오는 중…'); freshReload(); }
  if (G.practice && G.practice.err && G.errShown !== G.practice.err) { G.errShown = G.practice.err; toast(G.practice.fatal ? '이대로는 더 못 깨요. 다 같이 처음부터 다시 해요' : 'AI 친구가 헷갈렸어요. ↺(R)을 누르면 처음부터 다시 해요'); G.toastT = now + 6000; }
  // 팀원
  const key = T.slots.join(',') + '|' + T.slots.map(s => s === T.slot ? 1 : (T.ghosts[s].present ? (T.ghosts[s].rep && T.ghosts[s].rep.fin && T.ghosts[s].rep.sr === T.sr() ? 2 : 1) : 0)).join('') + (me.fin ? 'f' : '');
  if (key !== G.matesKey) {
    G.matesKey = key; const box = $('h-mates'); box.textContent = '';
    for (const s of T.slots) { const g = T.ghosts[s], d = el('div', 'mate' + (s !== T.slot && !g.present ? ' off' : '') + ((s === T.slot ? me.fin : g.rep && g.rep.fin && g.rep.sr === T.sr()) ? ' fin' : '')); const i = el('i'); i.style.background = RD.COL[s % 6]; d.append(i, document.createTextNode(s === T.slot ? (G.solo ? '나' : (G.names[s] || '') + ' (나)') : (G.names[s] || '?'))); box.append(d); }
  }
  // 투표
  const v = T.votes(), hv = $('h-vote');
  if (v[0] > 0 && TS.ph === YC.PH_PLAY) { hv.hidden = false; hv.textContent = '↺ 처음부터 다시 ' + v[0] + '/' + v[1] + '명 (절반 넘으면 다시 시작)'; } else hv.hidden = true;
  $('b-vote').classList.toggle('on', now < G.voteUntil);
  // 문 앞 안내
  const hint = $('h-hint');
  if (TS.ph === YC.PH_PLAY && me.atExit && !me.fin) { hint.hidden = false; hint.textContent = $('touch').hidden ? '↓ 키로 들어가기' : '문 버튼으로 들어가기'; $('t-door').hidden = false; }
  else if (TS.ph === YC.PH_PLAY && me.fin) { hint.hidden = false; hint.textContent = '들어왔어요! 친구들을 기다리는 중…'; $('t-door').hidden = true; }
  else { hint.hidden = true; $('t-door').hidden = true; }
  // 순위
  if (G.rank && !G.solo) { const i = G.rank.findIndex(r => r[0] === G.myTeam); const p = $('h-rank'); if (i >= 0 && G.rank.length > 1) { p.hidden = false; p.textContent = (i + 1) + '위 / ' + G.rank.length + '팀'; } else p.hidden = true; }
  // 연결
  if (!G.solo) { const st = Net.status(), nd = $('h-net'); nd.classList.toggle('bad', !st.up); nd.textContent = !st.up ? '연결이 끊겼어요. 다시 연결하는 중…' : (T.anchor ? '● ' : '') + (st.want && st.direct >= st.want ? '친구들과 직접 연결' + (G.lag ? ' · 지연 약 ' + G.lag + 'ms' : '') : (st.direct ? '직접 ' + st.direct + '/' + st.want + ' · ' : '') + '중계 ' + (G.lag ? '· 지연 약 ' + G.lag + 'ms' : st.rtt ? st.rtt + 'ms' : '연결됨')); } else $('h-net').textContent = '';
  // 가운데 안내
  let okey = '', html = null;
  if (TS.ph === YC.PH_WAIT) { okey = 'w'; html = '<div class="t2">곧 시작해요…</div>'; }
  else if (TS.ph === YC.PH_READY) {
    const n = TS.stage === 0 && !G.solo ? Math.ceil(TS.cd) : 0; okey = 'r' + TS.stage + ':' + TS.run + ':' + n;
    html = '<div class="t1">STAGE ' + (TS.stage + 1) + ' · ' + def.name + (T.df ? ' <span class="hard">하드</span>' : '') + '</div>' + (n ? '<div class="n">' + n + '</div>' : '') + '<div class="t2">' + def.sub + '</div>';
  } else if (TS.ph === YC.PH_CLEAR) { okey = 'c' + TS.stage; html = '<div class="t1">클리어!</div><div class="t2">' + fmt(TS.cl[TS.stage]) + (TS.sk[TS.stage] ? ' (넘김)' : '') + (G.solo ? training.split(TS.stage) : '') + '</div>'; }
  else if (TS.ph === YC.PH_DONE) {
    okey = 'd' + (G.rank ? G.rank.map(r => r.join('.')).join('|') : '');
    html = '<div class="t1">완주!</div><div class="panel"><div class="big">합계 ' + fmt(T.total(now)) + '</div>' + rankHtml(G.rank, G.myTeam, T.stages.length) + (G.solo ? '' : '<p class="msg">다른 팀이 끝날 때까지 응원해 주세요!</p>') + '</div>';
  }
  if (okey !== G.okey) {
    if (TS.ph === YC.PH_READY && okey.split(':')[2] !== '0' && G.okey.charAt(0) === 'r') A.play('tick');
    G.okey = okey; const ov = $('h-over');
    if (html === null) ov.hidden = true; else { ov.hidden = false; $('h-obox').innerHTML = html; if (TS.ph === YC.PH_DONE && G.solo) training.results(T, $('h-obox')); }
  }
}
/* 순위표 (rk: [[팀, 깬 수, 합계ms, 완주, 지금 스테이지, 팀원 이름들], ...]) */
function rankHtml(rk, mine, total) {
  if (!rk || !rk.length) return '';
  let h = '<div class="rank">';
  rk.forEach((r, i) => {
    let dots = ''; for (let s = 0; s < total; s++) dots += '<i class="' + (s < r[1] ? 'ok' : (s === r[4] && !r[3] ? 'now' : '')) + '"></i>';
    h += '<div class="rk' + (r[0] === mine ? ' mine' : '') + (r[3] ? ' done' : '') + '"><div class="no">' + (r[3] && i < 3 ? MEDAL[i] : i + 1) + '</div><div class="nm">' + teamName(r[0]) + '<span class="dots">' + dots + '</span><small>' + esc(r[5] || '') + '</small></div><div class="tm">' + fmt(r[2]) + '</div></div>';
  });
  return h + '</div>';
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* ═══════════════════ 혼자 연습 ═══════════════════ */
const training = window.YCTraining({ $, el, fmt, store, show, clock, startGame, stopGame });
const soloStart = training.start;

/* ═══════════════════ 학생 ═══════════════════ */
const S = { on: false, id: '', name: '', code: '', room: null, joined: false, run: -1, playTeam: -1, playSlot: -1, hello: 0, subs: [], slotKey: '', hiAt: 0, meshWant: '', meshNow: '', meshAt: 0 };
const TAB = Net.newId(), BC = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('yeongcha') : null;
const JS = { get() { try { return JSON.parse(sessionStorage.getItem('yc-join') || 'null'); } catch (e) { return null; } }, set(v) { try { if (v) sessionStorage.setItem('yc-join', JSON.stringify(v)); else sessionStorage.removeItem('yc-join'); } catch (e) {} } };
const SNAP = { get() { try { return JSON.parse(sessionStorage.getItem('yc-snap') || 'null'); } catch (e) { return null; } }, set(v) { try { if (v) sessionStorage.setItem('yc-snap', JSON.stringify(v)); else sessionStorage.removeItem('yc-snap'); } catch (e) {} } };
function saveProgress(now) {
  const T = G.team;
  if (!G.on || !G.snapKey || !T || !(T.heard || T.anchor)) return;
  G.snapT = now;
  SNAP.set({ ...G.snapKey, at: Date.now(), s: T.snap(now) });
}
// 정기 저장 사이에 새로고침해도 방금 통과한 깃발과 카운트다운을 보존한다.
window.addEventListener('pagehide', () => saveProgress(clock()));
if (BC) BC.onmessage = e => {                                                               // 같은 기기의 다른 탭에서 같은 방에 또 들어오면 이 탭은 물러난다
  const m = e.data; if (!m || m.t !== 'join' || !S.on || m.code !== S.code || m.id !== S.id || m.tab === TAB) return;
  S.on = false; clearInterval(S.hello); stopGame(); Net.close(); JS.set(null); show('s-title'); setTimeout(() => alert('다른 탭에서 같은 방에 들어와서 이 탭은 나갔어요.'), 50);
};
$('b-join').onclick = () => { A.play('ui'); $('in-name').value = store.get('yc-name', ''); $('join-msg').textContent = ''; show('s-join'); ($('in-name').value ? $('in-code') : $('in-name')).focus(); };
$('in-code').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
$('in-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('b-enter').click(); });
$('in-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('in-code').focus(); });
$('b-enter').onclick = () => {
  const name = $('in-name').value.trim().slice(0, 8), code = $('in-code').value.trim();
  if (!name) { $('join-msg').textContent = '별명을 적어 주세요.'; return; }
  if (!/^\d{4}$/.test(code)) { $('join-msg').textContent = '방 코드는 숫자 4자리예요.'; return; }
  A.play('ui'); joinRoom(name, code);
};
$('b-leave').onclick = () => leaveRoom();
$('b-end-back').onclick = () => leaveRoom();
function joinRoom(name, code) {
  if (qs.has('room') && qs.get('room') !== code) {
    const url = new URL(location.href);
    url.searchParams.set('room', code);
    qs.set('room', code);
    history.replaceState(null, '', url);
  }
  S.name = name; S.code = code; S.id = store.get('yc-id-' + code, '') || Net.newId(); store.set('yc-id-' + code, S.id); store.set('yc-name', name);
  S.room = null; S.joined = false; S.run = -1; S.playTeam = -1; S.on = true; S.subs = []; S.meshWant = S.meshNow = '';
  JS.set({ code: code, name: name, at: Date.now() }); if (BC) BC.postMessage({ t: 'join', code: code, id: S.id, tab: TAB });
  Net.open(code, S.id, studentMsg, () => { if (!S.on) return; if (!G.on) updateWait(); if (Date.now() - S.hiAt > 400) sayHi(); });
  Net.sub('h');
  clearInterval(S.hello); S.hello = setInterval(studentBeat, 2000);
  show('s-wait'); updateWait();
}
function sayHi() { if (!S.on) return; S.hiAt = Date.now(); Net.say('c', { t: 'hi', n: S.name, br: Net.status().br, v: YC.VERSION, lg: G.on && !G.solo ? G.lag | 0 : 0 }); }
function studentBeat() {
  sayHi(); if (S.on && !G.on) updateWait();
  // 대기실에서 팀이 정해지고 잠잠해지면 팀원끼리 미리 직접 연결해 둔다
  if (S.on && S.room && S.room.ph === 'lobby' && S.meshWant !== S.meshNow && Date.now() - S.meshAt > 1500) { S.meshNow = S.meshWant; Net.mesh(S.meshWant ? S.meshWant.split(',') : []); }
}
function leaveRoom(msg) {
  if (S.on) Net.say('c', { t: 'bye' });
  JS.set(null); SNAP.set(null);
  S.on = false; clearInterval(S.hello); stopGame(); setTimeout(() => { if (!S.on && !H.on) Net.close(); }, 300);
  show('s-title'); if (msg) setTimeout(() => alert(msg), 50);
}
function studentMsg(ch, d) {
  if (!S.on) return;
  if (ch === 'h') { if (d && d.t === 'room') onRoom(d); return; }
  if (!G.on || !G.team || ch.charCodeAt(0) !== 116) return;
  const a = ch.split('/'); if (a.length !== 3 || +a[0].slice(1) !== S.playTeam) return;
  if (a[2] === 'p') G.team.onPlayer(+a[1], d, performance.now()); else if (a[2] === 'w') G.team.onWorld(+a[1], d, performance.now());
  else if (a[2] === 's') window.YCSignals.receive(G, +a[1], d);
}
function onRoom(d) {
  if (!Array.isArray(d.pl)) return;
  if (d.ver && d.ver > YC.VERSION) { freshReload(); return; }                              // 선생님 판이 더 새것: 새로 받아 온다
  S.room = d; S.roomAt = Date.now(); if (typeof d.db === 'string') Net.db = d.db;
  if (d.closed) { leaveRoom('선생님이 방을 닫았어요.'); return; }
  if (Array.isArray(d.kick) && d.kick.indexOf(S.id) >= 0) { leaveRoom('선생님이 방에서 내보냈어요.'); return; }
  const me = d.pl.find(p => p[0] === S.id);
  if (!me) { S.joined = false; if (G.on) { stopGame(); show('s-wait'); } updateWait(); return; }
  S.joined = true;
  const mates = d.pl.filter(p => p[2] === me[2]);
  G.rank = d.rk || null; G.myTeam = me[2];
  if (d.ph !== 'play' && G.snapKey) { G.snapKey = null; SNAP.set(null); }
  if (d.ph === 'lobby') {
    S.run = -1; if (G.on) stopGame(); show('s-wait'); updateWait();
    const want = mates.filter(p => p[0] !== S.id).map(p => p[0]).sort().join(','); if (want !== S.meshWant) { S.meshWant = want; S.meshAt = Date.now(); }
  }
  else if (d.ph === 'play') {
    if (S.run !== d.run || S.playTeam !== me[2] || S.playSlot !== me[3] || !G.on) beginPlay(d, me, mates);
    else {
      const key = mates.map(p => p[3] + p[1]).join(',');
      if (key !== S.slotKey) { S.slotKey = key; subMates(me, mates); G.team.setSlots(mates.map(p => p[3])); G.names = {}; mates.forEach(p => { G.names[p[3]] = p[1]; }); G.matesKey = ''; }
      if (d.skip && d.skip[me[2]] !== undefined) G.team.skipReq = d.skip[me[2]];
    }
  } else if (d.ph === 'end') { if (G.on) stopGame(); showEnd(d, me); }
}
function subMates(me, mates) {
  const want = mates.filter(p => p[3] !== me[3]).map(p => 't' + me[2] + '/' + p[3] + '/#');
  for (const t of S.subs) if (want.indexOf(t) < 0) Net.unsub(t);
  for (const t of want) if (S.subs.indexOf(t) < 0) Net.sub(t);
  S.subs = want;
  S.meshWant = S.meshNow = mates.filter(p => p[0] !== S.id).map(p => p[0]).sort().join(','); Net.mesh(S.meshWant ? S.meshWant.split(',') : []);
}
function beginPlay(d, me, mates) {
  S.run = d.run; S.playTeam = me[2]; S.playSlot = me[3]; S.slotKey = mates.map(p => p[3] + p[1]).join(',');
  for (const t of S.subs) Net.unsub(t); S.subs = [];
  subMates(me, mates);
  const slots = mates.map(p => p[3]), names = {}; mates.forEach(p => { names[p[3]] = p[1]; });
  const team = me[2], slot = me[3], sn = SNAP.get();
  // v17은 v15·16의 기존 스테이지 뒤에 두 판만 추가했다. 배포 중 갱신된 탭에도 적용한다.
  const compatible = sn && (sn.ver === YC.VERSION || (YC.VERSION === 17 && (sn.ver === 15 || sn.ver === 16)));
  const df = d.df === 1 ? 1 : 0, restore = compatible && sn.code === S.code && sn.run === d.run && (sn.df | 0) === df && sn.team === team && sn.slot === slot && Date.now() - sn.at < 180000 ? sn.s : null;
  startGame({ slot: slot, slots: slots, stages: d.st, team: team, names: names, first: (d.age | 0) < 6000 && slot === Math.min.apply(null, slots),
    late: !!restore || (d.age | 0) >= 6000, restore: restore, seed: d.run | 0, df: df, snapKey: { ver: YC.VERSION, code: S.code, run: d.run, df: df, team: team, slot: slot },
    send: (type, pay) => { if (type === 'v') Net.send('v', pay); else Net.team('t' + team + '/' + slot + '/' + type, pay); } });
  if (d.skip && d.skip[team] !== undefined) G.team.skipReq = d.skip[team];
}
function updateWait() {
  const d = S.room, st = Net.status();
  $('w-code').textContent = S.code; $('w-name').textContent = S.name;
  $('w-net').textContent = st.up ? '연결됨 ' + st.up + '/' + st.total : (st.slow ? '⚠ 연결이 안 돼요' : '연결하는 중…');
  const me = d && d.pl.find(p => p[0] === S.id), box = $('w-teams'); box.textContent = '';
  if (!st.up && st.slow) $('w-msg').textContent = '중계 서버에 연결되지 않아요. 학교 와이파이가 막고 있을 수 있어요. 선생님께 알려 주세요.';
  else if (!d) $('w-msg').textContent = '방 ' + S.code + '을(를) 찾는 중… 코드가 맞는지 확인해요.';
  else if (Date.now() - S.roomAt > 8000) $('w-msg').textContent = '선생님 화면과 연결이 끊겼어요. 잠시 기다려 보세요.';
  else if (!me) $('w-msg').textContent = '들어가는 중…';
  else $('w-msg').textContent = '들어왔어요! 선생님이 시작하면 바로 시작해요. (지금 ' + d.pl.length + '명)';
  if (me) { RD.face($('w-face'), me[3], me[3]); $('w-team').textContent = teamName(me[2]); } else { $('w-team').textContent = ''; const c = $('w-face'); c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  if (d) {
    const teams = {}; d.pl.forEach(p => { (teams[p[2]] || (teams[p[2]] = [])).push(p); });
    Object.keys(teams).sort((a, b) => a - b).forEach(k => {
      const t = el('div', 'team' + (me && +k === me[2] ? ' mine' : '')); t.append(el('h3', null, teamName(+k)));
      teams[k].sort((a, b) => a[3] - b[3]).forEach(p => { const c = el('span', 'chip'); c.append(face(p[3], 11), document.createTextNode(p[1])); t.append(c); });
      box.append(t);
    });
  }
}
function showEnd(d, me) {
  show('s-end');
  const i = (d.rk || []).findIndex(r => r[0] === me[2]);
  $('e-mine').textContent = i >= 0 ? teamName(me[2]) + ' · ' + (i + 1) + '위 · ' + fmt(d.rk[i][2]) : '';
  $('e-rank').innerHTML = rankHtml(d.rk, me[2], (d.st || []).length);
}

/* ═══════════════════ 선생님 ═══════════════════ */
const H = { on: false, code: '', id: '', ph: 'lobby', run: 0, df: 0, mix: 1, t0: 0, players: new Map(), seq: 0, nTeams: 0, stages: YC.packs[0].ids.slice(), skip: {}, kick: [], viewers: {}, vr: {}, sel: null, timer: 0, db: '', manual: false, dirty: true, lastBeat: 0, lastUi: 0, final: null, frame: 0 };
const SS = { get() { try { return JSON.parse(sessionStorage.getItem('yc-host') || 'null'); } catch (e) { return null; } }, set(v) { try { if (v) sessionStorage.setItem('yc-host', JSON.stringify(v)); else sessionStorage.removeItem('yc-host'); } catch (e) {} } };
$('b-host').onclick = () => { A.play('ui'); hostOpen(null); };
(function () { const s = SS.get(); if (s && s.code && Date.now() - s.at < 3 * 3600 * 1000) { const b = $('b-resume'); b.hidden = false; b.textContent = '열어 둔 방 ' + s.code + ' 다시 열기'; b.onclick = () => hostOpen(s); let auto = false; try { auto = sessionStorage.getItem('yc-autoresume') === '1'; sessionStorage.removeItem('yc-autoresume'); } catch (e) {} if (auto) setTimeout(() => hostOpen(s), 50); } })();
function hostOpen(saved) {
  stopGame(); S.on = false; clearInterval(S.hello);
  H.autoEnd = 0;
  cancelAnimationFrame(H.animation);
  Object.assign(H, { on: true, ph: 'lobby', run: 0, t0: 0, seq: 0, nTeams: 0, stages: YC.packs[0].ids.slice(), skip: {}, kick: [], viewers: {}, vr: {}, sel: null, manual: false, dirty: true, final: null, finalStat: null, finalSplits: null, closed: false, db: '', lastUi: -1e9 });
  H.players = new Map(); H.mix = +store.get('yc-hmix', '1') === 1 ? 1 : 0;   // 스테이지 순서 섞기 (처음엔 섞기)
  if (saved) {
    H.code = saved.code; H.id = saved.id; H.ph = saved.ph; H.run = saved.run; H.df = saved.df === 1 ? 1 : 0; H.t0 = saved.t0; H.nTeams = saved.nTeams; H.stages = saved.stages; H.manual = saved.manual; H.skip = saved.skip || {}; H.kick = saved.kick || []; H.seq = saved.seq || 0; H.final = saved.final || null; H.finalStat = saved.fstat || null; H.finalSplits = saved.fsplit || null;
    (saved.players || []).forEach(p => H.players.set(p.id, { ...p, last: -Infinity }));
  } else { H.code = String(1000 + Math.floor(Math.random() * 9000)); H.id = 'H' + Net.newId(); H.df = +store.get('yc-hdiff', '0') === 1 ? 1 : 0; }
  Net.open(H.code, H.id, hostMsg, () => { H.dirty = true; });
  Net.sub('c'); Net.sub('v');
  clearInterval(H.timer); H.timer = setInterval(hostBeat, 250);
  show('s-host'); hostView(); H.animation = requestAnimationFrame(hostFrame);
}
function hostClose() { if (!confirm('방을 닫을까요? 학생들은 처음 화면으로 돌아갑니다.')) return; H.ph = 'lobby'; H.closed = true; hostSay(); H.on = false; clearInterval(H.timer); SS.set(null); setTimeout(() => { if (!H.on && !S.on) Net.close(); }, 400); $('b-resume').hidden = true; show('s-title'); }
$('hc-close').onclick = hostClose; $('he-close').onclick = hostClose;
function hostMsg(ch, d, from) {
  if (!H.on || !d) return;
  const now = performance.now();
  if (ch === 'v') { const k = d.k | 0; if (H.ph !== 'play' || k < 0 || k >= 60) return; (H.viewers[k] || (H.viewers[k] = new YC.Viewer({ stages: H.stages, build: YC.build, seed: H.run, df: H.df }))).onPacket(d, now); return; }
  if (ch !== 'c' || !from) return;
  if (d.t === 'bye') {
    const p = H.players.get(from);
    if (!p) return;
    if (H.ph === 'play') p.last = -1e9;
    else {
      H.players.delete(from);
      if (H.sel === p) H.sel = null;
      if (H.ph === 'lobby' && !H.manual) assignAll();
    }
    H.dirty = true;
    return;
  }
  if (d.t !== 'hi' || H.kick.indexOf(from) >= 0) return;
  if (d.v && d.v > YC.VERSION) { try { sessionStorage.setItem('yc-autoresume', '1'); } catch (e) {} hostSay(); freshReload(); return; }   // 학생 판이 더 새것: 선생님 화면도 새로 받아 와 방을 이어서 연다
  let p = H.players.get(from);
  if (!p) {
    if (H.players.size >= 60) return;
    p = { id: from, name: '', order: ++H.seq, team: -1, slot: -1, last: now, br: null }; H.players.set(from, p);
    if (H.ph === 'lobby' && !H.manual) assignAll(); else placeLate(p);
    A.play('join'); H.dirty = true;
  }
  const name = String(d.n || '?').slice(0, 8); if (name !== p.name) { p.name = name; H.dirty = true; }
  p.last = now; p.br = d.br || null; p.lag = d.lg | 0;
}
function teamCount() { const n = H.players.size; return Math.max(1, Math.ceil(n / 6), H.nTeams || Math.ceil(n / 4)); }
function assignAll() { const T = teamCount(), cnt = []; [...H.players.values()].sort((a, b) => a.order - b.order).forEach((p, i) => { p.team = i % T; p.slot = cnt[p.team] = (cnt[p.team] === undefined ? 0 : cnt[p.team] + 1); }); H.dirty = true; }
function freeSlot(team, except) { const used = {}; H.players.forEach(p => { if (p.team === team && p !== except) used[p.slot] = 1; }); for (let s = 0; s < 6; s++) if (!used[s]) return s; return -1; }
function placeLate(p) {
  const size = {}; let T = 0; H.players.forEach(q => { if (q !== p && q.team >= 0) { size[q.team] = (size[q.team] || 0) + 1; T = Math.max(T, q.team + 1); } });
  let best = -1; for (let k = 0; k < Math.max(T, 1); k++) if ((size[k] || 0) < 6 && (best < 0 || (size[k] || 0) < (size[best] || 0))) best = k;
  if (best < 0) best = T;
  p.team = best; p.slot = freeSlot(best, p); H.dirty = true;
}
function movePlayer(p, team) { if (p.team === team) return; const s = freeSlot(team, p); if (s < 0) return; p.team = team; p.slot = s; H.manual = true; H.dirty = true; }
function rankNow() {
  const now = performance.now(), teams = {}; H.players.forEach(p => { (teams[p.team] || (teams[p.team] = [])).push(p); });
  const rk = Object.keys(teams).map(k => {
    const v = H.viewers[k], cl = v ? v.TS.cl : []; let c = 0; for (let i = 0; i < H.stages.length; i++) if (cl[i] > 0) c++;
    return [+k, c, v ? Math.round(v.total(now)) : 0, v && v.TS.ph === YC.PH_DONE ? 1 : 0, v ? v.TS.stage : 0, teams[k].sort((a, b) => a.slot - b.slot).map(p => p.name).join(' · ')];
  });
  rk.sort((a, b) => b[3] - a[3] || b[1] - a[1] || a[2] - b[2] || a[0] - b[0]);
  return rk;
}
function hostSay() {
  if (!H.on) return;
  const pl = [...H.players.values()].sort((a, b) => a.order - b.order).map(p => [p.id, p.name, p.team, p.slot]);
  Net.say('h', { t: 'room', ver: YC.VERSION, ph: H.ph, run: H.run, df: H.df, age: H.ph === 'play' ? Date.now() - H.t0 : 0, st: H.stages, db: H.db, pl: pl, skip: H.skip, kick: H.kick.slice(-30), closed: H.closed ? 1 : 0, rk: H.ph === 'end' && H.final ? H.final : rankNow() });
  SS.set({ at: Date.now(), code: H.code, id: H.id, ph: H.ph, run: H.run, df: H.df, t0: H.t0, nTeams: H.nTeams, stages: H.stages, manual: H.manual, skip: H.skip, kick: H.kick.slice(-30), seq: H.seq, final: H.final, fstat: H.finalStat || null, fsplit: H.finalSplits || null, players: [...H.players.values()].map(p => ({ id: p.id, name: p.name, order: p.order, team: p.team, slot: p.slot })) });
}
function hostBeat() {
  if (!H.on) return;
  const now = performance.now();
  if (H.dirty || now - H.lastBeat > 1000) {
    if (now - H.lastBeat > 900) { const brs = []; H.players.forEach(p => { if (p.br && now - p.last < 6000) brs.push(p.br); }); H.db = Net.pickDb(brs, H.db); Net.db = H.db; }
    H.lastBeat = now; hostSay();
    if (H.dirty) { H.dirty = false; hostView(); }
  }
}
function hostView() {
  $('h-lobby').hidden = H.ph !== 'lobby'; $('h-play').hidden = H.ph !== 'play'; $('h-end').hidden = H.ph !== 'end';
  if (H.ph === 'lobby') hostLobby(); else if (H.ph === 'play') hostPlayUi(); else hostEndUi();
}
function hostNetText() { const st = Net.status(); return st.up ? '중계 서버 연결됨 ' + st.up + '/' + st.total + (st.via ? ' · ' + st.via + (st.rtt ? ' ' + st.rtt + 'ms' : '') : '') + (st.sigOnly ? ' (느린 통로만 연결됨: 움직임이 끊겨 보일 수 있어요)' : '') : (st.slow ? '⚠ 중계 서버에 연결되지 않습니다. 학교 방화벽이 막고 있을 수 있어요. 다른 통신망(핫스팟 등)에서 다시 해 보세요.' : '중계 서버에 연결하는 중…'); }
// 코드는 브라우저에서 만들고, 초대 주소에는 방 번호만 넣는다.
function invite(code) {
  const button = $('hc-qr'), link = new URL(location.pathname, location.href);
  link.searchParams.set('room', code);
  if (button.dataset.link === link.href) return;
  button.dataset.link = link.href;
  const qr = window.qrcode(0, 'M'); qr.addData(link.href); qr.make();
  button.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 24, scalable: true });
  $('qr-large').replaceChildren(button.firstElementChild.cloneNode(true));
  $('qr-modal').querySelector('h2').textContent = '방 코드 ' + code;
}
$('hc-qr').onclick = () => $('qr-modal').showModal();
$('qr-close').onclick = () => $('qr-modal').close();
$('hc-copy').onclick = async () => {
  const link = $('hc-qr').dataset.link;
  try {
    await navigator.clipboard.writeText(link);
    $('hc-copy').textContent = '복사했어요!';
    setTimeout(() => { $('hc-copy').textContent = '참가 링크 복사'; }, 1800);
  } catch { prompt('이 주소를 복사해 주세요.', link); }
};
// 학생은 2초마다 접속을 알린다. 일시적으로 끊겨도 대기실에서 자리를 유지하고 시작 시에만 제외한다.
const LOBBY_GRACE = 7000;
function lobbyStatus(now) {
  let offline = 0;
  for (const p of H.players.values()) {
    const away = now - p.last > LOBBY_GRACE;
    if (p.chip) {
      p.chip.classList.toggle('off', away);
      p.chip.title = away ? '연결이 끊겨 지금 시작하면 제외됩니다.' : '';
    }
    if (away) offline++;
  }
  const count = H.players.size - offline;
  $('hc-start').disabled = !count;
  $('hc-summary').textContent = count + '명 참가 · ' + H.stages.length + '개 스테이지';
  $('hc-net').textContent = hostNetText() + ' · 접속 ' + count + '명' + (offline ? ' · 연결이 끊긴 ' + offline + '명은 시작할 때 제외돼요.' : '');
}
function hostLobby() {
  $('hc-code').textContent = H.code; invite(H.code);
  $('hc-url').textContent = location.host + location.pathname.replace(/index\.html$/, '');
  const T = H.players.size ? Math.max(...[...H.players.values()].map(p => p.team)) + 1 : teamCount();
  $('hc-tn').textContent = String(T);
  const courses = $('course-sets');
  courses.replaceChildren();
  const groups = [['힘과 운동', YC.order.slice(0, 5)], ['전기·열·빛', YC.order.slice(5, 10)], ['하늘', YC.packs[1].ids], ['전체', YC.order]];
  for (const [label, ids] of groups) {
    const selected = H.stages.length === ids.length && ids.every(id => H.stages.includes(id));
    const b = el('button', selected ? 'active' : '', label);
    b.setAttribute('aria-pressed', selected);
    b.title = ids.map(id => YC.build(id).name).join(' · ');
    b.onclick = () => { H.stages = ids.slice(); H.dirty = true; A.play('ui'); hostBeat(); };
    courses.append(b);
  }
  const cs = $('hc-stages'); cs.textContent = ''; let no = 0;
  YC.packs.forEach((pk, pi) => {                                                             // 편 이름을 누르면 그 편을 통째로 넣거나 뺀다
    if (pi) cs.append(el('span', 'brk'));
    const all = pk.ids.every(id => H.stages.indexOf(id) >= 0), pb = el('button', 'chk pk' + (all ? ' on' : ''), pk.name + ' 편');
    pb.onclick = () => { const keep = H.stages.filter(x => pk.ids.indexOf(x) < 0), next = all ? keep : keep.concat(pk.ids); if (!next.length) return; H.stages = YC.order.filter(x => next.indexOf(x) >= 0); A.play('ui'); H.dirty = true; hostBeat(); };
    cs.append(pb);
    pk.ids.forEach(id => { const b = el('button', 'chk' + (H.stages.indexOf(id) >= 0 ? ' on' : ''), (++no) + ' ' + YC.build(id).name); b.onclick = () => { const at = H.stages.indexOf(id); if (at >= 0) { if (H.stages.length > 1) H.stages.splice(at, 1); } else H.stages = YC.order.filter(x => x === id || H.stages.indexOf(x) >= 0); H.dirty = true; hostBeat(); }; cs.append(b); });
  });
  const mx = $('hc-mix'); mx.textContent = '';                                          // 스테이지 순서: 고른 차례대로 / 판마다 섞기 (한 방의 모든 팀은 같은 순서·같은 배치)
  [['차례대로', 0], ['판마다 섞기', 1]].forEach(([nm, k]) => { const b = el('button', 'chk' + (H.mix === k ? ' on' : ''), nm); b.onclick = () => { if (H.mix === k) return; H.mix = k; store.set('yc-hmix', String(k)); A.play('ui'); H.dirty = true; hostBeat(); }; mx.append(b); });
  const dfb = $('hc-diff'); dfb.textContent = '';
  YC.DIFF.forEach((nm, k) => { const b = el('button', 'chk' + (H.df === k ? ' on' : '') + (k ? ' hd' : ''), nm); b.onclick = () => { if (H.df === k) return; H.df = k; store.set('yc-hdiff', String(k)); A.play('ui'); H.dirty = true; hostBeat(); }; dfb.append(b); });
  $('hc-dnote').textContent = H.df ? '하드: 노말에 더해, 한 명이라도 빠지면 다 같이 그 방 깃발부터 다시(연대 책임) · 정해진 색 친구만 누를 수 있는 단추 · 불 꺼진 방. 맞춰 뛰는 시간은 노말과 같아요' : '노말: 장치가 여럿 붙은 판 (셋이 탑 쌓기, 쇠 추, 합선 스위치, 함정 판…)';
  const box = $('hc-teams'); box.textContent = '';
  const now = performance.now();
  for (let k = 0; k < Math.max(T, 1); k++) {
    const mem = [...H.players.values()].filter(p => p.team === k).sort((a, b) => a.slot - b.slot);
    const t = el('div', 'team' + (H.sel && H.sel.team !== k ? ' pick' : '')), h = el('h3'); h.append(document.createTextNode(teamName(k)), el('small', null, mem.length + '명' + (mem.length === 1 ? ' (혼자!)' : ''))); t.append(h);
    t.onclick = () => { if (H.sel && H.sel.team !== k) { movePlayer(H.sel, k); H.sel = null; hostBeat(); hostView(); } };
    mem.forEach(p => {
      const c = p.chip = el('span', 'chip' + (H.sel === p ? ' sel' : '')); c.append(face(p.slot, 13), document.createTextNode(p.name || '…'));
      c.onclick = e => { e.stopPropagation(); if (H.sel === p) { if (confirm(p.name + ' 님을 방에서 내보낼까요?')) { H.players.delete(p.id); H.kick.push(p.id); if (!H.manual) assignAll(); H.dirty = true; hostBeat(); } H.sel = null; } else H.sel = p; hostView(); };
      t.append(c);
    });
    box.append(t);
  }
  lobbyStatus(now);
}
$('hc-tm').onclick = () => { const cur = +$('hc-tn').textContent; H.nTeams = Math.max(1, cur - 1); H.manual = false; assignAll(); hostBeat(); };
$('hc-tp').onclick = () => { const cur = +$('hc-tn').textContent; H.nTeams = Math.min(Math.max(1, H.players.size), cur + 1); H.manual = false; assignAll(); hostBeat(); };
$('hc-auto').onclick = () => { H.manual = false; assignAll(); hostBeat(); };
$('hc-shuffle').onclick = () => { const a = [...H.players.values()]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i].order; a[i].order = a[j].order; a[j].order = t; } H.manual = false; assignAll(); hostBeat(); };
$('hc-start').onclick = () => {
  if (!H.on || H.ph !== 'lobby') return;
  const now = performance.now();
  lobbyStatus(now);
  if ($('hc-start').disabled) return;
  const before = H.players.size;
  for (const [id, p] of H.players) if (now - p.last > LOBBY_GRACE) H.players.delete(id);
  if (before !== H.players.size && !H.manual) assignAll();
  { const a = YC.order.filter(id => H.stages.indexOf(id) >= 0);                        // 지난 판에 섞인 순서가 남아 있으니 늘 원래 순서에서 시작한다
    if (H.mix) for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }   // 판마다 스테이지 순서를 섞는다
    H.stages = a; }
  A.play('go'); H.ph = 'play'; H.run = Date.now() % 1000000; H.t0 = Date.now(); H.skip = {}; H.viewers = {}; H.vr = {}; H.final = null; H.sel = null; H.dirty = true; H.autoEnd = 0; hostBeat();
  const start = H.t0;
  for (const ms of [300, 700]) setTimeout(() => { if (H.on && H.ph === 'play' && H.t0 === start) hostSay(); }, ms);
};
function finishRound() {
  H.autoEnd = 0; H.ph = 'end'; H.final = rankNow(); H.finalStat = collectStats(); H.finalSplits = collectSplits();
  H.dirty = true; hostBeat(); A.play('done');
}
$('hp-end').onclick = () => { if (confirm('지금 끝내고 결과를 볼까요?')) finishRound(); };
$('he-again').onclick = () => {
  H.ph = 'lobby'; H.viewers = {}; H.vr = {}; H.final = H.finalStat = H.finalSplits = null;
  if (!H.manual) assignAll();
  H.dirty = true; hostBeat();
};
function hostPlayUi() {
  $('hp-code').textContent = '방 ' + H.code + ' · ' + YC.DIFF[H.df];
  const box = $('hp-views'); box.textContent = ''; H.vr = {};
  const teams = {}; H.players.forEach(p => { (teams[p.team] || (teams[p.team] = [])).push(p); });
  Object.keys(teams).sort((a, b) => a - b).forEach(k => {
    const v = el('div', 'view'), c = el('canvas'), cap = el('div', 'cap'), nm = el('b', null, teamName(+k) + ' · ' + teams[k].sort((a, b) => a.slot - b.slot).map(p => p.name).join(' ')), tm = el('span', null, ''), wait = el('div', 'wait', '연결을 기다리는 중…');
    const sk = el('button', 'btn slim skip', '넘기기'); sk.onclick = () => { const vw = H.viewers[k]; if (!vw) return; if (!confirm(teamName(+k) + '을 다음 스테이지로 넘길까요? (벌칙 1분 30초)')) return; H.skip[k] = vw.TS.stage; H.dirty = true; hostBeat(); };
    cap.append(nm, tm); v.append(c, cap, wait, sk); box.append(v);
    const names = {}; teams[k].forEach(p => { names[p.slot] = p.name; });
    H.vr[k] = { R: new RD(c), cv: c, tm: tm, wait: wait, box: v, names: names, sk: sk, ids: teams[k].map(p => p.id) };
  });
}
function hostFrame() {
  if (!H.on) return;
  H.animation = requestAnimationFrame(hostFrame);
  const now = performance.now(); H.frame++;
  if (H.ph === 'play') {
    const keys = Object.keys(H.vr);
    keys.forEach((k, i) => {
      const r = H.vr[k], v = H.viewers[k];
      if (!v || !v.W) { r.wait.hidden = false; return; }
      r.wait.hidden = now - v.last < 6000; if (!r.wait.hidden) r.wait.textContent = '이 팀의 연결이 끊겼어요…';
      if ((H.frame + i) % 2) return;                                                        // 팀 화면은 번갈아 가며 그린다
      v.update(now); v.ev.length = 0;
      const w = r.cv.clientWidth, h = r.cv.clientHeight; if (w < 10) return;
      r.R.fit(w, h, 1);
      r.R.draw({ W: v.W, people: v.pl, me: -1, names: r.names, ck: v.TS.ck, t: now / 1000, focus: null, plain: true });
      const done = v.TS.ph === YC.PH_DONE; r.box.classList.toggle('done', done); r.sk.hidden = done;
      let lg = 0; for (const id of r.ids) { const p = H.players.get(id); if (p && p.lag > lg) lg = p.lag; }   // 이 팀에서 가장 늦게 보이는 학생의 지연
      r.tm.textContent = done ? '완주 ' + fmt(v.total(now)) : (v.TS.stage + 1) + '/' + H.stages.length + ' ' + v.W.def.name + ' · ' + fmt(v.time(now)) + (lg ? ' · 지연 ' + lg + 'ms' : '');
    });
    if (now - H.lastUi > 500) {
      H.lastUi = now; const rk = rankNow(); $('hp-rank').innerHTML = rankHtml(rk, -1, H.stages.length); $('hp-net').textContent = hostNetText();
      // 현재 판의 모든 팀이 계속 완주한 상태일 때만 결과로 넘어간다.
      if (!rk.length || !rk.every(r => r[3])) H.autoEnd = 0;
      else if (!H.autoEnd) H.autoEnd = now + 2500;
      else if (now >= H.autoEnd) finishRound();
    }
  } else if (H.ph === 'lobby' && now - H.lastUi > 1000) { H.lastUi = now; lobbyStatus(now); }
}
function collectStats() { const out = []; H.players.forEach(p => { const v = H.viewers[p.team], s = v && v.stat && v.stat[p.slot]; if (s) out.push({ name: p.name, team: p.team, s: s }); }); return out; }
function collectSplits() { const out = {}; Object.keys(H.viewers).forEach(k => { const v = H.viewers[k]; out[k] = { cl: v.TS.cl.slice(), sk: v.TS.sk.slice() }; }); return out; }
function hostEndUi() {
  const rk = H.final || [], pod = $('he-podium'); pod.textContent = '';
  [1, 0, 2].forEach(i => { const r = rk[i]; if (!r) return; const d = el('div', 'pod p' + (i + 1)); d.append(el('div', 'md', MEDAL[i]), el('div', 'nm', teamName(r[0])), el('div', 'tm', r[3] ? fmt(r[2]) : r[1] + '/' + H.stages.length + ' 스테이지'), el('small', null, r[5])); pod.append(d); });
  // 스테이지별 기록
  const tb = $('he-table'); tb.textContent = ''; const sp = H.finalSplits || {};
  rk.forEach((r, i) => {
    const row = el('div', 'rk' + (r[3] ? ' done' : '')), nm = el('div', 'nm'), s = sp[r[0]] || { cl: [], sk: [] };
    nm.append(document.createTextNode(teamName(r[0])), el('small', null, H.stages.map((id, j) => YC.build(id).name + ' ' + (s.cl[j] > 0 ? fmt(s.cl[j]) + (s.sk[j] ? '(넘김)' : '') : '–')).join('  ·  ')));
    row.append(el('div', 'no', i < 3 && r[3] ? MEDAL[i] : String(i + 1)), nm, el('div', 'tm', fmt(r[2]))); tb.append(row);
  });
  // 재미로 보는 상
  const aw = $('he-awards'); aw.textContent = ''; const st = H.finalStat || [];
  const top = (idx, min) => { let b = null; for (const x of st) if (x.s[idx] >= min && (!b || x.s[idx] > b.s[idx])) b = x; return b; };
  [[0, 3, '💪 영차왕', x => '상자를 ' + x.s[0].toFixed(0) + '초 동안 밀었어요'], [3, 3, '🪜 든든한 받침', x => '친구를 ' + x.s[3].toFixed(0) + '초 동안 머리에 이고 있었어요'], [2, 2, '💦 풍덩왕', x => x.s[2] + '번 빠졌어요'], [1, 1.5, '🐸 청개구리', x => x.s[1].toFixed(0) + '초 동안 반대로 밀었어요'], [4, 1.5, '🛋 무임승차', x => '친구들이 미는 상자 위에 ' + x.s[4].toFixed(0) + '초 동안 타고 있었어요']]
    .forEach(a => { const x = top(a[0], a[1]); if (!x) return; const d = el('div', 'aw'); d.append(el('b', null, a[2] + '  '), document.createTextNode(x.name + ' (' + teamName(x.team) + ') — ' + a[3](x))); aw.append(d); });
  const notes = $('he-sci');
  notes.replaceChildren(el('b', null, '오늘 만난 과학 원리'));
  const played = H.stages.filter((id, i) => i === 0 || (H.final || []).some(r => r[4] >= i || r[1] > i));
  for (const id of played) {
    const d = YC.build(id), p = el('p');
    p.append(el('b', null, d.sci + '  '), document.createTextNode(window.YCGuide[id].science));
    notes.append(p);
  }
}

/* ═══════════════════ 시작 ═══════════════════ */
(function () {
  const j = JS.get();
  if (j && (!qs.get('room') || qs.get('room') === j.code) && /^\d{4}$/.test(j.code || '') && j.name && Date.now() - j.at < 3 * 3600 * 1000) { joinRoom(j.name, j.code); return; }
  if (/^\d{4}$/.test(qs.get('room') || '')) { $('in-code').value = qs.get('room'); $('in-name').value = store.get('yc-name', ''); show('s-join'); }
})();
fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(j => { if (j && j.v > YC.VERSION) freshReload(); }).catch(() => {});
window.addEventListener('beforeunload', e => { if (H.on && H.ph === 'play') { e.preventDefault(); e.returnValue = ''; } });
window.YCApp = { G: G, S: S, H: H, joinRoom: joinRoom, hostOpen: hostOpen, soloStart: soloStart, startGame: startGame };      // 시험용
})();
