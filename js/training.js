/* 영차영차 — 연습 선택·재도전·기록. 온라인 순위에는 관여하지 않는다. */
'use strict';
window.YCTraining = function ({ $, el, fmt, store, show, clock, startGame, stopGame }) {
  const { YC, YCAudio: A, YCPractice: P } = window;
  const aiCount = () => { const n = Number(store.get('yc-ai', '3')); return Number.isInteger(n) && n >= 0 && n <= 5 ? n : 3; };
  const difficulty = () => Number(store.get('yc-diff', '0') === '1');
  const single = () => store.get('yc-mode', '0') === '1';
  // 한국 시각 자정에 교체. 한 순환 안에 모든 종목이 한 번씩 나온다.
  function today() {
    const day = Math.floor((Date.now() + 9 * 3600000) / 86400000);
    const id = YC.order[day % YC.order.length];
    return { id, day, seed: (day * 104729) % 999983 + 1 };
  }
  // AI 수·난이도에 따라 풀이가 달라지므로 다른 조건끼리 기록을 비교하지 않는다.
  function recordKey(id, n, df, daily) { return ['yc-best', daily ? 'day' : id, n, df].join(':'); }
  function readRecord(key) {
    try {
      const r = JSON.parse(store.get(key, 'null'));
      return r && Number.isInteger(r.day) && Number.isInteger(r.ms) && r.ms > 0 ? r : null;
    } catch { return null; }
  }
  function best(id, n, df, day) {
    const r = readRecord(recordKey(id, n, df, day));
    return r && r.id === id && r.day === day ? r.ms : 0;
  }
  let run = null;
  function record(T) {
    if (!run) return;
    const index = T.TS.stage, id = T.stages[index], ms = T.TS.cl[index];
    if (!ms || run.rows[index] || T.TS.sk[index]) return;
    const { n, df, day } = run, key = recordKey(id, n, df, day), previous = readRecord(key);
    // 자정 전에 멈춘 판을 뒤늦게 마쳐도 다른 탭에서 세운 오늘 기록을 덮어쓰지 않는다.
    const expired = day > 0 && (day < today().day || (previous && previous.day > day));
    const old = previous && previous.id === id && previous.day === day ? previous.ms : 0;
    const improved = !expired && (!old || ms < old);
    if (improved) store.set(key, JSON.stringify({ id, day, ms }));
    run.rows[index] = { id, ms, old, improved, expired };
  }
  function split(index) {
    const row = run && run.rows[index];
    if (!row || !row.improved) return '';
    return row.old ? ' · 신기록!' : ' · 첫 완주!';
  }
  function quit() {
    stopGame(); run = null;
    show('s-solo'); paint();
  }
  function start(stages, daily, replay) {
    stopGame();
    A.play('ui');
    const n = replay ? replay.n : aiCount(), df = replay ? replay.df : difficulty();
    const seed = replay ? replay.seed : daily ? daily.seed : 1 + Math.floor(Math.random() * 999999);
    run = { stages: stages.slice(), n, df, seed, day: replay ? replay.day : daily ? daily.day : 0, rows: [] };
    const opts = { stages: run.stages, nAI: n, df, seed, onQuit: quit };
    if (n > 0) P.start({ ...opts, now: clock, startGame: o => startGame({ ...o, solo: true }) });
    else startGame({ ...opts, slot: 0, slots: [0], solo: true, first: true, names: { 0: '나' } });
    $('b-replay').textContent = stages.length > 1 ? '첫 판부터 다시' : '다시 도전';
    $('b-replay').onclick = () => start(run.stages, null, run);
  }
  function results(T, root) {
    if (!run) return;
    const panel = root.querySelector('.panel'), title = root.querySelector('.t1');
    if (run.day) title.textContent = run.rows[0]?.expired ? '도전 성공!' : '오늘의 도전 성공!';
    const rows = el('div', 'splits');
    for (const row of run.rows) {
      if (!row) continue;
      const p = el('div', 'split');
      const label = row.expired ? '지난 도전' : row.improved ? (row.old ? '신기록' : '첫 완주') : '최고 ' + fmt(row.old);
      p.append(el('span', null, YC.build(row.id).name), el('small', row.improved ? 'record' : '', label), el('b', null, fmt(row.ms)));
      rows.append(p);
    }
    const actions = el('div', 'row'), back = el('button', 'btn', '연습 목록'), retry = el('button', 'btn green', '같은 판 재도전');
    back.id = 'results-back'; back.onclick = quit;
    retry.id = 'results-retry'; retry.onclick = () => start(run.stages, null, run);
    actions.append(back, retry);
    panel.append(rows, actions);
  }
  function setting(id, labels, key, current) {
    const parent = $(id); parent.replaceChildren();
    labels.forEach((label, i) => {
      const b = el('button', 'chk' + (current === i ? ' on' : '') + (key === 'yc-diff' && i ? ' hd' : ''), label);
      b.setAttribute('aria-pressed', current === i);
      b.onclick = () => { store.set(key, String(i)); A.play('ui'); paint(); };
      parent.append(b);
    });
  }
  function paint() {
    const n = aiCount(), df = difficulty(), one = single();
    setting('solo-ai', ['없이', '1명', '2명', '3명', '4명', '5명'], 'yc-ai', n);
    setting('solo-diff', YC.DIFF, 'yc-diff', df);
    setting('solo-mode', ['이어서', '한 판만'], 'yc-mode', Number(one));
    $('solo-note').textContent = (one ? '고른 스테이지만 도전해요.' : '고른 스테이지부터 그 편의 끝까지 이어서 해요.') +
      (n ? ' 막히면 전구를 눌러 힌트를 보세요.' : ' 혼자서는 닿지 않는 곳에 파란 디딤돌이 생겨요.');
    $('b-solo-all').hidden = one;
    const d = today(), ms = best(d.id, n, df, d.day);
    $('daily-name').textContent = YC.build(d.id).name;
    $('daily-record').textContent = ms ? '최고 ' + fmt(ms) : '매일 바뀌는 한 판';
    $('b-daily').onclick = () => { if (today().day !== d.day) { paint(); return; } start([d.id], d); };
    const box = $('solo-list'); box.replaceChildren();
    let completed = 0;
    YC.packs.forEach(pk => {
      const head = el('h3', 'pk', pk.name + ' 편');
      box.append(head);
      pk.ids.forEach((id, i) => {
        const def = YC.build(id), b = el('button', 'stg ' + pk.id + '-stage'), time = best(id, n, df, 0);
        b.dataset.stage = id;
        const name = el('b', null, def.name);
        name.prepend(el('i', null, String(YC.order.indexOf(id) + 1).padStart(2, '0')));
        b.append(name, el('small', null, def.sci));
        if (time) { completed++; b.classList.add('beaten'); b.append(el('span', null, '★ ' + fmt(time))); }
        b.onclick = () => start(one ? [id] : pk.ids.slice(i));
        box.append(b);
      });
    });
    $('record-note').textContent = '완주 ' + completed + ' / ' + YC.order.length + '  ·  이 기기에 인원과 난이도별로 기록돼요.';
  }
  $('b-solo').onclick = () => { A.play('ui'); paint(); show('s-solo'); };
  $('b-solo-all').onclick = () => start(YC.packs[0].ids);
  return { start, record, split, results, daily: () => !!(run && run.day) };
};
