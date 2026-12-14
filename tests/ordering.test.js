/* node tests/ordering.test.js — 두 중계 서버의 지연과 새로고침을 실제 네트워크 없이 재현한다. */
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../js/net.js'), 'utf8');
const codec = new TextEncoder();
const clock = 1797213600000;
function device(id, storage = new Map(), time = clock) {
  const window = {
    location: { search: '?mq=ws://localhost:1,ws://localhost:2&rtc=0' },
    sessionStorage: storage && { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) }
  };
  // 현재 시각을 고정해 같은 밀리초에 일어난 여러 사건과 직후의 새로고침도 확인한다.
  vm.runInNewContext(src, {
    window, TextEncoder, TextDecoder, URLSearchParams, Date: { now: () => time },
    WebSocket: class { send() {} close() {} }, clearInterval
  });
  const net = window.YCNet, log = [], sent = [[], []];
  function open(code) {
    net.open(code, id, (ch, d, from) => log.push([ch, JSON.parse(JSON.stringify(d)), from]));
    net.links.forEach((link, i) => {
      link.raw = (topic, bytes) => { sent[i].push([topic, bytes]); return true; };
    });
  }
  open('1234');
  return { net, log, sent, open };
}
const saved = new Map();
const h = device('teacher', saved), a = device('student1'), b = device('student2', null, clock - 5000);
h.net.say('h', { t: 'room', ph: 'lobby' });
h.net.say('h', { t: 'room', ph: 'play' });
a.net.recv(...h.sent[1][1]);        // 새 공지가 먼저 오고, 다음 서버에서 과거 공지와 새 공지가 차례로 도착
a.net.recv(...h.sent[0][0]);
a.net.recv(...h.sent[0][1]);
assert.deepEqual(a.log.map(x => x[1].ph), ['play']);

// 새로고침 직후 같은 시간, 같은 아이디와 같은 기존 q를 사용해도 새 공지가 전달된다.
const resumed = device('teacher', saved);
resumed.net.say('h', { t: 'room', ph: 'end' });
a.net.recv(...resumed.sent[0][0]);
a.net.recv(...h.sent[1][0]);
assert.deepEqual(a.log.map(x => x[1].ph), ['play', 'end']);

a.net.say('c', { t: 'hi' });
a.net.say('c', { t: 'bye' });
b.net.say('c', { t: 'hi' });
h.net.recv(...a.sent[1][1]);
h.net.recv(...a.sent[0][0]);
h.net.recv(...b.sent[0][0]);
a.net.say('c', { t: 'hi' });
h.net.recv(...a.sent[1][2]);
h.net.recv(...a.sent[0][1]);
assert.deepEqual(h.log.map(x => [x[2], x[1].t]), [['student1', 'bye'], ['student2', 'hi'], ['student1', 'hi']]);

// 이전 버전에서 보낸 공지의 중복 제거와 직접 연결 협상, 팀원 상태의 별도 순서 처리를 유지한다.
const old = codec.encode(JSON.stringify({ f: 'teacher', q: 17, d: { t: 'room', ph: 'legacy' } }));
b.net.recv('yc1/1234/h', old);
b.net.recv('yc1/1234/h', old);
assert.equal(b.log.length, 1);
h.net.say('s/student2', { t: 'o', n: 23 });
assert.deepEqual(Object.keys(JSON.parse(new TextDecoder().decode(h.sent[0][2][1]))), ['f', 'q', 'd']);
for (const q of [7, 6]) b.net.recv('yc1/1234/t0/0/p', codec.encode(JSON.stringify([q, 0, 0])));
assert.deepEqual(b.log.slice(1).map(x => x[1][0]), [7, 6]);

// 방이 다르면 이전 방의 순번을 물려받지 않는다. 이전 방 알림도 거른다.
a.open('5678');
a.net.recv(...h.sent[0][1]);
const next = device('teacher', null, clock - 5000);
next.open('5678');
next.net.say('h', { t: 'room', ph: 'lobby' });
a.net.recv(...next.sent[0][0]);
assert.deepEqual(a.log.map(x => x[1].ph), ['play', 'end', 'lobby']);
console.log('통과  방 상태 역전·중복, 새로고침, 입퇴장, 구버전 호환, 방 전환');
