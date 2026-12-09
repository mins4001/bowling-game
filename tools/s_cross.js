// 리그 레인 옮길 때 내 캐릭터가 걸어오지 않고 새 레인 리턴기 앞에 바로 서는지(2026-12-09 「걸어서 레인 바꾸는 애니메이션 제거」)
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const st = () => p.evaluate(() => { const B = window.__pcBowler, S = window.__ln.session, L = window.__ln.laneNow(S); return { lane: L && L.no, side: B.retSide, x: +B.root.position.x.toFixed(1), z: +B.root.position.z.toFixed(1), pick: B.state.pick, mode: window.__pc.mode, warm: S.warm && S.warm.i }; });
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suFmt [data-v="league"]').click()); await sleep(300);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(1500);
  for (let g = 0; g < 2; g++) {
    for (let i = 0; i < 40 && await p.evaluate(() => window.__pc.mode !== 'aim'); i++) await sleep(300);
    await p.evaluate(() => { const P = window.__pc; if (window.__pcBowler.busy) window.__pcBowler.skip(); P.throwBall({ speed: 8, rpm: 300, axis: 40, perfect: false, err: 0 }); for (let i = 0; i < 240 * 20 && P.mode === 'roll'; i++) { P.physStep(); P.rollTick(1 / 240); } });
    console.log(`투구 ${g + 1} 뒤`, JSON.stringify(await st()));
    await sleep(1500); await p.evaluate(() => { if (window.__pc.mode === 'sweep') window.__ln.finishSweep(); });
  }
  const seen = [];
  for (let i = 0; i < 40; i++) { const s = await st(); seen.push(`${s.mode} L${s.lane} ${s.pick ? s.pick.st + '@' + s.pick.t : '-'} x${s.x} z${s.z}`); if (s.pick && s.pick.st !== 'come') break; await sleep(150); }
  console.log('옮기는 동안:', seen.join(' | '));
  await p.screenshot({ path: out });
};
