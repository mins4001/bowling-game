// 실제 GLB 스킨 메시의 꼭짓점으로 신발 앞끝(파울 선 기준 z, 인치)을 잰다
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 }));
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 });
  await sleep(1000);
  const res = []; for (const HAND of [1, -1]) for (const ST of ['classic', 'cranker', 'twohand', 'thumbless']) res.push(...await p.evaluate(async (HAND, ST) => {
    const T = window.__g.THREE, Bw = window.__pcBowler;
    const raf = () => new Promise(r => requestAnimationFrame(() => r()));
    const meshes = []; let nv = 0; Bw.root.traverse(o => { if (o.isSkinnedMesh && o.visible) { meshes.push(o); nv += o.geometry.attributes.position.count; } });
    const v = new T.Vector3();
    function measure() {
      Bw.root.updateMatrixWorld(true);
      let floor = 1e9, shoe = 1e9, body = 1e9;
      for (const m of meshes) {
        m.skeleton.update();
        const n = m.geometry.attributes.position.count;
        for (let i = 0; i < n; i++) {
          m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld);
          if (v.y < 1.0) floor = Math.min(floor, v.z);
          if (v.y < 7) shoe = Math.min(shoe, v.z);
          body = Math.min(body, v.z);
        }
      }
      return { floor, shoe, toe: Bw.state.toeZ };
    }
    const out = ['메시 ' + meshes.length + '개, 꼭짓점 ' + nv];
    for (const hand of [HAND]) for (const st of [ST]) {
      let worst = { shoe: 1e9 }, worstF = { floor: 1e9 }, rows = [];
      const fwd = [];
      for (let c = 1; c >= -0.001; c -= 0.2) fwd.push(['fwd' + c.toFixed(1), { phase: 'fwd', cur: Math.max(0, c), depth: 1 }]);
      const seq = fwd;
      for (const [k, sw] of seq) {
        Bw.debug(null); window.__pc.setMode('aim'); Bw.debug({ st, swing: sw, hand });
        await raf(); await raf();
        const r = measure(); r.k = k; r.h = Bw.root.scale.x; rows.push(r);
      }
      for (const t of [0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1.3, 1.9]) {
        Bw.debug({ st, swing: { phase: 'fwd', cur: 0, depth: 1 } }); await raf(); await raf();
        Bw.debug({ st, thrown: t, hand }); await raf(); await raf();
        const r = measure(); r.k = 't' + t.toFixed(1); r.h = Bw.root.scale.x; rows.push(r);
      }
      for (const r of rows) { if (r.shoe < worst.shoe) worst = r; if (r.floor < worstF.floor) worstF = r; }
      const rel = rows.find(r => r.k === 'fwd0.0' || r.k === 'fwd-0.0'), fin = rows.find(r => r.k === 't1.3');
      const hs = [...new Set(rows.map(r => r.h))].join('/'); out.push(`${hand > 0 ? 'R' : 'L'} ${st} [실제 손잡이 ${hs}]: 릴리스 신발=${rel.shoe.toFixed(2)} 바닥=${rel.floor.toFixed(2)} 가상=${rel.toe.toFixed(2)} | 피니시 신발=${fin.shoe.toFixed(2)} 바닥=${fin.floor.toFixed(2)} 가상=${fin.toe.toFixed(2)} | 최소 신발=${worst.shoe.toFixed(2)}@${worst.k} 최소 바닥=${worstF.floor.toFixed(2)}@${worstF.k}`);
    }
    Bw.debug(null);
    return out.slice(1);
  }, HAND, ST));
  console.log(res.join('\n'));
};
