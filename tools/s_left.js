const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => { localStorage.setItem('pincrash5-settings', JSON.stringify({ quality: 'low', hand: -1, style: 'cranker' })); });
  await p.reload({ waitUntil: 'load' });
  await p.waitForFunction('window.__pcBooted', { timeout: 60000 });
  await p.evaluate(() => { document.querySelector('#startBtn').click(); });
  await sleep(500);
  await p.evaluate(() => { window.__pc.newSession('game', { pattern: 'house', frames: 10 }); });
  await sleep(1800);
  await p.screenshot({ path: out.replace('.png', '_a.png') });
  const b = await p.evaluate(() => window.__pc.ballScreen());
  await p.mouse.move(b.x, b.y); await p.mouse.down();
  for (let i = 1; i <= 20; i++) { await p.mouse.move(b.x, b.y + 780 * 0.27 * i / 20); await sleep(30); }
  await sleep(200); await p.screenshot({ path: out.replace('.png', '_b.png') });
  for (let i = 1; i <= 8; i++) { await p.mouse.move(b.x, b.y + 780 * 0.27 * (1 - i / 6)); await sleep(16); }
  await p.mouse.up();
  for (let k = 0; k < 90; k++) { await sleep(1000); const m = await p.evaluate(() => window.__pc.mode); if (m === 'aim' && k > 3) break; }
  await p.screenshot({ path: out.replace('.png', '_c.png') });
  console.log(JSON.stringify(await p.evaluate(() => { const L = window.__pc.session.throws[0]; return L && { mode: window.__pc.mode, kmh: L.kmh, rpm: L.rpm, style: L.style, hand: L.params.hand, knocked: L.result && L.result.knocked, frames: window.__pc.session.frames[0] }; })));
};
