/* ================= TV 리플레이(2026-12-10 대표님 「한 프레임이 끝날 때 리플레이 · 캐릭터를 다시 움직이는 게 아니라 기록 후 재생 · TV 중계 같은 전환·카메라 · 터치·건너뛰기로 스킵」)
   기록: 투구 차례가 시작되면(startRoll) 매 화면마다 보이는 그대로 적어 둬요 — 볼러 뼈 자세(BOWLER.snap), 공·공 그림자, 핀 10개의 위치·회전.
         물리를 다시 돌리지 않으니 언제나 본 것과 똑같아요. 표시: 놓은 때(rel) · 처음 맞은 때(hit) · 끝난 때(end)
   재생: 프레임이 끝나면(gameRoll frameDone) 그 프레임 마지막 투구를 중계 카메라 4컷으로 — 옆 낮은 컷(릴리스) → 공 따라가기 → 핀 데크 슬로 모션 → 높은 데크 컷.
         컷이 바뀔 땐 짧은 흰 번쩍임, 시작·끝은 REPLAY 띠가 화면을 쓸고 지나가요. 화면을 누르거나 「건너뛰기」로 바로 끝내요.
         재생 중에도 게임 상태는 'wait' 그대로이고, 화면에 그리기 직전에 기록을 덮어씌울 뿐이에요(끝나면 다음 화면부터 원래대로) */
const TV = { buf: [], clk: 0, rel: null, hit: null, hitE: 0, hitX: 0, end: null, pins: null, on: false, st: null };
const TV_KEEP = 16;   // 초: 이보다 오래된 기록은 버려요(조준을 오래 해도 메모리가 늘지 않게)
const tvWant = () => settings.tvRep !== false && !!session && !session.online && !session.warm && TV.rel != null && TV.end != null && TV.buf.length > 10;
function tvReset() { if (TV.on || TV.st) tvStop(true); TV.buf.length = 0; TV.clk = 0; TV.rel = TV.hit = TV.end = null; TV.pins = null; }
function tvMark(k, a, b) { if (replay || TV.on) return; if (k === 'hit') { if (TV.hit == null) { TV.hit = TV.clk; TV.hitE = a; TV.hitX = b; } } else TV[k] = TV.clk; }
// 매 화면: 그리기 직전 보이는 것을 적어요(투구 차례 aim·roll·wait, 내 투구일 때만)
function tvRecord(rdt) {
  if (TV.on || replay || !session || (mode !== 'aim' && mode !== 'roll' && mode !== 'wait')) return;
  if (mode === 'wait' && TV.end != null && TV.clk > TV.end + 0.6) return;   // 끝난 뒤 조금만
  TV.clk += rdt;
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
function tvSetBuild() {
  const G = new THREE.Group(); G.name = 'tvSet'; G.visible = false;
  const Z0 = 92, ZW = 370, XW = PAIR_D * 11, YC = 175;   // 어프로치 끝 · 뒷벽 · 폭 · 천장 높이
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); G.add(m); return m; };
  const carpet = TM({ map: tvSetTex(256, 256, (g, w, h) => { g.fillStyle = '#d9cfbf'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,80,.10)'; g.lineWidth = 3;
    for (let i = -h; i < w; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } }) });
  carpet.map.wrapS = carpet.map.wrapT = THREE.RepeatWrapping; carpet.map.repeat.set(10, 4);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(XW, ZW - Z0 + 20), carpet); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -2, (Z0 + ZW) / 2); G.add(fl);
  box(XW, 4, 3, TM({ color: 0x2a2232 }), 0, -0.5, Z0);   // 어프로치 끝 단
  // 뒷벽 · 벽등(아래위로 퍼지는 빛)
  const wall = TM({ color: 0x40364f });
  box(XW, YC + 20, 6, wall, 0, YC / 2, ZW);
  const glowTex = tvSetTex(64, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, h / 2); r.addColorStop(0, 'rgba(255,236,210,.95)'); r.addColorStop(0.35, 'rgba(255,214,170,.35)'); r.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const scMat = new THREE.MeshBasicMaterial({ color: 0x1a161e });
  for (let x = -PAIR_D * 5; x <= PAIR_D * 5; x += 70) {
    box(8, 5, 3, scMat, x, 62, ZW - 4.5);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(44, 110), glowMat); gl.position.set(x, 62, ZW - 6.4); gl.rotation.y = Math.PI; G.add(gl);   // 앞면이 레인 쪽(-z)을 보게
  }
  // TV 줄(뒷벽 위, 보라·파랑 화면)
  const tvTex = [0, 1, 2].map(v => tvSetTex(192, 108, (g, w, h) => {
    const lg = g.createLinearGradient(0, 0, w, h); lg.addColorStop(0, ['#6a3df0', '#2f7bff', '#b04cff'][v]); lg.addColorStop(1, ['#2a1a6e', '#123a8a', '#3a1670'][v]); g.fillStyle = lg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '900 22px sans-serif'; g.textAlign = 'center'; g.fillText(['PIN CRASH', 'STRIKE!', 'BOWLING'][v], w / 2, h / 2 + 8);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, h - 14, w, 14); }));
  const bez = new THREE.MeshBasicMaterial({ color: 0x0c0b10 });
  for (let i = 0, x = -PAIR_D * 5; x <= PAIR_D * 5; x += 62, i++) {
    box(48, 29, 3, bez, x, 116, ZW - 5);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(44, 25), new THREE.MeshBasicMaterial({ map: tvTex[i % 3], toneMapped: false })); sc.position.set(x, 116, ZW - 9); sc.rotation.y = Math.PI; G.add(sc);   // 카메라는 -z 쪽에서 봐요: 앞면을 돌리고 틀 앞면(ZW-6.5)보다 넉넉히 앞에(0.3인치면 깊이가 겹쳤어요)
  }
  // 천장 · 조명 띠
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(XW, ZW - Z0 + 60), new THREE.MeshBasicMaterial({ color: 0x0d0b12 })); ce.rotation.x = Math.PI / 2; ce.position.set(0, YC, (Z0 + ZW) / 2 - 20); G.add(ce);
  const strip = new THREE.MeshBasicMaterial({ color: 0xfff1dc, toneMapped: false });
  for (let z = Z0 + 40; z < ZW; z += 90) box(XW * 0.9, 2, 4, strip, 0, YC - 2, z);
  // 라운지: 레인 쌍마다 청록 벤치 소파(등받이 어두움) + 높은 바 테이블과 스툴 4개
  const seat = TM({ color: 0x2f8079 }), back = TM({ color: 0x2b2a35 }), wood = TM({ color: 0x4f4038 }), metal = TM({ color: 0x24222a });
  const stoolG = new THREE.CylinderGeometry(6, 6, 2.5, 16), legG = new THREE.CylinderGeometry(0.7, 0.7, 28, 6), ringG = new THREE.TorusGeometry(5.5, 0.5, 6, 16);
  for (let k = -3; k <= 3; k++) {
    const cx = k * PAIR_D;   // 레인 가운데(리턴기 방향에 따라 옆 레인이 좌우로 바뀌어도 -3~3이면 다 덮어요)
    // 벤치(뒤로 길게 + 한쪽 꺾임)
    box(58, 12, 22, seat, cx, 13, Z0 + 62); box(58, 26, 8, back, cx, 26, Z0 + 76); box(58, 7, 22, back, cx, 3.5, Z0 + 62);
    box(18, 12, 34, seat, cx - 34, 13, Z0 + 52); box(8, 26, 40, back, cx - 46, 26, Z0 + 52);
    // 바 테이블 · 스툴
    const tz = Z0 + 150; box(64, 2.5, 20, wood, cx + 4, 40, tz); box(58, 38, 4, wood, cx + 4, 20, tz);
    for (let i = 0; i < 4; i++) {
      const sx = cx - 20 + i * 15, sz = tz + 18;
      const st = new THREE.Mesh(stoolG, metal); st.position.set(sx, 29, sz); G.add(st);
      const bk = box(11, 12, 1.4, metal, sx, 37, sz + 5.5);
      for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const l = new THREE.Mesh(legG, metal); l.position.set(sx + dx, 14, sz + dz); G.add(l); }
      const r = new THREE.Mesh(ringG, metal); r.rotation.x = Math.PI / 2; r.position.set(sx, 9, sz); G.add(r);
    }
  }
  scene.add(G); return G;
}
function tvSetShow(on) { if (on && !TV_SET) { try { TV_SET = tvSetBuild(); } catch (e) { console.warn('tvSet', e); return; } } if (TV_SET) TV_SET.visible = !!on; }
/* ---- 재생 ---- */
const _tq = new THREE.Quaternion(), _tq2 = new THREE.Quaternion(), _tv = new THREE.Vector3(), _tl = new THREE.Vector3();
function tvAt(t) {   // 기록 시간 t에서 앞뒤 두 장과 비율
  const B = TV.buf, st = TV.st; let i = st.i;
  if (i > 0 && B[i].t > t) i = 0;
  while (i < B.length - 2 && B[i + 1].t <= t) i++;
  st.i = i; const a = B[i], b = B[Math.min(i + 1, B.length - 1)];
  return [a, b, b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0];
}
function tvLerpQ(q, a, b, i, k) { _tq.fromArray(a, i); _tq2.fromArray(b, i); q.copy(_tq).slerp(_tq2, k); }
function tvBallAt(t, out) { const [a, b, k] = tvAt(t); return out.fromArray(a.ba, 1).lerp(_tl.fromArray(b.ba, 1), k); }
// 보이는 것 덮어쓰기(syncBall·BOWLER.update 뒤, 그리기 전)
function tvPose() {
  const st = TV.st, [a, b, k] = tvAt(st.t), m = ballMeshes[0], s = ballShadows[0];
  if (m) { m.visible = a.ba[0] > 0; m.position.fromArray(a.ba, 1).lerp(_tl.fromArray(b.ba, 1), k); tvLerpQ(m.quaternion, a.ba, b.ba, 4, k); m.scale.setScalar(BALL_R); m.material = ballMat; }
  if (s) { s.visible = a.ba[8] > 0; s.position.fromArray(a.ba, 9).lerp(_tl.fromArray(b.ba, 9), k); const sc = a.ba[12] + (b.ba[12] - a.ba[12]) * k; s.scale.set(sc, sc, 1); s.material.opacity = a.ba[13]; }
  for (let i = 1; i < ballMeshes.length; i++) { ballMeshes[i].visible = false; ballShadows[i].visible = false; }
  const P = TV.pins || [];
  for (let i = 0; i < P.length; i++) { const p = P[i], o = i * 8; if (!a.pa || o >= a.pa.length) continue; p.visible = a.pa[o] > 0; p.position.fromArray(a.pa, o + 1).lerp(_tl.fromArray(b.pa, o + 1), k); tvLerpQ(p.quaternion, a.pa, b.pa, o + 4, k); }
  for (const id in pinMeshes) if (!P.includes(pinMeshes[id])) pinMeshes[id].visible = false;
  try { BOWLER.put(a.bw, b.bw, k); } catch (e) { }
  ballView.active = false;
}
// 컷 목록: [카메라, 기록 시작, 끝, 재생 속도]
function tvPlan() {
  const B = TV.buf, t0 = B[0].t, tE = Math.min(B[B.length - 1].t, TV.end + 0.4), rel = TV.rel, hit = TV.hit, R = [];
  const a0 = Math.max(t0, rel - 2.0), a1 = Math.min(tE, rel + 0.6);
  R.push(['side', a0, a1, 1]);
  if (hit != null && hit > a1) {
    const c0 = Math.max(a1, hit - 0.32);
    if (c0 - a1 > 0.35) R.push(['chase', a1, c0, 1.15]);
    const c1 = Math.min(tE, hit + 0.8); R.push(['deck', c0, c1, 0.34]);
    const d1 = Math.min(tE, hit + 2.3); if (d1 - c1 > 0.3) R.push(['high', c1, d1, 1]);
  } else if (tE > a1 + 0.3) R.push(['chase', a1, Math.min(tE, a1 + 4.6), 1.15]);
  return R.filter(c => c[2] > c[1]);
}
// 컷마다 카메라(레인 좌표 인치: x 가로, 높이 y, z = -레인 거리)
function tvCam(rdt) {
  const st = TV.st, c = st.plan[st.ci], H = settings.hand, u = clamp((st.t - c[1]) / Math.max(0.01, c[2] - c[1]), 0, 1);
  const ball = tvBallAt(st.t, _tv), hz = -(LANE_LEN + 2);   // 헤드핀 근처
  let pos, look, fov;
  if (c[0] === 'side') {   // 파울 선 앞, 리턴기 반대쪽 낮은 곳에서 다가오는 볼러를 봐요(천천히 옆으로 흐름)
    const [a] = tvAt(st.t), bx = a.bw ? a.bw[0] : ball.x, bz = a.bw ? a.bw[2] : 40;
    const sd = -(BOWLER.retSide || -1);   // 리턴기 반대쪽(리턴기가 화면 앞을 가리지 않게)
    const rk = tvRelK(st.t), rp = TV.rel != null ? tvBallAt(TV.rel, new THREE.Vector3()) : ball;   // 놓는 순간: 공을 놓는 자리(굴러가는 공이 아니라)를 보고 살짝 당겨요
    // 걷는 동안은 멀리서 넓게(전신·스텝이 다 보이게, 2026-12-10 대표님 「처음 전신 나오면서 스텝 밟을 때 줌아웃」), 놓는 순간에만 당겨요
    const far = 1 - rk;
    pos = _tl.set(st.bx + sd * (64 + 30 * far - 12 * u), 26 + 8 * far - 4 * rk, -70 - 16 * far - 12 * u);
    const w = 0.45 + 0.2 * rk, bxz = st.t < (TV.rel || 0) ? ball : rp;
    look = new THREE.Vector3(bx * (1 - w) + bxz.x * w, 24 - 4 * far - 7 * rk, bz * (1 - w) + bxz.z * w);
    fov = 26 + 12 * far;
  } else if (c[0] === 'chase') {   // 공 뒤 위에서 따라가요
    const want = new THREE.Vector3(ball.x * 0.85 - H * 8, 20 + 6 * u, ball.z + 78);
    if (!st.cp || st.cut) st.cp = want.clone(); else st.cp.lerp(want, 1 - Math.exp(-6 * rdt));
    pos = st.cp; look = new THREE.Vector3(ball.x * 0.6, 4, Math.max(hz - 30, ball.z - 150)); fov = 36;
  } else if (c[0] === 'deck') {   // 핀 데크 옆 낮은 곳, 슬로 모션 · 살짝 밀고 들어가요
    pos = _tl.set(-H * (27 - 3 * u), 13 + 2 * u, hz + 80 - 14 * u); look = new THREE.Vector3(H * 2, 7, hz - 16); fov = 46 - 4 * u;   // 옆벽(킥백) 안쪽 거터 위
  } else {   // 높은 데크 컷: 위에서 핀 더미를 내려다봐요
    pos = _tl.set(H * 12, 74 - 8 * u, hz + 96 - 24 * u); look = new THREE.Vector3(0, 0, hz - 20); fov = 40;
  }
  st.cut = false;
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
// 컷 재생 속도. 릴리스 컷은 걸음을 천천히(×0.7), 공을 놓는 순간 앞뒤는 슬로 모션(×0.3)으로 부드럽게 늦춰요
//   (2026-12-10 대표님 「스텝을 좀 더 천천히, 던질 때 릴리즈 하는 걸 잘 보이게」)
const TV_REL = { walk: 0.7, slow: 0.3, pre: 0.55, post: 0.35, ease: 0.25 };
function tvRelK(t) {   // 0(걸음) ~ 1(놓는 순간 슬로)
  const r = TV.rel, R = TV_REL; if (r == null) return 0;
  const d = t < r ? (r - R.pre) - t : t - (r + R.post);   // 슬로 구간 밖으로 나간 만큼(안이면 음수)
  return d <= 0 ? 1 : d >= R.ease ? 0 : 1 - d / R.ease;
}
function tvSpeed(c, t) { if (c[0] !== 'side') return c[3]; const k = tvRelK(t); return TV_REL.walk + (TV_REL.slow - TV_REL.walk) * k; }
function tvFlash() { const f = $('#tvCut'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
// 시작: REPLAY 띠가 화면을 덮은 순간(0.28초) 재생으로 바꿔요
function tvPlay(info, done) {
  const plan = tvPlan(); if (!plan.length) { done(); return; }
  const S = session, L = lastThrow, a = L && L.result && L.result.ana, e = a && a.entry;
  $('#tvFrm').textContent = `${Math.min(S.fi + 1, S.n)}F`;
  $('#tvTitle').textContent = info.title || '';
  $('#tvStat').textContent = [L ? `${L.kmh.toFixed(1)} km/h` : '', L ? `${L.rpm} RPM` : '', e ? `진입 ${e.b.toFixed(1)}보드 · ${e.ang.toFixed(1)}°` : a && a.gutter ? '거터' : ''].filter(Boolean).join('  ·  ');
  TV.st = { S, plan, ci: 0, t: plan[0][1], i: 0, bx: L ? L.params.x / IN : 0, done, ending: false, cut: true, boom: false };
  tvStinger(() => { if (TV.st && TV.st.S === session) { TV.on = true; tvSetShow(true); document.body.classList.add('tv-on'); $('#tvRep').hidden = false; } else { const d = TV.st && TV.st.done; TV.st = null; if (d) d(); } });
}
function tvEnd() {   // 끝(다 봤거나 건너뛰기): 띠가 덮은 순간 라이브로 돌아가요
  const st = TV.st; if (!st || st.ending) return; st.ending = true;
  audio.tick && audio.tick(0.5);
  tvStinger(() => tvStop(false));
}
function tvStop(silent) {
  const st = TV.st; TV.on = false; TV.st = null; tvSetShow(false);
  document.body.classList.remove('tv-on'); $('#tvRep').hidden = true; $('#tvSlow').classList.remove('on');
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
  clearTimeout(tvStinger.t); tvStinger.t = setTimeout(() => { g.hidden = true; g.classList.remove('go'); }, reduceMotion ? 10 : 700);
}
$('#tvRep').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tvEnd(); });
$('#tvSkip').addEventListener('click', e => { e.stopPropagation(); tvEnd(); });