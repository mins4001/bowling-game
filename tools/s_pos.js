const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const log = [];
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(600);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(400);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(9000);
  const feet = await p.evaluate(() => { const r = window.__pcBowler.root, o = r.getObjectByName('L_Foot'), v = new window.__g.THREE.Vector3(); o.getWorldPosition(v); const s = window.__ts(v.x, -v.z, 0); return { x: s.x, y: s.y }; });
  log.push('발 화면 ' + JSON.stringify(feet));
  await p.mouse.click(feet.x, feet.y - 10); await sleep(500);
  let open = await p.evaluate(() => !document.querySelector('#posPop').hidden);
  if (!open) { await p.mouse.click(feet.x, feet.y - 10); await sleep(500); open = await p.evaluate(() => !document.querySelector('#posPop').hidden); }
  const st = () => p.evaluate(() => `팝업=${!document.querySelector('#posPop').hidden} 보드=${document.querySelector('#ppNum').textContent} 발=${document.querySelector('#ppFoot').textContent} 정보="${document.querySelector('#aimInfo').textContent}" boardOf=${window.__pc.boardOf(window.__pc.ballX).toFixed(3)}`);
  log.push('발 누름: ' + await st()); log.push('상태 ' + await p.evaluate(() => `mode=${window.__pc.mode} busy=${window.__pcBowler.busy}`)); if (!open) { console.log(log.join('\n')); return; }
  await sleep(1500); await p.screenshot({ path: out.replace('.png', '_a.png') });
  for (let i = 0; i < 3; i++) { await p.click('#ppR'); await sleep(250); }
  log.push('▶ 3번: ' + await st());
  const v = await p.evaluate(() => { const r = document.querySelector('#ppView').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.move(v.x, v.y); await p.mouse.down(); for (let k = 1; k <= 10; k++) { await p.mouse.move(v.x - k * 13, v.y); await sleep(30); } await p.mouse.up();
  log.push('왼쪽으로 130px 끌기: ' + await st());
  await sleep(1200); await p.screenshot({ path: out.replace('.png', '_b.png') });
  for (let i = 0; i < 40; i++) { await p.click('#ppL'); }
  await sleep(300); log.push('◀ 끝까지: ' + await st());
  await p.click('#ppOk'); await sleep(400);
  log.push('확인: ' + await st());
  // 어드레스 라인(발 옆 레인 바깥쪽)
  await p.mouse.click(feet.x + 120, feet.y); await sleep(500);
  log.push('어드레스 라인 옆 누름: ' + await st());
  await p.evaluate(() => document.querySelector('#posPop').click()); await sleep(300);
  // 화살표 쪽 위를 누르면 조준(팝업 X)
  await p.mouse.click(195, 330); await sleep(400);
  log.push('레인 위쪽 누름: ' + await st());
  console.log(log.join('\n'));
};
