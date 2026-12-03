// 경기 방식·레인 배정·오일 마름 점검(2026-12-03). 테스트 사본에 window.__ln 필요(pc_rebuild.sh가 넣음)
// node shot.js out.png s_lane.js  → out-setup.png, out-hud.png + 콘솔에 레인별 꺾임·마름 변화·리그 번갈아 기록
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  const log = [];
  await p.evaluate(() => window.__pc.newSession('practice', { pattern: 'house' })); await sleep(400);
  // 1) 같은 투구를 레인 종류별로: 핀 앞(60ft) 보드
  log.push(await p.evaluate(() => {
    const { PHYS, RAP, BALLS, xOfBoard } = window.__pc, L = window.__ln;
    const IN = PHYS.IN, ARROW = 15 * 12, START = 0;
    const run = (oil, tg = 12) => {
      const s = PHYS.create(RAP); s.oil.set(oil); s.clearPins();
      const xs = xOfBoard(25) * IN, xt = xOfBoard(tg) * IN;
      s.throw({ x: xs, angle: Math.atan2(xt - xs, (ARROW - START) * IN), speed: 28 / 3.6, rpm: 320, axis: 45, hand: 1 }, BALLS.reactive);
      for (let i = 0; i < 1200; i++) { s.step(); const t = s.ball.body.translation(); if (-t.z > PHYS.LANE_L - 0.1 || s.ball.state !== 'lane') break; }
      const t = s.ball.body.translation();
      const path = s.path.slice();
      return { b: (PHYS.LANE_W / 2 - t.x) / PHYS.BOARD + 0.5, st: s.ball.state, path };
    };
    const res = [];
    for (const K of L.LANE_KIND) {
      const c = { vol: (K.vol[0] + K.vol[1]) / 2, len: Math.round((K.len[0] + K.len[1]) / 2), out: (K.out[0] + K.out[1]) / 2 };
      const g = L.laneOil('house', c, new Float32Array(PHYS.OIL_COLS * PHYS.OIL_ROWS));
      res.push(`${K.k}: ` + [14, 16, 18].map(tg => { const r = run(g, tg); return `${tg}→${r.b.toFixed(1)}${r.st === 'lane' ? '' : '(거터)'}`; }).join(' '));
    }
    // 2) 같은 레인에서 같은 공을 10번: 마를수록 더 꺾임(보드가 작아짐 = 왼쪽으로)
    const oil = L.laneOil('house', { vol: 1, len: 0, out: 1 }, new Float32Array(PHYS.OIL_COLS * PHYS.OIL_ROWS));
    const sess = L.session; const keep = sess.oil; L.oil = oil;
    const seq = [];
    for (let k = 0; k < 12; k++) { const r = run(oil, 16); seq.push(r.b.toFixed(1)); L.oilWear(r.path, BALLS.reactive.absorb, true); }
    L.oil = keep;
    return '레인 종류별(리액티브 25보드에서 겨냥 보드→핀 앞 보드, 28km/h·320RPM): ' + res.join(' / ') + '\n같은 줄 12번(마름): ' + seq.join(' → ');
  }));
  // 3) 경기 설정 화면: 리그 고르기
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suFmt [data-v="league"]').click()); await sleep(500);
  await p.screenshot({ path: out.replace('.png', '-setup.png') });
  log.push('설명: ' + await p.evaluate(() => document.querySelector('#suFmtDesc').textContent));
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(1500);
  log.push(await p.evaluate(() => { const S = window.__ln.session; return `레인: ${S.lanes.map(l => `${l.no}번(${l.c.k} 양×${l.c.vol} 길이${l.c.len >= 0 ? '+' : ''}${l.c.len}ft 바깥×${l.c.out})`).join(', ')} · 칩 「${document.querySelector('#patChip').textContent}」 · 오일 변화 ${S.oilChange}`; }));
  await p.screenshot({ path: out.replace('.png', '-hud.png') });
  // 4) 리그: 실제로 3프레임 던져 프레임마다 레인이 바뀌는지
  for (let f = 0; f < (process.env.LG ? 3 : 0); f++) {
    for (let g = 0; g < 3; g++) {
      const st = await p.evaluate(() => {
        const P = window.__pc, S = window.__ln.session;
        if (P.mode !== 'aim') return 'skip ' + P.mode;
        const fi = S.fi, lane = window.__ln.laneNow(S).no, same = S.oil === window.__ln.laneNow(S).oil, simSame = P.sim.oil.every((v, i) => Math.abs(v - S.oil[i]) < 1e-6);
        P.throwBall({ speed: 8, rpm: 300, axis: 40, perfect: false, err: 0 });
        for (let i = 0; i < 240 * 20 && P.mode === 'roll'; i++) { P.physStep(); P.rollTick(1 / 240); }
        return `${fi + 1}프레임 ${lane}번 레인(오일 연결 ${same}, 물리 오일 일치 ${simSame}) → ${S.frames[fi].rolls.join(',')}`;
      });
      log.push(st);
      await sleep(1800);
      await p.evaluate(() => { const P = window.__pc; if (P.mode === 'sweep') window.__ln.finishSweep(); });
      await sleep(600);
      const fi = await p.evaluate(() => window.__ln.session.fi);
      if (fi > f) break;
    }
  }
  log.push('토스트: ' + await p.evaluate(() => (document.querySelector('#toast') || {}).textContent || ''));
  console.log(log.join('\n'));
};
