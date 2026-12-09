// 새 공 15개·패턴 3개 점검(2026-12-09): 특색을 켠 공과 특색만 뺀 같은 공을 같은 조건으로 굴려 헤드핀 거리에서의 보드 차이를 재요.
//   패턴은 보드·거리별 오일 양을 찍어 예시 그림 모양(블록·크라운·테이퍼)인지 봐요. 실행: node shot.js /tmp/b2.png tools/s_balls2.js
module.exports = async (p) => {
  const r = await p.evaluate(() => {
    const { PHYS, BALLS, PATTERNS, RAP } = window.__ph, out = [];
    const sim = PHYS.create(RAP), IN = PHYS.IN, H = 1;
    const boardOfX = x => (PHYS.LANE_W / 2 - x * H) / PHYS.BOARD + 0.5;
    const xOfB = b => H * (PHYS.LANE_W / 2 - (b - 0.5) * PHYS.BOARD);
    function roll(B, o) {
      PHYS.fillOil(sim.oil, PATTERNS[o.pat || 'house']); sim.clearPins();
      sim.throw({ x: xOfB(o.b || 12), angle: o.ang != null ? o.ang : 0.012, speed: o.speed || 8, rpm: o.rpm || 240, axis: o.axis || 25, hand: 1, sp: o.sp || 0 }, B);
      for (let i = 0; i < 240 * 6; i++) { sim.step(); const t = sim.ball.body.translation(); if (-t.z >= PHYS.LANE_L - 0.3 || sim.ball.state !== 'lane') return sim.ball.state === 'lane' ? +boardOfX(t.x).toFixed(1) : 'G'; }
      return 'T';
    }
    const plain = k => Object.assign({}, BALLS[k], { fx: {} });
    const cmp = (k, o, note) => out.push(`${k} ${BALLS[k].name}: 특색 ${roll(BALLS[k], o)} / 뺀 공 ${roll(plain(k), o)}  (${note})`);
    cmp('ureBoom', { b: 5 }, '바깥 5보드에서 곧게');
    cmp('ureBoom', { b: 17 }, '가운데 17보드에서 곧게');
    for (const sp of [6.5, 9]) cmp('ureTempo', { b: 10, speed: sp }, `속도 ${sp}m/s`);
    for (const sp of [6.5, 9]) cmp('peFast', { b: 10, speed: sp }, `속도 ${sp}m/s`);
    cmp('hyMid', { b: 12, pat: 'long' }, '롱 플랫');
    for (const a of [0.012, 0.04]) cmp('soAngle', { b: 10, ang: a }, `각도 ${a}`);
    cmp('soDual', { b: 12, sp: 1 }, '스페어 투구');
    cmp('soDual', { b: 12, sp: 0 }, '첫 공');
    for (const rpm of [220, 450]) cmp('peSoft', { b: 12, rpm }, `RPM ${rpm}`);
    out.push(`absorb ureGuard ${BALLS.ureGuard.absorb} · hySponge ${BALLS.hySponge.absorb} · pinFric peGrip ${BALLS.peGrip.pinFric} · mass soFeather ${BALLS.soFeather.mass}`);
    // 패턴: 보드 3·8·13·20 × 5·20·30·38·43ft
    for (const k of ['block', 'crown', 'taper']) {
      const P = PATTERNS[k];
      out.push(`${k} ${P.name} ${P.len}ft: ` + [5, 20, 30, 38, 43].map(ft => `${ft}ft[` + [3, 8, 13, 20].map(b => P.amount(b, ft).toFixed(2)).join(' ') + ']').join(' '));
    }
    // 같은 투구(리액티브 12보드 곧게)가 패턴마다 어디로 가는지
    out.push('리액티브 12보드 곧게 → 헤드핀 보드: ' + ['house', 'short', 'medium', 'long', 'block', 'crown', 'taper'].map(k => `${PATTERNS[k].name} ${roll(BALLS.reactive, { b: 12, pat: k })}`).join(' · '));
    out.push('리액티브 4보드 곧게 → ' + ['house', 'block', 'crown', 'medium'].map(k => `${PATTERNS[k].name} ${roll(BALLS.reactive, { b: 4, pat: k })}`).join(' · '));
    out.push('새 공 이름: ' + ['plRocket', 'plRail', 'plSlam', 'ureBoom', 'ureTempo', 'ureGuard', 'hyMid', 'hySponge', 'hySpin', 'soFeather', 'soAngle', 'soDual', 'peFast', 'peSoft', 'peGrip'].map(k => `${BALLS[k].name}(${BALLS[k].cover}·${BALLS[k].price})`).join(', '));
    return out;
  });
  console.log(r.join('\n'));
};
