/* 교사 화면을 빠르게 조작하거나, 학생이 결과 화면이나 대기실에서 나갈 때 다음 판이 정상적으로 열리는지 확인한다.
   tests/flows.js와 동일한 Playwright와 로컬 MQTT 중계 서버를 사용한다. */
'use strict';
const path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { serve } = require('../tools/serve');
const deps = process.env.E2E_DEPS || '/tmp/e2e/node_modules';
const { WebSocketServer, createWebSocketStream } = require(deps + '/ws');
const aedes = require(deps + '/aedes')();
(async () => {
  const web = await serve(path.resolve(__dirname, '..'));
  const broker = http.createServer(), wss = new WebSocketServer({ server: broker });
  wss.on('connection', ws => aedes.handle(createWebSocketStream(ws)));
  await new Promise(ok => broker.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + web.address().port + '/?rtc=0&mq=ws://127.0.0.1:' + broker.address().port;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const errors = [];
  const check = (name, ok) => {
    console.log(ok ? '통과' : '실패', name);
    if (!ok) process.exitCode = 1;
  };
  async function open() {
    const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
    page.setDefaultTimeout(12000);
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    return page;
  }
  try {
    const host = await open(), a = await open(), b = await open();
    const click = id => host.click('#' + id);
    const students = n => host.waitForFunction(n => YCApp.H.players.size === n, n);
    await click('b-host');
    const code = await host.textContent('#hc-code');
    await a.evaluate(c => YCApp.joinRoom('하늘', c), code); await students(1);
    await b.evaluate(c => YCApp.joinRoom('바다', c), code); await students(2);
    await click('hc-tp');
    await host.click('#course-sets button:last-child');
    await click('hc-start');
    await a.waitForFunction(() => YCApp.G.team?.TS.ph === YC.PH_PLAY);
    await click('hp-end');
    await b.waitForSelector('#b-end-back');
    await b.click('#b-end-back');
    await host.waitForTimeout(650);
    const splits = () => host.evaluate(() => {
      const entries = document.querySelectorAll('#he-table .nm small');
      return entries.length === 2 && [...entries].every(e => e.scrollWidth <= e.clientWidth + 1 && e.textContent.includes('별빛 릴레이'));
    });
    check('교사 결과에서 마지막 스테이지 기록까지 표시', await splits());
    await host.setViewportSize({ width: 390, height: 844 });
    check('휴대폰에서도 스테이지 기록이 잘리지 않음', await splits());
    await host.setViewportSize({ width: 1100, height: 700 });
    check('나간 학생의 이번 판 기록은 유지', (await host.textContent('#he-podium')).includes('바다'));
    await click('he-again');
    await host.waitForTimeout(450);
    check('결과에서 퇴장한 학생은 재경기 명단에서 제외', await host.locator('#hc-teams .chip').count() === 1);
    // 다음 검사는 이전 결과에 관계없이 진행한다.
    if (await host.locator('#hc-teams .chip').count() > 1) {
      const chip = host.locator('#hc-teams .chip', { hasText: '바다' });
      await chip.click(); await chip.click();
    }
    await students(1);
    await host.evaluate(() => { YCApp.H.stages = ['push']; });
    await click('hc-start');
    await host.waitForFunction(() => YCApp.H.viewers[0]?.TS.ph === YC.PH_PLAY);
    await host.click('#hp-views .skip');
    await host.waitForFunction(() => YCApp.H.autoEnd);
    // 2.5초 뒤 자동 종료하기 전에 직접 끝내고 다음 판을 시작한다.
    await click('hp-end'); await click('he-again'); await click('hc-start');
    await host.waitForTimeout(3100);
    check('지난 판 종료 예약이 새 판을 종료시키지 않음', await host.isVisible('#hp-end') && await a.isVisible('#s-play'));
    if (await host.isVisible('#hp-end')) await click('hp-end');
    await click('he-again');
    await a.waitForSelector('#b-leave');
    await a.close();
    await host.waitForTimeout(9300);
    check('대기실에서 연결이 끊긴 학생을 표시하고 혼자 남은 방 시작 방지',
      await host.isDisabled('#hc-start') && await host.locator('#hc-teams .chip.off').count() === 1);
    const c = await open();
    await c.evaluate(code => YCApp.joinRoom('새싹', code), code);
    await host.waitForFunction(() => !document.querySelector('#hc-start').disabled);
    await click('hc-start');
    await c.waitForSelector('#s-play');
    check('연결이 끊긴 학생만 있는 팀은 출발 명단에서 제외',
      await host.locator('#hp-views .view').count() === 1 && !(await host.textContent('#hp-views')).includes('하늘'));
    await click('hp-end'); await click('he-close');
    await host.waitForTimeout(900);
    check('시작 직후 닫은 방이 새로고침 후 되살아나지 않음', await host.evaluate(() => !sessionStorage.getItem('yc-host')));
    check('페이지 오류 없음', errors.length === 0);
    if (errors.length) console.error(errors);
  } finally { await browser.close(); web.close(); wss.close(); aedes.close(); broker.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
