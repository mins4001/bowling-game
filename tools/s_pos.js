// 서는 위치 끌기 시험: 발을 잡고 옆으로 끌면 발 쪽 확대 + 큰 보드 숫자, 정수 보드, 떼면 원래 화면(검은 화면 X)
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const log = [];
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(600);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(400);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(6000);
  for (let i = 0; i < 40 && await p.evaluate(() => window.__pcBowler.busy); i++) { if (i % 6 === 5) await p.mouse.click(195, 500); await sleep(500); }
  await sleep(800);
  await p.screenshot({ path: out.replace('.png', '_0.png') });
  const st = () => p.evaluate(() => `보드=${window.__pc.boardOf(window.__pc.ballX).toFixed(3)} 큰숫자=${document.querySelector('#posBig').classList.contains('on') ? document.querySelector('#ppNum').textContent : '숨김'} 발="${document.querySelector('#ppFoot').textContent}" 정보="${document.querySelector('#aimInfo').textContent}" mode=${window.__pc.mode}`);
  const feet = await p.evaluate(() => { const r = window.__pcBowler.root, o = r.getObjectByName('L_Foot'), v = new window.__g.THREE.Vector3(); o.getWorldPosition(v); const s = window.__ts(v.x, -v.z, 0); return { x: s.x, y: s.y }; });
  log.push('시작: ' + await st());
  await p.mouse.move(feet.x, feet.y - 10); await p.mouse.down(); await sleep(900);
  log.push('누름: ' + await st());
  for (let k = 1; k <= 12; k++) { await p.mouse.move(feet.x + k * 5, feet.y - 10); await sleep(60); }
  await sleep(+(process.env.HOLD || 3500)); log.push('오른쪽 60px: ' + await st());
  log.push('카메라 ' + await p.evaluate(() => { const c = window.__g.camera || null; const r = window.__pcBowler.root, v = new window.__g.THREE.Vector3(); r.getObjectByName('L_Foot').getWorldPosition(v); const f = v.toArray().map(n => n.toFixed(1)).join(','); r.getObjectByName('R_Foot').getWorldPosition(v); return `k=${window.__pp.k.toFixed(2)} cam=${c ? c.position.toArray().map(n => n.toFixed(1)).join(',') + ' fov=' + c.fov.toFixed(1) : '?'} L=${f} R=${v.toArray().map(n => n.toFixed(1)).join(',')}`; }));
  await p.screenshot({ path: out.replace('.png', '_1.png') });
  for (let k = 1; k <= 24; k++) { await p.mouse.move(feet.x + 60 - k * 5, feet.y - 10); await sleep(40); }
  await sleep(300); log.push('왼쪽 60px(시작점에서 -60): ' + await st());
  await p.mouse.up();
  for (let i = 0; i < 6; i++) { await sleep(+(process.env.BACK || 400)); log.push(`뗀 뒤 ${(i + 1) * 0.4}초 k=${await p.evaluate(() => window.__pp ? window.__pp.k.toFixed(3) : '?')}`); }
  log.push('뗌: ' + await st());
  await p.screenshot({ path: out.replace('.png', '_2.png') });
  // 화면이 검지 않은지: 가운데 줄 픽셀 밝기
  log.push('화면 밝기 ' + await p.evaluate(() => { const c = document.createElement('canvas'), g = document.querySelector('canvas'); c.width = 40; c.height = 80; const x = c.getContext('2d'); x.drawImage(g, 0, 0, 40, 80); const d = x.getImageData(0, 0, 40, 80).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return (s / (d.length / 4) / 3).toFixed(0); }));
  console.log(log.join('\n'));
};
