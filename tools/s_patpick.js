// 경기 설정 패턴 1칸 + 팝업(2026-12-09): 처음 하우스 · 팝업에서 고르면 바로 닫히고 바뀜 · 경기 시작하면 다음에도 그 패턴
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  await p.evaluate(() => { const m = window.__mt(); m.patterns = ['house', 'short', 'block', 'medium']; });
  await p.evaluate(() => document.querySelector('#menu [data-m="game"]').click()); await sleep(900);
  const r = {};
  r.cards = await p.evaluate(() => document.querySelectorAll('#suPats .pat').length);
  r.first = await p.evaluate(() => document.querySelector('#suPat b').textContent);
  await p.screenshot({ path: out.replace('.png', '_1.png') });
  await p.evaluate(() => document.querySelector('#suPat').click()); await sleep(500);
  r.popup = await p.evaluate(() => ({ open: !document.querySelector('#ppick').hidden, n: document.querySelectorAll('#ppGrid .pat').length, locked: document.querySelectorAll('#ppGrid .pat.locked').length, sub: document.querySelector('#ppSub').textContent }));
  await p.screenshot({ path: out.replace('.png', '_2.png') });
  await p.evaluate(() => document.querySelector('#ppGrid .pat.locked').click()); await sleep(200);
  r.afterLocked = await p.evaluate(() => !document.querySelector('#ppick').hidden);
  await p.evaluate(() => document.querySelector('#ppGrid [data-p="block"]').click()); await sleep(400);
  r.afterPick = await p.evaluate(() => ({ open: !document.querySelector('#ppick').hidden, name: document.querySelector('#suPat b').textContent, desc: document.querySelector('#suPatDesc').textContent.slice(0, 20) }));
  await p.screenshot({ path: out.replace('.png', '_3.png') });
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  r.session = await p.evaluate(() => window.__ss().pattern);
  r.saved = await p.evaluate(() => JSON.parse(localStorage.getItem('pincrash5-settings')).lastPat);
  // 다시 불러와도 지난 패턴
  await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.__pcBooted', { timeout: 60000 });
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  await p.evaluate(() => { const m = window.__mt(); if (!m.patterns.includes('block')) m.patterns.push('block'); });
  await p.evaluate(() => document.querySelector('#menu [data-m="game"]').click()); await sleep(900);
  r.reload = await p.evaluate(() => document.querySelector('#suPat b').textContent);
  // 뒤로 가기(Esc)로 팝업 닫기
  await p.evaluate(() => document.querySelector('#suPat').click()); await sleep(300);
  await p.evaluate(() => window.dispatchEvent(new PopStateEvent('popstate'))); await sleep(600);
  r.esc = await p.evaluate(() => ({ pp: document.querySelector('#ppick').hidden, setup: !document.querySelector('#setup').hidden }));
  console.log(JSON.stringify(r));
};
