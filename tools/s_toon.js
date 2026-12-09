const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  await p.evaluate(() => document.fonts.ready); await sleep(1200);
  await p.evaluate(() => { const B = window.__bi; for (const k in B.BALL_IMG) delete B.BALL_IMG[k]; window.__shopTab('plastic'); }); await sleep(1500);
  await p.screenshot({ path: out.replace('.png', '_shop.png') });
  await p.evaluate(() => { const B = window.__bi; const d = document.createElement('div'); d.id = 'zz'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#2a2236;display:grid;grid-template-columns:repeat(4,1fr);align-content:start;padding-top:20px;place-items:center';
    for (const id of ['plRail','clearSpare','spare','peSoft','asymPearl','hyAngle','heavyOil','retroUre']) d.innerHTML += `<img src="${B.ballImg(id)}" style="width:192px">`; document.body.appendChild(d); }); await sleep(400);
  await p.screenshot({ path: out.replace('.png', '_zoom.png'), clip: { x: 0, y: 0, width: 800, height: 520 } });
  await p.evaluate(() => { document.querySelector('#zz').remove(); document.querySelector('#shop').hidden = true; window.__pc.openSetup('game'); }); await sleep(700);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(6000);
  await p.screenshot({ path: out.replace('.png', '_game.png') });
};
