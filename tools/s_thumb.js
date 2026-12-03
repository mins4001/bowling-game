// 엄지 타이밍 판정·리턴기 공 굴러나오기 점검(2026-12-03). 테스트 사본에 window.__ln 필요(pc_rebuild.sh)
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 })); await sleep(500);
  // 1) 판정: 가장 빠른 때 t=1000, 놓는 점 통과 crossT를 바꿔 가며 / 놓은 뒤 더 빨라진 경우(pk2)
  console.log(await p.evaluate(() => {
    const L = window.__ln, out = [`PERFECT 폭 ${L.perfectWin()}ms`];
    for (const st of ['classic', 'cranker', 'twohand', 'thumbless']) {
      L.setStyle(st);
      const r = [];
      for (const late of [0, 100, 140, 200, 400]) { const j = L.thumbJudge({ peak: { v: 1000, t: 1000 } }, 1000 + late); r.push(`늦음${late}=${j ? j.k + (j.sev ? '/' + j.sev.toFixed(2) : '') : '없음'}`); }
      for (const early of [100, 150, 300]) { const j = L.thumbJudge({ peak: { v: 1000, t: 1000 }, pk2: { v: 1200, t: 1000 + early } }, 1000); r.push(`이름${early}=${j ? j.k + (j.sev ? '/' + j.sev.toFixed(2) : '') : '없음'}`); }
      { const j = L.thumbJudge({ peak: { v: 1000, t: 1000 }, pk2: { v: 1050, t: 1300 } }, 1000); r.push(`놓은뒤 조금만 빨라짐=${j ? j.k : '없음'}`); }
      out.push(`${st}: ${r.join(' ')}`);
    }
    L.setStyle('classic');
    return out.join('\n');
  }));
  // 2) 화면 표시: 엄지 걸림으로 던져 투구 정보 줄
  await p.evaluate(() => { const P = window.__pc; window.__pcBowler.skip(); });
  await sleep(1500);
  console.log(await p.evaluate(() => {
    const P = window.__pc; if (P.mode !== 'aim') return 'mode ' + P.mode;
    P.throwBall({ speed: 8, rpm: 300, axis: 40, perfect: false, err: 0, thumb: 'hang' });
    return '던진 기록 thumb=' + P.lastThrow.thumb + ' · 정보줄 「' + document.querySelector('#throwInfo').textContent + '」';
  }));
  await sleep(300);
  console.log('정보줄(갱신 후) 「' + await p.evaluate(() => document.querySelector('#throwInfo').textContent) + '」');
  await p.evaluate(() => { const P = window.__pc; for (let i = 0; i < 240 * 20 && P.mode === 'roll'; i++) { P.physStep(); P.rollTick(1 / 240); } });
  await sleep(1800); await p.evaluate(() => { if (window.__pc.mode === 'sweep') window.__ln.finishSweep(); });
  // 3) 리턴기: 던진 공이 후드에서 굴러나오는 동안 공 위치(z)·회전 각도
  const seq = [];
  for (let i = 0; i < 60; i++) {
    const s = await p.evaluate(() => { const st = window.__pcBowler.state, b = window.__pcBowler.ballPos(); if (!st.pick || st.pick.st !== 'come') return null; const q = b.q; const ang = q ? 2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180 / Math.PI : 0; return `t${st.pick.t}:z${(-b.y).toFixed(1)}/h${b.h.toFixed(1)}/${ang.toFixed(0)}°`; });
    if (s) seq.push(s); else if (seq.length) break;
    await sleep(150);
  }
  console.log('굴러나오기 ' + seq.join(' '));
};
