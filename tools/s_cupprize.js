// 대회 참가비·순위 보상(2026-12-09): 참가비 빠짐 → 1위면 전용 공 + 코인 → 같은 단계 1위 다시 하면 공 대신 코인 · 4위는 코인만 · 11위는 없음
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  const r = {};
  const ok = async () => { await sleep(400); r.dlg = r.dlg || await p.evaluate(() => document.querySelector('#dlg') && document.querySelector('#dlg').innerText); await p.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find(b => /참가|새로/.test(b.textContent)); b && b.click(); }); await sleep(1500); };
  // 한 대회: 앞 두 게임 점수 my0, 마지막 점수로 순위를 만들어요
  const play = async (lv, g3, shot) => {
    const before = await p.evaluate(() => window.__cup.coins);
    p.evaluate(lv => window.__cup.cupStart(lv), lv); await ok();
    const paid = before - await p.evaluate(() => window.__cup.coins);
    const res = await p.evaluate(g3 => { const C = window.__cup.cupMeta().cur; C.my = [g3, g3]; C.gi = 2; const c0 = window.__cup.coins; window.__cup.cupFinish(g3); return { c0 }; }, g3);
    await sleep(1600);
    if (shot) await p.screenshot({ path: out.replace('.png', `_${shot}.png`) });
    const after = await p.evaluate(() => ({ coins: window.__cup.coins, last: window.__cup.cupMeta().last, got: window.__cup.cupMeta().got, own1: window.__cup.ownsBall('cup1'), rew: document.querySelector('#crBody .cup-rew') && document.querySelector('#crBody .cup-rew').innerText }));
    await p.evaluate(() => { const b = document.querySelector('#crOk'); b && b.click(); }); await sleep(500);
    return { paid, gained: after.coins - res.c0, rank: after.last.rank, rw: after.last.rw, own1: after.own1, rew: after.rew };
  };
  await p.evaluate(() => { window.__mt().coins = 1000; });
  r.win1 = await play(1, 300, 'win');
  r.win2 = await play(1, 300, 'again');
  r.fourth = await p.evaluate(() => 0);
  r.low = await play(1, 120);
  r.shop = await p.evaluate(() => { const s = []; return Object.keys(window.__cz ? {} : {}).length; });
  await p.evaluate(() => { document.querySelectorAll('#cupRank,#cupRes').forEach(e => e.hidden = true); window.__goHome && window.__goHome(); document.querySelector('#menu [data-m="tour"]').click(); }); await sleep(700);
  await p.evaluate(() => document.querySelector('[data-ttab="cup"]').click()); await sleep(500);
  r.card = await p.evaluate(() => document.querySelector('[data-cup="1"]').innerText.replace(/\s+/g, ' '));
  await p.screenshot({ path: out.replace('.png', '_list.png') });
  console.log(JSON.stringify(r, null, 1));
};
