/* 브라우저로 한 판·이어서·날짜 도전·기록·일시정지 확인. 로컬 저장 테스트는 골인 상태만 재현한다. */
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { serve } = require('../tools/serve.js');
const assert = require('node:assert/strict');
const path = require('path');
(async () => {
  const web = await serve(path.resolve(__dirname, '..') + '/');
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    const url = 'http://127.0.0.1:' + web.address().port + '/';
    const p = await browser.newPage({ viewport: { width: 960, height: 540 }, hasTouch: true });
    const errors = []; p.on('pageerror', e => errors.push(e.message));
    p.setDefaultTimeout(8000);
    const click = sel => p.click(sel);
    const ready = () => p.waitForFunction(() => YCApp.G.team.TS.ph === YC.PH_PLAY);
    const state = () => p.evaluate(() => {
      const { team: t } = YCApp.G;
      return [t.TS.tm, t.slots.length, t.seed, t.stages.length, t.W.def.id, t.df, t.me.x, ...YCPractice.bots.map(b => b.me.x)];
    });
    const finish = async () => {
      await p.evaluate(() => { YCApp.G.team.me.fin = true; });
      await p.waitForSelector('#results-back'); await click('#results-back');
    };
    await p.goto(url); await click('#title-help'); await click('#m-play');
    assert.equal(await p.locator('.stg').count(), 14);
    await click('.stg[data-stage="push"]'); await ready();
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(200);
    await p.keyboard.press('Escape'); await p.keyboard.up('ArrowRight');
    const paused = await state();
    assert.equal(paused[3], 10); assert.equal(paused[1], 4);
    assert(await p.isVisible('#pause')); await p.waitForTimeout(1150);
    assert.deepEqual(await state(), paused);
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    const diff = (await state())[0] - paused[0];
    assert(diff > 0 && diff < 650);
    await click('#b-pause'); await click('#b-replay'); await ready();
    assert.equal((await state())[2], paused[2]);
    await p.tap('#b-guide'); await p.waitForSelector('#h-guide');
    await click('#b-pause'); await click('#b-quit');
    await click('#solo-mode .chk:last-child'); await click('#solo-ai .chk:first-child');
    await click('[data-stage="push"]'); await ready();
    assert.equal((await state())[1], 1); assert.equal((await state())[3], 1);
    await p.waitForFunction(() => YCApp.G.team.me.gr);
    const j0 = await p.evaluate(() => {
      const before = YCApp.G.team.me.jSeq;
      for (const type of ['pointerdown','pointerup']) {
        document.querySelector('.tb.jump').dispatchEvent(new PointerEvent(type, { pointerType:'touch', pointerId:3, bubbles:true }));
      }
      return before;
    });
    await p.waitForFunction(n => YCApp.G.team.me.jSeq > n, j0);
    await p.waitForFunction(() => YCApp.G.team.me.gr);
    assert.equal(await p.evaluate(() => YCApp.G.team.me.jSeq), j0 + 1);
    await finish();
    assert(await p.isVisible('[data-stage="push"].beaten'));
    await click('#solo-diff .chk:last-child');
    assert(!(await p.isVisible('[data-stage="push"].beaten')));
    await click('#b-daily'); await ready();
    const d = await state(); assert.equal(d[5], 1); assert.equal(d[3], 1);
    await finish(); assert.match(await p.textContent('#daily-record'), /최고/);
    await p.reload(); await click('#b-solo'); await click('#b-daily'); await ready();
    assert.deepEqual((await state()).slice(1, 6), d.slice(1, 6));
    await click('#b-pause'); await click('#b-quit');
    await click('#solo-diff .chk:first-child');
    assert(await p.isVisible('[data-stage="push"].beaten'));
    await p.goto(url + '?room=0123');
    assert.equal(await p.inputValue('#in-code'), '0123');
    await p.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new Error('storage disabled'); };
    });
    await p.goto(url);
    await click('#b-solo');
    await click('#solo-ai .chk:last-child');
    assert.equal(await p.textContent('#solo-ai .on'), '5명');
    assert.deepEqual(errors, []);
    console.log('통과  연습 모드·AI 일시정지·재도전·구간 힌트·기록 분리·오늘의 도전·초대 링크·짧은 터치·저장 제한');
  } finally { await browser.close(); web.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
