// 상점 유니폼·헤어 시험(2026-12-05, patch.py 32): 탭 2개 캡처 → 네온 핑크·스파이크 착용 → 저장값·경기 화면 볼러 캡처
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(800);
  await p.evaluate(() => document.querySelector('#menu [data-m="shop"]').click()); await sleep(500);
  await p.evaluate(() => document.querySelector('#shTabs [data-f="uni"]').click()); await sleep(400);
  await p.evaluate(() => document.querySelector('[data-cos="uni:pink"]').click()); await sleep(400);
  await p.screenshot({ path: out.replace('.png', '_uni.png') });
  await p.evaluate(() => document.querySelector('#shTabs [data-f="hair"]').click()); await sleep(1200);
  await p.evaluate(() => document.querySelector('[data-cos="hair:spike"]').click()); await sleep(400);
  await p.screenshot({ path: out.replace('.png', '_hair.png') });
  console.log('저장', await p.evaluate(() => JSON.stringify({ look: window.__pc.meta.look, cos: window.__pc.meta.cos, saved: JSON.parse(localStorage.getItem('pincrash5-meta')).look })));
  await p.evaluate(() => window.__goHome()); await sleep(300);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(500);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(5000);
  await p.screenshot({ path: out.replace('.png', '_game.png') });
};
