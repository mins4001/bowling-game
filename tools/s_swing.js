const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const st = process.env.ST || 'classic';
  await p.evaluate(() => { document.querySelector('#startBtn').click(); });
  await sleep(500);
  await p.evaluate(() => { window.__pc.newSession('practice', { pattern: 'house' }); });
  await sleep(1800);
  await p.click('#styleChip'); await sleep(300);
  if (process.env.PICK) await p.screenshot({ path: out.replace('.png', '_pick.png') });
  await p.click(`.stcard[data-st="${st}"]`); await sleep(200);
  await p.click('#stClose'); await sleep(600);
  const shots = [];
  const snap = async n => { const f = out.replace('.png', `_${n}.png`); await p.screenshot({ path: f }); shots.push(f); };
  await snap('a');
  const b = await p.evaluate(() => window.__pc.ballScreen());
  const vh = 780;
  await p.mouse.move(b.x, b.y); await p.mouse.down();
  for (let i = 1; i <= 20; i++) { await p.mouse.move(b.x, b.y + vh * 0.28 * 0.95 * i / 20); await sleep(30); }
  await sleep(250); await snap('b');
  for (let i = 1; i <= 4; i++) { await p.mouse.move(b.x, b.y + vh * 0.28 * 0.95 * (1 - i / 6)); await sleep(16); }
  await snap('c');
  for (let i = 5; i <= 8; i++) { await p.mouse.move(b.x, b.y + vh * 0.28 * 0.95 * (1 - i / 6)); await sleep(16); }
  await p.mouse.up();
  await sleep(120); await snap('d');
  await sleep(500); await snap('e');
  await sleep(Number(process.env.WAIT || 6000)); await snap('f');
  console.log(JSON.stringify(await p.evaluate(() => { const L = window.__pc.lastThrow; return L && { kmh: L.kmh, rpm: L.rpm, axis: L.axis, style: L.style, knocked: L.result && L.result.knocked }; })));
};
