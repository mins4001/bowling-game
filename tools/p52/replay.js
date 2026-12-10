/* ================= TV 리플레이(2026-12-10 대표님 「한 프레임이 끝날 때 리플레이 · 캐릭터를 다시 움직이는 게 아니라 기록 후 재생 · TV 중계 같은 전환·카메라 · 터치·건너뛰기로 스킵」)
   기록: 투구 차례가 시작되면(startRoll) 매 화면마다 보이는 그대로 적어 둬요 — 볼러 뼈 자세(BOWLER.snap), 공·공 그림자, 핀 10개의 위치·회전.
         물리를 다시 돌리지 않으니 언제나 본 것과 똑같아요. 표시: 놓은 때(rel) · 처음 맞은 때(hit) · 끝난 때(end)
   재생: 프레임이 끝나면(gameRoll frameDone) 그 프레임 마지막 투구를 중계 카메라 컷으로 — 볼러 뒤 → 핀 앞 낮은 곳 → 핀 바로 뒤 슬로 → 핀 뒤 넓게(대표님 참고 영상, 2026-12-10). 재생 중엔 레인 판자의 조명 줄을 꺼요.
         컷이 바뀔 땐 짧은 흰 번쩍임, 시작·끝은 REPLAY 띠가 화면을 쓸고 지나가요. 화면을 누르거나 「건너뛰기」로 바로 끝내요.
         재생 중에도 게임 상태는 'wait' 그대로이고, 화면에 그리기 직전에 기록을 덮어씌울 뿐이에요(끝나면 다음 화면부터 원래대로) */
const TV = { buf: [], clk: 0, simB: null, rel: null, hit: null, hitE: 0, hitX: 0, end: null, pins: null, on: false, st: null };
const TV_KEEP = 16;   // 초: 이보다 오래된 기록은 버려요(조준을 오래 해도 메모리가 늘지 않게)
const tvWant = () => settings.tvRep !== false && !!session && !session.online && !session.warm && TV.rel != null && TV.end != null && TV.buf.length > 10;
function tvReset() { if (TV.on || TV.st) tvStop(true); TV.buf.length = 0; TV.clk = 0; TV.simB = null; TV.rel = TV.hit = TV.end = null; TV.pins = null; }
// 표시 시각: 공이 굴러가는 동안은 물리 시각(아래 tvClk)으로 — 화면 한 장 늦거나 이르지 않게
const tvClk = () => TV.simB != null && sim && sim.t != null ? TV.simB + sim.t : TV.clk;
function tvMark(k, a, b) { if (replay || TV.on) return; if (k === 'hit') { if (TV.hit == null) { TV.hit = tvClk(); TV.hitE = a; TV.hitX = b; } } else TV[k] = tvClk(); }
// 매 화면: 그리기 직전 보이는 것을 적어요(투구 차례 aim·roll·wait, 내 투구일 때만)
function tvRecord(rdt) {
  if (TV.on || replay || !session || (mode !== 'aim' && mode !== 'roll' && mode !== 'wait')) return;
  if (mode === 'wait' && TV.end != null && TV.clk > TV.end + 0.6) return;   // 끝난 뒤 조금만
  // 시계(2026-12-10 「애니메이션이 투둑 끊기는 느낌」): 공이 구르는 동안(roll·wait)은 물리 시각으로 적어요.
  //   화면 시각(rdt)으로 적으면 화면마다 물리가 0~여러 번 나가 들쭉날쭉하고, 맞는 순간 멈춤(hitstop)·늦춤(slowT)까지 기록돼 슬로 재생에서 툭툭 끊겼어요.
  //   물리가 한 번도 안 나간 화면(멈춤 중)은 적지 않아요
  if ((mode === 'roll' || mode === 'wait') && sim && sim.t != null) {
    if (TV.simB == null) TV.simB = TV.clk - sim.t;
    const c = TV.simB + sim.t; if (c <= TV.clk + 1e-5 && TV.buf.length) return;
    TV.clk = c;
  } else TV.clk += rdt;
  if (!TV.pins) TV.pins = Object.values(pinMeshes);
  const m = ballMeshes[0], s = ballShadows[0], P = TV.pins, pa = new Float32Array(P.length * 8);
  for (let i = 0; i < P.length; i++) { const p = P[i]; pa[i * 8] = p.visible ? 1 : 0; p.position.toArray(pa, i * 8 + 1); p.quaternion.toArray(pa, i * 8 + 4); }
  const ba = new Float32Array(14);
  if (m) { ba[0] = m.visible ? 1 : 0; m.position.toArray(ba, 1); m.quaternion.toArray(ba, 4); }
  if (s) { ba[8] = s.visible ? 1 : 0; s.position.toArray(ba, 9); ba[12] = s.scale.x; ba[13] = s.material.opacity; }
  let bw = null; try { bw = BOWLER.snap(); } catch (e) { }
  TV.buf.push({ t: TV.clk, ba, pa, bw });
  while (TV.buf.length > 2 && TV.buf[0].t < TV.clk - TV_KEEP) TV.buf.shift();
}
/* ---- 리플레이 배경(2026-12-10 대표님 「배경이 너무 휑한데 뒤에 볼링장 배경 · 리플레이 할 때만」) ----
   어프로치(파울 선 뒤 0~90인치) 뒤 라운지: 밝은 카펫 · 어두운 뒷벽과 벽등 빛 · 위쪽 TV 줄 · 천장 조명 띠 · 청록 벤치 소파 · 높은 바 테이블과 스툴.
   처음 리플레이할 때 한 번 만들고, 재생 중에만 보여요(평소 카메라는 레인 쪽만 봐서 보이지 않아요) */
let TV_SET = null;
function tvSetTex(w, h, draw) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
// 같은 재질끼리 한 덩어리로 합쳐요(물체 수백 개 → 재질 수만큼 그리기, 휴대폰 부담 줄이기)
function tvSetMerge(G) {
  const by = new Map(), keep = [];
  G.updateMatrixWorld(true);
  for (const m of G.children) { if (!m.isMesh || m.userData.solo) { keep.push(m); continue; } let a = by.get(m.material); if (!a) by.set(m.material, a = []); a.push(m); }
  const out = new THREE.Group(); out.name = G.name; out.visible = false;
  for (const [mat, list] of by) {
    const parts = list.map(m => { let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrix); return g; });
    const n = parts.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    let o = 0; for (const g of parts) { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.computeBoundingSphere();
    const mm = new THREE.Mesh(geo, mat); mm.frustumCulled = false; out.add(mm);
  }
  for (const m of keep) out.add(m);
  return out;
}
function tvSetBuild() {
  const G = new THREE.Group(); G.name = 'tvSet';
  const Z0 = 92, ZW = 370, XW = PAIR_D * 11, YC = 175;   // 어프로치 끝 · 뒷벽 · 폭 · 천장 높이
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); G.add(m); return m; };
  const cyl = (rt, rb, h, mat, x, y, z, seg = 14) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); G.add(m); return m; };
  const face = (w, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = Math.PI; G.add(m); return m; };   // 앞면이 레인 쪽(-z, 카메라 쪽)
  const glowMat = (rgb, a = 0.95) => new THREE.MeshBasicMaterial({ map: tvSetTex(64, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, h / 2); r.addColorStop(0, `rgba(${rgb},${a})`); r.addColorStop(0.35, `rgba(${rgb},.32)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const neon = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  // 바닥: 밝은 카펫 + 볼링장 카펫 무늬(작은 별·고리·번개 무늬를 흩뿌림)
  const carpet = TM({ map: tvSetTex(512, 512, (g, w, h) => {
    g.fillStyle = '#d6cbb9'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(110,90,70,.09)'; g.lineWidth = 4; for (let i = -h; i < w; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
    const C = ['#2fb3a6', '#7a4fd6', '#e0587a', '#e8a93a'], rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(7);
    for (let n = 0; n < 46; n++) { const x = rnd() * w, y = rnd() * h, c = C[n % 4], t = n % 3; g.globalAlpha = 0.55; g.strokeStyle = g.fillStyle = c; g.lineWidth = 5;
      if (t === 0) { g.beginPath(); g.arc(x, y, 9 + rnd() * 6, 0, Math.PI * 2); g.stroke(); }
      else if (t === 1) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? 5 : 12; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.fill(); }
      else { g.beginPath(); g.moveTo(x - 12, y - 6); g.lineTo(x - 2, y + 4); g.lineTo(x + 2, y - 4); g.lineTo(x + 12, y + 6); g.stroke(); } }
    g.globalAlpha = 1; }) });
  carpet.map.wrapS = carpet.map.wrapT = THREE.RepeatWrapping; carpet.map.repeat.set(7, 3);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(XW, ZW - Z0 + 20), carpet); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -2, (Z0 + ZW) / 2); G.add(fl);
  box(XW, 4, 3, TM({ color: 0x2a2232 }), 0, -0.5, Z0);   // 어프로치 끝 단
  box(XW, 1, 1.2, neon(0x39e6ff), 0, 1.6, Z0 - 1.4);    // 단 끝 물빛 줄
  // 뒷벽: 위 어두운 벽 · 아래 징두리 판 · 사이 네온 줄 · 기둥(레인 쌍 사이) · 벽등 · 액자 · TV · 가운데 네온 간판
  const wall = TM({ color: 0x40364f }), wain = TM({ color: 0x2a2433 }), pil = TM({ color: 0x332b3e });
  box(XW, YC + 20, 6, wall, 0, YC / 2, ZW);
  box(XW, 34, 3, wain, 0, 17, ZW - 4);
  box(XW, 1.4, 1.4, neon(0xff4fa8), 0, 35, ZW - 5.6);
  for (let k = -5; k <= 5; k++) { const x = (k + 0.5) * PAIR_D; box(14, YC, 10, pil, x, YC / 2, ZW - 6); box(1.2, YC - 20, 1.2, neon(k % 2 ? 0x39e6ff : 0xb36bff), x, YC / 2 + 8, ZW - 11.4); }
  const warm = glowMat('255,224,186'), scMat = new THREE.MeshBasicMaterial({ color: 0x1a161e });
  for (let k = -5; k < 5; k++) for (const f of [-0.28, 0.28]) { const x = (k + 0.5 + 0.5 + f) * PAIR_D; box(8, 5, 3, scMat, x, 62, ZW - 4.5); face(46, 112, warm, x, 62, ZW - 6.4); }
  // 액자(볼링 그림: 핀·공 실루엣)
  const art = [0, 1, 2].map(v => new THREE.MeshBasicMaterial({ map: tvSetTex(128, 160, (g, w, h) => {
    g.fillStyle = ['#2b5d8a', '#7a3a6a', '#2f6f5e'][v]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, h * 0.62, w, h);
    g.fillStyle = '#f4efe6'; const pin = (x, y, s) => { g.beginPath(); g.ellipse(x, y, 7 * s, 9 * s, 0, 0, Math.PI * 2); g.ellipse(x, y + 22 * s, 11 * s, 18 * s, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d23b4b'; g.fillRect(x - 7 * s, y + 6 * s, 14 * s, 3 * s); g.fillStyle = '#f4efe6'; };
    if (v === 1) { g.fillStyle = '#16121c'; g.beginPath(); g.arc(w / 2, h * 0.5, 34, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f4efe6'; for (const [x, y] of [[54, 46], [72, 44], [64, 62]]) { g.beginPath(); g.arc(x, y + 20, 5, 0, Math.PI * 2); g.fill(); } }
    else { pin(w / 2 - 26, 50, 1); pin(w / 2, 44, 1.15); pin(w / 2 + 26, 50, 1); }
    g.strokeStyle = '#d9b46a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }) }));
  for (let k = -5, n = 0; k < 5; k++, n++) { const x = (k + 1) * PAIR_D; face(24, 30, art[n % 3], x, 66, ZW - 6.3).userData.solo = false; }
  // TV 줄(벽 위, 보라·파랑 화면)
  const tvTex = [0, 1, 2, 3].map(v => tvSetTex(192, 108, (g, w, h) => {
    const lg = g.createLinearGradient(0, 0, w, h); lg.addColorStop(0, ['#6a3df0', '#2f7bff', '#b04cff', '#ff4f8a'][v]); lg.addColorStop(1, ['#2a1a6e', '#123a8a', '#3a1670', '#5a1438'][v]); g.fillStyle = lg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * 0.2 * i, h); g.lineTo(w * 0.2 * i + 60, 0); g.lineTo(w * 0.2 * i + 80, 0); g.lineTo(w * 0.2 * i + 20, h); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '900 22px sans-serif'; g.textAlign = 'center'; g.fillText(['PIN CRASH', 'STRIKE!', 'BOWLING', 'SPARE'][v], w / 2, h / 2 + 8);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 16, w, 16); g.fillStyle = '#ffd84a'; g.font = '800 11px sans-serif'; g.fillText('★ LEAGUE NIGHT ★ COSMIC BOWLING ★', w / 2, h - 4); }));
  const bez = new THREE.MeshBasicMaterial({ color: 0x0c0b10 }), tvM = tvTex.map(t => new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  for (let i = 0, x = -PAIR_D * 5; x <= PAIR_D * 5; x += 62, i++) { box(48, 29, 3, bez, x, 116, ZW - 5); face(44, 25, tvM[i % 4], x, 116, ZW - 9); }
  // 가운데 네온 간판
  const sign = new THREE.MeshBasicMaterial({ map: tvSetTex(512, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '900 64px sans-serif'; g.textAlign = 'center'; g.shadowColor = '#ff4fa8'; g.shadowBlur = 18; g.fillStyle = '#ffe2f1'; g.fillText('PIN CRASH LANES', w / 2, 70); }), transparent: true, depthWrite: false, toneMapped: false });
  face(150, 28, sign, PAIR_D * 0.5, 150, ZW - 7);
  // 천장 · 조명 띠 · 매입등 · 레인 위 점수 모니터(어프로치 끝 위에 매달림)
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(XW, ZW - Z0 + 60), new THREE.MeshBasicMaterial({ color: 0x0d0b12 })); ce.rotation.x = Math.PI / 2; ce.position.set(0, YC, (Z0 + ZW) / 2 - 20); G.add(ce);
  const strip = neon(0xfff1dc), dl = neon(0xffe9c8);
  for (let z = Z0 + 40; z < ZW; z += 90) box(XW * 0.9, 2, 4, strip, 0, YC - 2, z);
  for (let x = -PAIR_D * 5; x <= PAIR_D * 5; x += 46) for (let z = Z0 + 85; z < ZW - 20; z += 90) cyl(3, 3, 0.6, dl, x, YC - 0.6, z, 10);
  const mon = tvSetTex(256, 128, (g, w, h) => { g.fillStyle = '#10162a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3d9a'; g.fillRect(0, 0, w, 20); g.fillStyle = '#fff'; g.font = '800 14px sans-serif'; g.fillText('PIN CRASH', 8, 15);
    for (let r = 0; r < 3; r++) { g.fillStyle = r % 2 ? '#1c2544' : '#162038'; g.fillRect(4, 26 + r * 32, w - 8, 30); g.fillStyle = '#ffd84a'; g.font = '800 12px sans-serif'; g.fillText(['MIN', 'HAN', 'SEO'][r], 10, 46 + r * 32);
      for (let c = 0; c < 6; c++) { g.strokeStyle = 'rgba(255,255,255,.25)'; g.strokeRect(46 + c * 34, 28 + r * 32, 34, 26); g.fillStyle = '#e8ecff'; g.font = '700 11px sans-serif'; g.fillText(['X', '9/', '8-', 'X', '7/', ''][(c + r) % 6], 52 + c * 34, 46 + r * 32); } } });
  const monM = new THREE.MeshBasicMaterial({ map: mon, toneMapped: false }), monB = new THREE.MeshBasicMaterial({ color: 0x15131a });
  for (let k = -3; k <= 3; k++) { const x = (k + 0.5) * PAIR_D; box(40, 22, 3, monB, x, 138, Z0 + 26); face(37, 19, monM, x, 138, Z0 + 24); box(1.5, YC - 149, 1.5, monB, x, (YC + 149) / 2, Z0 + 26); }
  // 라운지: 레인마다 청록 벤치 소파(등받이 어두움 · 이음선) + 높은 바 테이블(컵·메뉴판) + 스툴 4개
  const seat = TM({ color: 0x2f8079 }), seam = TM({ color: 0x24655f }), back = TM({ color: 0x2b2a35 }), wood = TM({ color: 0x4f4038 }), metal = TM({ color: 0x24222a });
  const cupM = [TM({ color: 0xf2e6c8 }), TM({ color: 0xe0587a }), TM({ color: 0x39b6e6 })], menu = TM({ color: 0xffd84a });
  const legG = new THREE.CylinderGeometry(0.7, 0.7, 28, 6), ringG = new THREE.TorusGeometry(5.5, 0.5, 6, 16), stoolG = new THREE.CylinderGeometry(6, 6, 2.5, 16);
  for (let k = -3; k <= 3; k++) {
    const cx = k * PAIR_D;   // 레인 가운데(리턴기 방향에 따라 옆 레인이 좌우로 바뀌어도 -3~3이면 다 덮어요)
    box(58, 12, 22, seat, cx, 13, Z0 + 62); box(58, 26, 8, back, cx, 26, Z0 + 76); box(58, 7, 22, back, cx, 3.5, Z0 + 62);
    for (const f of [-1, 0, 1]) box(0.8, 12.2, 22.2, seam, cx + f * 19, 13, Z0 + 62);
    box(18, 12, 34, seat, cx - 34, 13, Z0 + 52); box(8, 26, 40, back, cx - 46, 26, Z0 + 52); box(5, 18, 22, back, cx + 31.5, 16, Z0 + 62);
    const tz = Z0 + 150; box(64, 2.5, 20, wood, cx + 4, 40, tz); box(58, 38, 4, wood, cx + 4, 20, tz);
    cyl(1.6, 1.2, 5, cupM[(k + 3) % 3], cx - 10, 43.7, tz - 3, 10); cyl(1.6, 1.2, 5, cupM[(k + 4) % 3], cx + 14, 43.7, tz + 2, 10); box(6, 7, 1, menu, cx + 2, 44.5, tz);
    for (let i = 0; i < 4; i++) {
      const sx = cx - 20 + i * 15, sz = tz + 18;
      const st = new THREE.Mesh(stoolG, metal); st.position.set(sx, 29, sz); G.add(st);
      box(11, 12, 1.4, metal, sx, 37, sz + 5.5);
      for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const l = new THREE.Mesh(legG, metal); l.position.set(sx + dx, 14, sz + dz); G.add(l); }
      const r = new THREE.Mesh(ringG, metal); r.rotation.x = Math.PI / 2; r.position.set(sx, 9, sz); G.add(r);
    }
  }
  // 하우스볼 선반(벽 앞, 두 칸 · 알록달록 공)
  const rack = TM({ color: 0x3a3442 }), ballG = new THREE.SphereGeometry(4.3, 16, 12), BC = [0xe0587a, 0x39b6e6, 0xffd84a, 0x7a4fd6, 0x2fb3a6, 0xff8a3d, 0x4a6cff, 0xb8e04a];
  const ballMs = BC.map(c => TM({ color: c }));
  for (const rx of [-PAIR_D * 2.2, PAIR_D * 0.9, PAIR_D * 3.2]) {
    box(96, 2, 12, rack, rx, 14, ZW - 24); box(96, 2, 12, rack, rx, 30, ZW - 24);
    for (const sx of [-47, 47]) box(2, 34, 12, rack, rx + sx, 17, ZW - 24);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(ballG, ballMs[(i * 3 + row * 5 + Math.round(rx)) % BC.length & 7]); b.position.set(rx - 41 + i * 9.1, 19.3 + row * 16, ZW - 24); G.add(b); }
  }
  const M = tvSetMerge(G); scene.add(M); return M;
}
function tvSetShow(on) { if (on && !TV_SET) { try { TV_SET = tvSetBuild(); } catch (e) { console.warn('tvSet', e); return; } } if (TV_SET) TV_SET.visible = !!on; }
/* ---- 재생 ---- */
const _tq = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tv = new THREE.Vector3(), _tl = new THREE.Vector3();
function tvAt(t) {   // 기록 시간 t에서 앞뒤 두 장과 비율 (+ 그 바깥 한 장씩: 곡선 보간용)
  const B = TV.buf, st = TV.st; let i = st.i;
  if (i > 0 && B[i].t > t) i = 0;
  while (i < B.length - 2 && B[i + 1].t <= t) i++;
  st.i = i; const a = B[i], b = B[Math.min(i + 1, B.length - 1)];
  return [a, b, b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0, B[Math.max(0, i - 1)], B[Math.min(i + 2, B.length - 1)]];
}
// 곡선(캣멀롬) 보간: 기록과 기록 사이를 직선으로 이으면 슬로에서 꺾이는 점이 보여 툭툭 끊겨 보였어요(2026-12-10)
//   p0·p3 = 바깥 한 장씩. 시간 간격이 달라도 이웃 기울기를 간격 비율로 맞춰요
function tvCR(p0, p1, p2, p3, k, r0, r1) {
  const m1 = (p2 - p0) * r0, m2 = (p3 - p1) * r1, k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * p1 + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2 + (k3 - k2) * m2;
}
// 간격 비율(구간 길이 / 이웃까지 길이) — 같은 간격이면 0.5
const tvR = (A0, A, Bb, B1) => { const h = Math.max(1e-6, Bb.t - A.t); return [h / Math.max(1e-6, Bb.t - A0.t), h / Math.max(1e-6, B1.t - A.t)]; };
function tvVec(out, f, i, A0, A, Bb, B1, k, r) { return out.set(tvCR(A0[f][i], A[f][i], Bb[f][i], B1[f][i], k, r[0], r[1]), tvCR(A0[f][i + 1], A[f][i + 1], Bb[f][i + 1], B1[f][i + 1], k, r[0], r[1]), tvCR(A0[f][i + 2], A[f][i + 2], Bb[f][i + 2], B1[f][i + 2], k, r[0], r[1])); }
function tvQuat(q, f, i, A0, A, Bb, B1, k, r) {   // 부호를 A 쪽에 맞춘 뒤 성분별 곡선 → 정규화
  const a = A[f], v = [A0[f], a, Bb[f], B1[f]].map(x => { const s = x[i] * a[i] + x[i + 1] * a[i + 1] + x[i + 2] * a[i + 2] + x[i + 3] * a[i + 3] < 0 ? -1 : 1; return [x[i] * s, x[i + 1] * s, x[i + 2] * s, x[i + 3] * s]; });
  q.set(...[0, 1, 2, 3].map(j => tvCR(v[0][j], v[1][j], v[2][j], v[3][j], k, r[0], r[1]))).normalize();
}
function tvLerpQ(q, a, b, i, k) { _tq.fromArray(a, i); _tq2.fromArray(b, i); q.copy(_tq).slerp(_tq2, k); }
function tvBallAt(t, out) { const [a, b, k, a0, b1] = tvAt(t); return tvVec(out, 'ba', 1, a0, a, b, b1, k, tvR(a0, a, b, b1)); }
// 보이는 것 덮어쓰기(syncBall·BOWLER.update 뒤, 그리기 전)
function tvPose() {
  const st = TV.st, [a, b, k, a0, b1] = tvAt(st.t), r = tvR(a0, a, b, b1), m = ballMeshes[0], s = ballShadows[0];
  if (m) { m.visible = a.ba[0] > 0; tvVec(m.position, 'ba', 1, a0, a, b, b1, k, r); tvQuat(m.quaternion, 'ba', 4, a0, a, b, b1, k, r); m.scale.setScalar(BALL_R); m.material = ballMat; }
  if (s) { s.visible = a.ba[8] > 0; s.position.fromArray(a.ba, 9).lerp(_tl.fromArray(b.ba, 9), k); const sc = a.ba[12] + (b.ba[12] - a.ba[12]) * k; s.scale.set(sc, sc, 1); s.material.opacity = a.ba[13]; }
  for (let i = 1; i < ballMeshes.length; i++) { ballMeshes[i].visible = false; ballShadows[i].visible = false; }
  const P = TV.pins || [];
  for (let i = 0; i < P.length; i++) { const p = P[i], o = i * 8; if (!a.pa || o >= a.pa.length) continue; p.visible = a.pa[o] > 0; tvVec(p.position, 'pa', o + 1, a0, a, b, b1, k, r); tvQuat(p.quaternion, 'pa', o + 4, a0, a, b, b1, k, r); }
  for (const id in pinMeshes) if (!P.includes(pinMeshes[id])) pinMeshes[id].visible = false;
  const cn = st.plan[st.ci][0];
  // 선수는 첫 컷(뒤에서)과 마지막 컷(핀 뒤)에서 보여요. 마지막 컷은 멀리 파울 선에서 피니시 자세를 잡고 있는 모습(st.fin)으로 멈춰 둬요(2026-12-10 대표님)
  try { if (cn === 'back' && st.fin) BOWLER.put(st.fin, st.fin, 0); else BOWLER.put(a.bw, b.bw, k, a0.bw, b1.bw, r); BOWLER.root.visible = cn === 'behind' || (cn === 'back' && !!st.fin); } catch (e) { }
  ballView.active = false;
}
// 컷 목록: [카메라, 기록 시작, 끝, 재생 속도]
//   (2026-12-10 대표님 참고 영상 「구성을 이렇게」 — 닌텐도 스위치 스포츠 볼링 리플레이)
//   behind(볼러 뒤 위에서 굴러가는 공을 따라 앞으로 나아감) → front(핀 앞 낮은 곳에서 다가오는 공을 크게)
//   → back(핀 뒤 위에서 데크 전체·양쪽 거터를 넓게 보며 공이 핀을 침, 슬로 · 마지막 컷)
//   공이 핀 데크에 닿는 때(t1) = 처음 맞은 때, 안 맞았으면(거터) 공이 헤드핀 줄을 지나는 때
function tvArrive() {
  if (TV.hit != null) return TV.hit;
  const B = TV.buf, zH = -(LANE_LEN - 6);
  for (const f of B) if (f.t > TV.rel && f.ba[0] > 0 && f.ba[3] <= zH) return f.t;
  return null;
}
function tvPlan() {
  const B = TV.buf, t0 = B[0].t, tE = Math.min(B[B.length - 1].t, TV.end + 0.4), rel = TV.rel, t1 = tvArrive(), R = [];
  const s0 = Math.max(t0, rel - 0.25);
  if (t1 == null || t1 - rel < 0.8) {   // 공이 데크까지 못 갔어요: 뒤에서 따라가기만
    R.push(['behind', s0, Math.min(tE, rel + 3), 1]);
    return Object.assign(R.filter(c => c[2] > c[1]), { t1: null });
  }
  const f0 = Math.max(rel + 0.6, t1 - 1.25), b0 = t1 - 0.38, b1 = t1 + 2.6;   // 핀 컷이 마지막(넓은 컷은 합침). 끝 0.8초는 기록 끝 장면 그대로 선수를 잡아요
  R.push(['behind', s0, f0, 1]);
  R.push(['front', f0, b0, 0.85]);
  R.push(['back', b0, b1, 1]);
  return Object.assign(R.filter(c => c[2] > c[1]), { t1 });
}
// 컷마다 카메라(레인 좌표 인치: x 가로, 높이 y, z = -레인 거리)
//   세로 화면이라 가로 화각이 좁아요(fov 30이면 ±7.6°): 공을 볼 땐 공 쪽을 바로 봐야 화면 밖으로 안 나가요
function tvCam(rdt) {
  const st = TV.st, c = st.plan[st.ci], H = settings.hand, u = clamp((st.t - c[1]) / Math.max(0.01, c[2] - c[1]), 0, 1), e = u * u * (3 - 2 * u);
  const ball = tvBallAt(st.t, _tv), hz = -(LANE_LEN + 2);   // 헤드핀 근처
  let pos, look, fov;
  if (c[0] === 'behind') {   // 볼러 오른쪽 어깨 뒤 위 → 굴러가는 공을 따라 레인 위로 나아가며 낮아져요
    if (!st.b0) { const [a, b, k] = tvAt(c[1]); st.b0 = a.bw ? [a.bw[0], a.bw[2]] : [ball.x, 30]; }
    const bx = st.b0[0], bz = st.b0[1];
    const z = bz + 80 - (bz + 80 - (ball.z + 170)) * e;   // 볼러 뒤 → 공 뒤 170인치
    const sd = -(BOWLER.retSide || -1);   // 리턴기 반대쪽으로 살짝(리턴기 후드가 화면을 가리지 않게)
    pos = _tl.set(bx + sd * (7 - 4 * e), 52 - 18 * e, Math.min(bz + 80, z));
    const w = clamp((st.t - (TV.rel || 0) + 0.1) / 0.6, 0, 1);   // 놓기 전엔 볼러 너머 레인, 놓은 뒤엔 공 쪽
    const lp = new THREE.Vector3(bx * (1 - w) + ball.x * w, 14 * (1 - w) + 4 * w, (bz - 150) * (1 - w) + (ball.z - 40) * w);
    if (!st.lk || st.cut) st.lk = lp.clone(); else st.lk.lerp(lp, 1 - Math.exp(-8 * rdt));
    look = st.lk; fov = 42;
  } else if (c[0] === 'front') {   // 핀 앞 낮은 곳: 다가오는 공을 정면으로, 공이 점점 커져요(카메라는 핀 앞에서 멈춤)
    const z = Math.max(ball.z - (110 - 70 * e), hz + 34);
    pos = _tl.set(ball.x * 0.7 - H * 6, 6 + 2 * (1 - e), z);
    look = new THREE.Vector3(ball.x, 4.5, ball.z + 4); fov = 32;
  } else {   // 핀 뒤 위에서 핀 데크 전체와 양쪽 거터까지 넓게 — 공이 핀을 치는 장면(마지막 컷, 2026-12-10 대표님 「공이 핀을 칠 때 뷰를 마지막 뷰처럼, 마지막 뷰는 없어도 됨」)
    //   세로 화면은 가로 화각이 좁아(fov 58이면 ±16°) 거터 바깥(±31인치)까지 담으려면 맨 뒷줄 핀에서 100인치 넘게 물러나야 해요
    //   2026-12-10 대표님 「데크 뒤(피트)가 안 보이게 살짝 줌인 · 마지막 뷰에서 내 캐릭터가 피니시 자세를 잡고 있는 게 보이게」
    //   ① 맞는 동안: fov 58 → 44, 화면 아래 끝(검은 띠 위)이 데크 뒤 끝에 오게 시선을 조금 위로 — 피트가 안 보여요
    //   ② 슬로가 끝나면(t1+1.1~1.9) 그 자리에서 고개를 들어 멀리 파울 선의 선수(피니시 자세로 멈춤)를 당겨 잡아요(fov 13)
    pos = _tl.set(0, 64, hz - 140);
    const t1 = st.t1 != null ? st.t1 : c[1] + 0.38, w = clamp((st.t - (t1 + 1.1)) / 0.8, 0, 1), we = w * w * (3 - 2 * w);
    //   아래 검은 띠(9%) 바로 위가 데크 뒤 끝(lane.deckEnd)이 되게 내려다보는 각도를 계산해요(fov 46: 가로 ±12°라 7·10번 핀까지 들어와요)
    const F = 46, dE = Math.max(20, (LANE_LEN + 142) - lane.deckEnd), pA = -Math.atan2(64, dE) * 180 / Math.PI + F / 2 - 0.09 * F + 0.6, tp = Math.tan(-pA * Math.PI / 180);
    const bw = st.fin || [0, 0, 30], la = new THREE.Vector3(0, 64 - 200 * tp, hz - 140 + 200), lb = new THREE.Vector3(bw[0], 40, bw[2]);
    look = la.lerp(lb, we); fov = F + (13 - F) * we;
  }
  st.cut = false;
  $('#tvRep').classList.toggle('tv-pins', c[0] === 'back' && !(st.t > (st.t1 != null ? st.t1 : c[1]) + 1.3));   // 핀 치는 동안 아래 자막을 숨겨요(핀이 화면 아래쪽)
  camera.position.copy(pos); camera.lookAt(look); camera.fov = fov; camera.updateProjectionMatrix();
}
function tvTick(rdt) {
  const st = TV.st; if (!st || !TV.on) return;
  if (session !== st.S || TV.buf.length < 2) { tvStop(true); return; }
  let c = st.plan[st.ci];
  st.t += rdt * tvSpeed(c, st.t);
  if (!st.boom && TV.hit != null && st.t >= TV.hit) { st.boom = true; audio.impact(clamp(TV.hitE, 0.3, 1), TV.hitX, 1); for (let i = 0; i < 3; i++) setTimeout(() => audio.clack(0.6 + 0.3 * Math.random(), TV.hitX, 'normal'), 60 + i * 90); haptic(20); }
  if (st.t >= c[2]) {
    if (st.ci + 1 >= st.plan.length) { st.t = c[2]; tvEnd(); }
    else { st.ci++; c = st.plan[st.ci]; st.t = c[1]; st.cut = true; tvFlash(); }
  }
  $('#tvSlow').classList.toggle('on', tvSpeed(c, st.t) < 0.6);
  tvPose(); tvCam(rdt);
}
// 컷 재생 속도. 핀 뒤 컷은 공이 들어와 맞는 순간부터 핀이 튀는 동안 슬로 모션(×0.33)
const TV_HIT = { slow: 0.33, pre: 0.3, post: 0.75, ease: 0.25, after: 0.7 };
function tvSpeed(c, t) {
  const t1 = TV.st && TV.st.t1; if (c[0] !== 'back' || t1 == null || TV.hit == null) return c[3];   // 거터(안 맞음)는 슬로 없이
  const R = TV_HIT, d = t < t1 ? (t1 - R.pre) - t : t - (t1 + R.post), k = d <= 0 ? 1 : d >= R.ease ? 0 : 1 - d / R.ease, base = t < t1 ? 1 : R.after;
  return base + (R.slow - base) * k;
}
function tvFlash() { const f = $('#tvCut'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
// 시작: REPLAY 띠가 화면을 덮은 순간(0.28초) 재생으로 바꿔요
function tvPlay(info, done) {
  const plan = tvPlan(); if (!plan.length) { done(); return; }
  const S = session, L = lastThrow, a = L && L.result && L.result.ana, e = a && a.entry;
  $('#tvFrm').textContent = `${Math.min(S.fi + 1, S.n)}F`;
  $('#tvTitle').textContent = info.title || '';
  $('#tvStat').textContent = [L ? `${L.kmh.toFixed(1)} km/h` : '', L ? `${L.rpm} RPM` : '', e ? `진입 ${e.b.toFixed(1)}보드 · ${e.ang.toFixed(1)}°` : a && a.gutter ? '거터' : ''].filter(Boolean).join('  ·  ');
  let fin = null, fd = 1e9; for (const f of TV.buf) { const d = Math.abs(f.t - (TV.rel + 1.35)); if (f.bw && d < fd) { fd = d; fin = f.bw; } }   // 피니시 자세(놓은 뒤 0.9~1.9초 유지) 한 장
  TV.st = { S, plan, ci: 0, t: plan[0][1], i: 0, t1: plan.t1, done, ending: false, cut: true, boom: false, fin: fd < 0.4 ? fin : null };
  tvStinger(() => { if (TV.st && TV.st.S === session) { TV.on = true; tvSetShow(true); REFL.lt.value = 0; document.body.classList.add('tv-on'); $('#tvRep').hidden = false; } else { const d = TV.st && TV.st.done; TV.st = null; if (d) d(); } });
}
function tvEnd() {   // 끝(다 봤거나 건너뛰기): 띠가 덮은 순간 라이브로 돌아가요
  const st = TV.st; if (!st || st.ending) return; st.ending = true;
  audio.tick && audio.tick(0.5);
  tvStinger(() => tvStop(false));
}
function tvStop(silent) {
  const st = TV.st; TV.on = false; TV.st = null; tvSetShow(false); REFL.lt.value = 1; try { BOWLER.root.visible = true; } catch (e) { }
  document.body.classList.remove('tv-on'); $('#tvRep').hidden = true; $('#tvRep').classList.remove('tv-pins'); $('#tvSlow').classList.remove('on');
  if (st && st.done && !silent) {
    st.done();
    // 리플레이가 끝나면 핀세터를 기다리지 않고 캐릭터가 리턴기 앞에서 공을 고르는 순간으로 가요(2026-12-10 대표님)
    //   핀은 startRoll이 새 랙으로 세워요. 토너먼트 상대 차례(afterSweep)·경기 끝은 원래대로
    if (session === st.S && mode === 'sweep' && !st.S.afterSweep) { BOWLER.jumpPick(); sweepT = 0; finishSweep(); }
  }
}
function tvStinger(mid) {
  const g = $('#tvStg'); g.hidden = false; g.classList.remove('go'); void g.offsetWidth; g.classList.add('go');
  setTimeout(mid, reduceMotion ? 0 : 280);
  clearTimeout(tvStinger.t); tvStinger.t = setTimeout(() => { g.hidden = true; g.classList.remove('go'); }, reduceMotion ? 10 : 950);
}
$('#tvRep').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tvEnd(); });
$('#tvSkip').addEventListener('click', e => { e.stopPropagation(); tvEnd(); });