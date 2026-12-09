// 핀 액션 측정(2026-12-05, patch.py 34): 실제 투구(파울 선부터, 하우스 오일)로 맞은 자리(sim.zone.po)마다 N투구씩 스트라이크·스플릿·남은 핀
// N=25 BALLS=reactive,spare TUNE='{"pinRest":0.15,"B.spare.mass":6.35}' node shot.js x.png s_carry.js  (테스트 사본에 window.__ph 필요, pc_rebuild.sh가 넣음; shot.js protocolTimeout 길게)
// 실제 투구(파울 선부터, 하우스 오일)로 맞은 자리(sim.zone.po)별 스트라이크·스플릿. env: BALLS N(자리 안 투구 수) TUNE
const BALLS_ = (process.env.BALLS || 'reactive,spare').split(','), N = +(process.env.N || 200), TUNE = JSON.parse(process.env.TUNE || '{}');
const BINS = [[-4, -2], [-2, -1], [-1, -0.25], [-0.25, 0.75], [0.75, 1.75], [1.75, 3.25], [3.25, 5], [5, 7]];
module.exports = async (p) => {
  const res = await p.evaluate(async (BALLS_, N, TUNE, BINS) => {
    const { PHYS, BALLS, PATTERNS, rollEndCheck, pinsAfter, isSplit, RAP } = window.__ph;
    for (const k in TUNE) { if (k === 'pop') Object.assign(PHYS.TUNE.pop, TUNE.pop); else if (k.startsWith('B.')) { const [, b, f] = k.split('.'); BALLS[b][f] = TUNE[k]; } else PHYS.TUNE[k] = TUNE[k]; }
    const oil = new Float32Array(PHYS.OIL_COLS * PHYS.OIL_ROWS); PHYS.fillOil(oil, PATTERNS.house);
    let seed = 777; const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296, U = (a, b) => a + (b - a) * rnd();
    const out = {};
    for (const bk of BALLS_) {
      const B = BALLS[bk], plastic = B.type === 'plastic', stat = BINS.map(() => ({ n: 0, st: 0, sp: 0, lv: {} }));
      // 첫 단계: 자리를 고르게 채우려고 x를 고정하고 각도만 조금씩 바꿔 가며 던져요
      let got = 0, tries = 0;
      const Q = N;   // 자리마다 Q개
      while (stat.some(z => z.n < Q) && tries < Q * 80) {
        tries++;
        const S = PHYS.create(RAP); S.oil.set(oil); S.rackFull(); for (const q of S.pins) q.body.sleep();
        const x = plastic ? U(-0.02, 0.30) : U(-0.05, 0.40), ang = plastic ? U(-2.6, 0.6) * Math.PI / 180 : U(-1.0, 3.2) * Math.PI / 180;
        S.throw({ x, angle: ang, speed: U(7.5, 8.5), rpm: plastic ? U(120, 330) : U(300, 420), axis: plastic ? (TUNE.__ax || 0) : U(35, 60), hand: 1 }, B);
        const st = { rollT: 0, doneT: 0, quietT: 0 }; let skip = false;
        for (let k = 0; k < 17 * 240; k++) {
          S.step(); S.events.length = 0; st.rollT += PHYS.DT;
          if (S.zone && (S.zone.po < BINS[0][0] || S.zone.po >= BINS[BINS.length - 1][1] || stat[BINS.findIndex(b => S.zone.po >= b[0] && S.zone.po < b[1])].n >= Q)) { skip = true; break; }
          if (!S.zone && (S.ball.state !== 'lane')) { skip = true; break; }
          if (rollEndCheck(S, st, PHYS.DT)) break;
        }
        if (!skip && S.zone) {
          const bi = BINS.findIndex(b => S.zone.po >= b[0] && S.zone.po < b[1]), z = stat[bi];
          const ids = pinsAfter(S).map(q => q.id).sort((a, c) => a - c);
          z.n++; got++; if (!ids.length) { z.st++; if (S.zone.leave && S.zone.leave.length) { z.leak = (z.leak || 0) + 1; (z.lg = z.lg || []).push((S.stubLog || []).join(',')); } } else { if (isSplit(ids)) z.sp++; const kk = ids.join('-'); z.lv[kk] = (z.lv[kk] || 0) + 1; }
          z.ang = (z.ang || 0) + S.zone.ang;
        }
        S.world.free();
      }
      out[bk] = stat.map((z, i) => `po ${BINS[i][0]}~${BINS[i][1]}\tn ${z.n}\tang ${z.n ? (z.ang / z.n).toFixed(1) : '-'}\tstrike ${z.n ? (z.st / z.n * 100).toFixed(0) : '-'}%\tsplit ${z.n ? (z.sp / z.n * 100).toFixed(0) : '-'}%\tleak ${z.leak || 0} [${(z.lg || []).slice(0, 3).join(' | ')}]\t` + Object.entries(z.lv).sort((a, c) => c[1] - a[1]).slice(0, 4).map(([k, v]) => k + ':' + v).join(' '));
      const all = stat.reduce((a, z) => ({ n: a.n + z.n, st: a.st + z.st }), { n: 0, st: 0 }); out[bk].push(`전체 ${all.n}투구 스트라이크 ${(all.st / all.n * 100).toFixed(0)}% (시도 ${tries})`);
    }
    return out;
  }, BALLS_, N, TUNE, BINS);
  for (const k in res) { console.log('== ' + k); for (const l of res[k]) console.log(l); }
};
