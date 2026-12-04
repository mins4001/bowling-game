// 크레이지 모드 시험(2026-12-05): 홈 → 크레이지 설정 → 뒤로(홈인지) → 시작 → 규칙 5개를 같은 투구로 굴려 비교
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1200);
  await p.evaluate(() => document.querySelector('[data-m="crazy"]').click()); await sleep(600);
  await p.screenshot({ path: out.replace('.png', '_setup.png') });
  await p.evaluate(() => document.querySelector('#suBack').click()); await sleep(600);
  console.log('뒤로 →', await p.evaluate(() => ({ home: __cz.homeView, menu: !document.querySelector('#menu').hidden, hm: document.querySelector('#menu').classList.contains('hm') })));
  await p.evaluate(() => document.querySelector('[data-m="crazy"]').click()); await sleep(400);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  await p.screenshot({ path: out });
  console.log('세션', await p.evaluate(() => ({ mode: __cz.session.mode, n: __cz.session.n, crz: __cz.session.crz, chip: document.querySelector('#crazyChip').textContent, banner: document.querySelector('#bBig').textContent, noCarry: __cz.sim.noCarry, g: __cz.sim.world.gravity.y })));
  const res = await p.evaluate(() => {
    const { CRAZY, crazyFx, crazyBall, PHYS, RAP, BALLS } = __cz, IN = 0.0254, out = {};
    const B0 = BALLS[Object.keys(BALLS).find(k => BALLS[k].type === 'solid')];
    const run = (r, x, a) => { const sim = PHYS.create(RAP); sim.oil.set(__cz.session.oil); sim.rackFull(); for (const q of sim.pins) q.body.sleep(); if (r) crazyFx(sim, r); sim.throw({ x: x * IN, angle: a, speed: 7.8, rpm: 330, axis: 30, hand: 1, sp: 0 }, r ? crazyBall(B0, r) : B0); return sim; };
    let best = null;   // 보통 공으로 포켓(가장 많이 쓰러지는) 투구 찾기
    for (const x of [-4, 2, 8, 14]) for (const a of [-0.03, -0.015, 0, 0.015, 0.03]) { const sim = run(null, x, a); for (let i = 0; i < 240 * 6; i++) sim.step(); const d = sim.pins.filter(q => !sim.pinStanding(q)).length; if (!best || d > best.d) best = { x, a, d }; sim.world.free(); }
    out.shot = best;
    for (const r of [null, ...CRAZY]) {
      const sim = run(r, best.x, best.a);
      let maxY = 0;
      for (let i = 0; i < 240 * 9; i++) { sim.step(); for (const q of sim.pins) maxY = Math.max(maxY, q.body.translation().y); }
      const xs = sim.path.filter(s => s.st === 'lane'); const xEnd = xs.length ? xs[xs.length - 1].x / IN : null;
      out[r ? r.id : 'normal'] = { down: sim.pins.filter(q => !sim.pinStanding(q)).length, maxPinY_in: +(maxY / IN).toFixed(1), ballX_end_in: xEnd && +xEnd.toFixed(1), mass: sim.pins[0].col.mass().toFixed(2) };
      sim.world.free();
    }
    return out;
  });
  console.log(JSON.stringify(res, null, 1));
};
