/* 36 서는 위치 팝업 */
const PP = { on: false, cam: null, hl: null, cx: null, drag: null, rep: 0, lab: '', ft: '' };
const _ppV = new THREE.Vector3(), _ppF = new THREE.Vector3(), _ppG = new THREE.Vector3(), _ppK = new THREE.Vector4();
function bowlerW(name, out) { const r = BOWLER.root, o = r && r.getObjectByName(name); return o ? o.getWorldPosition(out) : r ? r.getWorldPosition(out) : out.set(ballX, 0, -BALL_START_Y + 50); }
// 발(몸 아래)이나 어프로치의 서는 줄(그 줄의 위아래)을 누르면 열어요. 공을 잡는 것·화살표 조준이 먼저예요
function onStance(p) {
  const f = bowlerW('L_Foot', _ppF), s = toScreen(f.x, -f.z, 0);
  if (s.behind) return p.y > vh * 0.62;
  const a = toScreen(-lane.half - 12, -f.z, 0), b = toScreen(lane.half + 12, -f.z, 0);
  const line = Math.abs(p.y - s.y) < 64 && p.x > Math.min(a.x, b.x) - 24 && p.x < Math.max(a.x, b.x) + 24;
  const body = Math.abs(p.x - s.x) < 70 && p.y > s.y - vh * 0.28;
  return line || body || p.y > s.y + 20;
}
function ppRange() { const u = boardOf(-lane.half + BALL_R), v = boardOf(lane.half - BALL_R); return [Math.ceil(Math.min(u, v) - 1e-6), Math.floor(Math.max(u, v) + 1e-6)]; }
function setStanceBoard(b) {
  const [lo, hi] = ppRange(), tgt = ballX + aimOff;
  ballX = xOfBoard(clamp(Math.round(b), lo, hi)); aimOff = tgt - ballX; clampAim(); updateAimInfo();
  $('#ppNum').textContent = Math.round(boardOf(ballX));
}
function ppStep(d) {   // d = +1 화면 오른쪽, -1 왼쪽으로 한 보드
  const b0 = Math.round(boardOf(ballX));
  setStanceBoard(boardOf(ballX + d * lane.boardW));
  if (Math.round(boardOf(ballX)) !== b0) { audio.tick(0.45); haptic(8); const n = $('#ppNum'); n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }
  else haptic([6, 30, 6]);
}
function openPosPop() {
  if (mode !== 'aim' || PP.on) return;
  setStanceBoard(boardOf(ballX));   // 0.n 보드 없이 가까운 보드로
  PP.on = true; PP.cx = null; PP.lab = ''; PP.ft = '';
  $('#posPop').hidden = false; audio.pick(); haptic(10);
}
function closePosPop() { PP.on = false; PP.drag = null; clearInterval(PP.rep); clearTimeout(PP.rep); $('#posPop').hidden = true; if (PP.hl) PP.hl.visible = false; }
// 팝업 가운데 칸(#ppView)에 발 뒤 낮은 곳에서 본 3D 화면을 한 번 더 그려요(같은 장면 · 같은 렌더러 · 그 칸만). 서는 보드는 분홍 띠
function ppRender() {
  const el = $('#ppView'), r = el.getBoundingClientRect(), c = cv.getBoundingClientRect();
  const w = r.width, h = r.height; if (w < 10 || h < 10) return;
  if (!PP.cam) {
    PP.cam = new THREE.PerspectiveCamera(26, 1, 1, 800);
    PP.hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xff3d9a, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, fog: false }));
    PP.hl.rotation.x = -Math.PI / 2; PP.hl.renderOrder = 5; PP.hl.visible = false; scene.add(PP.hl);
  }
  const lf = bowlerW('L_Foot', _ppF), rf = bowlerW('R_Foot', _ppG);
  const fz = Math.max(lf.z, rf.z), cxT = (lf.x + rf.x) * 0.25 + ballX * 0.5;
  PP.cx = PP.cx == null ? cxT : PP.cx + (cxT - PP.cx) * 0.2;
  PP.cam.aspect = w / h; PP.cam.updateProjectionMatrix();
  PP.cam.position.set(PP.cx, PPV.h, fz + PPV.back); PP.cam.lookAt(PP.cx, PPV.ly, fz - PPV.ahead);
  PP.hl.scale.set(lane.boardW, 90, 1); PP.hl.position.set(ballX, 0.06, fz - 20); PP.hl.visible = true;
  renderer.getViewport(_ppK); const pr = renderer.getPixelRatio();
  const x = r.left - c.left, y = c.bottom - r.bottom;   // WebGL 칸은 아래에서 위로
  renderer.setScissorTest(true); renderer.setScissor(x, y, w, h); renderer.setViewport(x, y, w, h);
  renderer.render(scene, PP.cam);
  renderer.setScissorTest(false); renderer.setViewport(_ppK.x / pr, _ppK.y / pr, _ppK.z / pr, _ppK.w / pr);
  PP.hl.visible = false;
  // 보드 번호: 뒤꿈치 바로 뒤 바닥에 한 줄
  const cur = Math.round(boardOf(ballX)), zl = fz + PPV.lab; let lab = '';
  for (let bd = 1; bd <= 39; bd++) {
    _ppV.set(xOfBoard(bd), 0, zl).project(PP.cam);
    const px = (_ppV.x + 1) / 2 * w, py = (1 - _ppV.y) / 2 * h; if (px < 8 || px > w - 8 || _ppV.z > 1 || Math.abs(bd - cur) === 1) continue;   // 분홍 번호 바로 옆은 겹쳐서 숨겨요
    lab += `<span class="${bd === cur ? 'on' : bd % 5 ? '' : 'five'}" style="left:${px.toFixed(1)}px;top:${py.toFixed(1)}px">${bd}</span>`;
  }
  if (lab !== PP.lab) { PP.lab = lab; $('#ppLab').innerHTML = lab; }
  const fb = Math.round(boardOf(settings.hand > 0 ? lf.x : rf.x)), ft = `${settings.hand > 0 ? '왼발' : '오른발'} ${fb >= 1 && fb <= 39 ? fb + '보드' : '레인 밖'}`;   // 미끄러지는 발
  if (ft !== PP.ft) { PP.ft = ft; $('#ppFoot').textContent = ft; }
}
const PPV = { h: 15, back: 34, ly: 1, ahead: 4, lab: 9 };   // 발 카메라: 높이·뒤로·보는 높이·앞으로, 번호 줄(뒤꿈치 뒤)
$('#posPop').addEventListener('click', e => { if (e.target.id === 'posPop' || e.target.closest('#ppOk')) { audio.tick(); closePosPop(); } });
for (const [id, d] of [['#ppL', -1], ['#ppR', 1]]) {
  const b = $(id), stop = () => { clearInterval(PP.rep); clearTimeout(PP.rep); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); stop(); ppStep(d); PP.rep = setTimeout(() => { PP.rep = setInterval(() => ppStep(d), 110); }, 380); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, stop));
}
{ const v = $('#ppView'), STEP = () => 24 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1);
  v.addEventListener('pointerdown', e => { v.setPointerCapture(e.pointerId); PP.drag = { id: e.pointerId, x: e.clientX }; });
  v.addEventListener('pointermove', e => { const g = PP.drag; if (!g || g.id !== e.pointerId) return; const st = STEP(); while (Math.abs(e.clientX - g.x) >= st) { const d = Math.sign(e.clientX - g.x); ppStep(d); g.x += d * st; } });
  ['pointerup', 'pointercancel'].forEach(t => v.addEventListener(t, () => { PP.drag = null; })); }
document.addEventListener('keydown', e => { if (!PP.on) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); ppStep(e.key === 'ArrowLeft' ? -1 : 1); } else if (e.key === 'Enter') { e.preventDefault(); closePosPop(); } });
$('#warmSkip').addEventListener('click', e => { e.stopPropagation(); if (mode !== 'aim') return; audio.tick(); warmEnd(true); });
