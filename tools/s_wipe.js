const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }).catch(() => console.log('NO GLB'));
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 })); await sleep(400);
  await p.evaluate(() => window.__bag(['urethane', 'reactive', 'spare']));
  await p.evaluate(() => window.__pc.setMode('menu')); await sleep(300);
  await p.evaluate(() => window.__pc.setMode('aim'));
  const st = () => p.evaluate(() => window.__pcBowler.state);
  for (let i = 0; i < 300; i++) { const s = await st(); if (s.pick && s.pick.st === 'choose') break; await sleep(200); }
  await p.waitForFunction(() => document.querySelectorAll('#rkList .rpkcard').length > 1 && !document.querySelector('#rackPick').hidden, { timeout: 120000 }).catch(() => console.log('카드 없음'));
  console.log('고르기 전 ' + JSON.stringify(await st()));
  await p.evaluate(i => { const c = document.querySelectorAll('#rkList .rpkcard')[i]; c && c.click(); }, +(process.env.PICK || 1));
  const marks = [0.4, 0.8, 1.15, 1.5, 1.9, 2.25, 2.6, 2.95, 3.25, 3.6, 4.0, 4.6], log = []; let m = 0;
  for (let i = 0; i < 2200 && m < marks.length; i++) {
    await sleep(200);
    if (i % 300 === 0) log.push('상태 ' + JSON.stringify(await st()));
    const s = await st();
    if (!s.pick) { log.push('끝 ' + JSON.stringify(s)); break; }
    if (s.pick.st === 'take' && s.pick.t >= marks[m]) { const url = await p.evaluate(front => { const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer, g = sc.getObjectByName('ballReturn'); const bb = new T.Box3().setFromObject(g), c = bb.getCenter(new T.Vector3()); const cam = new T.PerspectiveCamera(40, 1, 1, 2000); if (front) { const bp = window.__pcBowler.ballPos(); cam.position.set(c.x - 40, 58, -bp.y - 8); cam.lookAt(c.x + 17, 34, -bp.y); } else { cam.position.set(c.x + 46, c.y + 30, c.z - 38); cam.lookAt(c.x + 12, c.y + 14, c.z + 6); } const sz = r.getSize(new T.Vector2()); r.setSize(500, 500, false); r.render(sc, cam); const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); return u; }, !!process.env.FRONT);
      require('fs').writeFileSync(out.replace('.png', `-${m}.png`), Buffer.from(url.split(',')[1], 'base64')); log.push(`${m}: t=${s.pick.t} towel=${s.towel} ball=${JSON.stringify(await p.evaluate(() => { const b = window.__pcBowler.ballPos(); return b && [b.x, b.y, b.h].map(v => +v.toFixed(1)); }))}`); m++; }
  }
  console.log(log.join('\n'));
};
