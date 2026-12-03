// 다른 레인 볼러: 진짜 물리 투구·핀 액션·핀세터 점검(2026-12-03). node shot.js out.png s_npc.js
// 오픈 경기 시작 → 다른 레인 볼러를 1/60초씩 빠르게 돌려 투구마다 줄·속도·회전·남은 핀·핀세터 순서를 기록하고 장면을 찍어요
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const log = [];
  const shot = async name => {
    const url = await p.evaluate(() => {
      const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer, n = window.__pcBowler.npcs[0], x = n.L ? n.L.lx : 0;
      const cam = new T.PerspectiveCamera(40, 1.3, 1, 4000); cam.position.set(x, 70, -560); cam.lookAt(x, 8, -760);
      const sz = r.getSize(new T.Vector2()); r.setSize(650, 500, false); r.render(sc, cam);
      const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); return u;
    });
    require('fs').writeFileSync(out.replace('.png', `-${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  };
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  const run = (sec, until) => p.evaluate((sec, until) => {
    const B = window.__pcBowler, ns = B.npcs, ev = [];
    for (let i = 0; i < sec * 60; i++) {
      const pre = ns.map(n => ({ ph: n.ph, ps: !!n.ps, sim: !!n.sim, rack: n.rack && n.rack.join(',') }));
      B.npcTick(1 / 60);
      ns.forEach((n, k) => {
        const a = pre[k];
        if (a.ph !== n.ph && n.ph === 'after' && n.shot) { const P = n.shot.p; ev.push(`볼러${k} 투구 ${n.rack ? '스페어(' + n.rack.join(',') + ')' : '첫 공'} 공=${n.shot.ball} 위치=${(P.x / 0.0254).toFixed(1)}in 각=${(P.angle * 57.3).toFixed(2)}° ${(P.speed * 3.6).toFixed(1)}km/h ${P.rpm.toFixed(0)}rpm 축${P.axis.toFixed(0)}°`); }
        if (a.sim && !n.sim) ev.push(`볼러${k} 끝: 남은 핀 [${n.rack ? n.rack.join(',') : ''}] → 핀세터 ${n.ps ? n.ps.next : '?'}`);
        if (a.ps && !n.ps) ev.push(`볼러${k} 핀세터 끝: 서 있는 핀 ${n.S.pins.length}개`);
      });
      if (until && ns[0].ps && ns[0].ps.T > until) break;
    }
    return ev;
  }, sec, until);
  log.push(...await run(4));
  // 볼러0 첫 투구 핀 액션 찍기
  for (let i = 0; i < 400; i++) { const ok = await p.evaluate(() => { const n = window.__pcBowler.npcs[0]; return n.sim && n.sim.st.rollT > 2.45; }); if (ok) break; log.push(...await run(0.1)); }
  await shot('hit1'); log.push(...await run(0.25)); await shot('hit2'); log.push(...await run(0.6)); await shot('hit3');
  for (let i = 0; i < 200; i++) { const ok = await p.evaluate(() => { const n = window.__pcBowler.npcs[0]; return n.ps && n.ps.T > 0.9; }); if (ok) break; log.push(...await run(0.05)); }
  await shot('ps1'); log.push(...await run(0.5)); await shot('ps2'); log.push(...await run(0.5)); await shot('ps3');
  log.push(...await run(90));
  require('fs').writeFileSync(out.replace('.png', '-log.txt'), log.join('\n'));
  console.log(log.join('\n'));
};
