const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  const u = await p.evaluate(() => { const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer; const c = new T.PerspectiveCamera(60, 2, 1, 4000); c.position.set(0, 140, -330); c.lookAt(0, 40, -720); const sz = r.getSize(new T.Vector2()); r.setSize(800, 400, false); r.render(sc, c); const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); return u; });
  require('fs').writeFileSync(out.replace('.png', '-wide.png'), Buffer.from(u.split(',')[1], 'base64'));
  const r = await p.evaluate(() => { const B = window.__pcBowler; for (let i = 0; i < 40 * 60; i++) B.npcTick(1 / 60); return { snd: window.__sndN, ph: B.npcs.map(n => n.ph) }; });
  console.log('결과', JSON.stringify(r), '레인', await p.evaluate(() => { const S = window.__ln && window.__ln.session; return S && S.lanes && S.lanes.map(l => l.no).join(','); }));
};
