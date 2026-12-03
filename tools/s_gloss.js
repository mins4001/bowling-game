const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  const u = await p.evaluate(() => {
    const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer, L = window.__gl;
    const ids = ['urethane', 'reactive', 'hyBalance', 'pearlFlare', 'spare'], ms = [];
    ids.forEach((id, i) => { const m = new T.Mesh(new T.SphereGeometry(1, 40, 28), L.glossMat(L.TM({}))); m.material.map = L.ballTexOf(id); L.setGloss(m.material, id); m.scale.setScalar(4.25); m.position.set(-24 + i * 12, 30, -200); sc.add(m); ms.push(m); });
    const c = new T.PerspectiveCamera(30, 2.6, 1, 4000); c.position.set(0, 38, -140); c.lookAt(0, 30, -200);
    const sz = r.getSize(new T.Vector2()); r.setSize(780, 300, false); r.render(sc, c);
    const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); ms.forEach(m => sc.remove(m)); return u;
  });
  require('fs').writeFileSync(out.replace('.png', '-balls.png'), Buffer.from(u.split(',')[1], 'base64'));
  await (async () => { const url = await p.evaluate(() => { const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer; const c = new T.PerspectiveCamera(50, 700 / 380, 1, 4000); c.position.set(0, 60, -520); c.lookAt(0, 70, -760); const sz = r.getSize(new T.Vector2()); r.setSize(700, 380, false); r.render(sc, c); const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); return u; }); require('fs').writeFileSync(out.replace('.png', '-signs.png'), Buffer.from(url.split(',')[1], 'base64')); })();
  await p.evaluate(() => window.__pcBowler.skip()); await sleep(3000);
  await p.screenshot({ path: out.replace('.png', '-game.png') });
};
