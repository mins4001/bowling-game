// 60인 대회 시험: 탭 → 1단계 참가 → 연습 건너뛰기 → 레인 꽉 참·커티시 → 1·2·3게임 결과 표(게임은 기록을 넣어 바로 끝냄)
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const shot = n => p.screenshot({ path: out.replace('.png', `_${n}.png`) });
  const log = [];
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1200);
  await p.evaluate(() => document.querySelector('#menu [data-m="tour"]').click()); await sleep(800);
  await p.evaluate(() => document.querySelector('[data-ttab="cup"]').click()); await sleep(500);
  await shot('list');
  log.push('단계 카드 ' + await p.evaluate(() => [...document.querySelectorAll('.cup-lv')].map(b => b.dataset.cup + (b.classList.contains('lock') ? '잠김' : '')).join(' ')));
  await p.evaluate(() => document.querySelector('[data-cup="2"]').click()); await sleep(600);
  log.push('잠긴 2단계 누름 → 확인창=' + await p.evaluate(() => !document.querySelector('#dlg').hidden));
  await p.evaluate(() => document.querySelector('[data-cup="1"]').click()); await sleep(600);
  await p.evaluate(() => document.querySelector('#dlgOk').click()); await sleep(8000);
  log.push('시작: ' + await p.evaluate(() => { const S = window.__ss(); return `cup=${JSON.stringify(S.cup)} 레인=${S.lanes.map(l => l.no).join('·')} warm=${S.warm && S.warm.n} 패턴=${S.pattern}`; }));
  await p.evaluate(() => document.querySelector('#warmSkip').click()); await sleep(6000);
  for (let i = 0; i < 30 && await p.evaluate(() => window.__pcBowler.busy); i++) { if (i % 6 === 5) await p.mouse.click(195, 500); await sleep(500); }
  log.push('볼러 ' + await p.evaluate(() => window.__pcBowler.npcs.filter(n => n.root.visible).map(n => `${n.L.k}:${n.ph}${n.S ? '(물리)' : ''}`).join(' ')));
  // 커티시: 옆 레인이 던지는 순간을 기다렸다가 공 잡기
  let blocked = null;
  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => window.__pcBowler.neighborUp)) {
      const chip = await p.evaluate(() => !document.querySelector('#courtesy').hidden);
      const hb = await p.evaluate(() => { const h = window.__hp(); return window.__ts(h.x, h.y, (h.h || 0) + 4.25); });
      await p.mouse.move(hb.x, hb.y); await p.mouse.down(); await sleep(150);
      blocked = `옆 레인 투구 중: 표시=${chip} 공 잡힘=${await p.evaluate(() => document.querySelector('#gauge').classList.contains('on'))} 알림="${await p.evaluate(() => document.querySelector('#toast').textContent)}"`;
      await shot('court'); await p.mouse.up(); break;
    }
    await sleep(500);
  }
  log.push('커티시 ' + blocked);
  for (let i = 0; i < 120 && await p.evaluate(() => window.__pcBowler.neighborUp); i++) await sleep(500);
  { const hb = await p.evaluate(() => { const h = window.__hp(); return window.__ts(h.x, h.y, (h.h || 0) + 4.25); });
    await p.mouse.move(hb.x, hb.y); await p.mouse.down(); await sleep(150);
    log.push('조용할 때 상태 ' + await p.evaluate(() => `up=${window.__pcBowler.neighborUp} busy=${window.__pcBowler.busy} mode=${window.__md()} npc=${window.__pcBowler.npcs.filter(n => n.root.visible).map(n => n.L.k + ':' + n.ph).join(' ')}`));
    log.push('옆 레인 조용할 때 공 잡힘=' + await p.evaluate(() => document.querySelector('#gauge').classList.contains('on')));
    await p.mouse.move(hb.x, hb.y + 30); await sleep(100); await p.mouse.move(hb.x, hb.y - 5); await sleep(50); await p.mouse.up(); await sleep(300); }
  await p.evaluate(() => { window.__camOv = { pos: [0, 150, 560], look: [0, 10, -60], fov: 50 }; }); await sleep(2500);
  await shot('wide');
  await p.evaluate(() => { window.__camOv = null; });
  await shot('lanes');
  const finishGame = async (rolls) => p.evaluate(r => { const S = window.__ss(); S.frames.forEach((F, i) => { F.rolls = r[i].slice(); }); S.fi = S.n; window.__go(); }, rolls);
  const G = (a, b) => Array.from({ length: 9 }, () => a).concat([b]);
  await finishGame(G([10], [10, 10, 10])); await sleep(2500);
  log.push('1게임 표: ' + await p.evaluate(() => `${document.querySelector('#crTitle').textContent} | ${document.querySelector('.cup-me b').textContent} | 줄 ${document.querySelectorAll('.cup-tbl tbody tr').length}`));
  await shot('g1');
  await p.evaluate(() => document.querySelector('#crNext').click()); await sleep(7000);
  log.push('2게임: ' + await p.evaluate(() => `cup=${JSON.stringify(window.__ss().cup)} warm=${!!window.__ss().warm} 레인=${window.__ss().lanes.map(l => l.no).join('·')}`));
  await finishGame(G([9, 1], [9, 1, 9])); await sleep(2500);
  await p.evaluate(() => document.querySelector('#crNext').click()); await sleep(7000);
  await finishGame(G([8, 1], [8, 1])); await sleep(2500);
  log.push('최종: ' + await p.evaluate(() => `${document.querySelector('#crTitle').textContent} | ${document.querySelector('.cup-me b').textContent} | ${document.querySelector('.cup-msg').textContent} | 열림=${window.__pc.meta.cup.open} 최고=${JSON.stringify(window.__pc.meta.cup.best)}`));
  log.push('표 1~3·10·11위 ' + await p.evaluate(() => { const r = [...document.querySelectorAll('.cup-tbl tbody tr')]; return [0, 1, 2, 9, 10].map(i => r[i].innerText.replace(/\s+/g, ' ')).join(' / '); }));
  await shot('fin');
  await p.evaluate(() => document.querySelector('#crHome').click()); await sleep(800);
  await shot('list2');
  log.push('대회 화면 ' + await p.evaluate(() => [...document.querySelectorAll('.cup-lv')].slice(0, 3).map(b => b.innerText.replace(/\s+/g, ' ')).join(' / ')));
  console.log(log.join('\n'));
};
