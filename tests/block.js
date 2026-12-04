/* 길막기 시험: 실제 게임처럼 봇끼리 서로 통과하지 못하게 하고(올라타고·막히고·밀린다) 여러 배치(씨앗)·인원·통신 지연으로 끝까지 깨는지 본다.
   브라우저 시험(e2e.js)의 봇이 바로 이 조건으로 움직이므로, 대본을 고친 뒤 e2e를 돌리기 전에 여기서 먼저 걸러 낸다 (몇십 초면 끝난다).
   node tests/block.js [스테이지=하늘 편] [인원=2,3,4,6] [씨앗=0,1,2,3] [지연(ms)=0,150] [hard]
   하늘 편 대본은 이 조건에서 다 통과해야 한다. '힘과 물질' 편 대본은 혼자 연습(서로 통과)에 맞춰 만든 것이라 여기서는 서로 막혀 멈추는 판이 있다. */
'use strict';
const { YC, Sim } = require('./harness.js');
const { scripts } = require('../js/ai.js');
const hard = process.argv.includes('hard'), args = process.argv.slice(2).filter(a => a !== 'hard');
const list = (s, d) => (s || d).split(',');
const ids = list(args[0], YC.packs.find(p => p.id === 'sky').ids.join(',')), ns = list(args[1], '2,3,4,6').map(Number), seeds = list(args[2], '0,1,2,3').map(Number), delays = list(args[3], '0,150').map(Number);
let all = 0, bad = 0, died = 0;
for (const id of ids) for (const n of ns) for (const ls of seeds) for (const d of delays) {
  const s = new Sim({ n: n, stages: [id], delay: d, jitter: d / 4, loss: d ? 0.02 : 0, seed: 7 + ls, block: true, lseed: ls, df: hard ? 1 : 0 });
  scripts[id](s);
  const ok = s.run(300, () => s.teams.every(t => t.TS.ph === 4)), dies = s.teams.map(t => t.me.stat[2]);
  all++; if (!ok) bad++; else if (dies.some(x => x > 0)) died++;
  if (!ok) console.log('  실패  ' + id + ' ' + n + '명 씨앗' + ls + ' 지연' + d + '  빠진 횟수 ' + dies.join(',') + '  멈춘 자리: ' + s.bots.map(b => (b.job || '-') + '@' + Math.round(b.cx()) + ',' + Math.round(b.feet())).join(' '));
}
console.log((hard ? '하드 ' : '노말 ') + ids.join(',') + ' · 길막기 ' + all + '판: 완주 ' + (all - bad) + ' (그중 누가 빠졌다 다시 한 판 ' + died + ') · 실패 ' + bad);
process.exit(bad ? 1 : 0);
