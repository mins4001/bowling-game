// 다은 그림 에셋(2026-12-05, patch.py 29): 홈 캡처 + 경기 점수판(혼자·두 줄) 캡처
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  await p.screenshot({ path: out });
  console.log('그림 로드', await p.evaluate(() => [...document.querySelectorAll('img.uia')].map(i => i.src.split('/').pop() + ':' + i.naturalWidth).join(' ')));
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(600);
  await p.screenshot({ path: out.replace('.png', '_setup.png') });
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  await p.evaluate(() => { const S = window.__pc.session; const R = [[10], [7, 3], [9, 0], [0, 8], [8, 1], [10], [10], [6, 4], [9, 0]]; R.forEach((r, i) => S.frames[i] = { rolls: r, split: i === 4 }); S.fi = 9; window.__uh(); });
  await sleep(300);
  const sb = await p.$('#hud'); await sb.screenshot({ path: out.replace('.png', '_sb.png') });
  await p.evaluate(() => { const sb = document.querySelector('#scorebar'), inner = sb.innerHTML, cols = 'calc(34px*var(--u)) repeat(9, 1fr) 1.45fr'; sb.classList.add('duo'); sb.style.gridTemplateColumns = ''; sb.innerHTML = `<div class="srow on" style="grid-template-columns:${cols}"><span class="sn">나</span>${inner}</div><div class="srow" style="grid-template-columns:${cols}"><span class="sn">상대</span>${inner.replace(/ cur/g, '')}</div>`; });
  await sleep(200);
  await sb.screenshot({ path: out.replace('.png', '_duo.png') });
  await p.screenshot({ path: out.replace('.png', '_game.png') });
};
