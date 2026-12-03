const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => { document.querySelector('#startBtn').click(); });
  await sleep(500);
  await p.evaluate(() => { window.__pc.newSession('practice', { pattern: 'house' }); });
  await sleep(1500);
  await p.click('#styleChip'); await sleep(300); await p.click('.stcard[data-st="adae"]'); await sleep(200); await p.click('#stClose'); await sleep(500);
  await p.evaluate(() => { window.__camOv = { pos: [14, 70, 150], look: [0, 30, 0], fov: 30 }; });
  await sleep(500); await p.screenshot({ path: out.replace('.png', '_brace.png') });
  await p.evaluate(() => { window.__pc.setMode('wait'); window.__pcBowler.released('adae', 0); const pz = 150 - Math.tan(12.2 * Math.PI / 180) * 1140; window.__camOv = { pos: [18, 150, 540], look: [2, pz, -600], fov: 24 }; });
  await sleep(4000); await p.screenshot({ path: out.replace('.png', '_watch.png') });
  for (const k of ['cheer', 'good', 'sad']) { await p.evaluate(k => window.__pcBowler.react(k), k); await sleep(1500); await p.screenshot({ path: out.replace('.png', '_' + k + '.png') }); }
};
