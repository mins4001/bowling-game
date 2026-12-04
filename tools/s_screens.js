// 화면 모음 캡처(2026-12-05 「나머지 화면도 홈 배경 분위기로 통일」): 홈 버튼으로 여는 화면마다 한 장, 마지막에 이어 붙임
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  const shots = [out.replace('.png', '_home.png')];
  await p.screenshot({ path: shots[0] });
  for (const m of ['rankboard', 'pass', 'shop', 'bag', 'info', 'game', 'tour', 'chat', 'online']) {
    await p.evaluate(() => window.__goHome && window.__goHome()); await sleep(300);
    await p.evaluate(m => { const b = document.querySelector(`#menu [data-m="${m}"]`); b && b.click(); }, m); await sleep(900);
    const f = out.replace('.png', `_${m}.png`); await p.screenshot({ path: f }); shots.push(f);
  }
  await p.evaluate(() => window.__goHome && window.__goHome()); await sleep(300);
  await p.evaluate(() => document.querySelector('[data-set="1"]').click()); await sleep(600);
  const f = out.replace('.png', '_settings.png'); await p.screenshot({ path: f }); shots.push(f);
  require('fs').writeFileSync(out.replace('.png', '.json'), JSON.stringify(shots));
};
