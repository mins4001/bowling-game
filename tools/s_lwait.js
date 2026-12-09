// 대회 레인 교대 대기·커티시 대기 시험(2026-12-09): 1단계 참가 → 연습 건너뛰기 → 실제 투구로 프레임을 끝내 레인 교대 차례를 만들고
//   ① 상대가 아직 치는 중이면 sweep에서 기다리는지(카메라 뒤로·안내) → 상대를 빨리 감아(npcTick) 끝나면 저절로 옮기는지, 상대가 순간이동 없이 걸어가는지(위치 이어짐)
//   ② 다음 교대에서 화면을 누르면 바로 옮기는지 ③ 커티시 대기: 안내·뒤로 물러섬·누르면 건너뜀
// 실행: Q=low node shot.js /tmp/lw.png tools/s_lwait.js (테스트 사본에 __cz·__ss·__md·__ln 필요 — pc_rebuild.sh가 넣어요)
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const shot = n => p.screenshot({ path: out.replace('.png', `_${n}.png`) });
  const log = [], ev = (f, ...a) => p.evaluate(f, ...a);
  await ev(() => document.querySelector('#startBtn').click()); await sleep(1200);
  await ev(() => document.querySelector('#menu [data-m="tour"]').click()); await sleep(800);
  await ev(() => document.querySelector('[data-ttab="cup"]').click()); await sleep(500);
  await ev(() => document.querySelector('[data-cup="1"]').click()); await sleep(600);
  await ev(() => document.querySelector('#dlgOk').click()); await sleep(6000);
  await ev(() => document.querySelector('#warmSkip').click()); await sleep(3000);
  const pair = () => ev(() => { const n = window.__pcBowler.npcs.find(o => o.on && o.L && o.L.k === 1); return n && { ph: n.ph, t: +n.t.toFixed(2), fdone: !!n.fdone, x: +n.root.position.x.toFixed(1), z: +n.root.position.z.toFixed(1), lx: n.L.lx, ps: !!n.ps, sim: !!n.sim }; });
  const st = () => ev(() => { const S = window.__ss(); return { md: window.__md(), fi: S.fi, lw: !!S.lwait, lane: window.__ln.laneNow(S).no, busy: window.__pcBowler.busy, ready: window.__pcBowler.pairReady, side: window.__pcBowler.retSide, cb: +window.__pcBowler.courtBack.toFixed(2), label: document.querySelector('#courtesy').hidden ? '' : document.querySelector('#courtesy').innerText.replace(/\s+/g, ' ') }; });
  const ff = sec => ev(s => { for (let i = 0; i < s * 30; i++) window.__pcBowler.npcTick(1 / 30); }, sec);
  // 상대를 프레임 한가운데(아직 안 끝남)로: 리턴기에서 막 공을 든 상태로 되돌려요
  const pairBusy = () => ev(() => { const n = window.__pcBowler.npcs.find(o => o.on && o.L && o.L.k === 1); if (n) { n.fdone = false; n.park = false; n.rw = null; n.ph = 'addr'; n.t = 0; n.wait = 1; } });
  async function playFrame(tag) {
    const fi0 = (await st()).fi;
    for (let k = 0; k < 600; k++) {
      const s = await st();
      if (s.fi !== fi0 && s.md !== 'roll') return s;
      if (s.lw) return s;
      if (s.md === 'aim') {
        if (s.busy) { await p.mouse.click(195, 300); await sleep(400); continue; }
        if (s.label) { await p.mouse.click(195, 300); await sleep(300); continue; }   // 커티시면 건너뛰기
        await pairBusy();   // 교대 순간 상대가 아직 치는 중이게
        await ev(() => window.__cz.throwBall({ speed: 8.2, rpm: 320, axis: 35, perfect: false, err: 0 }));
        log.push(`${tag} 투구 fi=${s.fi} 레인 ${s.lane}`);
      }
      await sleep(500);
    }
    return st();
  }
  // ① 첫 교대: 기다리기 → 상대가 끝나면 저절로
  let s = await playFrame('1프레임');
  for (let i = 0; i < 120 && !(s = await st()).lw && s.md !== 'aim'; i++) await sleep(500);
  log.push(`교대 차례: ${JSON.stringify(s)}`);
  log.push(`상대: ${JSON.stringify(await pair())}`);
  await sleep(4000); await shot('lwait');
  log.push(`대기 화면 카메라 x=${await ev(() => window.__g.camera.position.x.toFixed(1))} z=${await ev(() => window.__g.camera.position.z.toFixed(1))} 리턴기 쪽=${s.side}`);
  // 상대를 빨리 감아 프레임을 끝내요
  let before = null;
  for (let i = 0; i < 40; i++) {
    const q = await pair(); const ss = await st();
    if (!ss.lw) break;
    before = q; await ff(1.5); await sleep(300);
  }
  for (let i = 0; i < 20 && (await st()).md !== 'aim'; i++) await sleep(500);
  const after = await pair(), s2 = await st();
  log.push(`교대 직전 상대 ${JSON.stringify(before)}`);
  log.push(`교대 뒤 ${JSON.stringify(s2)} 상대 ${JSON.stringify(after)} (세상 이동 ${-s.side * 70} → 직전 x+이동 = ${before ? (before.x - s.side * 70).toFixed(1) : '?'})`);
  await ff(0.6); await sleep(1500); await shot('xret');
  log.push(`걷는 중 상대 ${JSON.stringify(await pair())}`);
  await ff(4); log.push(`4초 뒤 상대 ${JSON.stringify(await pair())}`);
  // ② 두 번째 교대: 화면 누르면 바로
  s = await playFrame('2프레임');
  for (let i = 0; i < 120 && !(s = await st()).lw && s.md !== 'aim'; i++) await sleep(500);
  log.push(`2번째 교대 차례: lw=${s.lw} md=${s.md} label="${s.label}"`);
  if (s.lw) { await p.mouse.click(195, 400); await sleep(1500); log.push(`누른 뒤 ${JSON.stringify(await st())} 상대 ${JSON.stringify(await pair())}`); }
  // ③ 커티시: 옆 레인 볼러를 던지는 중으로 만들어요(자리 -1)
  for (let i = 0; i < 30 && (await st()).busy; i++) { await p.mouse.click(195, 300); await sleep(500); }
  await ev(() => { const n = window.__pcBowler.npcs.find(o => o.on && o.L && o.L.k === -1); if (n) { n.ph = 'back'; n.t = 0; } });
  await sleep(2500);
  const c1 = await st(); log.push(`커티시: label="${c1.label}" 물러선 정도=${c1.cb}`);
  await shot('court');
  await p.mouse.click(195, 400); await sleep(800);
  const c2 = await st(); log.push(`누른 뒤: label="${c2.label}" skip=${await ev(() => window.__ss().courtSkip)} 물러선 정도=${c2.cb}`);
  await sleep(3000); log.push(`3초 뒤 물러선 정도=${(await st()).cb}`);
  console.log(log.join('\n'));
};
