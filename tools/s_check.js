// 볼 교체(들고 가서 내려놓기)·공 광택·레인 번호 점검
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const log = [];
  const cam = async (name, pos, look, w = 600, h = 420, fov = 40) => {
    const url = await p.evaluate((pos, look, w, h, fov) => {
      const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer;
      const c = new T.PerspectiveCamera(fov, w / h, 1, 4000); c.position.set(...pos); c.lookAt(...look);
      const sz = r.getSize(new T.Vector2()); r.setSize(w, h, false); r.render(sc, c);
      const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); return u;
    }, pos, look, w, h, fov);
    require('fs').writeFileSync(out.replace('.png', `-${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  };
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__bag(['reactive', 'urethane', 'pearlFlare', 'spare', 'hyBalance'])); await sleep(200);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  const st = () => p.evaluate(() => { const B = window.__pcBowler, s = B.state, b = B.ballPos(); return { pick: s.pick, mode: window.__pc.mode, ball: b && [+b.x.toFixed(1), +b.y.toFixed(1), +b.h.toFixed(1)] }; });
  for (let i = 0; i < 80; i++) { const s = await st(); if (!s.pick) break; await p.evaluate(() => window.__pcBowler.skip()); await sleep(600); }
  log.push('줍기 끝: ' + JSON.stringify(await st()));
  await p.screenshot({ path: out.replace('.png', '-game.png') });
  await cam('signs', [0, 60, -520], [0, 70, -760], 700, 380, 50);
  const rx = await p.evaluate(() => window.__g.scene.getObjectByName('ballReturn').position.x);
  await cam('gloss', [rx + 40, 60, 110], [rx, 22, 60], 600, 420, 35);
  // 볼 교체
  log.push('repick: ' + await p.evaluate(() => window.__pcBowler.repick()));
  for (let i = 0; i < 40; i++) {
    const s = await st(); log.push(JSON.stringify(s));
    if (s.pick && (s.pick.st === 'put' || s.pick.st === 'come') && (i % 2 === 0)) await cam('put' + i, [rx + 90, 70, 130], [rx - 10, 25, 50], 500, 400, 45);
    if (!s.pick || s.pick.st === 'choose' || s.pick.st === 'take') break;
    await sleep(1500);
  }
  await p.screenshot({ path: out.replace('.png', '-choose.png') });
  require('fs').writeFileSync(out.replace('.png', '-log.txt'), log.join('\n'));
  console.log(log.join('\n'));
};
