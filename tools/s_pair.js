// 두 레인·가운데 리턴기 점검(2026-12-03). node shot.js out.png s_pair.js
// 리그 경기 시작 → 게임 화면·위에서 본 그림 → 1프레임 던지고 → 옆 레인으로 걸어가는 동안 위에서 본 그림·자리 기록
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const log = [];
  const top = async (name, h = 230, wide) => {
    const url = await p.evaluate((h, wide) => {
      const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer, rt = sc.getObjectByName('ballReturn');
      const cam = new T.PerspectiveCamera(50, 1, 1, 4000), cx = wide ? 0 : rt.position.x;
      if (wide === 'pins') { cam.position.set(0, 160, -500); cam.lookAt(0, 0, -760); }
      else { cam.position.set(cx, h, 150); cam.lookAt(cx, 0, -40); }
      const sz = r.getSize(new T.Vector2()); r.setSize(560, 560, false); r.render(sc, cam);
      const u = r.domElement.toDataURL('image/png'); r.setSize(sz.x, sz.y, false); return u;
    }, h, wide);
    require('fs').writeFileSync(out.replace('.png', `-${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  };
  const st = () => p.evaluate(() => { const B = window.__pcBowler, s = B.state, S = window.__ln.session, L = window.__ln.laneNow(S); return { lane: L && L.no, side: B.retSide, rx: +window.__g.scene.getObjectByName('ballReturn').position.x.toFixed(1), x: +B.root.position.x.toFixed(1), z: +B.root.position.z.toFixed(1), yaw: s.yaw, pick: s.pick, mode: window.__pc.mode }; });
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  if (process.env.HAND === '-1') await p.evaluate(() => { window.__pcSettings && (window.__pcSettings.hand = -1); });
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(800);
  await p.evaluate(() => document.querySelector('#suFmt [data-v="league"]').click()); await sleep(300);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(1500);
  log.push('시작: ' + JSON.stringify(await st()));
  await top('start-come');
  for (let i = 0; i < 60; i++) { const s = await st(); if (!s.pick) break; if (s.pick.st === 'choose') await p.evaluate(() => window.__pcBowler.skip()); await sleep(1000); }
  log.push('주운 뒤: ' + JSON.stringify(await st()));
  const npc = () => p.evaluate(() => { const sc = window.__g.scene, o = []; sc.traverse(m => { if (m.name === 'npcBowler' || m.name === 'npcReturn') o.push(`${m.name === 'npcBowler' ? '볼러' : '리턴기'}(${m.position.x.toFixed(0)},${m.position.z.toFixed(0)},${m.visible ? '보임' : '숨김'})`); }); return o.join(' '); });
  log.push('다른 레인: ' + await npc());
  for (let k = 0; k < 4; k++) { await top('npc-wide' + k, 420, 'w'); await top('npc-pins' + k, 0, 'pins'); log.push(`다른 레인 ${k}: ` + await npc()); await sleep(2500); }
  await p.screenshot({ path: out.replace('.png', '-game1.png') });
  await top('aim1');
  // 1프레임 끝까지 던지기
  for (let g = 0; g < 3; g++) {
    const r = await p.evaluate(() => {
      const P = window.__pc, S = window.__ln.session;
      if (P.mode !== 'aim') return 'skip ' + P.mode;
      if (window.__pcBowler.busy) window.__pcBowler.skip();
      const fi = S.fi;
      P.throwBall({ speed: 8, rpm: 300, axis: 40, perfect: false, err: 0 });
      for (let i = 0; i < 240 * 20 && P.mode === 'roll'; i++) { P.physStep(); P.rollTick(1 / 240); }
      return `${fi + 1}프레임 → ${S.frames[fi].rolls.join(',')}`;
    });
    log.push(r);
    await sleep(2500);
    await p.evaluate(() => { const P = window.__pc; if (P.mode === 'sweep') window.__ln.finishSweep(); });
    await sleep(400);
    if (await p.evaluate(() => window.__ln.session.fi) > 0) break;
  }
  // 옆 레인으로: 걷는 동안 기록
  const seen = [];
  for (let i = 0; i < 80; i++) {
    const s = await st(); seen.push(`${s.pick ? s.pick.st + '@' + s.pick.t : '-'} x${s.x} z${s.z} yaw${s.yaw}`);
    if (s.pick && s.pick.st === 'come' && [0.5, 1.2, 1.9].some(m => !seen['m' + m] && s.pick.t >= m && (seen['m' + m] = 1))) { await top('walk-' + s.pick.t); await p.screenshot({ path: out.replace('.png', `-gwalk-${s.pick.t}.png`) }); }
    if (s.pick && s.pick.st === 'choose') await p.evaluate(() => window.__pcBowler.skip());
    if (!s.pick && s.mode === 'aim' && i > 3) break;
    await sleep(700);
  }
  log.push('옆 레인 이동: ' + seen.join(' | '));
  log.push('다 온 뒤: ' + JSON.stringify(await st()));
  log.push('옮긴 뒤 다른 레인: ' + await npc());
  await top('npc-wide-after', 420, 'w');
  await p.screenshot({ path: out.replace('.png', '-game2.png') });
  await top('aim2');
  console.log(log.join('\n'));
};
