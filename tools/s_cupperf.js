// 60인 대회 화면 부하 측정(2026-12-09 「대회 프레임 최적화」): 1단계 참가 → 연습 건너뛰기 → 조준 화면에서 몇 초 동안
// 한 프레임에 그리는 횟수(draw call)·삼각형 수(그림자·반사 포함 합계)·화면 갱신 간격·자세 계산 시간
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1200);
  await p.evaluate(() => document.querySelector('#menu [data-m="tour"]').click()); await sleep(800);
  await p.evaluate(() => document.querySelector('[data-ttab="cup"]').click()); await sleep(500);
  await p.evaluate(() => document.querySelector('[data-cup="1"]').click()); await sleep(600);
  await p.evaluate(() => document.querySelector('#dlgOk').click()); await sleep(8000);
  await p.evaluate(() => document.querySelector('#warmSkip').click()); await sleep(6000);
  for (let i = 0; i < 30 && await p.evaluate(() => window.__pcBowler.busy); i++) { if (i % 6 === 5) await p.mouse.click(195, 500); await sleep(500); }
  await sleep(1500);
  const r = await p.evaluate(async (secs) => {
    const R = window.__g.renderer, info = R.info; info.autoReset = false;
    const f = [], B = window.__pcBowler; let last = performance.now();
    const up = B.update; let ut = 0; B.update = function (...a) { const t = performance.now(); try { return up.apply(this, a); } finally { ut += performance.now() - t; } };
    await new Promise(res => {
      const t0 = performance.now();
      const loop = () => { const now = performance.now(); f.push({ dt: now - last, calls: info.render.calls, tri: info.render.triangles, ut }); ut = 0; last = now; info.reset(); if (now - t0 < secs * 1000) requestAnimationFrame(loop); else res(); };
      info.reset(); requestAnimationFrame(loop);
    });
    B.update = up; info.autoReset = true;
    const g = f.slice(2), avg = k => +(g.reduce((s, x) => s + x[k], 0) / g.length).toFixed(1);
    return { frames: g.length, dt: avg('dt'), calls: avg('calls'), tri: Math.round(avg('tri')), updMs: avg('ut'), npc: B.npcs.filter(n => n.root.visible).length };
  }, +(process.env.SECS || 15));
  console.log('부하', JSON.stringify(r));
  await p.screenshot({ path: out });
};
