const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 }));
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }); await sleep(800);
  const st = process.env.ST || 'twohand'; await p.evaluate(h => { window.__HAND = h; }, process.env.HAND || '1');
  const res = await p.evaluate(async (st) => {
    const G = window.__g, T = G.THREE, Bw = window.__pcBowler, R = G.renderer;
    const raf = () => new Promise(r => requestAnimationFrame(() => r()));
    let lh = null; Bw.root.traverse(o => { if (o.isBone && o.name === 'L_Hand') lh = o; });
    const keys = [0, 0.3, 0.5, 0.62, 0.8, 1.0], W = 220, H = 300;
    const cv = document.createElement('canvas'); cv.width = W * keys.length; cv.height = H * 2; const g2 = cv.getContext('2d');
    const cam = new T.PerspectiveCamera(30, W / H, 2, 5000); const sz = new T.Vector2(); R.getSize(sz); const pr = R.getPixelRatio(); R.setPixelRatio(1);
    const info = [], a = new T.Vector3();
    for (let ki = 0; ki < keys.length; ki++) {
      const c = keys[ki];
      Bw.debug(null); window.__pc.setMode('aim'); Bw.debug({ st, swing: c ? { phase: 'back', cur: c, depth: c } : null, hand: +(window.__HAND || 1) });
      await raf(); await raf(); await raf();
      lh.getWorldPosition(a); const b = Bw.ballPos(); const bw = new T.Vector3(b.x, b.h + 4.25, -b.y);
      info.push(`손잡이 ${Bw.root.scale.x} back ${c}: 왼손-공 중심 거리 ${a.distanceTo(bw).toFixed(1)}in (손 ${a.x.toFixed(1)},${a.y.toFixed(1)},${a.z.toFixed(1)} 공 ${bw.x.toFixed(1)},${bw.y.toFixed(1)},${bw.z.toFixed(1)})`);
      const rt = Bw.root.position;
      for (let v = 0; v < 2; v++) {
        if (v === 0) { cam.position.set(rt.x - 150, 40, rt.z - 10); cam.lookAt(rt.x, 32, rt.z - 10); }
        else { cam.position.set(rt.x - 60, 75, rt.z + 120); cam.lookAt(rt.x, 32, rt.z); }
        cam.updateMatrixWorld(); R.setSize(W, H, false); R.render(G.scene, cam);
        g2.drawImage(R.domElement, 0, 0, W, H, ki * W, v * H, W, H);
      }
      g2.fillStyle = '#fff'; g2.font = '13px sans-serif'; g2.fillText(`${st} back ${c}`, ki * W + 4, 14);
    }
    Bw.debug(null); R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false);
    return { url: cv.toDataURL('image/png'), info };
  }, st);
  require('fs').writeFileSync(out, Buffer.from(res.url.split(',')[1], 'base64'));
  console.log(res.info.join('\n'));
};
