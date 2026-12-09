// 대회 두 레인 혼자(2026-12-09): 짝 레인 볼러 없음 · 1게임 시작 레인 무작위 → 게임마다 반대 · 같은 레인·오일 이어짐 · 연습은 1게임만 · 일반 리그 시작 무작위
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  await p.evaluate(() => { window.__mt().coins = 5000; });
  const r = { games: [] };
  p.evaluate(() => window.__cup.cupStart(1)); await sleep(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find(b => /참가/.test(b.textContent)); b && b.click(); }); await sleep(2500);
  r.s0 = await p.evaluate(() => window.__cup.cupMeta().cur.s0);
  for (let g = 0; g < 3; g++) {
    if (g) { await p.evaluate(() => window.__cup.cupPlay()); await sleep(2500); }
    r.games.push(await p.evaluate(() => { const S = window.__ss(); const o = S.lanes[0].oil; if (!window.__o0) window.__o0 = o; const L = window.__cup.laneNow(S);
      return { order: S.lanes.map(l => l.no), first: L.no, side: L.no % 2 ? '왼쪽' : '오른쪽', warm: !!S.warm, npc: window.__cup.npc.slice(), sameOil: S.lanes0.some(l => l.oil === window.__o0), banner: (document.querySelector('#banner') || {}).innerText }; }));
    if (g === 0) await p.screenshot({ path: out });
    // 그 게임 끝낸 것으로
    await p.evaluate(() => { const C = window.__cup.cupMeta().cur; C.my[C.gi] = 180; C.gi++; window.__cup.cupMeta().cur = C; });
  }
  r.courtesyHud = await p.evaluate(() => document.querySelector('#courtesy').hidden);
  // 일반 리그 시작 레인 20번
  r.league = await p.evaluate(() => { let odd = 0; for (let i = 0; i < 20; i++) { window.__ns('game', { pattern: 'house', lanes: 2, frames: 10 }); if (window.__cup.laneNow(window.__ss()).no % 2) odd++; } return { leftStarts: odd, of: 20 }; });
  console.log(JSON.stringify(r, null, 1));
};
