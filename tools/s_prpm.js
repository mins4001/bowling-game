module.exports = async (p) => {
  console.log(await p.evaluate(() => {
    const { PHYS, BALLS, PATTERNS, RAP } = window.__ph;
    const oil = new Float32Array(PHYS.OIL_COLS * PHYS.OIL_ROWS); PHYS.fillOil(oil, PATTERNS.house);
    return [120, 220, 330].map(rpm => {
      const S = PHYS.create(RAP); S.oil.set(oil);
      S.throw({ x: 0.1, angle: 0, speed: 8, rpm, axis: 0, hand: 1 }, BALLS.spare);
      const at = {}; for (let k = 0; k < 240 * 3; k++) { S.step(); const d = -S.ball.body.translation().z / PHYS.FT; for (const f of [5, 30, 59]) if (!at[f] && d >= f) { const w = S.ball.body.angvel(), v = S.ball.body.linvel(); at[f] = `${f}ft: x ${(S.ball.body.translation().x / PHYS.IN).toFixed(2)}in 회전 ${(Math.hypot(w.x, w.y, w.z) * 60 / 2 / Math.PI).toFixed(0)}rpm 옆회전 ${(w.z * 60 / 2 / Math.PI).toFixed(0)} 속도 ${Math.hypot(v.x, v.z).toFixed(2)}`; } }
      S.world.free(); return `RPM ${rpm}: ` + Object.values(at).join(' | ');
    }).join('\n');
  }));
};
