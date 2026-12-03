// 자세 값 여러 개를 화면 없이 재기: 어깨 높이차, 어깨·공 x, 공이 몸통(가슴 뼈 선분)에서 떨어진 거리
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 }));
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }).catch(() => console.log('NO GLB'));
  await sleep(1500);
  const trials = JSON.parse(process.env.TR), ST = process.env.ST || 'twohand';
  const r = await p.evaluate(async (trials, ST) => {
    const G = window.__g, T = G.THREE, Bw = window.__pcBowler;
    const raf = () => new Promise(r => requestAnimationFrame(() => r()));
    const base = JSON.parse(JSON.stringify(Bw.poses[ST])); const out = [];
    const W = n => { const v = new T.Vector3(); Bw.root.getObjectByName(n).getWorldPosition(v); return v; };
    for (const t of trials) {
      for (const k in base) Object.assign(Bw.poses[ST][k], base[k], t.ov[k] || {});
      window.__pc.setMode('aim'); Bw.debug({ st: ST, swing: t.sw }); await raf(); await raf(); await raf();
      const rt = Bw.root.position, bp = Bw.ballPos(), bc = new T.Vector3(bp.x, bp.h + 4.25, -bp.y);
      const R = W('R_Upperarm'), L = W('L_Upperarm'), Hd = W('R_Thigh').add(W('L_Thigh')).multiplyScalar(0.5), M = R.clone().add(L).multiplyScalar(0.5);
      // 몸통 선분(골반 가운데→어깨 가운데)과 공 중심 거리
      const seg = new T.Line3(Hd, M), c = new T.Vector3(); seg.closestPointToPoint(bc, true, c);
      out.push(`${t.n}: 어깨차=${(R.y - L.y).toFixed(1)} 어깨x R=${(R.x - rt.x).toFixed(1)} L=${(L.x - rt.x).toFixed(1)} 어깨가운데x=${(M.x - rt.x).toFixed(1)} 공x=${(bc.x - rt.x).toFixed(1)} 공h=${bp.h.toFixed(1)} 몸통-공=${c.distanceTo(bc).toFixed(1)} 발x R=${(W('R_Foot').x - rt.x).toFixed(1)} L=${(W('L_Foot').x - rt.x).toFixed(1)} 골반x=${(Hd.x - rt.x).toFixed(1)} 팔꿈치x=${(W('R_Forearm').x - rt.x).toFixed(1)} 손x=${(W('R_Hand').x - rt.x).toFixed(1)} 왼손-공=${W('L_Hand').distanceTo(bc).toFixed(1)} 손-공 dx=${(W('R_Hand').x-bc.x).toFixed(1)} dy=${(W('R_Hand').y-bc.y).toFixed(1)} dz=${(W('R_Hand').z-bc.z).toFixed(1)}`);
    }
    return out;
  }, trials, ST);
  console.log(r.join('\n'));
};
