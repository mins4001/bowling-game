// 에이밍 스팟(화살표 조준) 정수 보드 시험: 화살표를 잡고 좌우로 끌면서 조준 보드가 정수로만 바뀌는지
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(600);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(400);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(6000);
  for (let i = 0; i < 40 && await p.evaluate(() => window.__pcBowler.busy); i++) { if (i % 6 === 5) await p.mouse.click(195, 500); await sleep(500); }
  await sleep(800);
  const tb = () => p.evaluate(() => window.__pc.boardOf(window.__aim()));
  const m = await p.evaluate(() => { return window.__ts(window.__aim(), 180, 0); });   // ARROW_Y 근처
  const seen = []; let bad = 0;
  await p.mouse.move(m.x, m.y); await p.mouse.down();
  for (let k = -40; k <= 40; k += 3) { await p.mouse.move(m.x + k, m.y); await sleep(40); const b = await tb(); if (Math.abs(b - Math.round(b)) > 1e-6) bad++; if (seen[seen.length - 1] !== +b.toFixed(3)) seen.push(+b.toFixed(3)); }
  await p.mouse.up(); await sleep(300);
  console.log('화살표 화면', JSON.stringify(m));
  console.log('지나간 조준 보드', seen.join(' '), '| 소수 보드', bad, '번');
  console.log('정보 줄', await p.evaluate(() => document.querySelector('#aimInfo').textContent));
  await p.screenshot({ path: out });
};
