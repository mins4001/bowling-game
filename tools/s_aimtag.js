// 에이밍 스팟 핀(#aimTag) 시험: 조준 화면에서 핀 번호·위치가 조준 보드·화살표 자리와 맞는지, 끌면 따라오는지, 빨간 표시가 숨었는지
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(600);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(400);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(6000);
  for (let i = 0; i < 40 && await p.evaluate(() => window.__pcBowler.busy); i++) { if (i % 6 === 5) await p.mouse.click(195, 500); await sleep(500); }
  await sleep(800);
  const st = () => p.evaluate(() => { const el = document.querySelector('#aimTag'), m = /translate3d\(([-\d.]+)px,\s*([-\d.]+)px/.exec(el.style.transform) || [];
    return { hidden: el.hidden, num: el.textContent, x: +m[1], y: +m[2], board: Math.round(window.__pc.boardOf(window.__aim())), spot: window.__ts(window.__aim(), 180, 0), info: document.querySelector('#aimInfo').textContent }; });
  const a = await st(); console.log('처음', JSON.stringify(a));
  await p.screenshot({ path: out.replace('.png', '-a.png') });
  await p.mouse.move(a.x, a.y - 30); await p.mouse.down();
  for (let k = 0; k <= 30; k += 3) { await p.mouse.move(a.x - k, a.y - 30); await sleep(60); }
  await p.mouse.up(); await sleep(500);
  const b = await st(); console.log('왼쪽으로 끈 뒤', JSON.stringify(b));
  await p.screenshot({ path: out });
};
