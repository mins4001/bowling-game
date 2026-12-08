const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const log = [];
  // 1) 예전 기록 변환: 상급(2) → C(3), 과제 비움
  await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('pincrash5-meta') || '{}'); m.stage = 2; delete m.gv; m.task = { p180: 1 }; m.p180 = { house: 1 }; localStorage.setItem('pincrash5-meta', JSON.stringify(m)); });
  await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.__pcBooted', { timeout: 60000 });
  log.push('변환: ' + await p.evaluate(() => { const m = window.__pc.meta; return `stage=${m.stage} gv=${m.gv} task=${JSON.stringify(m.task)} p180=${JSON.stringify(m.p180)}`; }));
  // 2) F등급으로 두고 미션 채우기 → 등급 상승
  await p.evaluate(() => { const m = window.__pc.meta; m.stage = 0; m.task = {}; m.p180 = {}; });
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(800);
  await p.screenshot({ path: out.replace('.png', '_home0.png') });
  await p.evaluate(() => { window.__bt('g100', 1); window.__bt('spares', 4); });
  log.push('미션 일부: ' + await p.evaluate(() => `stage=${window.__pc.meta.stage} up=${JSON.stringify(window.__pc.meta.gradeUp)}`));
  await p.evaluate(() => window.__bt('spares', 1));
  log.push('미션 완료: ' + await p.evaluate(() => `stage=${window.__pc.meta.stage} task=${JSON.stringify(window.__pc.meta.task)} up=${JSON.stringify(window.__pc.meta.gradeUp)}`));
  await p.evaluate(() => window.__goHome());
  for (const [t, n] of [[700, 'g1'], [1250, 'g2'], [1700, 'g3'], [3200, 'g4']]) { await sleep(t - (n === 'g1' ? 0 : 0)); await p.screenshot({ path: out.replace('.png', `_${n}.png`) }); }
  log.push('연출 후: ' + await p.evaluate(() => `열림=${!document.querySelector('#gradeUp').hidden} up=${JSON.stringify(window.__pc.meta.gradeUp)}`));
  await p.evaluate(() => document.querySelector('#guOk').click()); await sleep(500);
  log.push('확인 후: ' + await p.evaluate(() => `열림=${!document.querySelector('#gradeUp').hidden} 홈등급="${(document.querySelector('.hmleague') || {}).textContent}"`));
  await p.screenshot({ path: out.replace('.png', '_home1.png') });
  // 3) 등급 화면
  await p.evaluate(() => document.querySelector('[data-m="grow"]').click()); await sleep(600);
  await p.screenshot({ path: out.replace('.png', '_grow.png') });
  // 4) S 연출
  await p.evaluate(() => { const m = window.__pc.meta; m.stage = 5; m.task = {}; window.__bt('g220', 1); window.__bt('five', 1); window.__goHome(); }); await sleep(3500);
  await p.screenshot({ path: out.replace('.png', '_s.png') });
  console.log(log.join('\n'));
};
