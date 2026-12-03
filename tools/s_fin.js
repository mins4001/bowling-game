const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  const u = await p.evaluate(() => { const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer; const c = new T.PerspectiveCamera(30, 1.5, 1, 4000); c.position.set(0, 20, -660); c.lookAt(0, 8, -740); const sz = r.getSize(new T.Vector2()); r.setSize(450, 300, false); r.render(sc, c); const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); return u; });
  require('fs').writeFileSync(out.replace('.png', '-pins.png'), Buffer.from(u.split(',')[1], 'base64'));
  const all = [];
  for (const b of [null, 'spare', 'urethane', 'pearlFlare', null, null]) all.push(...await p.evaluate(b => window.__bounce(10, b), b));
  const bad = all.filter(o => o.back > 3);
  console.log('투구', all.length, '버티는 핀 생긴 투구', all.filter(o => o.stub).length, '3인치 넘게 되돌아옴', bad.length, JSON.stringify(bad.slice(0, 8)));
};
