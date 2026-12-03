import sys, re
src, dst, bowler = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(src, encoding='utf-8').read()
B = open(bowler, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit(f'expected {count} match, got {n}: {old[:90]!r}')
    s = s.replace(old, new)

# 0) 빌드 표시
rep('<!--PC_BUILD:261009.2101-->', '<!--PC_BUILD:261203.1200-->')
rep("const UPD = { cur: '261009.2101',", "const UPD = { cur: '261203.1200',")

# 1) CSS: 스타일 칩·스타일 고르기 시트
CSS = '''
/* 투구 스타일 */
.stylechip{cursor:pointer;font:inherit;font-size:calc(11px*var(--u));font-weight:700;border-color:#7b2fc9;background:rgba(43,20,70,.78)}
.stylechip::before{content:'';width:calc(8px*var(--u));height:calc(8px*var(--u));border-radius:50%;background:#ff9a1f;box-shadow:0 0 0 calc(1.5px*var(--u)) #7b2fc9}
#stylePick{position:absolute;inset:0;z-index:35;display:grid;place-items:end center;background:linear-gradient(to bottom,transparent 30%,rgba(10,6,18,.6));animation:dlgFade .15s}
#stylePick[hidden]{display:none}
.stbox{box-sizing:border-box;width:100%;max-width:calc(440px*var(--u));background:rgba(22,15,36,.94);border-top:calc(3px*var(--u)) solid #7b2fc9;border-radius:calc(22px*var(--u)) calc(22px*var(--u)) 0 0;padding:calc(14px*var(--u)) calc(14px*var(--u)) calc(16px*var(--u) + env(safe-area-inset-bottom))}
.sthead{display:flex;align-items:center;gap:calc(8px*var(--u));margin-bottom:calc(6px*var(--u))}
.sthead b{font-family:var(--font-display);font-weight:400;font-size:calc(20px*var(--u));color:var(--ink)}
.sthead span{flex:1;font-size:calc(11.5px*var(--u));color:var(--muted);font-weight:700}
.stlist{display:grid;gap:calc(5px*var(--u));max-height:52vh;overflow-y:auto}
.stcard{all:unset;box-sizing:border-box;display:grid;grid-template-columns:1fr auto;gap:calc(1px*var(--u)) calc(10px*var(--u));padding:calc(6px*var(--u)) calc(11px*var(--u));border:1px solid var(--line);border-radius:calc(12px*var(--u));background:var(--panel);cursor:pointer}
.stcard[aria-pressed="true"]{border-color:#ff9a1f;background:#2b1446;box-shadow:inset 0 0 0 1px #ff9a1f}
.stcard:focus-visible{outline:2px solid var(--rare);outline-offset:2px}
.stcard b{font-size:calc(14px*var(--u));font-weight:800;color:var(--ink)}
.stcard p{grid-column:1/2;margin:0;font-size:calc(10.5px*var(--u));color:var(--muted);line-height:1.35}
.stcard .stv{grid-row:1/3;grid-column:2;align-self:center;display:grid;gap:calc(3px*var(--u));min-width:calc(96px*var(--u))}
.stbar{display:grid;grid-template-columns:calc(30px*var(--u)) 1fr;align-items:center;gap:calc(5px*var(--u));font-size:calc(9.5px*var(--u));color:var(--muted);font-weight:700}
.stbar i{display:grid;grid-template-columns:repeat(5,1fr);gap:2px}
.stbar i u{height:calc(5px*var(--u));border-radius:2px;background:#34303f}
.stbar i u.on{background:#ff9a1f}
.stnum{font-size:calc(9.5px*var(--u));color:#c9b6ff;font-weight:700;text-align:right;font-variant-numeric:tabular-nums}
'''
rep('#ret[hidden]{display:none}\n', '#ret[hidden]{display:none}\n' + CSS)

# 2) HTML: 스타일 칩·시트
rep('<div class="hudrow"><button class="chip ballchip" id="ballChip"></button>',
    '<div class="hudrow"><button class="chip ballchip" id="ballChip"></button><button class="chip stylechip" id="styleChip" aria-label="투구 스타일"></button>')
rep('    <div id="ret" hidden role="dialog" aria-modal="true" aria-label="볼 리턴기">',
    '''    <div id="stylePick" hidden role="dialog" aria-modal="true" aria-labelledby="stTitle">
      <div class="stbox"><div class="sthead"><b id="stTitle">투구 스타일</b><span>동작과 공 회전이 함께 바뀌어요</span><span></span><button class="hbtn" id="stClose">닫기</button></div>
        <div class="stlist" id="stList"></div></div>
    </div>
    <div id="ret" hidden role="dialog" aria-modal="true" aria-label="볼 리턴기">''')

# 3) 영어 사전
m = re.search(r'\nconst I18N_EN = \{.*?\};\n', s)
assert m, 'I18N_EN'
EN = '''Object.assign(I18N_EN, { "투구 스타일": "Bowling style", "동작과 공 회전이 함께 바뀌어요": "Changes motion and revs", "클래식": "Classic", "크랭커": "Cranker", "투핸드": "Two-hander", "덤리스": "Thumbless", "파워": "Power", "정확도": "Accuracy", "회전": "Revs", "곧고 부드러운 스윙. 회전은 적지만 가장 덜 흔들려요.": "Smooth, straight swing. Fewer revs, very steady.", "높은 백스윙과 손목 스냅. 빠르고 많이 돌지만 흔들림이 커요.": "High backswing and wrist snap. Fast with big revs, but less steady.", "두 손으로 들고 엄지 없이 던져요. 회전이 가장 많고 각도가 커요.": "Two hands, no thumb. The most revs and the biggest angle.", "한 손, 엄지를 빼고 던져요. 회전은 많지만 컨트롤이 가장 어려워요.": "One hand, no thumb. Lots of revs but the hardest to control.", "투구 중에는 바꿀 수 없어요": "Can't change while bowling" });\n'''
s = s[:m.end()] + EN + s[m.end():]

# 4) 카메라: 캐릭터가 보이도록 뒤·위로
rep('const EYE_H = 73.8, EYE_BACK = 240, PITCH = 9.4 * Math.PI / 180;',
    'const EYE_H = 73.8, EYE_BACK = 240, PITCH = 9.4 * Math.PI / 180;\nconst CAM_H = 128, CAM_BACK = 460, CAM_SIDE = 15, CAM_PITCH = 12.2 * Math.PI / 180, CAM_LOOK_Z = (back, h) => h - Math.tan(CAM_PITCH) * (600 + back);   // 3인칭: 볼러 뒤·위')
rep('this.pos = new Spring(T3(0, -EYE_BACK, EYE_H), 20); this.look = new Spring(T3(0, 600, EYE_H - Math.tan(PITCH) * 840), 20);',
    'this.pos = new Spring(T3(0, -CAM_BACK, CAM_H), 20); this.look = new Spring(T3(0, 600, CAM_LOOK_Z(CAM_BACK, CAM_H)), 20);')
rep('let pos = T3(cx, -EYE_BACK, EYE_H), look = T3(cx * 0.6, 600, EYE_H - Math.tan(PITCH) * 840), fov = rig.vfovBase, k = 18, z = 0.9;',
    'const side = CAM_SIDE * BOWLER.hand;\n  let pos = T3(cx + side, -CAM_BACK, CAM_H), look = T3(cx * 0.6 + side * 0.15, 600, CAM_LOOK_Z(CAM_BACK, CAM_H)), fov = rig.vfovBase, k = 18, z = 0.9;')
rep('pos = T3(s * 16, -EYE_BACK - 30, EYE_H + 12 + Math.sin(rig.t * 0.15) * 6);',
    'pos = T3(s * 16, -CAM_BACK - 30, CAM_H + 6 + Math.sin(rig.t * 0.15) * 6);')
rep('pos = T3(cx + 3 * d, -EYE_BACK - 30 * d, EYE_H * (1 - 0.08 * d));',
    'pos = T3(cx + side + 3 * d, -CAM_BACK - 30 * d, CAM_H * (1 - 0.05 * d));')
rep('pos = T3(cx + (L.x - cx) * 0.18, -EYE_BACK + run, EYE_H - run * 0.06);',
    'pos = T3(cx + side * (1 - run / 150) + (L.x - cx) * 0.18, -CAM_BACK + run * 0.9, CAM_H + run * 0.75);   // 볼러 머리 위로 넘겨 공을 봐요')

# 4-2) 어프로치(파울 선 뒤): 원본은 레인·거터·거터 덮개가 파울 선 뒤 90인치까지 이어져 볼러 발·팔이 거터 홈 위로 나갔어요
#   (2026-12-03 대표님 「볼링장을 더 키워서 캐릭터가 거터로 튀어나오지 않게」) → 실제 볼링장처럼 거터는 파울 선에서 시작하고, 그 뒤는 옆 레인까지 이어진 평평한 나무 바닥
rep("""  for (const side of [-1, 1]) {
    const gut = new THREE.Mesh(new THREE.CylinderGeometry(GUT / 2, GUT / 2, len, 18, 1, true, Math.PI / 2, Math.PI), gutMat);
    gut.rotation.x = -Math.PI / 2; gut.position.set(side * (half + GUT / 2), 0, -(LANE_Y0 + len / 2)); gut.receiveShadow = true; stageGroup.add(gut);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(10, 3, len), dark);
    cap.position.set(side * (half + GUT + 5), 1.5, -(LANE_Y0 + len / 2)); stageGroup.add(cap);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, len), glowMat); gl.position.set(side * (half + GUT + 0.6), 3.1, -(LANE_Y0 + len / 2)); gl.visible = false; stageGroup.add(gl); glows.push(gl);""",
"""  const lenG = YB;   // 거터·덮개는 파울 선(0)부터
  const apMat = TM({ color: 0xd9a46a }), apW = half + GUT * 2 + 10;   // 어프로치 바닥: 레인 옆 → 옆 레인 시작까지
  for (const side of [-1, 1]) {
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(apW - half, -LANE_Y0), apMat);
    ap.rotation.x = -Math.PI / 2; ap.position.set(side * (half + apW) / 2, 0.02, -LANE_Y0 / 2); ap.receiveShadow = true; stageGroup.add(ap);
    const gut = new THREE.Mesh(new THREE.CylinderGeometry(GUT / 2, GUT / 2, lenG, 18, 1, true, Math.PI / 2, Math.PI), gutMat);
    gut.rotation.x = -Math.PI / 2; gut.position.set(side * (half + GUT / 2), 0, -(lenG / 2)); gut.receiveShadow = true; stageGroup.add(gut);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(10, 3, lenG), dark);
    cap.position.set(side * (half + GUT + 5), 1.5, -(lenG / 2)); stageGroup.add(cap);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, lenG), glowMat); gl.position.set(side * (half + GUT + 0.6), 3.1, -(lenG / 2)); gl.visible = false; stageGroup.add(gl); glows.push(gl);""")

# 4-1) 트리포 모델 로더
rep("import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';\n",
    "import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';\nimport { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';\nimport * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';\n")

# 5) 볼러 코드 삽입
rep('function addTrauma(a) { trauma = Math.min(1, trauma + a); }\n',
    'function addTrauma(a) { trauma = Math.min(1, trauma + a); }\n' + B)

# 6) 손에 든 공 = 캐릭터 손
rep('function handPos() {\n',
    'function handPos() {\n  const bb = BOWLER.ballPos(); if (bb) return { x: bb.x, y: bb.y, h: bb.h, q: handQ };\n')

# 7) 매 프레임 캐릭터 갱신
rep("  const hand = mode === 'aim' || (mode === 'spectate' && specAim) ? handPos() : null;",
    "  try { BOWLER.update(rdt); } catch (e) { if (!window.__bwErr) { window.__bwErr = 1; console.error('bowler', e); } }\n  const hand = mode === 'aim' || (mode === 'spectate' && specAim) ? handPos() : null;")
rep('  buildAlley();\n', '  buildAlley();\n  BOWLER.init(); window.__pcBowler = BOWLER; window.__pcSwing = () => swing;\n')

# 8) 스타일 → 공
rep('  const sp = spinOf(curBall); let rpm = sp.rpm, axis = sp.axis;\n  return { speed: kmh / 3.6, rpm, axis, eff, curve, flick };',
    '  const sp = spinOf(curBall), ss = styleSpin(sp); let rpm = ss.rpm, axis = ss.axis;\n  return { speed: kmh * STYLES[curStyle()].speed / 3.6, rpm, axis, eff, curve, flick };')
rep('    const scatterDeg = 0.35 * (1 - g.eff) / 0.4 + 0.5 * over + Math.min(0.6, s.holdOver * 0.4);',
    '    const scatterDeg = (0.35 * (1 - g.eff) / 0.4 + 0.5 * over + Math.min(0.6, s.holdOver * 0.4)) * STYLES[curStyle()].scatter;   // 스타일별 흔들림')
rep("ball: curBall, assist: assistOn(), spareShot, stance: boardOf(ballX), target: boardOf(ballX + aimOff) };\n  beginRoll(false);",
    "ball: curBall, assist: assistOn(), spareShot, stance: boardOf(ballX), target: boardOf(ballX + aimOff), style: curStyle() };\n  BOWLER.released(curStyle(), ballX, settings.hand);\n  beginRoll(false);")
rep("  replay = isReplay ? replay : null;\n",
    "  replay = isReplay ? replay : null;\n  if (isReplay && replay) BOWLER.released(replay.style, replay.bx != null ? replay.bx : ballX, replay.hd);\n")
rep("  replay = { after: L.result.afterRack, speed: replaySpeed };",
    "  replay = { after: L.result.afterRack, speed: replaySpeed, style: L.style, bx: L.params.x / IN, hd: L.params.hand };")
rep("  replay = { spect: true, ball: d.ball, speed: 1,",
    "  replay = { spect: true, style: d.style, bx: d.p.x / IN, hd: d.p.hand, ball: d.ball, speed: 1,")
rep("L.netRef = emitEv('throw', { fi: session.fi, p: L.params, ball: L.ball,",
    "L.netRef = emitEv('throw', { fi: session.fi, p: L.params, ball: L.ball, style: L.style,")

# 9) 결과에 따라 반응
rep("  const L = lastThrow;\n  const knocked = L.before.n - standing.length;\n",
    "  const L = lastThrow;\n  const knocked = L.before.n - standing.length;\n  BOWLER.react(standing.length === 0 ? 'cheer' : knocked === 0 ? 'sad' : knocked >= 7 || (L.before.n < 10 && knocked > 0) ? 'good' : 'sad');\n")

# 10) 회전 패널에 스타일 적용 값 표시
rep("  const sp = spinOf(curBall);\n  for (const el of document.querySelectorAll('#spinPanel .spn')) {",
    "  const sp = spinOf(curBall), ss = styleSpin(sp);\n  for (const el of document.querySelectorAll('#spinPanel .spn')) {")
rep("    el.querySelector('.sv').textContent = k === 'h' ? `${sp.axis}°` : sp.rpm;\n    el.querySelector('.strack').setAttribute('aria-valuetext', k === 'h' ? `축 ${sp.axis}도` : `${sp.rpm} RPM`);",
    "    el.querySelector('.sv').textContent = k === 'h' ? `${ss.axis}°` : ss.rpm;\n    el.querySelector('.strack').setAttribute('aria-valuetext', k === 'h' ? `축 ${ss.axis}도` : `${ss.rpm} RPM`);")
rep("  $('#spinNote').textContent = lock ? `${BALLS[curBall].cover}\\n직구 고정` : `${BALLS[curBall].cover}\\nRPM ${sp.R.r[0]}~${sp.R.r[1]}`;",
    "  $('#spinNote').textContent = lock ? `${BALLS[curBall].cover}\\n직구 고정` : `지난 훅 · ${STYLES[curStyle()].name}\\n올려 밀며 휘어 그리기`;")

# 11) HUD 칩과 시트 동작
rep("  $('#ballChip').hidden = oppShot;\n",
    "  $('#ballChip').hidden = oppShot;\n  $('#styleChip').textContent = STYLES[curStyle()].name; $('#styleChip').hidden = oppShot;\n")
UI = r'''
/* ================= 투구 스타일 고르기 ================= */
function renderStylePick() {
  const bar = (k, n) => `<span class="stbar">${k}<i>${[1, 2, 3, 4, 5].map(i => `<u class="${i <= n ? 'on' : ''}"></u>`).join('')}</i></span>`;
  const sp = BALLS[curBall] ? spinOf(curBall) : null;
  $('#stList').innerHTML = STYLE_KEYS.map(k => { const S = STYLES[k], ss = sp ? styleSpin(sp, k) : null;
    return `<button class="stcard" data-st="${k}" aria-pressed="${k === curStyle()}"><b>${S.name}</b><p>${S.d}</p><span class="stv">${bar('파워', S.stat[0])}${bar('정확도', S.stat[1])}${bar('회전', S.stat[2])}${ss ? `<em class="stnum">${ss.rpm} RPM · 축 ${ss.axis}°</em>` : ''}</span></button>`; }).join('');
}
function openStylePick() {
  if (mode !== 'aim' || swing) { toast('투구 중에는 바꿀 수 없어요'); return; }
  renderStylePick(); $('#stylePick').hidden = false; audio.tick();
}
function closeStylePick() { $('#stylePick').hidden = true; }
$('#styleChip').addEventListener('click', openStylePick);
$('#stClose').addEventListener('click', () => { audio.tick(); closeStylePick(); });
$('#stylePick').addEventListener('click', e => {
  if (e.target.id === 'stylePick') { closeStylePick(); return; }
  const c = e.target.closest && e.target.closest('.stcard'); if (!c) return;
  settings.style = c.dataset.st; saveSettings(); audio.pick(); haptic(10);
  renderStylePick(); updateHud();
});
'''
rep("$('#ballChip').addEventListener('click', openReturn);\n", "$('#ballChip').addEventListener('click', openReturn);\n" + UI)

# 관전 조준: 스타일·손잡이·스윙 단계를 함께 보내요(구버전은 이 필드를 무시)
rep("    const k = `${ballX.toFixed(1)}|${aimOff.toFixed(1)}|${curBall}|${swing ? Math.round(swing.cur * 10) : 0}`;",
    "    const k = `${ballX.toFixed(1)}|${aimOff.toFixed(1)}|${curBall}|${swing ? Math.round(swing.cur * 10) + swing.phase : 0}|${curStyle()}|${settings.hand}`;")
rep("M.ch.send('aim', { x: +ballX.toFixed(2), off: +aimOff.toFixed(2), ball: curBall, sw: swing ? +swing.cur.toFixed(2) : 0 });",
    "M.ch.send('aim', { x: +ballX.toFixed(2), off: +aimOff.toFixed(2), ball: curBall, sw: swing ? +swing.cur.toFixed(2) : 0, ph: swing ? swing.phase : '', st: curStyle(), hd: settings.hand });")
# 토너먼트 상대(AI) 투구: 손잡이는 params.hand
rep("      replay = { tourOpp: true, ball: best.shot.ball, speed: 1,", "      replay = { tourOpp: true, hd: best.shot.p.hand, ball: best.shot.ball, speed: 1,")
rep("specAim = { x: sh.p.x / IN, off: Math.tan(sh.p.angle) * (ARROW_Y - BALL_START_Y), ball: sh.ball };",
    "specAim = { x: sh.p.x / IN, off: Math.tan(sh.p.angle) * (ARROW_Y - BALL_START_Y), ball: sh.ball, hd: sh.p.hand };")
# 상대가 바뀌면(온라인 경기 입장·이탈, 토너먼트 경기 시작) 지난 상대의 스타일·손잡이를 비워요
rep("async function joinMatch(o) {\n  let ch;\n", "async function joinMatch(o) {\n  BOWLER.resetOpp();\n  let ch;\n")
rep("function netLeaveMatch() { const M = NET.match; if (!M) return; ",
    "function netLeaveMatch() { BOWLER.resetOpp(); const M = NET.match; if (!M) return; ")
rep("  specAim = null; S.tour = { round: T.round };", "  specAim = null; BOWLER.resetOpp(); S.tour = { round: T.round };")
# 12) 훅 그리기(2026-12-03 대표님 「훅 RPM을 드래그해서 정하는 방식 말고 실제 볼링 손맛을 살리기 위해 화면 위에 훅을 그리는 방식」)
#   공을 밀어 올리는 손가락 선이 곧 훅: 휘어 그린 만큼 축 회전, 끝에서 안쪽으로 채는 만큼 RPM. 화면 옆 훅·RPM 조절은 '지난 훅' 보기 전용
rep('<canvas id="cv" aria-label="볼링 레인 화면"></canvas>\n',
    '<canvas id="cv" aria-label="볼링 레인 화면"></canvas>\n    <svg id="hookTrail" aria-hidden="true"><path/></svg>\n')
rep('#ret[hidden]{display:none}\n', '#ret[hidden]{display:none}\n'
    '#hookTrail{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;transition:opacity .55s}\n'
    '#hookTrail.fade{opacity:0}\n'
    '#hookTrail path{fill:none;stroke:#ffd25a;stroke-width:calc(5px*var(--u));stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 calc(4px*var(--u)) rgba(255,154,31,.85))}\n'
    '#spinPanel{pointer-events:none}\n')
rep("function gestureParams(s, preview) {\n", r"""/* 훅 그리기: 공을 당긴 맨 아래 → 놓는 점 → 놓은 뒤 잠깐(HOOK_MS) 더 그린 선까지 한 획
   · 안쪽(오른손이면 왼쪽)으로 꺾인 각도 = 훅(축 회전) · 바깥으로 부풀었다 끝에서 안쪽으로 채는 힘 = RPM
   · 곧게 그리거나 반대로 휘면 그 공의 가장 작은 회전(플라스틱은 늘 직구) */
const HOOK_MS = 280;
function hookShape(sm, hand) {
  if (!sm || sm.length < 5) return null;
  const n = sm.length, a = sm[0], z = sm[n - 1], cx = z.x - a.x, cy = z.y - a.y, L = Math.hypot(cx, cy);
  if (L < 40) return null;
  let out = 0; for (const p of sm) { const d = (-(p.x - a.x) * cy + (p.y - a.y) * cx) / L * hand; if (d > out) out = d; }   // 바깥으로 부푼 정도(px)
  const k = Math.max(1, Math.floor(n / 3)), hd = (p, q) => Math.atan2(q.x - p.x, -(q.y - p.y));
  let turn = hd(sm[n - 1 - k], z) - hd(a, sm[k]); if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI;
  const tin = -turn * hand, t0 = sm[Math.floor(n * 0.7)], snap = -(z.x - t0.x) * hand / Math.max(18, Math.abs(z.y - t0.y));
  const h = clamp((tin - 0.06) / 0.9, 0, 1), r = clamp(0.5 * clamp(out / L / 0.14, 0, 1) + 0.5 * clamp(snap / 0.8, 0, 1), 0, 1) * (tin > 0 ? 1 : 0.3);
  return { h, r };
}
function hookOf(s) {
  const R = SPIN_RANGE[BALLS[curBall].type], f = !R.fixed && s && hookShape(s.samples, settings.hand);
  if (!f) return spinOf(curBall);   // 플라스틱 · 아직 선이 짧을 때(미리보기 처음)는 지난 훅
  return { h: f.h, r: f.r, rpm: Math.round(R.r[0] + (R.r[1] - R.r[0]) * f.r), axis: Math.round(R.a[0] + (R.a[1] - R.a[0]) * f.h), R };
}
const trailPath = () => document.querySelector('#hookTrail path');
function drawTrail(sm) { const el = trailPath(); if (!el || sm.length < 2) return; el.parentNode.classList.remove('fade'); el.setAttribute('d', 'M' + sm.map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L')); }
function clearTrail() { const el = trailPath(); if (el) el.setAttribute('d', ''); }
function fadeTrail() { const el = trailPath(); if (!el) return; el.parentNode.classList.add('fade'); setTimeout(() => { if (el.parentNode.classList.contains('fade')) el.setAttribute('d', ''); }, 600); }
function gestureParams(s, preview) {
""")
rep("""  // 회전은 화면 옆 훅·RPM 조절로 정한 값(공의 범위 안)
  const sp = spinOf(curBall), ss = styleSpin(sp); let rpm = ss.rpm, axis = ss.axis;
  return { speed: kmh * STYLES[curStyle()].speed / 3.6, rpm, axis, eff, curve, flick };""",
"""  // 회전은 그린 훅(공의 범위 안) + 스타일
  const sp = hookOf(s), ss = styleSpin(sp); let rpm = ss.rpm, axis = ss.axis;
  return { speed: kmh * STYLES[curStyle()].speed / 3.6, rpm, axis, eff, curve, flick, hk: sp };""")
rep("""    s.samples.push(p);
    let j = s.samples.length - 1;""", """    s.samples.push(p); drawTrail(s.samples);
    let j = s.samples.length - 1;""")
rep("""    if (p.y <= s.y0) releaseSwing(p.t);
  }
}""", """    if (p.y <= s.y0) releaseSwing(p.t);
  } else if (s.phase === 'hook') {
    s.samples.push(p); drawTrail(s.samples);
    if (s.y0 - p.y > vh * 0.24) finishThrow();
  }
}""")
rep("""function releaseSwing(crossT) {
  const s = swing; swing = null; showGauge(false);
  if (s.depth < 0.08) { toast('조금 더 당겼다가 휘둘러 주세요'); return; }
  const g = gestureParams(s, false);""", """// 놓는 점을 지나면 바로 던지지 않고 HOOK_MS 동안(또는 손을 뗄 때까지) 이어 그린 선까지 훅으로 봐요. 속도·PERFECT 판정은 놓는 점 기준 그대로
function releaseSwing(crossT) {
  const s = swing; if (!s || s.phase === 'hook') return;
  if (s.depth < 0.08) { swing = null; showGauge(false); clearTrail(); toast('조금 더 당겼다가 휘둘러 주세요'); return; }
  s.phase = 'hook'; s.crossT = crossT; s.hookTimer = setTimeout(finishThrow, HOOK_MS);
}
function finishThrow() {
  const s = swing; if (!s || s.phase !== 'hook') return;
  clearTimeout(s.hookTimer); swing = null; showGauge(false); fadeTrail();
  if (mode !== 'aim') return;
  const crossT = s.crossT, g = gestureParams(s, false);""")
rep("""  lastDepth = s.depth;
  throwBall({ speed: sp, rpm: g.rpm, axis: g.axis, perfect, err });""", """  lastDepth = s.depth;
  if (g.hk && !g.hk.R.fixed) { settings.spin[curBall] = { h: Math.round(g.hk.h * 100) / 100, r: Math.round(g.hk.r * 100) / 100 }; saveSettings(); }   // 옆 패널·조준 미리보기는 지난 훅
  throwBall({ speed: sp, rpm: g.rpm, axis: g.axis, perfect, err });""")
rep("""    if (s.phase === 'fwd') {
      if (s.lowY - p.y >= 0.5 * (s.lowY - s.y0)) { moveSwing(p); if (swing) releaseSwing(p.t); }
      else { swing = null; showGauge(false); toast('끝까지 휘둘러 주세요'); }
    } else { swing = null; showGauge(false); }""", """    if (s.phase === 'hook') { moveSwing(p); finishThrow(); }
    else if (s.phase === 'fwd') {
      if (s.lowY - p.y >= 0.5 * (s.lowY - s.y0)) { moveSwing(p); if (swing) { releaseSwing(p.t); finishThrow(); } }
      else { swing = null; showGauge(false); clearTrail(); toast('끝까지 휘둘러 주세요'); }
    } else { swing = null; showGauge(false); clearTrail(); }""")
rep("cv.addEventListener('pointercancel', () => { gesture = null; swing = null; showGauge(false); });",
    "cv.addEventListener('pointercancel', () => { gesture = null; if (swing && swing.phase === 'hook') { finishThrow(); return; } swing = null; showGauge(false); clearTrail(); });")
rep("asst('guide') && swing && swing.phase === 'fwd' && swing.samples.length > 3",
    "asst('guide') && swing && (swing.phase === 'fwd' || swing.phase === 'hook') && swing.samples.length > 3")
rep("  for (const t of document.querySelectorAll('#spinPanel .strack')) { t.setAttribute('aria-disabled', lock ? 'true' : 'false'); t.tabIndex = lock ? -1 : 0; }",
    "  for (const t of document.querySelectorAll('#spinPanel .strack')) { t.setAttribute('aria-disabled', 'true'); t.tabIndex = -1; }   // 훅은 그려서 정해요: 보기 전용")

# 13) 볼 리턴기: 공을 집어 드는 동안 화면을 누르면 바로 어드레스로(그 손가락으로 스윙은 시작 안 해요)
rep("""  if (mode !== 'aim' || gesture || swing) return;
  if (NET.match && NET.match.selfDown)""", """  if (mode !== 'aim' || gesture || swing) return;
  if (BOWLER.busy) { BOWLER.skip(); return; }
  if (NET.match && NET.match.selfDown)""")
rep("    rig.frozen = null;\n  } else if (mode === 'roll') {",
    "    const pk = mode === 'aim' ? BOWLER.pan : 0;   // 리턴기에서 공을 집는 동안 카메라를 왼쪽 리턴기 쪽으로\n    if (pk > 0) { pos = T3(cx + side - 20 * pk, -CAM_BACK + 25 * pk, CAM_H); look.x -= 85 * pk; k = 6; }\n    rig.frozen = null;\n  } else if (mode === 'roll') {")
rep("  const spOn = mode === 'aim' && !!session && OVERLAYS.every(o => $(o).hidden) && $('#ret').hidden, spEl = $('#spinPanel');",
    "  const spOn = mode === 'aim' && !BOWLER.busy && !!session && OVERLAYS.every(o => $(o).hidden) && $('#ret').hidden, spEl = $('#spinPanel');   // 공을 집는 동안엔 리턴기를 가리지 않게 숨겨요")
open(dst, 'w', encoding='utf-8').write(s)
print('ok', len(s))
