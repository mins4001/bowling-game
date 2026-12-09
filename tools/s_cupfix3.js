const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  const vis = () => p.evaluate(() => ['#cupRes', '#cupRank', '#dlg', '#menu', '#tour', '#hud'].filter(s => { const e = document.querySelector(s); return e && !e.hidden; }));
  const r = {};
  // 1) 공 고르기: cup1 받음
  await p.evaluate(() => { const m = window.__mt(); m.cupBalls = ['cup1']; m.coins = 1000; window.__obp(); }); await sleep(800);
  await p.evaluate(() => document.querySelector('#setup .bagsum').click()); await sleep(600);
  await p.evaluate(() => document.querySelector('#bpCats [data-cat="cup"]').click()); await sleep(500);
  r.cats = await p.evaluate(() => document.querySelector('#bpCats').innerText.replace(/\s+/g, ' '));
  r.tiles = await p.evaluate(() => [...document.querySelectorAll('#bpGrid .balltile')].map(t => t.innerText.replace(/\s+/g, ' ')));
  await p.screenshot({ path: out.replace('.png', '_pick.png') });
  await p.evaluate(() => document.querySelector('[data-lockb]').click()); await sleep(300);
  r.toast = await p.evaluate(() => (document.querySelector('#toast') || {}).innerText);
  await p.evaluate(() => document.querySelector('#bpDone') && document.querySelector('#bpDone').click()); await sleep(300);
  // 2) 같은 단계 다시 → 취소 / 코인 부족
  await p.evaluate(() => { document.querySelector('#setup').hidden = true; const M = window.__cup.cupMeta(); M.open = 3; M.cur = { id: 'x', lv: 2, pattern: 'short', field: [], my: [], gi: 0, s0: 0 }; });
  p.evaluate(() => window.__cup.cupStart(2)); await sleep(600);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find(b => /새로/.test(b.textContent)); b.click(); }); await sleep(600);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find(b => /참가/.test(b.textContent)); b.click(); }); await sleep(2500);
  await p.evaluate(() => { const C = window.__cup.cupMeta().cur; C.my = [250, 250]; C.gi = 2; window.__go(); }); await sleep(2600);
  await p.screenshot({ path: out.replace('.png', '_rank1.png') });
  await p.evaluate(() => document.querySelector('#crOk').click()); await sleep(600);
  await p.evaluate(() => document.querySelector('#crAgain').click()); await sleep(700);
  r.dlgOpen = await vis();
  await p.evaluate(() => document.querySelector('#dlgCancel').click()); await sleep(500);
  r.afterCancel = await vis();
  await p.evaluate(() => { window.__mt().coins = 5; }); await p.evaluate(() => document.querySelector('#crAgain').click()); await sleep(700);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find(b => /참가/.test(b.textContent)); b && b.click(); }); await sleep(600);
  r.afterPoor = await vis();
  await p.evaluate(() => { window.__mt().coins = 1000; }); await p.evaluate(() => document.querySelector('#crAgain').click()); await sleep(700);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find(b => /참가/.test(b.textContent)); b && b.click(); }); await sleep(2500);
  r.afterOk = await vis(); r.md = await p.evaluate(() => [window.__md(), window.__ss().cup && window.__ss().cup.lv]);
  // 3) 2위 연출
  await p.evaluate(() => { const C = window.__cup.cupMeta().cur; window.__cup.cupRankShow(2, C, false); }); await sleep(2200);
  await p.screenshot({ path: out.replace('.png', '_rank2.png') });
  console.log(JSON.stringify(r));
};
