// 대회 새로고침(2026-12-09): 참가 확인 창 캡처 → 1게임 조준 중 새로고침 → 대회로 이어지는지(session.cup·레인 같음) → 1게임 끝 결과표에서 새로고침 → 대회 화면
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const boot = async () => { await p.waitForFunction('window.__pcBooted', { timeout: 60000 }); await sleep(1500); };
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  await p.evaluate(() => { window.__mt().coins = 1160; window.__mt().cup = { open: 3, best: {}, cur: null, last: null, got: { 2: { 2: 1 } } }; });
  p.evaluate(() => window.__cup.cupStart(2)); await sleep(900);
  await p.screenshot({ path: out.replace('.png', '_dlg.png') });
  p.evaluate(() => window.__cup.cupStart(3)); await sleep(900);
  await p.screenshot({ path: out.replace('.png', '_dlg3.png') });
  await p.evaluate(() => { const b = [...document.querySelectorAll('#dlg button')].find(b => /참가/.test(b.textContent)); b.click(); }); await sleep(2500);
  // 연습 건너뛰고 조준 상태까지
  await p.evaluate(() => { const w = document.querySelector('#warmSkip'); w && !w.hidden && w.click(); }); await sleep(3000);
  const st = () => p.evaluate(() => { const S = window.__ss(); return { md: window.__md(), cup: S && S.cup, mode: S && S.mode, lanes: S && S.lanes && S.lanes.map(l => l.no), cur: window.__cup.cupMeta().cur && { id: window.__cup.cupMeta().cur.id, gi: window.__cup.cupMeta().cur.gi }, snapV: (window.__snap() || {}).v, title: !document.querySelector('#title').hidden, tour: !document.querySelector('#tour').hidden }; });
  const r = { before: await st() };
  await sleep(1500);
  await p.reload({ waitUntil: 'load' }); await boot(); await sleep(2000);
  r.afterReload = await st();
  await p.screenshot({ path: out.replace('.png', '_reload.png') });
  // 게임을 끝내 결과표 → 새로고침
  await p.evaluate(() => window.__go()); await sleep(2500);
  r.afterGame = await st();
  r.cupResOpen = await p.evaluate(() => !document.querySelector('#cupRes').hidden);
  await sleep(1000);
  await p.reload({ waitUntil: 'load' }); await boot(); await sleep(1500);
  r.afterResReload = await st();
  r.tourTxt = await p.evaluate(() => (document.querySelector('#tourBody .cup-hero') || {}).innerText);
  await p.screenshot({ path: out.replace('.png', '_tour.png') });
  console.log(JSON.stringify(r, null, 1));
};
