/* node tests/signals.js — tests/e2e.js와 같은 준비. 로컬 중계 서버로 두 팀의 신호 격리를 확인한다. */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { serve } = require('../tools/serve');
const deps = process.env.E2E_DEPS || '/tmp/e2e/node_modules';
const aedes = require(deps + '/aedes')(), { WebSocketServer, createWebSocketStream } = require(deps + '/ws');

(async () => {
  const broker = http.createServer(), wss = new WebSocketServer({ server: broker });
  wss.on('connection', ws => aedes.handle(createWebSocketStream(ws)));
  const packets = [], errors = [];
  aedes.on('publish', p => { if (/\/s$/.test(p.topic)) packets.push(JSON.parse(p.payload.toString())); });
  await new Promise(ok => broker.listen(0, '127.0.0.1', ok));
  const web = await serve(path.resolve(__dirname, '..'));
  const url = 'http://127.0.0.1:' + web.address().port + '/?rtc=0&mq=ws://127.0.0.1:' + broker.address().port;
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    async function open(w, h, touch) {
      const p = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !!touch });
      p.on('pageerror', e => errors.push(e.message));
      p.setDefaultTimeout(10000);
      await p.goto(url);
      return p;
    }
    const host = await open(1366, 768);
    await host.click('#b-host');
    await host.waitForFunction(() => /^\d{4}$/.test(document.getElementById('hc-code').textContent));
    const code = await host.textContent('#hc-code');
    const kids = [];
    for (let i = 0; i < 4; i++) {
      const p = i === 2 ? await open(667, 375, true) : await open(960, 540);
      await p.evaluate(([name, room]) => window.YCApp.joinRoom(name, room), ['반짝이' + i, code]);
      await host.waitForFunction(n => window.YCApp.H.players.size === n, i + 1);
      kids.push(p);
    }
    await host.click('#hc-tp');
    await host.waitForFunction(() => document.getElementById('hc-tn').textContent === '2');
    await host.evaluate(() => { window.YCApp.H.stages = ['push']; });
    await host.click('#hc-start');
    await Promise.all(kids.map(p => p.waitForSelector('#b-signals')));
    const [a, other, b] = kids;
    // 방을 새로 시작했거나 다른 스테이지에 있는 학생이 보낸 신호는 무시한다.
    await a.evaluate(() => {
      const G = window.YCApp.G, T = G.team;
      const msg = [T.seed, T.TS.stage, T.TS.run, 1, Math.round(performance.now())];
      for (const [i, value] of [[0, T.seed + 1], [1, T.TS.stage + 1], [2, T.TS.run + 1], [3, 6], [3, '임의의 메시지'], [4, msg[4] - 4000]]) {
        const bad = msg.slice(); bad[i] = value; G.send('s', bad);
      }
    });
    await b.waitForTimeout(200);
    assert.equal(await b.textContent('#signal-notes'), '');
    packets.length = 0;
    await a.keyboard.press('q');
    await a.waitForSelector('#signal-list');
    await a.keyboard.press('1');
    await a.keyboard.press('3');
    await b.waitForSelector('#signal-notes .signal-call');
    assert.match(await b.textContent('#signal-notes'), /반짝이0여기로/);
    assert.equal(await other.textContent('#signal-notes'), '');
    assert.equal(packets.length, 1);
    assert.ok(packets[0].every(Number.isSafeInteger));
    await b.tap('#b-signals');
    await b.tap('#signal-list button:nth-child(4)');
    for (const word of ['3', '2', '1', '지금!']) {
      await Promise.all([a, b].map(p => p.waitForFunction(s => document.querySelector('.countdown b')?.textContent === s, word)));
    }
    assert.equal(packets.length, 3);
    assert.deepEqual(packets[1], packets[2]);
    assert.equal(await other.textContent('#signal-notes'), '');
    await b.waitForSelector('#signal-notes .signal-call', { state: 'detached' });
    await a.keyboard.press('5');
    await b.waitForSelector('#signal-notes .signal-call');
    await Promise.all([a, b].map(p => p.keyboard.press('r')));
    await b.waitForFunction(() => window.YCApp.G.team.TS.run > 0);
    assert.equal(await b.textContent('#signal-notes'), '');
    const solo = await open(640, 360);
    await solo.evaluate(() => window.YCApp.soloStart(['push']));
    await solo.waitForFunction(() => window.YCApp.G.team.TS.ph === window.YC.PH_PLAY);
    assert.equal(await solo.isVisible('#b-signals'), false);
    assert.deepEqual(errors, []);
    console.log('통과  다른 판·잘못된 신호 무시 · 두 팀 격리 · 연타 제한 · 터치 · 동시 카운트다운 · 다시 시작 · 혼자 연습');
  } finally {
    await browser.close(); web.close(); wss.close(); aedes.close(); broker.close();
  }
})().catch(err => { console.error(err); process.exit(1); });
