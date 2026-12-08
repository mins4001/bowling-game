const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 }));
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }).catch(() => console.log('NO GLB'));
  await sleep(1500);
  const ST = process.env.ST || 'classic';
  const r = await p.evaluate(async (ST) => {
    const G = window.__g, T = G.THREE, Bw = window.__pcBowler;
    const raf = () => new Promise(r => requestAnimationFrame(() => r()));
    const names = []; Bw.root.traverse(o => { if (o.isBone && /oe|oot|nkle/i.test(o.name)) names.push(o.name); });
    const W = n => { const o = Bw.root.getObjectByName(n); const v = new T.Vector3(); o.getWorldPosition(v); return v; };
    const out = ['bones ' + names.join(',')];
    window.__pc.setMode('aim');
    const rec = async (lab, d) => { Bw.debug(d); await raf(); await raf(); await raf();
      const s = names.map(n => { const v = W(n); return `${n}:z${v.z.toFixed(1)} y${v.y.toFixed(1)}`; }).join(' ');
      out.push(`${lab} root z${Bw.root.position.z.toFixed(1)} toeZ ${Bw.B ? '' : ''}${s}`); };
    for (const c of [0, 0.5, 1]) await rec('back ' + c, { st: ST, swing: { phase: 'back', cur: c, depth: c } });
    for (const c of [1, 0.6, 0.45, 0.3, 0.15, 0]) await rec('fwd ' + c, { st: ST, swing: { phase: 'fwd', cur: c, depth: 1 } });
    for (const t of [0, 0.15, 0.3, 0.6, 1.2]) await rec('thrown ' + t, { st: ST, thrown: t });
    return out;
  }, ST);
  console.log(r.join('\n'));
};
