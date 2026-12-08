/* 36 서는 위치: 캐릭터(발·서는 줄)를 옆으로 끌어요. 끄는 동안 화면에 큰 보드 숫자(카메라 확대는 2026-12-09 대표님 「확대는 제거」로 뺌). 항상 정수 보드 */
const PP = { on: false, x0: 0, b0: 0, px: 14, ft: '' };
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
  ppFoot();
  if (Math.round(boardOf(ballX)) !== b0) { audio.tick(0.45); haptic(8); const e = $('#ppNum'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
}
function posEnd() { if (!PP.on) return; PP.on = false; $('#posBig').classList.remove('on'); }
$('#warmSkip').addEventListener('click', e => { e.stopPropagation(); if (mode !== 'aim') return; audio.tick(); warmEnd(true); });
