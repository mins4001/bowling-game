/* 36 서는 위치: 캐릭터(발·서는 줄)를 옆으로 끌어요. 끄는 동안 카메라가 발 쪽으로 다가가고 화면 가운데에 큰 보드 숫자, 손을 떼면 원래 화면으로. 항상 정수 보드 */
const PP = { on: false, k: 0, x0: 0, b0: 0, px: 14, ft: '' };
const _ppF = new THREE.Vector3(), _ppG = new THREE.Vector3();
function bowlerW(name, out) { const r = BOWLER.root, o = r && r.getObjectByName(name); return o ? o.getWorldPosition(out) : r ? r.getWorldPosition(out) : out.set(ballX, 0, -BALL_START_Y + 50); }
// 발(몸 아래)이나 어프로치의 서는 줄(그 줄의 위아래)을 누르면 끌기 시작. 공을 잡는 것·화살표 조준이 먼저예요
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
function ppFoot() {   // 미끄러지는 발이 몇 보드인지
  const f = bowlerW(settings.hand > 0 ? 'L_Foot' : 'R_Foot', _ppF), fb = Math.round(boardOf(f.x));
  const ft = `${settings.hand > 0 ? '왼발' : '오른발'} ${fb >= 1 && fb <= 39 ? fb + '보드' : '레인 밖'}`;
  if (ft !== PP.ft) { PP.ft = ft; $('#ppFoot').textContent = ft; }
}
function posStart(p) {
  if (mode !== 'aim') return;
  setStanceBoard(boardOf(ballX));   // 0.n 보드 없이 가까운 보드로
  const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1;
  const sc = Math.abs(toScreen(ballX + 10, BALL_START_Y, 0).x - toScreen(ballX, BALL_START_Y, 0).x) / 10;   // 지금 화면에서 1인치가 몇 px
  PP.on = true; PP.x0 = p.x; PP.b0 = Math.round(boardOf(ballX)); PP.px = Math.max(14 * u, sc * lane.boardW); PP.ft = '';
  ppFoot(); $('#posBig').classList.add('on'); audio.pick(); haptic(10);
}
function posMove(p) {
  if (!PP.on) return;
  const b0 = Math.round(boardOf(ballX)), n = Math.trunc((p.x - PP.x0) / PP.px);
  setStanceBoard(boardOf(xOfBoard(PP.b0) + n * lane.boardW));   // 화면 오른쪽으로 끌면 볼러도 오른쪽으로
  if (Math.round(boardOf(ballX)) !== b0) { audio.tick(0.45); haptic(8); const e = $('#ppNum'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
}
function posEnd() { if (!PP.on) return; PP.on = false; $('#posBig').classList.remove('on'); }
// 카메라: 끄는 동안 발 뒤 낮은 곳으로 다가가요(PP.k 0→1, 떼면 1→0). updateCamera가 원래 구도와 섞어요
const PPV = { back: 110, h: 62, side: 10, ahead: 3, lh: 0, fov: 0.8 };   // 발 뒤로·높이·옆으로(인치, 공 반대쪽), 발 앞 보는 곳·높이, 시야 배수 — 뒤 높은 곳에서 망원으로 발을 당겨요(다리에 덜 가리고 발 둘레 보드가 보이게)
function posZoom(rdt, pos, look, fov) {
  if (PP.on) ppFoot();
  PP.k += ((PP.on ? 1 : 0) - PP.k) * Math.min(1, rdt * (PP.on ? 5 : 4));
  if (PP.k < 0.002) { PP.k = 0; return fov; }
  const e = PP.k * PP.k * (3 - 2 * PP.k), lf = bowlerW('L_Foot', _ppF), rf = bowlerW('R_Foot', _ppG);
  const fx = (lf.x + rf.x) * 0.25 + ballX * 0.5, fy = -Math.max(lf.z, rf.z);
  pos.lerp(T3(fx - PPV.side * settings.hand, fy - PPV.back, PPV.h), e); look.lerp(T3(fx, fy + PPV.ahead, PPV.lh), e);
  return lerp(fov, rig.vfovBase * PPV.fov, e);
}
$('#warmSkip').addEventListener('click', e => { e.stopPropagation(); if (mode !== 'aim') return; audio.tick(); warmEnd(true); });
