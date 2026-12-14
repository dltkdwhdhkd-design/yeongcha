/* 연습이 막힌 경우와 날짜가 바뀌는 동안 열어 둔 두 탭의 기록을 확인한다.
   PLAYWRIGHT=설치한모듈경로 node tests/practice-recovery.js */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { serve } = require('../tools/serve.js');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const web = await serve(path.resolve(__dirname, '..') + '/');
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const url = 'http://127.0.0.1:' + web.address().port + '/';
  const errors = [];
  async function open(ctx, n, day = 0) {
    const p = await ctx.newPage();
    p.setDefaultTimeout(12000);
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(url);
    await p.evaluate(([n, day]) => {
      localStorage.setItem('yc-ai', String(n));
      localStorage.setItem('yc-mode', '1');
      // 한국 시각 자정을 사이에 두고 1분 차이로 시작한 도전.
      if (day) Date.now = () => Date.UTC(2026, 11, 14, 15, day - 2);
    }, [n, day]);
    await p.click('#b-solo');
    await p.click(day ? '#b-daily' : '[data-stage="saw"]');
    await p.waitForFunction(() => YCApp.G.team.TS.ph === YC.PH_PLAY);
    return p;
  }
  const state = p => p.evaluate(() => {
    const t = YCApp.G.team;
    return { run: t.TS.run, votes: t.votes()[0], err: YCPractice.err, guide: YCPractice.bots[0].err?.message || '' };
  });
  async function recovery(ctx) {
    const p = await open(ctx, 1);
    // 시소 탑에서 둘 다 오른쪽 아래에 떨어져 한 명도 다시 탑에 오를 수 없는 상태.
    await p.evaluate(() => YCPractice.bots.forEach((b, i) => {
      Object.assign(b.me, { x: 1440 + i * 35, y: 388, vx: 0, vy: 0, gr: true, gRef: 0, ck: 1 });
    }));
    await p.waitForFunction(() => YCApp.G.team.TS.run > 0 || YCPractice.bots[0].err?.fatal);
    await p.waitForTimeout(450);
    const snapshot = await state(p);
    assert.equal(snapshot.run, 1, '탑에서 떨어지면 자동 재시작 ' + JSON.stringify(snapshot));
    assert.equal(snapshot.guide, '');
    assert.equal(snapshot.err, '');
    await p.waitForTimeout(3200);
    assert.equal((await state(p)).run, 1, '복구한 뒤에는 다시 시작하지 않음');
  }
  async function fatal(ctx) {
    const p = await open(ctx, 1);
    // 안내자와 별도로 AI 친구 쪽에서 진행 불가 판정이 발생한 경우.
    await p.evaluate(() => { YCPractice.bots[1].err = Object.assign(new Error('진행 불가'), { fatal: true }); });
    await p.waitForFunction(() => YCApp.G.team.TS.run > 0 || YCApp.G.team.votes()[0] > 0);
    await p.waitForTimeout(450);
    const snapshot = await state(p);
    assert.equal(snapshot.run, 1, '한 명의 AI와도 복구 ' + JSON.stringify(snapshot));
    assert.equal(snapshot.votes, 0);
  }
  async function recoverable(ctx) {
    const p = await open(ctx, 3);
    await p.evaluate(() => { YCPractice.bots[2].err = new Error('일시적인 길 찾기 실패'); });
    await p.waitForFunction(() => YCPractice.err || YCApp.G.team.TS.run > 0);
    await p.waitForTimeout(500);
    const snapshot = await state(p);
    assert.equal(snapshot.run, 0, '일반 오류에서 AI끼리 다수결로 진행 초기화 금지 ' + JSON.stringify(snapshot));
    assert.equal(snapshot.votes, 0);
    await p.keyboard.press('r');
    await p.waitForFunction(() => YCApp.G.team.TS.run > 0);
    await p.waitForTimeout(300);
    assert.equal((await state(p)).err, '');
  }
  async function daily(ctx) {
    const previous = await open(ctx, 0, 1);
    await previous.keyboard.press('Escape');
    const current = await open(ctx, 0, 2);
    const finish = async p => {
      // 기록 비교를 위해 골인 상태만 재현한다.
      await p.evaluate(() => { YCApp.G.team.me.fin = true; });
      await p.click('#results-back');
    };
    await finish(current);
    const saved = await current.innerText('#daily-record');
    assert.match(saved, /최고/);
    await previous.keyboard.press('Escape');
    await finish(previous);
    await current.reload();
    await current.evaluate(() => { Date.now = () => Date.UTC(2026, 11, 14, 15); });
    await current.click('#b-solo');
    assert.equal(await current.innerText('#daily-record'), saved, '먼저 시작한 판이 오늘 기록을 덮어쓰면 안 됨');
  }
  try {
    for (const check of [recovery, fatal, recoverable, daily]) {
      const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
      try { await check(ctx); console.log('통과', check.name); }
      catch (e) { console.error('실패', check.name, e.message); process.exitCode = 1; }
      finally { await ctx.close(); }
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); web.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
