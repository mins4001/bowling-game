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
    'const EYE_H = 73.8, EYE_BACK = 240, PITCH = 9.4 * Math.PI / 180;\nconst CAM_H = 128, CAM_BACK = 460, CAM_SIDE = 15, CAM_PITCH = 12.2 * Math.PI / 180, CAM_LOOK_Z = (back, h) => h - Math.tan(CAM_PITCH) * (600 + back);   // 3인칭: 볼러 뒤·위\nconst AIM_ZOOM = 0.88;   // 조준·스윙 화면 화각 배율(2026-12-04 「사람을 살짝 줄이고 볼링장을 확대」: 볼러 KS 0.85→0.77과 같이, 사람은 화면에서 비슷하고 레인은 약 14% 크게)')
rep('this.pos = new Spring(T3(0, -EYE_BACK, EYE_H), 20); this.look = new Spring(T3(0, 600, EYE_H - Math.tan(PITCH) * 840), 20);',
    'this.pos = new Spring(T3(0, -CAM_BACK, CAM_H), 20); this.look = new Spring(T3(0, 600, CAM_LOOK_Z(CAM_BACK, CAM_H)), 20);')
rep('let pos = T3(cx, -EYE_BACK, EYE_H), look = T3(cx * 0.6, 600, EYE_H - Math.tan(PITCH) * 840), fov = rig.vfovBase, k = 18, z = 0.9;',
    'const side = CAM_SIDE * BOWLER.hand;\n  let pos = T3(cx + side, -CAM_BACK, CAM_H), look = T3(cx * 0.6 + side * 0.15, 600, CAM_LOOK_Z(CAM_BACK, CAM_H)), fov = rig.vfovBase * AIM_ZOOM, k = 18, z = 0.9;')
rep('fov = rig.vfovBase * (1 + 0.06 * d)', 'fov = rig.vfovBase * AIM_ZOOM * (1 + 0.06 * d)')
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
    'const _hq = new THREE.Quaternion();   // 리턴기 공 회전(BOWLER.ballPos().q)을 손 회전 앞에 곱해요\nfunction handPos() {\n  const bb = BOWLER.ballPos(); if (bb) return { x: bb.x, y: bb.y, h: bb.h, q: bb.q ? _hq.copy(bb.q).multiply(handQ) : handQ };\n')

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
    '#spinPanel{display:none!important}\n')   # 2026-12-03 2차 대표님 「슬라이더 표시 완전히 숨겨」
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
    { let j = s.samples.length - 1; while (j > 0 && p.t - s.samples[j - 1].t < 30) j--;   // 놓는 점을 지난 뒤의 가장 빠른 속도(엄지 빠짐 판정)
      const q = s.samples[Math.max(0, j - 1)], dt = (p.t - q.t) / 1000; if (dt > 0.004) { const v = (q.y - p.y) / dt; if (!s.pk2 || v > s.pk2.v) s.pk2 = { v, t: p.t }; } }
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
# 14) 리턴기 공 고르기(2026-12-03 2차 대표님 「공 올라오고 공 고를 때 공 고르는 UI · 리턴기에 보유 공 모두 · 고른 공을 들고 준비」)
#   볼러가 리턴기 앞에 서면(BOWLER.choosing) 아래쪽에 받침 공 카드를 띄워요. 고르면 curBall을 바꾸고 볼러가 그 칸의 공을 집어요
#   「볼 교체」 버튼·공 칩은 볼러가 리턴기로 다시 걸어가 고르기부터(가방에 공이 하나면 예전 리턴기 창)
rep('<canvas id="cv" aria-label="볼링 레인 화면"></canvas>\n',
    '<canvas id="cv" aria-label="볼링 레인 화면"></canvas>\n    <div id="rackPick" hidden role="group" aria-label="리턴기에서 공 고르기"><div class="rpkhead"><b>공 고르기</b><span>리턴기에 올라온 공을 눌러 집어요</span></div><div class="rpklist" id="rkList"></div></div>\n')
rep('#ret[hidden]{display:none}\n', '#ret[hidden]{display:none}\n'
    '#rackPick{position:absolute;left:50%;top:calc(76px*var(--u));transform:translateX(-50%);z-index:30;box-sizing:border-box;width:calc(100% - 20px*var(--u));max-width:calc(420px*var(--u));padding:calc(9px*var(--u)) calc(10px*var(--u)) calc(10px*var(--u));background:rgba(22,15,36,.9);border:1px solid rgba(255,154,31,.55);border-radius:calc(18px*var(--u));box-shadow:0 calc(6px*var(--u)) calc(18px*var(--u)) rgba(0,0,0,.45);animation:rpkIn .22s ease-out}\n'
    '#rackPick[hidden]{display:none}\n'
    '@keyframes rpkIn{from{opacity:0;transform:translate(-50%,calc(14px*var(--u)))}to{opacity:1;transform:translate(-50%,0)}}\n'
    '.rpkhead{display:flex;align-items:baseline;gap:calc(8px*var(--u));margin:0 calc(2px*var(--u)) calc(7px*var(--u))}\n'
    '.rpkhead b{font-family:var(--font-display);font-weight:400;font-size:calc(17px*var(--u));color:var(--ink)}\n'
    '.rpkhead span{font-size:calc(11px*var(--u));font-weight:700;color:var(--muted)}\n'
    '.rpklist{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:calc(6px*var(--u))}\n'
    '.rpkcard{all:unset;box-sizing:border-box;display:grid;justify-items:center;gap:calc(2px*var(--u));padding:calc(7px*var(--u)) calc(4px*var(--u)) calc(6px*var(--u));border:1px solid var(--line,rgba(255,255,255,.14));border-radius:calc(13px*var(--u));background:rgba(255,255,255,.04);cursor:pointer;text-align:center;transition:transform .15s,background .15s}\n'
    '.rpkcard:active{transform:scale(.95)}\n'
    '.rpkcard:focus-visible{outline:3px solid #4aa3ff;outline-offset:2px}\n'
    '.rpkcard.on{border-color:#ff9a1f;background:#2b1446;box-shadow:inset 0 0 0 1px #ff9a1f}\n'
    '.rpkcard .bimg,.rpkcard > i{width:calc(42px*var(--u));height:calc(42px*var(--u));border-radius:50%}\n'
    '.rpkcard b{font-size:calc(12px*var(--u));font-weight:800;color:var(--ink);line-height:1.15}\n'
    '.rpkcard em{font-style:normal;font-size:calc(9.5px*var(--u));font-weight:700;color:var(--muted);line-height:1.2}\n'
    '.rpkcard u{text-decoration:none;font-size:calc(9px*var(--u));font-weight:800;color:#ff9a1f}\n')
rep("function closeReturn() { $('#ret').hidden = true; }\n", r"""function closeReturn() { $('#ret').hidden = true; }
// 리턴기에 올라오는 공 = 가방(이 경기에서 쓸 수 있는 공). 볼러 코드(BOWLER rackFill)가 불러요
function rackBag() { if (!session) return [curBall]; fixBag(); const b = session.trial ? [session.trial] : session.lockBalls ? session.lockBalls.filter(ownsBall) : bagArr().filter(canUseBall); return b.length ? b : [curBall]; }
function renderRackPick(ids) {
  $('#rkList').innerHTML = ids.map(b => { const B = BALLS[b], sp = SPIN_RANGE[B.type]; return `<button class="rpkcard ${b === curBall ? 'on' : ''}" data-b="${b}" aria-label="${B.name} 집기">${ballIcon(b)}<b>${B.name}</b><em>${B.cover}<br>${sp.fixed ? '직구 고정' : `RPM ${sp.r[0]}~${sp.r[1]}`}</em>${b === curBall ? '<u>방금 던진 공</u>' : ''}</button>`; }).join('');
}
$('#rkList').addEventListener('click', e => {
  const b = e.target.closest('[data-b]'); if (!b || mode !== 'aim' || !BOWLER.choosing) return;
  const id = b.dataset.b; audio.grab(); haptic(15);
  curBall = id; updateHud(); drawMasking(); BOWLER.choose(id); $('#rackPick').hidden = true;
});
function returnOrRepick() { if (mode === 'aim' && !swing && rackBag().length > 1 && BOWLER.repick()) { audio.tick(); return; } openReturn(); }
""")
rep("$('#retBtn').addEventListener('click', openReturn);\n$('#ballChip').addEventListener('click', openReturn);", "$('#retBtn').addEventListener('click', returnOrRepick);\n$('#ballChip').addEventListener('click', returnOrRepick);")
rep("  if (spEl.hidden === spOn) { spEl.hidden = !spOn; if (spOn) syncSpinUI(); }\n",
    "  if (spEl.hidden === spOn) { spEl.hidden = !spOn; if (spOn) syncSpinUI(); }\n  syncRackPick();\n")
# 14-1) 공 고르기 창은 다른 창(설정·리턴기·스타일·순위·패스·채팅·확인 창 등)이 열리면 숨겨요(2026-12-03 대표님 「다른 창으로 진입 시 숨겨져야」). 닫으면 다시 떠요
rep("function returnOrRepick() {", "const RPK_OVER = ['#ret', '#stylePick', '#bpick', '#rank', '#tourRes', '#pass', '#season', '#chat', '#diag', '#binfo', '#dlg', '#shCompare'];\n"
    "function syncRackPick() { const rc = mode === 'aim' && OVERLAYS.every(o => $(o).hidden) && RPK_OVER.every(o => $(o).hidden) ? BOWLER.choosing : null, rp = $('#rackPick'); if (!!rc === rp.hidden) { rp.hidden = !rc; if (rc) renderRackPick(rc); } }\n"
    "// 매 프레임에 더해, 다른 창이 열리고 닫히는 순간에도 바로 맞춰요(화면이 버벅여 프레임이 늦어도 창 위에 겹쳐 보이지 않게)\n"
    "new MutationObserver(syncRackPick).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });\n"
    "function returnOrRepick() {")

# 15) 홈 화면을 맞드라이브처럼(2026-12-03 대표님 「홈 화면을 맞드라이브처럼 구성 수정. 스타일 에셋은 현재 유지」)
#   위: 프로필 줄 + 코인·채팅·설정 / 가운데: 왼쪽 아이콘(랭킹·배틀패스·내 기록) · 레인 무대 · 오른쪽 아이콘(신속·연습·모든 모드)
#   단계 진행 막대 / 큰 버튼 3개(온라인 · 일반 경기 · 토너먼트) / 맨 아래 탭(가방·상점·내 정보). 그림·색·글꼴은 지금 것 그대로
rep('<h2 id="homeTitle">PIN CRASH</h2></div><div class="mh-r"><div class="shopStats" id="homeStats"></div>',
    '<h2 id="homeTitle">PIN CRASH</h2><button class="hmprof" id="homeProf" data-m="profile" aria-label="프로필" hidden></button></div><div class="mh-r"><div class="shopStats" id="homeStats"></div><button class="hbtn hmchat" id="homeChat" data-m="chat" aria-label="채팅" hidden><b id="hmChatN" hidden></b></button>')
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + '''
/* 홈(맞드라이브 배치) */
#menu.hm{overflow:hidden;padding-bottom:0;gap:calc(8px*var(--u))}
#menu.hm #homeTitle,#menu.hm #homeStage{display:none}
#menu.hm #homeBody{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:calc(8px*var(--u))}
.hmprof{all:unset;cursor:pointer;display:flex;align-items:center;gap:calc(8px*var(--u));min-width:0;max-width:100%;box-sizing:border-box;padding:calc(3px*var(--u)) calc(14px*var(--u)) calc(3px*var(--u)) calc(3px*var(--u));background:var(--paper);color:var(--ink2);border:calc(3px*var(--u)) solid var(--ink2);border-radius:999px;box-shadow:0 calc(4px*var(--u)) 0 var(--ink2),inset 0 calc(3px*var(--u)) 0 rgba(255,255,255,.6)}
.hmprof[hidden]{display:none}
.hmprof .av{width:calc(40px*var(--u));height:calc(40px*var(--u))}
.hmprof span{display:grid;min-width:0;line-height:1.15}
.hmprof b{font-size:calc(15px*var(--u));font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hmprof em{font-style:normal;font-size:calc(10.5px*var(--u));font-weight:800;color:#6a5590;white-space:nowrap}
.hmprof:active{transform:translateY(calc(2px*var(--u)));box-shadow:0 calc(2px*var(--u)) 0 var(--ink2)}
#menu .mh-l{min-width:0}
.hmchat{position:relative;display:grid;place-items:center;padding:calc(6px*var(--u)) calc(8px*var(--u))}
#menu.hm .mh-r{flex:none;gap:calc(8px*var(--u))}
#menu.hm .mh-l{flex:1 1 auto}
.hmchat[hidden]{display:none}
.hmchat svg{width:calc(20px*var(--u));height:calc(20px*var(--u))}
.hmchat svg *{stroke:var(--ink2)}.hmchat svg circle{fill:var(--ink2)}
#hmChatN{position:absolute;top:calc(-6px*var(--u));right:calc(-6px*var(--u));min-width:calc(18px*var(--u));padding:0 calc(4px*var(--u));box-sizing:border-box;border-radius:999px;background:#ff5a4e;color:#fff;border:calc(2px*var(--u)) solid var(--ink2);font-size:calc(10px*var(--u));font-weight:900;line-height:calc(14px*var(--u));text-align:center}
#hmChatN[hidden]{display:none}
.hmstage{position:relative;flex:1 1 auto;min-height:calc(200px*var(--u));display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:calc(4px*var(--u))}
.hmcol{position:relative;z-index:2;display:grid;gap:calc(10px*var(--u));align-content:center}
.hmico{all:unset;cursor:pointer;display:grid;justify-items:center;gap:calc(4px*var(--u));width:calc(76px*var(--u))}
.hmico .hi-t{position:relative;display:grid;place-items:center;width:calc(60px*var(--u));height:calc(60px*var(--u));border:calc(3px*var(--u)) solid var(--ink2);border-radius:calc(16px*var(--u));box-shadow:0 calc(5px*var(--u)) 0 var(--ink2),inset 0 calc(3px*var(--u)) 0 rgba(255,255,255,.3);background:linear-gradient(180deg,rgba(255,255,255,.18) 0 18%,transparent 45%,rgba(0,0,0,.14)),var(--c,#6a5590)}
.hmico .hi-t > img,.hmico .hi-t > svg{width:78%;height:78%;object-fit:contain;filter:drop-shadow(0 calc(2px*var(--u)) 0 rgba(27,16,38,.35))}
.hmico .hi-t > .bimg{width:66%;height:66%;border-radius:50%}
.hmico .hi-l{font-size:calc(12px*var(--u));font-weight:900;color:#fff;text-shadow:0 calc(1.5px*var(--u)) 0 var(--ink2),0 0 calc(3px*var(--u)) var(--ink2);white-space:nowrap}
.hmico .hi-b{position:absolute;top:calc(-9px*var(--u));right:calc(-10px*var(--u));padding:0 calc(6px*var(--u));border-radius:999px;background:#ff5a4e;color:#fff;border:calc(2px*var(--u)) solid var(--ink2);font-size:calc(10px*var(--u));font-weight:900;line-height:calc(16px*var(--u));transform:rotate(6deg)}
.hmico:active .hi-t{transform:translateY(calc(3px*var(--u)));box-shadow:0 calc(2px*var(--u)) 0 var(--ink2)}
.hmico:focus-visible .hi-t{outline:3px solid #4aa3ff;outline-offset:2px}
.hi-lv{display:grid;justify-items:center;line-height:.95;color:#fff;text-shadow:0 calc(2px*var(--u)) 0 var(--ink2)}
.hi-lv b{font-family:var(--font-display);font-weight:400;font-size:calc(24px*var(--u))}
.hi-lv em{font-style:normal;font-size:calc(10px*var(--u));font-weight:900}
.hmhero{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}
.hm-art{position:absolute;left:50%;top:calc(30px*var(--u));bottom:0;width:60%;transform:translateX(-50%)}
.hm-art img{display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom}
.hm-best{position:absolute;z-index:2;left:50%;top:0;transform:translateX(-50%);display:flex;align-items:center;overflow:hidden;border-radius:calc(10px*var(--u));background:var(--paper);border:calc(3px*var(--u)) solid var(--ink2);box-shadow:0 calc(3px*var(--u)) 0 var(--ink2);white-space:nowrap}
.hm-best span{align-self:stretch;display:grid;place-items:center;padding:0 calc(8px*var(--u));background:#ff5a4e;border-right:calc(3px*var(--u)) solid var(--ink2);font-size:calc(10px*var(--u));font-weight:800;letter-spacing:.04em;color:#fff;text-shadow:0 1px 0 rgba(27,16,38,.45)}
.hm-best b{padding:calc(3px*var(--u)) calc(10px*var(--u));font-family:var(--font-display);font-weight:400;font-size:calc(17px*var(--u));color:var(--ink2);line-height:1.1}
/* 원래 카드 모양(크림 종이 + 위 색 띠 + 먹선)으로: 아이콘 칸·큰 버튼 */
#menu .hmico .hi-t{background:var(--paper);box-shadow:0 calc(4px*var(--u)) 0 var(--ink2),inset 0 calc(7px*var(--u)) 0 var(--c);border-radius:calc(14px*var(--u))}
#menu .hmico .hi-t > img,#menu .hmico .hi-t > svg{width:76%;height:76%;margin-top:calc(5px*var(--u));filter:none}
#menu .hmico:active .hi-t{box-shadow:0 calc(1px*var(--u)) 0 var(--ink2),inset 0 calc(7px*var(--u)) 0 var(--c)}
#menu .hi-lv{position:relative;display:grid;place-items:center;width:80%;height:80%;margin-top:calc(5px*var(--u));padding:0;border:0;background:none;color:var(--ink2);text-shadow:none}
#menu .hi-lv img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#menu .hi-lv b{position:relative;margin-top:14%;font-size:calc(17px*var(--u))}
#menu .hmbtn{height:auto;min-height:0;padding:0 0 calc(8px*var(--u));background:var(--paper);display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:0;box-shadow:0 calc(4px*var(--u)) 0 var(--ink2);border-radius:calc(16px*var(--u))}
#menu .hmbtn .hb-band{position:relative;z-index:1;flex:none;display:block;padding:calc(4px*var(--u)) calc(9px*var(--u));background:var(--c);border-bottom:calc(3px*var(--u)) solid var(--ink2);border-radius:calc(13px*var(--u)) calc(13px*var(--u)) 0 0;font-size:calc(10px*var(--u));font-weight:800;letter-spacing:.04em;color:#fff;text-shadow:0 1px 0 rgba(27,16,38,.45);text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#menu .hmbtn.b-tour .hb-band{color:var(--ink2);text-shadow:none}
#menu .hmbtn > img,#menu .hmbtn > svg,#menu .hmbtn .trophy{flex:none;align-self:center;width:calc(52px*var(--u));height:calc(42px*var(--u));margin-top:calc(6px*var(--u));object-fit:contain}
#menu .hmbtn b{align-self:center;color:var(--ink2);text-shadow:none;margin-top:calc(2px*var(--u))}
#menu .hmbtn em{align-self:center;color:#6a5590;opacity:1}
#menu .hmbtn.b-main svg{width:calc(46px*var(--u));height:calc(46px*var(--u));margin-top:calc(9px*var(--u))}
#menu .hmbtn.b-main{padding-bottom:calc(12px*var(--u))}
#menu .hmbtn.b-main .hb-band{border-radius:calc(17px*var(--u)) calc(17px*var(--u)) 0 0}
#menu .hmbtn.b-onl.lock .hb-band{background:#8c86a0}
#menu .hmbtn:active{box-shadow:0 calc(1px*var(--u)) 0 var(--ink2)}
.hmleague{all:unset;cursor:pointer;display:grid;gap:calc(6px*var(--u));justify-items:center;padding:0 calc(6px*var(--u))}
.hl-t{display:flex;align-items:baseline;gap:calc(8px*var(--u))}
.hl-t b{font-size:calc(19px*var(--u));font-weight:900;color:#fff;text-shadow:0 calc(2px*var(--u)) 0 var(--ink2)}
.hl-t em{font-style:normal;font-size:calc(12px*var(--u));font-weight:800;color:#ffd84a}
.hmleague > i{display:block;width:100%;height:calc(11px*var(--u));border:calc(2.5px*var(--u)) solid var(--ink2);border-radius:999px;background:linear-gradient(90deg,#ffd84a var(--p),#4a3a6a var(--p));box-shadow:0 0 0 calc(1px*var(--u)) rgba(255,255,255,.12);box-sizing:border-box}
.hmplay{display:grid;grid-template-columns:1fr 1.45fr 1fr;align-items:end;gap:calc(8px*var(--u))}
.hmbtn{all:unset;cursor:pointer;position:relative;box-sizing:border-box;display:grid;justify-items:center;align-content:center;gap:calc(2px*var(--u));height:calc(98px*var(--u));padding:calc(6px*var(--u));border:calc(3px*var(--u)) solid var(--ink2);border-radius:calc(20px*var(--u));box-shadow:0 calc(5px*var(--u)) 0 var(--ink2),inset 0 calc(3px*var(--u)) 0 rgba(255,255,255,.3);background:linear-gradient(180deg,rgba(255,255,255,.18) 0 18%,transparent 45%,rgba(0,0,0,.16)),var(--c);text-align:center}
.hmbtn b{font-weight:900;font-size:calc(16px*var(--u));color:#fff;line-height:1.1;text-shadow:0 calc(2px*var(--u)) 0 var(--ink2),calc(1px*var(--u)) 0 0 var(--ink2),calc(-1px*var(--u)) 0 0 var(--ink2)}
.hmbtn em{font-style:normal;font-size:calc(10.5px*var(--u));font-weight:800;color:#fff;opacity:.92}
.hmbtn > img,.hmbtn .trophy{width:calc(46px*var(--u));height:calc(40px*var(--u));object-fit:contain}
.hmbtn.b-onl{--c:#4aa3ff}
.hmbtn.b-onl.lock{--c:#8c86a0}
.hmbtn.b-onl.lock > img{filter:grayscale(.7)}
.hmbtn.b-main{--c:#ff5a4e;height:calc(118px*var(--u));border-radius:calc(24px*var(--u))}
.hmbtn.b-main b{font-size:calc(24px*var(--u));letter-spacing:-.01em}
.hmbtn.b-main svg{width:calc(34px*var(--u));height:calc(34px*var(--u))}
.hmbtn.b-tour{--c:#f3b22a}
.hmbtn .hb-tag{position:absolute;top:calc(-12px*var(--u));right:calc(-6px*var(--u));padding:calc(1px*var(--u)) calc(8px*var(--u));border-radius:999px;background:#ff5a4e;color:#fff;border:calc(2.5px*var(--u)) solid var(--ink2);font-style:normal;font-size:calc(11px*var(--u));font-weight:900;transform:rotate(-4deg)}
.hmbtn:active{transform:translateY(calc(3px*var(--u)));box-shadow:0 calc(2px*var(--u)) 0 var(--ink2)}
.hmbtn:focus-visible,.hmnav button:focus-visible,.hmprof:focus-visible,.hmleague:focus-visible{outline:3px solid #4aa3ff;outline-offset:2px}
.hmnav{display:grid;grid-template-columns:repeat(3,1fr);margin:calc(4px*var(--u)) calc(-16px*var(--u)) 0;padding:calc(6px*var(--u)) 0 calc(6px*var(--u) + env(safe-area-inset-bottom));background:#0f0a19;border-top:calc(3px*var(--u)) solid var(--ink2)}
.hmnav button{all:unset;cursor:pointer;display:grid;justify-items:center;gap:calc(1px*var(--u))}
.hmnav button > img,.hmnav button > .bimg{width:calc(44px*var(--u));height:calc(34px*var(--u));object-fit:contain}
.hmnav button > .bimg{width:calc(30px*var(--u));height:calc(30px*var(--u));margin:calc(2px*var(--u)) 0;border-radius:50%}
.hmnav span{font-size:calc(12.5px*var(--u));font-weight:900;color:#fff;text-shadow:0 calc(1.5px*var(--u)) 0 var(--ink2)}
.hmnav button:active{transform:translateY(calc(2px*var(--u)))}
@media (max-height:700px){.hmico .hi-t{width:calc(50px*var(--u));height:calc(50px*var(--u))}.hmcol{gap:calc(6px*var(--u))}.hmbtn{height:calc(82px*var(--u))}.hmbtn.b-main{height:calc(98px*var(--u))}.hmbtn > img,.hmbtn .trophy{height:calc(30px*var(--u))}.hl-t b{font-size:calc(16px*var(--u))}}
''')
rep("function renderHome() {\n  renderStage();\n", r"""/* 홈 그림(2026-12-05 대표님 「모든 이미지를 다은 시켜서 에셋 제작」): 다은 2차(원래 PIN CRASH 평면 카툰 스티커체) → assets/ui/*.webp */
const UIA = (n, cls = '') => `<img class="uia ${cls}" src="assets/ui/${n}.webp" alt="" draggable="false">`;
function homeMainHtml() {
  const S = STAGES[meta.stage];
  const done = S.tasks.filter(t => taskVal(t.id) >= t.need).length;
  const prog = S.tasks.length ? S.tasks.reduce((a, t) => a + Math.min(1, taskVal(t.id) / t.need), 0) / S.tasks.length : 1;
  const pp = passState(), lv = passLv(pp), ready = passReady(pp), T = typeof tourActive === 'function' ? tourActive() : null;
  const ico = (m, c, art, label, badge) => `<button class="hmico" data-m="${m}" style="--c:${c}"><span class="hi-t">${art}${badge ? `<b class="hi-b">${badge}</b>` : ''}</span><span class="hi-l">${label}</span></button>`;
  const svg = (inner, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
  // 아이콘·가운데 그림: 다은이 그린 그림 파일(UIA). 신속 경기는 원래 solo 그림 그대로
  const RANK = UIA('rank'), PKG = UIA('pkg'), CRAZY = UIA('crazy'), PRAC2 = UIA('practice'), PLAY = UIA('play');
  const bag0 = bagArr()[0] || curBall;
  return `<div class="hmstage"><div class="hmhero"><span class="hm-best"><span>BEST</span><b>${meta.best || 0}</b></span></div>`
    + `<div class="hmcol">${ico('rankboard', '#f3b22a', RANK, '랭킹')}${ico('pass', '#a06bff', `<span class="hi-lv">${UIA('pass')}<b>${lv}</b></span>`, '배틀패스', ready ? `${ready}` : '')}${ico('pkg', '#e8558f', PKG, '패키지')}</div>`
    + `<span></span>`
    + `<div class="hmcol">${ico('quick', '#4aa3ff', HART.solo, '신속 경기')}${ico('practice', '#3fbf6f', PRAC2, '연습 경기')}${ico('crazy', '#ff3d9a', CRAZY, '크레이지', 'NEW')}</div></div>`
    + `<button class="hmleague" data-m="grow" aria-label="성장 단계 보기"><span class="hl-t"><b>${S.name} 단계</b><em>${S.tasks.length ? `과제 ${done}/${S.tasks.length}` : '모든 단계 완료'}</em></span><i style="--p:${Math.round(prog * 100)}%"></i></button>`
    + `<div class="hmplay"><button class="hmbtn b-onl ${AUTH.user ? '' : 'lock'}" data-m="online"><span class="hb-band">${AUTH.user ? 'ONLINE' : 'ONLINE · 잠김'}</span>${HART.online}<b>온라인</b><em>${AUTH.user ? '랭크 · 대전' : '🔒 로그인 필요'}</em></button>`
    + `<button class="hmbtn b-main" data-m="game"><span class="hb-band">10 FRAMES</span>${PLAY}<b>일반 경기</b><em>10프레임</em></button>`
    + `<button class="hmbtn b-tour" data-m="tour">${T ? '<i class="hb-tag">진행 중</i>' : ''}<span class="hb-band">TOURNAMENT</span>${TROPHY}<b>토너먼트</b><em>16강 → 결승</em></button></div>`
    + `<nav class="hmnav" aria-label="홈 메뉴"><button data-m="bag">${ballIcon(bag0)}<span>가방</span></button><button data-m="shop">${HART.shop}<span>상점</span></button><button data-m="info">${HART.info}<span>내 정보</span></button></nav>`;
}
function renderHome() {
  renderStage();
  const hm = homeView === 'main';
  $('#menu').classList.toggle('hm', hm);
  $('#homeProf').hidden = !hm; $('#homeChat').hidden = !hm;
  if (hm) {
    $('#homeProf').innerHTML = `${avatarHtml(myAvatar())}<span><b>${esc(meta.nick)}</b><em>${AUTH.user ? `${rankTier(meta.rating)} · ${meta.rating}` : `${STAGES[meta.stage].name} 단계 · 게스트`}</em></span>`;
    if (!$('#homeChat svg')) $('#homeChat').insertAdjacentHTML('afterbegin', $('#chatFab svg').outerHTML);
    renderChatHead();
  }
""")
rep("""    body.innerHTML = `<div class="homebig">${HOME_BIG().map(m => homeCard(m).replace('hcard', 'hcard big')).join('')}</div>`
      + passCardHtml()
      + `<div class="homegrid two">${homeCard({ id: 'shop', role: 'amp', tag: 'SHOP', name: '상점', d: '볼 비교와 구매', art: 'shop' })}${homeCard({ id: 'info', role: 'choice', tag: 'MY INFO', name: '내 정보', d: '단계·기록·가방', art: 'info' })}</div>`;
""", "    body.innerHTML = homeMainHtml();\n")
rep("  else if (m === 'info') openInfo();\n});",
    "  else if (m === 'info') openInfo();\n"
    "  else if (m === 'rankboard') openRank();\n"
    "  else if (m === 'pass') openPass();\n"
    "  else if (m === 'chat') openChat();\n"
    "  else if (m === 'pkg') { shopFilter = 'event'; openShop(); }   // 패키지 = 상점 이벤트 탭(3볼백·이모티콘 팩 묶음)\n"
    "  else if (m === 'crazy') openSetup('crazy');\n"
    "  else if (m === 'rec' || m === 'grow' || m === 'bag' || m === 'profile') { infoTab = m === 'profile' ? 'pf' : m; openInfo(); }\n});")
rep("  const b = $('#chatBadge'); if (b) { b.hidden = !SOCIAL.unread; b.textContent = SOCIAL.unread > 9 ? '9+' : SOCIAL.unread; }\n",
    "  const b = $('#chatBadge'); if (b) { b.hidden = !SOCIAL.unread; b.textContent = SOCIAL.unread > 9 ? '9+' : SOCIAL.unread; }\n"
    "  const b2 = $('#hmChatN'); if (b2) { b2.hidden = !SOCIAL.unread; b2.textContent = SOCIAL.unread > 9 ? '9+' : SOCIAL.unread; }\n")
rep("  const fabOff = $('#menu').hidden || homeView !== 'main' || !$('#chat').hidden || ['#settings', '#rank', '#season', '#pass', '#dlg', '#online'].some(o => !$(o).hidden), fab = $('#chatFab');",
    "  const fabOff = true, fab = $('#chatFab');   // 홈 채팅은 위 줄 버튼(#homeChat)으로 옮겼어요")
rep("  const c = $('#passCard'); if (c && !$('#menu').hidden) c.outerHTML = passCardHtml();\n",
    "  const c = $('#passCard'); if (c && !$('#menu').hidden) c.outerHTML = passCardHtml();\n  if (!$('#menu').hidden && homeView === 'main') renderHome();   // 홈 배틀패스 아이콘(레벨·받을 보상) 갱신\n")

# 16) 경기 방식·레인 배정·오일 마름(2026-12-03 대표님 「게임 시작할 때 오픈으로 할지 리그로 할지 · 리그면 한 프레임마다 레인 번갈아
#     · 같은 하우스 패턴이라도 레인이 랜덤으로 배정(조금 더 돌 수도 밀릴 수도 같을 수도) · 치면 칠수록 드라이해지도록」)
#   경기 설정 화면에서 시작한 경기만(온라인·토너먼트·체험은 예전 그대로 — 온라인은 두 사람의 오일 계산이 같아야 해서)
rep("""      <section class="bsec" id="suSubWrap" hidden>""",
    """      <section class="bsec" id="suFmtWrap"><div class="shead"><span>경기 방식</span></div><div class="seg" id="suFmt"><button data-v="open">오픈</button><button data-v="league">리그</button></div><p class="pdesc2" id="suFmtDesc"></p></section>
      <section class="bsec" id="suSubWrap" hidden>""")
rep("let setup = { kind: 'game', sub: 'free', pattern: 'house', ball: 'spare', oilChange: false, spare: 0, spareRandom: false };",
    "let setup = { kind: 'game', sub: 'free', pattern: 'house', ball: 'spare', oilChange: true, spare: 0, spareRandom: false, fmt: settings.fmt === 'league' ? 'league' : 'open' };")
rep("  $('#suSubWrap').hidden = k !== 'practice';\n",
    "  $('#suSubWrap').hidden = k !== 'practice';\n"
    "  $('#suFmtWrap').hidden = k === 'practice';\n"
    "  $('#suFmt').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === setup.fmt)));\n"
    "  $('#suFmtDesc').textContent = setup.fmt === 'league' ? '이웃한 두 레인을 한 프레임씩 번갈아 쳐요. 같은 패턴이라도 레인마다 오일이 조금씩 달라요' : '배정받은 레인 하나에서 끝까지 쳐요. 같은 패턴이라도 레인마다 오일이 조금씩 달라요';\n")
rep("  $('#suOilWrap').hidden = !meta.oilChange || spareMode;\n",
    "  $('#suOilWrap').hidden = true;   // 오일은 언제나 던질수록 말라요(켜고 끄기 없음)\n")
rep("$('#suSub').addEventListener('click',",
    "$('#suFmt').addEventListener('click', e => { const v = e.target.dataset && e.target.dataset.v; if (!v) return; setup.fmt = settings.fmt = v; saveSettings(); audio.tick(); renderSetup(); });\n$('#suSub').addEventListener('click',")
rep("  newSession(kind, { pattern: setup.pattern, ball: setup.ball, oilChange: setup.oilChange, spare: sp, frames: k === 'quick' ? 5 : 10 });\n",
    "  newSession(kind, { pattern: setup.pattern, ball: setup.ball, oilChange: true, spare: sp, frames: k === 'quick' ? 5 : 10, lanes: kind === 'game' && setup.fmt === 'league' ? 2 : 1 });\n")
rep("""  banner(kind === 'game' ? (k === 'quick' ? '신속 경기' : '1프레임') : kind === 'practice' ? '연습' : SPARES[sp].name, `${PATTERNS[setup.pattern].name} · ${BALLS[curBall].name}${kind === 'spare' ? ' · ' + SPARES[sp].tip : ''}`);\n""",
    """  banner(kind === 'game' ? (k === 'quick' ? '신속 경기' : '1프레임') : kind === 'practice' ? '연습' : SPARES[sp].name, `${laneTxt(session)}${PATTERNS[setup.pattern].name} · ${BALLS[curBall].name}${kind === 'spare' ? ' · ' + SPARES[sp].tip : ''}`);\n""")
rep("/* ================= 세션 ================= */\n", r"""/* ================= 레인 배정 =================
  같은 패턴이라도 레인마다 오일 양·길이·바깥 마름이 조금씩 달라요: 더 도는 레인(오일 적고 짧음) · 보통 · 밀리는 레인(많고 길음)이 1/3씩.
  리그는 이웃한 두 레인(홀수·짝수)을 프레임마다 번갈아, 레인마다 오일이 따로 말라요 */
const LANE_KIND = [
  { k: 'hook', vol: [0.86, 0.93], len: [-2, -1], out: [0.8, 0.9] },
  { k: 'even', vol: [0.96, 1.04], len: [0, 0], out: [0.95, 1.05] },
  { k: 'push', vol: [1.08, 1.18], len: [1, 3], out: [1.12, 1.3] },
];
function laneOil(pat, c, grid) {
  const P = PATTERNS[pat];
  PHYS.fillOil(grid, { len: P.len + c.len, amount: b => P.amount(b) * c.vol * (b <= 7 || b >= 33 ? c.out : 1) });
  return grid;
}
function makeLanes(pat, n) {
  const r = a => a[0] + (a[1] - a[0]) * Math.random();
  const no0 = n === 2 ? 3 + 2 * Math.floor(Math.random() * 5) : 3 + Math.floor(Math.random() * 11);   // 3~13번(양옆에 레인이 둘씩 보이니 1·2번은 없음, 2026-12-03 대표님). 리그는 3·4 ~ 11·12
  return Array.from({ length: n }, (_, i) => {
    const K = LANE_KIND[Math.floor(Math.random() * LANE_KIND.length)], c = { k: K.k, vol: +r(K.vol).toFixed(3), len: Math.round(r(K.len)), out: +r(K.out).toFixed(3) };
    return { no: no0 + i, c, oil: laneOil(pat, c, new Float32Array(PHYS.OIL_COLS * PHYS.OIL_ROWS)) };
  });
}
const laneNow = S => S && S.lanes && S.lanes.length ? S.lanes[S.lanes.length > 1 ? S.fi % 2 : 0] : null;
const laneTxt = S => S && S.lanes ? `${S.lanes.map(l => l.no).join('·')}번 레인 · ` : '';
/* ================= 세션 ================= */
""")
rep("  fixBag(); if (!canUseBall(curBall)) curBall = bagArr()[0];\n",
    "  if (opts.lanes) { session.lanes = makeLanes(pat, opts.lanes); session.oil = session.lanes[0].oil; }\n"
    "  fixBag(); if (!canUseBall(curBall)) curBall = bagArr()[0];\n")
rep("    if (frameDone) S.fi++;\n    if (S.online) netProgress();\n",
    "    if (frameDone) S.fi++;\n"
    "    if (frameDone && S.lanes && S.lanes.length > 1 && S.fi < S.n) { const LN = laneNow(S); S.oil = LN.oil; toast(`${LN.no}번 레인으로 옮겨요`); }   // 리그: 다음 프레임은 옆 레인\n"
    "    if (S.online) netProgress();\n")
# 오일 마름: 공이 지나간 보드와 양옆 2보드까지(가운데 가장 많이). 온라인은 두 사람 계산이 같아야 해서 예전 그대로(한 보드)
rep("function oilWear(path, absorb) {", "const WEAR_W = [[0, 1], [-1, 0.55], [1, 0.55], [-2, 0.2], [2, 0.2]];\nfunction oilWear(path, absorb, wide) {")
rep("""    const take = g[i] * 0.012 * absorb;
    g[i] -= take;
    const j = i + 4 * C;                       // 4피트 뒤로 밀림(캐리다운)
    if (j < C * Rw) g[j] = Math.min(1.2, g[j] + take * 0.35);
""", """    for (const [o, w] of wide ? WEAR_W : WEAR_W.slice(0, 1)) {
      const c = i % C + o; if (c < 0 || c >= C) continue;
      const ii = i + o, take = g[ii] * 0.012 * absorb * w;
      g[ii] -= take;
      const j = ii + 4 * C;                      // 4피트 뒤로 밀림(캐리다운)
      if (j < C * Rw) g[j] = Math.min(1.2, g[j] + take * 0.35);
    }
""")
rep("  if (session.oilChange) oilWear(sim.path, BALLS[L.ball].absorb);\n",
    "  if (session.oilChange) oilWear(sim.path, BALLS[L.ball].absorb, !session.online);\n")
rep("unlock: { balls: [], patterns: ['long'], oilChange: true } },", "unlock: { balls: [], patterns: ['long'] } },")
rep("${PATTERNS[S.pattern].len}ft${S.oilChange ? ' · 오일 변화' : ''}`;",
    "${PATTERNS[S.pattern].len}ft${laneNow(S) ? ` · ${laneNow(S).no}번 레인` : S.oilChange ? ' · 오일 변화' : ''}`;")
rep("function resetOil() { PHYS.fillOil(session.oil, PATTERNS[session.pattern]); makeOilMapTex();",
    "function resetOil() { const LN = laneNow(session); if (LN) laneOil(session.pattern, LN.c, session.oil); else PHYS.fillOil(session.oil, PATTERNS[session.pattern]); makeOilMapTex();")
# 이어하기: 레인(번호·상태·말라 간 오일)도 저장
rep("mode: S.mode, spareRandom: S.spareRandom,\n",
    "mode: S.mode, spareRandom: S.spareRandom, lanes: S.lanes ? S.lanes.map(l => ({ no: l.no, c: l.c, oil: Array.from(l.oil, x => Math.round(x * 1000) / 1000) })) : null,\n")
rep("      Object.assign(session, S, { oil: Float32Array.from(S.oil) });\n",
    "      Object.assign(session, S, { oil: Float32Array.from(S.oil) });\n"
    "      if (S.lanes) { session.lanes = S.lanes.map(l => ({ no: l.no, c: l.c, oil: Float32Array.from(l.oil) })); session.oil = laneNow(session).oil; } else session.lanes = null;\n")


# 17) 엄지 타이밍(2026-12-03 대표님 A안): 클래식·크랭커만. 놓는 점을 지나는 순간이 손가락이 가장 빠른 때에서 벗어나면
#   늦음(가장 빠른 때가 지나고 느려지는 중에 놓음) = 엄지 걸림: 안쪽으로 당겨지고 RPM 줄어요
#   이름(놓는 점을 지난 뒤에 더 빨라짐) = 엄지 빠짐: 공이 일찍 떨어져 속도·RPM 줄고 바깥으로 밀려요
#   맞는 폭 = PERFECT 폭 × 스타일 thumb(클래식 1.6, 크랭커 1.15). 투핸드·덤리스는 엄지가 없어 판정 없음
rep("    sp *= rand(0.97, 1.0);\n  }\n  lastDepth = s.depth;\n", r"""    sp *= rand(0.97, 1.0);
  }
  const TH = thumbJudge(s, crossT); let rpmK = 1;
  if (TH && TH.k === 'hang') { err -= settings.hand * (0.4 + 1.1 * TH.sev) * Math.PI / 180; rpmK = 1 - (0.12 + 0.18 * TH.sev); }
  else if (TH && TH.k === 'drop') { err += settings.hand * (0.3 + 0.9 * TH.sev) * Math.PI / 180; rpmK = 1 - (0.08 + 0.12 * TH.sev); sp *= 1 - (0.03 + 0.05 * TH.sev); }
  lastDepth = s.depth;
""")
rep("  throwBall({ speed: sp, rpm: g.rpm, axis: g.axis, perfect, err });",
    "  throwBall({ speed: sp, rpm: g.rpm * rpmK, axis: g.axis, perfect, err, thumb: TH && TH.k });")
rep("function releaseSwing(crossT) {\n", r"""const THUMB_TXT = { clean: '엄지 클린', hang: '엄지 걸림', drop: '엄지 빠짐' };
function thumbJudge(s, crossT) {
  const TW = STYLES[curStyle()].thumb; if (!TW) return null;
  const W = perfectWin() * TW, late = crossT - s.peak.t;
  const early = s.pk2 && s.pk2.v > s.peak.v * 1.1 ? s.pk2.t - crossT : 0;   // 놓은 뒤에 10% 넘게 더 빨라졌으면 일찍 놓은 것
  if (late > W && late >= early) return { k: 'hang', sev: clamp((late - W) / (1.5 * W), 0, 1) };
  if (early > W) return { k: 'drop', sev: clamp((early - W) / (1.5 * W), 0, 1) };
  return { k: 'clean', sev: 0 };
}
function releaseSwing(crossT) {
""")
rep("axis: Math.round(p.axis), ball: curBall,", "axis: Math.round(p.axis), thumb: p.thumb || null, ball: curBall,")
rep("if (p.perfect) { const f = $('#flash');",
    "if (p.thumb === 'hang' || p.thumb === 'drop') { spawnPop(p.thumb === 'hang' ? '엄지 걸림' : '엄지 빠짐', ballX, 10, 20, '#ff6a78', false); haptic([20, 30, 20]); }\n  if (p.perfect) { const f = $('#flash');")
rep("${L.perfect ? ' · PERFECT' : ''}` : '';",
    "${L.perfect ? ' · PERFECT' : ''}${L.thumb ? ' · ' + THUMB_TXT[L.thumb] : ''}` : '';")

# 18) 두 레인(2026-12-03 대표님 「실제로 레인 2개를 사용하도록 해줘. 리턴기를 중앙에 두고」)
#   치는 레인은 물리 계산 때문에 늘 x=0. 짝 레인은 리턴기 건너편 PAIR_D(70인치) 옆에 거터·덮개·킥백·데크·핀까지 갖춰 세워요.
#   짝은 홀수(왼쪽)·짝수(오른쪽): 홀수 레인이면 리턴기·짝 레인이 오른쪽, 짝수(또는 번호 없는 온라인·토너먼트)면 왼쪽.
#   리그에서 옆 레인으로 옮기면 세상을 PAIR_D만큼 옮기고(볼러·카메라도 같이 옮겨 화면이 튀지 않게) 볼러가 리턴기 앞을 돌아 걸어가요
rep("const PIN_R = 2.39, PIN_H = 15, BALL_R = 4.25, GUT = 9.25, BASE_LW = 41.5, SPACING = 12;\n",
    "const PIN_R = 2.39, PIN_H = 15, BALL_R = 4.25, GUT = 9.25, BASE_LW = 41.5, SPACING = 12;\n"
    "const PAIR_D = BASE_LW + GUT * 2 + 10;   // 이웃 레인 가운데 사이 거리(덮개 10인치를 함께 써요). 리턴기는 그 한가운데\n")
rep("let oilMapMesh = null, oilMapTex = null, oilMapOn = false, pinMeshes = {};\n",
    "let oilMapMesh = null, oilMapTex = null, oilMapOn = false, pinMeshes = {}, LANEK = {}, npcSlots = [-1, 2];\n")
rep("  deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0.06, -(LANE_MAIN_END + deckLen / 2)); deck.receiveShadow = true; stageGroup.add(deck);\n",
    "  const kit = new THREE.Group(); kit.name = 'laneKit'; stageGroup.add(kit);   // 레인 한 개의 틀(어프로치·거터·덮개·킥백·데크·핏·마스킹): 짝 레인·옆 레인은 이걸 복제해요\n"
    "  deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0.06, -(LANE_MAIN_END + deckLen / 2)); deck.receiveShadow = true; kit.add(deck);\n")
rep("  const apMat = TM({ color: 0xd9a46a }), apW = half + GUT * 2 + 10;   // 어프로치 바닥: 레인 옆 → 옆 레인 시작까지\n",
    "  const apMat = TM({ color: 0xd9a46a }), apW = PAIR_D / 2;   // 어프로치 바닥: 레인 옆 → 옆 레인과의 한가운데(리턴기 자리)까지\n")
rep("ap.receiveShadow = true; stageGroup.add(ap);\n", "ap.receiveShadow = true; kit.add(ap);\n")
rep("gut.receiveShadow = true; stageGroup.add(gut);\n", "gut.receiveShadow = true; kit.add(gut);\n")
rep("    cap.position.set(side * (half + GUT + 5), 1.5, -(lenG / 2)); stageGroup.add(cap);\n", "    cap.position.set(side * (half + GUT + 5), 1.5, -(lenG / 2)); kit.add(cap);\n")
rep("kb.receiveShadow = true; stageGroup.add(kb);\n", "kb.receiveShadow = true; kit.add(kb);\n")
rep("""    const nx = side * (half + GUT * 2 + 10 + BASE_LW / 2);
    const nl = new THREE.Mesh(new THREE.PlaneGeometry(BASE_LW, len), sideMat);
    nl.rotation.x = -Math.PI / 2; nl.position.set(nx, 0, -(LANE_Y0 + len / 2)); stageGroup.add(nl);
    for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) { const pm = new THREE.Mesh(pinGeo, pinMats.normal); addOutline(pm, outlineMat); pm.position.set(nx + (c - r / 2) * 12, 0, -(LANE_LEN + r * 10.4)); stageGroup.add(pm); }
""", "")
rep("  pit.position.set(0, 17, -(YB + 2)); stageGroup.add(pit);\n", "  pit.position.set(0, 17, -(YB + 2)); kit.add(pit);\n")
rep("  maskMesh.position.set(0, 42 + MH / 2, -(YB + 3)); stageGroup.add(maskMesh);\n", "  maskMesh.position.set(0, 42 + MH / 2, -(YB + 3)); maskMesh.name = 'mask'; kit.add(maskMesh);\n")
rep("neon.position.set(0, 42 + MH + 3, -(YB + 2)); stageGroup.add(neon);\n",
    "neon.position.set(0, 42 + MH + 3, -(YB + 2)); neon.name = 'neon'; kit.add(neon);\n"
    "  // 다른 레인 5개(자리 번호 k: 레인 가운데 = k·rs·PAIR_D, 1 = 짝 레인, -1·-2 / 2·3 = 옆 쌍): 틀을 복제하고 레인 바닥·세워 둔 핀 10개를 얹어요. 마스킹·네온은 겹치는 곳이 깜빡이지 않게 조금씩 뒤로\n"
    "  const pinsG = new THREE.Group();\n"
    "  for (let i = 1; i <= 10; i++) { const [x, y] = PHYS.PIN_SPOTS[i], pm = new THREE.Mesh(pinGeo, pinMats.normal); pm.castShadow = true; addOutline(pm, outlineMat); pm.position.set(x, 0, -(LANE_LEN + y)); pinsG.add(pm); }\n"
    "  LANEK = {}; [1, -1, 2, -2, 3].forEach((k, i) => {\n"
    "    const g = kit.clone(), sf = new THREE.Mesh(laneMesh.geometry, laneMat), pins = pinsG.clone();\n"
    "    sf.rotation.x = -Math.PI / 2; sf.position.copy(laneMesh.position); sf.scale.x = lane.w; sf.receiveShadow = true; sf.renderOrder = 1; g.add(sf, pins);\n"
    "    for (const o of g.children) if (o.name === 'mask' || o.name === 'neon') o.position.z -= 0.4 * (i + 1);\n"
    "    stageGroup.add(g); LANEK[k] = { g, pins };\n"
    "  });\n"
    "  placeLanes(BOWLER.retSide);\n")
rep("function startRoll() {\n  freshSim(session.rack, session.oil);\n",
    r"""// 짝 레인·옆 레인 자리: rs = 리턴기 쪽(-1 왼쪽, +1 오른쪽). 짝 레인은 리턴기 건너편, 나머지 둘은 반대편·짝 레인 너머
// 리턴기: 내 쌍은 rs·PAIR_D/2, 옆 쌍은 -1.5·rs·PAIR_D와 2.5·rs·PAIR_D. 다른 레인 볼러는 npcSlots 레인(옆 쌍의 안쪽 레인)에서 그 쌍의 리턴기를 써요
function placeLanes(rs) {
  for (const k in LANEK) LANEK[k].g.position.x = k * rs * PAIR_D;
  const retOf = k => (k < 0 ? k - 0.5 : k + 0.5) * rs * PAIR_D;
  BOWLER.setNpcLanes(npcSlots.map(k => LANEK[k] && { lx: k * rs * PAIR_D, rx: retOf(k), pins: LANEK[k].pins }).filter(Boolean), [-1.5 * rs * PAIR_D, 2.5 * rs * PAIR_D]);
}
// 리그에서 레인을 옮기면 세상이 옆으로 PAIR_D만큼 가서, 자리 k에 있던 레인은 자리 1-k가 돼요(핀·다른 볼러가 끊기지 않게 그대로 따라가요)
function remapLanes() { const o = LANEK; LANEK = { 1: o[1] }; for (const k of [-2, -1, 2, 3]) if (o[k]) LANEK[1 - k] = o[k]; npcSlots = npcSlots.map(k => 1 - k); }
let laneSideSess = null, laneSideNo = null;
function syncLaneSide() {
  const LN = laneNow(session), rs = LN ? (LN.no % 2 ? 1 : -1) : -1;   // 홀수 = 짝의 왼쪽 레인 → 리턴기가 오른쪽
  // 같은 경기에서 레인이 바뀌면(리그): 옛 짝 레인이 새 치는 레인이 되도록 세상을 옮겨요. 볼러·카메라도 같은 만큼 옮겨 제자리에 보이고, 볼러는 리턴기 앞을 돌아 걸어와요
  const moved = laneSideSess === session && LN && laneSideNo != null && LN.no !== laneSideNo && rs !== BOWLER.retSide;
  const shift = moved ? -BOWLER.retSide * PAIR_D : 0;
  // 카메라는 옛 레인에서 미끄러져 오지 않고 바로 새 레인을 비춰요(2026-12-09 「걸어서 레인 바꾸는 애니메이션 제거」)
  if (shift) remapLanes();
  BOWLER.setSide(rs, shift, moved);
  placeLanes(rs);
  laneSideSess = session; laneSideNo = LN ? LN.no : null;
}
function startRoll() {
  syncLaneSide();
  freshSim(session.rack, session.oil);
""")
rep("    if (pk > 0) { pos = T3(cx + side - 20 * pk, -CAM_BACK + 25 * pk, CAM_H); look.x -= 85 * pk; k = 6; }\n",
    "    if (pk > 0) { const rs = BOWLER.retSide, cw = BOWLER.camX; pos = T3(cx + side + (5 * rs - side) * pk + cw, -CAM_BACK + 25 * pk, CAM_H); look.x += rs * 85 * pk + cw; k = 6; }   // 리턴기 쪽으로(왼쪽·오른쪽 거울로 같은 구도, 옆 레인에서 걸어오면 볼러를 따라)\n")

# 19) 공이 핏 쿠션에 맞고 튕겨 핀 데크 쪽으로 되돌아오던 것(2026-12-03 대표님 「가끔 공이 튕겨서 앞으로 나올 때가 있는데 고쳐줘」)
#   무작위 투구 120번 중 절반 넘게 최대 42인치까지 되튐. 핏에 들어간 공은 앞(파울 선 쪽)으로 못 움직이게 해요
rep("        if (B.state === 'pit') { if (t.y < PIT_Y + BALL_R) {",
    "        if (B.state === 'pit' && v.z > 0) { B.body.setLinvel({ x: v.x * 0.3, y: v.y, z: 0 }, true); }   // 쿠션에 맞고 되튀지 않게\n"
    "        if (B.state === 'pit') { if (t.y < PIT_Y + BALL_R) {")

# 20) 공 광택(2026-12-03 대표님 「우레탄 제외하고는 공에 광택 넣어줘」): 툰 재질에 또렷한 하이라이트 점 + 가장자리 반사를 더해요.
#   세기 GLOSS(커버 종류): 플라스틱·펄 1, 하이브리드 0.85, 솔리드 0.7, 우레탄 0(무광). 재질마다 userData.gU 값만 바꿔요(다시 컴파일 없음)
rep("const TM = (o = {}) => new THREE.MeshToonMaterial(Object.assign({ gradientMap: toonGrad }, o));\n",
    "const TM = (o = {}) => new THREE.MeshToonMaterial(Object.assign({ gradientMap: toonGrad }, o));\n"
    "const GLOSS = { plastic: 1, pearl: 1, hybrid: 0.85, solid: 0.7, urethane: 0 };\n"
    "const GLOSS_GLSL = `{ vec3 gN = normalize(normal), gV = normalize(vViewPosition), gH = normalize(normalize(vec3(-0.35, 0.75, 0.55)) + gV), gH2 = normalize(normalize(vec3(0.6, 0.35, 0.7)) + gV);\\n"
    "  float gs = smoothstep(0.8, 0.9, pow(max(dot(gN, gH), 0.0), 28.0)), gs2 = smoothstep(0.55, 0.75, pow(max(dot(gN, gH2), 0.0), 60.0)) * 0.45, gf = pow(1.0 - max(dot(gN, gV), 0.0), 3.0);\\n"
    "  outgoingLight = mix(outgoingLight, vec3(1.0), uGloss * (gs * 0.85 + gs2)) + uGloss * gf * 0.22 * vec3(0.9, 0.95, 1.0); }`;\n"
    "function glossMat(m) { const u = m.userData.gU = { value: 0 }; m.onBeforeCompile = sh => { sh.uniforms.uGloss = u; sh.fragmentShader = 'uniform float uGloss;\\n' + sh.fragmentShader.replace('#include <opaque_fragment>', GLOSS_GLSL + '\\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'ballGloss'; return m; }\n"
    "function setGloss(m, id) { if (m && m.userData.gU) { const t = (BALLS[id] || {}).type; m.userData.gU.value = t in GLOSS ? GLOSS[t] : 0.7; } }\n")
rep("  ballMat = TM({});\n  ghostMat = ballMat.clone(); ghostMat.transparent = true; ghostMat.opacity = 0.4;\n",
    "  ballMat = glossMat(TM({}));\n  ghostMat = glossMat(TM({})); ghostMat.transparent = true; ghostMat.opacity = 0.4;\n")
rep("  ghostMat.map = tex; ghostMat.needsUpdate = true;\n",
    "  ghostMat.map = tex; ghostMat.needsUpdate = true;\n  setGloss(ballMat, id); setGloss(ghostMat, id);\n")
rep("      const mat = TM({});\n      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mat);\n",
    "      const mat = glossMat(TM({}));\n      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mat);\n")
rep("    P.mat.map = ballTexOf(id); P.mat.needsUpdate = true;\n",
    "    P.mat.map = ballTexOf(id); P.mat.needsUpdate = true; setGloss(P.mat, id);\n")

# 21) 핀 위 스크린(PIN CRASH 마스킹 판·네온 줄)을 없애고, 검은 벽에 레인마다 큰 흰 기울임 레인 번호(처음엔 참고 사진처럼 밝은 벽·검은 숫자 → 대표님 「기존 검정 화면에 흰 숫자로」)(2026-12-03 대표님 「앞쪽에 스크린 없애고, 레퍼런스 이미지처럼 레인 번호」)
#   번호: 치는 레인(x=0) = 지금 레인 번호 N, 자리 k(x = k·rs·PAIR_D)의 레인 = N + k·rs(왼쪽→오른쪽으로 커져요). 레인 번호 없는 세션은 7·8번
rep("  maskMesh.position.set(0, 42 + MH / 2, -(YB + 3)); maskMesh.name = 'mask'; kit.add(maskMesh);\n",
    "  maskMesh.position.set(0, 42 + MH / 2, -(YB + 3)); maskMesh.name = 'mask'; maskMesh.visible = false; kit.add(maskMesh);\n")
rep("neon.position.set(0, 42 + MH + 3, -(YB + 2)); neon.name = 'neon'; kit.add(neon);\n",
    "neon.position.set(0, 42 + MH + 3, -(YB + 2)); neon.name = 'neon'; neon.visible = false; kit.add(neon);\n"
    "  { const SZ = -(lane.headY - 14);   // 핀 바로 앞 위에 걸린 가림막(번호 벽): 핀세터(스위프·테이블)가 이 뒤에 숨어 있다가 아래로 나와요(2026-12-03 「핀세터가 레인 간판 앞에서 나오는데 뒤에서 나오도록」)\n"
    "    const band = new THREE.Mesh(new THREE.PlaneGeometry(PAIR_D * 9, 110), new THREE.MeshBasicMaterial({ color: 0x0b0b0e, fog: false }));\n"
    "    band.position.set(0, 36 + 55, SZ); band.name = 'signWall'; stageGroup.add(band);\n"
    "    const edge = new THREE.Mesh(new THREE.PlaneGeometry(PAIR_D * 9, 2.2), new THREE.MeshBasicMaterial({ color: 0x2a2a30 })); edge.position.set(0, 37, SZ + 0.1); stageGroup.add(edge);\n"
    "    LANE_SIGN.z = SZ + 0.3; LANE_SIGN.y = 36 + 24; }\n")
rep("function placeLanes(rs) {\n  for (const k in LANEK) LANEK[k].g.position.x = k * rs * PAIR_D;\n",
    "const LANE_SIGN = { m: [], z: 0, y: 0 };\n"
    "function laneSignTex(n) {\n"
    "  return canvasTex(256, 160, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'italic 900 136px system-ui, \"Arial Black\", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 6); });\n"
    "}\n"
    "function placeSigns(rs) {\n"
    "  if (!LANE_SIGN.z) return;\n"
    "  const LN = laneNow(session), N = LN ? LN.no : rs > 0 ? 7 : 8;\n"
    "  [0, 1, -1, 2, -2, 3, -3].forEach((k, i) => {\n"
    "    let m = LANE_SIGN.m[i];\n"
    "    if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(58, 36), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 3; stageGroup.add(m); LANE_SIGN.m[i] = m; }\n"
    "    const no = N + k * rs;\n"
    "    m.visible = no >= 1 && (k === 0 || !!LANEK[k]);   // 실제 레인이 있는 자리(치는 레인 + 다른 레인 5개)에만\n"
    "    if (m.visible && m.userData.no !== no) { m.userData.no = no; if (m.material.map) m.material.map.dispose(); m.material.map = laneSignTex(no); m.material.needsUpdate = true; }\n"
    "    m.position.set(k * rs * PAIR_D, LANE_SIGN.y, LANE_SIGN.z);\n"
    "  });\n"
    "}\n"
    "function placeLanes(rs) {\n  for (const k in LANEK) LANEK[k].g.position.x = k * rs * PAIR_D;\n  placeSigns(rs);\n")

# 22) 핀 광택·분홍 네온 막대 제거(2026-12-03 대표님 「볼링핀에도 광택 줘. 그리고 레인에 보이는 핑크색 선 없애줘」)
#   핀 재질 전부(pinMats: 내 레인·짝 레인·다른 레인·핀세터 테이블 핀이 같이 씀)에 공과 같은 광택(세기 0.8). 분홍 선 = 뒤쪽 벽 양옆 세로 네온 막대(backNeonMat) → 숨김
rep("  pinGroup = new THREE.Group(); scene.add(pinGroup);\n",
    "  for (const k in pinMats) { glossMat(pinMats[k], PIN_GLOSS_GLSL, 'pinGloss'); pinMats[k].userData.gU.value = 1; }   // 핀 광택(세로로 선 원통이라 앞쪽 빛의 세로 하이라이트)\n  pinGroup = new THREE.Group(); scene.add(pinGroup);\n")
rep("backNeonMat); nb.position.set(side * ((lane.w + GUT * 2 + 70) / 2 + 30), 95, -(YB + 2)); stageGroup.add(nb); }",
    "backNeonMat); nb.position.set(side * ((lane.w + GUT * 2 + 70) / 2 + 30), 95, -(YB + 2)); nb.visible = false; stageGroup.add(nb); }")

# 23) 핀 맞고 공이 앞으로 나오던 것(2026-12-03 「여전히 핀 맞고 공이 앞으로 나오는 버그」): 흔히 남는 핀을 버티게 할 때 그 핀의 앞뒤·좌우 이동을 잠가서,
#   공이 그 핀에 맞으면 벽처럼 튕겨 나왔음(놓아주기는 부딪힌 뒤에야 됨). → 공이 닿기 직전(다음 3스텝 거리 안)에 미리 풀어요.
#   안전장치: 핀에 맞은 뒤 레인·데크 위에서 공이 파울 선 쪽(+z)으로 움직이면 천천히 앞으로 가게 돌려요
rep("      ballFloor();\n      world.step(queue);\n",
    "      if (sim.ball && sim.stub.length) { const bt = sim.ball.body.translation(), bv = sim.ball.body.linvel(), reach = BALL_R + 0.065 + Math.hypot(bv.x, bv.z) * DT * 3; for (const id of sim.stub.slice()) { const p = sim.pins.find(q => q.id === id); if (!p) continue; const t = p.body.translation(); if (Math.hypot(t.x - bt.x, t.z - bt.z) < reach) releaseStub(p); } }\n"
    "      ballFloor();\n      world.step(queue);\n"
    "      if (sim.ball && sim.zone && sim.ball.state !== 'pit') { const bv = sim.ball.body.linvel(); if (bv.z > 0) sim.ball.body.setLinvel({ x: bv.x, y: bv.y, z: -Math.max(0.3, bv.z * 0.3) }, true); }\n")

# 24) 레인 광택(2026-12-03 「레인에도 광택줘」): 코팅된 레인처럼 멀리(비스듬히 볼수록) 반짝이고 천장 조명이 길게 비쳐요
rep("function glossMat(m) { const u = m.userData.gU = { value: 0 }; m.onBeforeCompile = sh => { sh.uniforms.uGloss = u; sh.fragmentShader = 'uniform float uGloss;\\n' + sh.fragmentShader.replace('#include <opaque_fragment>', GLOSS_GLSL + '\\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'ballGloss'; return m; }\n",
    "function glossMat(m, glsl = GLOSS_GLSL, key = 'ballGloss') { const u = m.userData.gU = { value: 0 }; m.onBeforeCompile = sh => { sh.uniforms.uGloss = u; sh.fragmentShader = 'uniform float uGloss;\\n' + sh.fragmentShader.replace('#include <opaque_fragment>', glsl + '\\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => key; return m; }\n"
    "const PIN_GLOSS_GLSL = `{ vec3 gN = normalize(normal), gV = normalize(vViewPosition), gH = normalize(normalize(vec3(-0.5, 0.35, 0.8)) + gV), gH2 = normalize(normalize(vec3(0.55, 0.25, 0.8)) + gV);\\n"
    "  float gs = smoothstep(0.55, 0.8, pow(max(dot(gN, gH), 0.0), 30.0)), gs2 = smoothstep(0.4, 0.7, pow(max(dot(gN, gH2), 0.0), 40.0)) * 0.4, gf = pow(1.0 - max(dot(gN, gV), 0.0), 3.0);\\n"
    "  outgoingLight = mix(outgoingLight, vec3(1.0), uGloss * (gs * 0.75 + gs2)) + uGloss * gf * 0.12 * vec3(1.0); }`;\n"
    "const LANE_GLOSS_GLSL = `{ vec3 gN = normalize(normal), gV = normalize(vViewPosition);\\n"
    "  vec3 wp = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz, wr = normalize(wp - cameraPosition); wr.y = -wr.y;\\n"
    "  float F = (0.05 + 0.75 * pow(1.0 - max(dot(gN, gV), 0.0), 5.0)) * (1.0 - smoothstep(-1.0, 1.0, wp.z));   // 파울 선(z 0) 뒤 어프로치는 광택 없음\\n"
    "  float lt = 0.0;\\n"
    "  if (wr.y > 0.02) { float t = (230.0 - wp.y) / wr.y; vec2 h = wp.xz + wr.xz * t; float ax = abs(mod(h.x + 35.0, 70.0) - 35.0), az = abs(mod(h.y + 4000.0, 170.0) - 85.0); lt = (1.0 - smoothstep(7.0, 13.0, ax)) * (1.0 - smoothstep(30.0, 40.0, az)) * smoothstep(-1400.0, -200.0, h.y); }\\n"
    "  vec4 ru = reflM * vec4(wp, 1.0); vec3 rc = texture2D(tRefl, ru.xy / ru.w).rgb * (1.0 - smoothstep(-420.0, -220.0, wp.z));   // 거울 반사는 핀 쪽 먼 구간만(가까운 곳은 위쪽 물체가 하얀 가로줄로 비쳤음)\\n"
    "  outgoingLight = outgoingLight * (1.0 - F * uRefl * 0.55) + uGloss * (rc * F * uRefl * 1.4 + lt * 1.5 * F * vec3(1.0, 0.95, 0.85)); }`;\n")
rep("  laneMat = TM({ emissive: 0xffffff, emissiveIntensity: 0 });\n",
    "  laneMat = TM({ emissive: 0xffffff, emissiveIntensity: 0 }); glossMat(laneMat, LANE_GLOSS_GLSL, 'laneGloss'); laneMat.userData.gU.value = 1;\n")

# 26) 레인 반사·검은 화살표(2026-12-03 「레인은 광택이 없어 보이고 에이밍 스팟만 흐려짐. 스팟·화살표 검정으로 잘 보이게, 레인은 빛 반사되게」)
#   24번의 가장자리 밝히기가 멀리 있는 표시를 하얗게 덮었음 → 뺌. 대신 ① 원본에 있던(꺼져 있던) 거울 반사판(Reflector)을 켜서 그 그림을 레인 재질이 직접 읽어
#   핀·공·볼러가 비치게(품질 낮음이면 끔), ② 천장 조명(레인마다 위 230인치, 170인치 간격)이 비친 밝은 띠. 반사판이 그릴 땐 레인을 잠깐 숨겨 자기 자신을 읽지 않게.
#   핀 위 조명 띠(가로)는 뺌, 천장 조명 반사(레인 따라 세로 줄)는 남김. 거울 반사는 z < -220부터 서서히(-420에서 다) — 파울 선 근처에서 하얀 가로줄로 비쳤음
#   (2026-12-03 「가로로 번쩍이는 효과도 없애줘」→「가로띠는 계속 있고 세로가 없어짐」)
#   어프로치(파울 선 뒤, z > 0)는 광택·반사 없음(2026-12-03 「어프로치는 광택 없애줘」): F에 파울 선 기준 계단을 곱함
#   화살표·스팟은 빨강 → 검정, 크기 키움(화살표 폭 0.85 → 1.1보드, 스팟 0.28×0.55 → 0.4×0.8보드), 예전 테두리 선은 뺌
rep("  scene.add(reflector);\n",
    "  scene.add(reflector);\n"
    "  REFL.rT.value = reflector.getRenderTarget().texture; REFL.rM = reflector.material.uniforms.textureMatrix; reflMat(laneMat);\n"
    "  { const ob = reflector.onBeforeRender; reflector.onBeforeRender = function (...a) { for (const m of REFL.mats) m.visible = false; try { ob.apply(this, a); } finally { for (const m of REFL.mats) m.visible = true; } }; }\n")
rep("function makePoints(n, size, map, blending) {\n",
    "const REFL = { rT: { value: null }, rM: null, rOn: { value: 0 }, mats: [] };   // 레인·핀 데크가 같이 읽는 거울 반사(26)\n"
    "function reflMat(m) { if (!m.userData.gU) { glossMat(m, LANE_GLOSS_GLSL, 'laneGloss'); m.userData.gU.value = 1; } m.userData.rOn = REFL.rOn; REFL.mats.push(m);\n"
    "  const pc = m.onBeforeCompile; m.onBeforeCompile = sh => { sh.uniforms.tRefl = REFL.rT; sh.uniforms.reflM = REFL.rM; sh.uniforms.uRefl = REFL.rOn; pc(sh); sh.fragmentShader = 'uniform sampler2D tRefl;\\nuniform mat4 reflM;\\nuniform float uRefl;\\n' + sh.fragmentShader; }; return m; }\n"
    "function makePoints(n, size, map, blending) {\n")
rep("  const deck = new THREE.Mesh(new THREE.PlaneGeometry(lane.w, deckLen), TM({ color: 0xffd08a }));",
    "  const deck = new THREE.Mesh(new THREE.PlaneGeometry(lane.w, deckLen), reflMat(TM({ color: 0xffd08a })));")
rep("  if (reflector) reflector.visible = false;\n  if (laneMat) { laneMat.transparent = false; laneMat.needsUpdate = true; }\n",
    "  if (reflector) reflector.visible = quality !== 'low';   // 레인 거울 반사(레인 재질이 반사판 그림을 직접 읽음)\n  if (laneMat) { laneMat.transparent = false; laneMat.needsUpdate = true; REFL.rOn.value = quality !== 'low' ? 1 : 0; }\n")
rep("g.moveTo(x, y - 26); g.lineTo(x - bw * 0.85, y + 10); g.lineTo(x + bw * 0.85, y + 10); g.closePath(); g.fill(); }\n",
    "g.moveTo(x, y - 34); g.lineTo(x - bw * 1.1, y + 12); g.lineTo(x + bw * 1.1, y + 12); g.closePath(); g.fill(); }\n")
rep("g.ellipse(boardX(bb), py(DOTS_Y), bw * 0.28, bw * 0.55, 0, 0, 7)", "g.ellipse(boardX(bb), py(DOTS_Y), bw * 0.4, bw * 0.8, 0, 0, 7)")
rep("g.ellipse(boardX(bb), py(-20), bw * 0.28, bw * 0.55, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(boardX(bb), py(-62), bw * 0.28, bw * 0.55, 0, 0, 7)",
    "g.ellipse(boardX(bb), py(-20), bw * 0.4, bw * 0.8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(boardX(bb), py(-62), bw * 0.4, bw * 0.8, 0, 0, 7)")
rep("    drawMarks(g, '#e8304a');\n    g.lineWidth = 2.5; g.strokeStyle = '#3a1830';\n    for (let k = -3; k <= 3; k++) { const b2 = 20 + k * 5, x = boardX(b2), y = py(150 + (3 - Math.abs(k)) * 14); g.beginPath(); g.moveTo(x, y - 26); g.lineTo(x - bw * 0.85, y + 10); g.lineTo(x + bw * 0.85, y + 10); g.closePath(); g.stroke(); }\n",
    "    drawMarks(g, '#15121a');\n")

# 25) 옆 레인 소리(2026-12-03 「옆레인에서 치는 소리도 작게 들리도록」): 소리 출력에 멀리 들리는 작은 통로 farBus(세기 0.16)를 두고,
#   audio.farHit(첫 충돌: 스트라이크 녹음+저음)·farClack(핀끼리)·farThunk(공이 레인에 닿는 소리)를 그 통로로 내요. 좌우는 레인 자리대로(pan)
rep("  let ac = null, master = null,", "  let farBus = null, dest = null;\n  let ac = null, master = null,")
rep("      master.connect(comp); comp.connect(ac.destination);\n",
    "      master.connect(comp); comp.connect(ac.destination);\n      farBus = ac.createGain(); farBus.gain.value = 0.16; farBus.connect(master);\n")
rep("  function out(node, x, wet = 0) { const p = x !== undefined ? pan(x) : null; if (p) { node.connect(p); p.connect(master); } else node.connect(master); if (wet && verb) { const w = ac.createGain(); w.gain.value = wet;",
    "  function out(node, x, wet = 0) { const M = dest || master; const p = x !== undefined ? pan(x) : null; if (p) { node.connect(p); p.connect(M); } else node.connect(M); if (wet && verb) { const w = ac.createGain(); w.gain.value = dest ? wet * 0.35 : wet;")
rep("    clack(E, x, type) {\n",
    "    farHit(E, x) { if (!on() || !farBus) return; dest = farBus; try { const e = clamp(E, 0, 1); if (SND.strike) play(SND.strike, { gain: 0.5 + 0.6 * e, x, rate: rand(0.93, 0.99), lp: 2600 + 1600 * e, low: 3, wet: 0.5, cut: 0.35 + 1.1 * e }); else knock(PIN_MODES, 0.35 + 0.4 * e, x, {}); punch(0.25 + 0.3 * e, x, 0, 125, 45, 0.15); } finally { dest = null; } },\n"
    "    farClack(E, x) { if (!on() || !farBus) return; dest = farBus; try { const e = clamp(E, 0, 1); if (!pinSample(0.14 + 0.5 * Math.sqrt(e), x, { lp: 3200 })) knock(PIN_MODES, 0.09 + 0.3 * Math.sqrt(e), x, { pitch: rand(0.93, 1.07) }); } finally { dest = null; } },\n"
    "    farThunk(x) { if (!on() || !farBus) return; dest = farBus; try { knock(DECK_MODES, 0.3, x, { exc: 0.005, pitch: 1.3 }); } finally { dest = null; } },\n"
    "    clack(E, x, type) {\n")

# 27) 핀 로고(2026-12-03 대표님 「볼링핀에 로고 넣어줘. 검정색으로, 아이콘 넣고 그 아래에 텍스트」, 원본 그림 uploads/2026-12-03/…붙여넣은-그림….png = GiverTUR)
#   흰 핀(normal·king)만: 텍스처를 32×256 → 1024×1024로 키우고(256이면 글자가 뭉개짐), 앞쪽(u=0, 카메라 쪽)에 아이콘(높이 5.75인치 중심, 1.5인치)과 그 아래 글자(4.5인치, 0.3인치 — 글자가 길어 더 크면 핀 옆으로 돌아가 양끝이 잘림).
#   둘레 길이(2π·profileR)로 가로 비율을 맞춰 찌그러지지 않게. 그림은 데이터 주소(검정+투명, 아이콘 240px·글자 640px, 원본 투명 배경은 흰색으로 깐 뒤 어두운 곳만)로 넣고 불러오면 다시 그림
PIN_LOGO_ICON = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAO4AAACQCAQAAAClz58YAAAEDklEQVR42u2cPW8cRRiAn/2QnbtzQhLRpKXJ30DiQ6JEoqGhSk9JQxtRQIHSwR9IQZWCngIokJKGjgJEhSAhXyY5x7c7Q+FLjPeOJOfb2Dtzz9PYsuzV7Dz7vjPvu3OGvKmAT3jEn/zNXe5ymxnX5j/PnhJRbtIUFMrNWW6hXFGupECdTbqKvaXwbOaj7m1S8CEZXuReykBHzQN2e7nWhPO0iUdvpOIhuxQ13yUvt+Ec1/icinat61S0vM9VHiXe4mh4nc/4kiqHyG14jXM9XWvEJR4nvs1suMDZg7Q8y0Du/poxe0jLjP3kIzfS5LJb7rNFUWTQ8Hh2B9a5GaNc5UqadW6XkFwZ39ISerpWoO1tc3ay62z5YrkFo+S2Ew1jJvTTODzDDim+ym+YLd7/f+VGSh7zNX8l1pQMbPMjrB1xEfiJT3mS2GJVsM+bvMVed9x159emfMWviS4xce2HBG5yM9G903uLzZfFtDyhpOptDTu56I09RUF6W8yKhjPE56flg5sLhPlTvInEJLdTYfmoLYWsc0W5olxRrihXlKtcyYnaKehQDfjFSbtaH64rN278OebWyM2RgsiYj7jQab7GgYxui2+5RfHy41HuUSZ8zOXOu9E4CLWBbW5zi/Llc4tyjxLY5R7NANfdljFPTMvrbqhqhvhxsIJ61drGUmhxEq1zRbmiXFGuKFeWy93Q/9hk5IpyRbmiXFGuKFe5olxRrgxGrgfkjFxRrihXlCvKFeUqV5QrypXTlesZKiNXlCvKFeWKckW5yhXlinJFufKK5HpAzsgV5YpyRbmiXFGuckW5olw5XbkekDNyRbmiXFGuKFeUq1xRrihXTleuZ6iMXFGuKFeUK8oV5SpXlCvKFeXKK5LrATkjV5QryhXlinLlKbVT0CEQCAOsGQJh1YMUyu2WgiMmzAYpd7yqLeUepeFnHtBQDO64UWTEHeUef/rgPh/OvxtiVgFojy/XA3KH0zjMx8/IPbkJtBQS5YpyRbmiXOWKckW5olxZk26HqqCiTFB5X23TFA8IlsTlo17sLU8JhI192FPsrQdg9iK5BYEdvuAhVVK32HKWb7hOtcobk6UREHiXK+wllrkKGi4vG3U3crd4J7mk3LDDL1xfO6EWwBt8wJRqHsXF/OvwmdEs3v+ytExycgv2errWPv8wpU4uOS/dK9QZ7J9Lqh5HXVFR5vHiz1KoGwHlsxgIqStW7v/vl5P/3JRyn7/BSryJkX5NG3pMoJFIGODZx2PNR80k4QT6tM4ds9XTNbcYE+elUJqzATNKtg/k/pC83MCI33qqR//ge6ZJLlaHd99ykd+BWPN2Nmtk28Pf3+BGPvNRZ/NJ+r5eHOSz60+wF5PCI2IpJMoV5YpyN4p/AYDN2ZteVxtOAAAAAElFTkSuQmCC'
PIN_LOGO_TEXT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAncAAAA2CAQAAAAPWHcJAAAS70lEQVR42u2daZQc1XXHf+9V9TKbRotBIjYggnMSOME5CfIxkiEOwiAZMETAAWGBABFFiMUkhpg4OQef4JPYiQ2WAMlIKIZIAoOMEWA47ItkBEKyMbIRxoh9MxiENDPdM9PdVe/lQy+q6mW6u6arapa69Wm6z3S9d9+9/3fvfffeJxhLJMr+1kQUUUQRFcgcU2AXwV1EEUXUsD0EEoGu8rm3X7cjyIlolJJskRZUJ432QTcqx6w8vkUgK0asfEcj2dLfq5i7qGCW3fIFUIGIpuIUljKIUfjEpo3reASj5TOKKKKIRgcZbsgzK4BpBsfR2RKIEvyaR0kFAjgCmM5cBkszskjy06r2a0QR1d88p3Mepm9btaSfm/kY0VILz+BCDiFTknlFO3exvWmTQ6KYy2z6HdojGeR/+aDFI3ZqsOZ0ZjhGP1wO/4aH6S38cgXcGdjM5h85hmktWmRJP7/lah7DxApASDP00E+sBHedZCPNjcjj5nkQV9KG8mW71MTYzd0thTsBGCzki2RKHo5Fknc9wJ0AZvMvjl/SGOzhfp/h7iQuINsih1YwyA7uYhX9++ZvlqDJ5ixWkaSf3S1aYg38Neu4gIcCsvBMTNcCRZZdRF4py14GfPIONAZ7fTABNL2kSTngbqJn8EiTZa9DmwQ9vhstKdfoh8sLwV8xk6O4kFQRpM2S8fr3/AhNL0ZLT2v7aOcWFvJoQDG8iCJq1eZpYLbs0K5cFU2fNmMDE8MBUjG6PPtmJtLxSzIA88F0jX74NEia07BYQjoPeLIAdl9gFSYKs8VTMsnSyXdbFA2sb4JHFFFETmBtZ/wmZElifMJ8zkTnQVSSz1dbzGQGW3wMXNxvBvlzjocWonZ1Utiux4rsyYjGPXUMAyrDgOfW40+GLxczTkwkNtOYQT+G62XKoyGvq2TPmMxio+/Wl0EHRundFl0kI2mPyLPi2dh1fAZdI1Osnu5obM/5cM3S6LbudJOHRZUrIslwDNN5A4HOx+mStFWwJIHpkU2aTOBupgIe5irXKBJsL3wTUUTNkklH3ZNZgU2uQks0bXUkXmM6Tj39I4E9yrd8SVuTM7bIlAGeRTfHsQaJbZYw1L0cBi/xHjEPgKeJ8Xli2IHG0jTwGtfWAMKIImpWmnrYVPeowqaLIyqO9kyerhMY0pj00h/ITOIYLcqi9d9KFBVg18svoOHkF0GOaRzhKDbIU4wDi0tTjUWSPpbyG2IeGCXQLOa7WI7B60DM6UrHQkUlbBF59BV2Mr8O2AkUHTzM4Q5ws+liOd9uQO40Od83Y4FNF7EKb8vrFuC3AaPLNpMkP+ObTSR7C2w6WMYCRwpNMXhQE+7yJmEfFsrDchjYbCVFoiAsCotgWhHoqFwsohZCXqaucmkgWwYCms0MjpDSRY3JO1i+pQb7T2lyqCZ4KdjLpZicWubSiqHgLp91JKr0GGnslUlEASpNEnRj0RMIc8Je1mYNfoEIwdk2PJWnC+SIsJYFskqxuh+cFA18b1TxKJKIBv47CE5qTP6A5WMxnP+y2hwKaWKk+BFzqzc6MYf4R689GzQKm3YS2PTxazbxLL+CAPY7XcEs/xS0moLppserA46RCKTHdcjbzuEmiwsMrKrj1+iWb3ba0/oVQygjwZ4S5AIyNPzT6GZRSCOIYVdHNn+cTJNO3mcHm9jErlLlqp8CYGBzCkscURRFBz9mg08KKlGczfn0uspsbP6NXQ3aGRLNQVyL6Tj9s+nkdtb65gpJFDZHspDpTR0laSQZ7uZeBgMAvAT/w2cLzojGZiIr2IgB2Fh0Mot5/Ilj/BpJlhVsiip3qlh3H47DWatCG7sA4E4Db7OI53mjBEX+HxoI4GCOd5zJKDq401d75Jd8j/2xHGHqTt7iigZhRKC4jNNJF/5fAwZ/ZKtvG4NAMYXvcBoTsAp8EnVsGedcTmIJV/K8r6Ai0EhmciQDBb5YdPEgEGOQ6ZzFXGYQw3K5OIoEn+ME3o4ArwrgjUeqYem3nhkKeJM3KTYKDeYAIR80TpN19LvLn335QwqDV7iBa0iVeKjJMJ+bebkBpZMoDuNMPikBT76Hy/W84pPKCmAqtzKX3fQim66g0SiOZQUnkPYZVDRp0iU73aKDHJJBjmMVB2GRZrBiS0kxnWu4KOqB48ElH5uzFtXVzq8YS95xCjK4nX+r+/GPFIL/YxdtUHiXgWYKS2nkwF6gWcJUbGKF/xa08yrrfDrszwd8v89cPgTiVThV7zGI8SF/w1U+NUVyS6X7yaE4l/VMZQ/9GFVGHyfFqRyO8nXNIxo9cFcV8OQwFaj6UyyjcX4y1nY1jcEfudmVii0Z4Aw+V1fpJDZHMJ+0w7pWmKzkQ99sO8XhHM8nxAp10vl3WthYNZ7KuuMYKS7my9gBVATsI5v9WMRNJBkkjiyFr3XZDG3ikZ5HNBSqmZ5/UDWR68wozvwZSg0FazmXw0o5PoIcn+IiLq4D8AK4nIn0OSKNbbzAeh+a5+9741wm0+MC2ASJOusisBgozUZgM4FvsIXBwFbUpI+ltDEAhSMcSfWkVxEllUdUMDpqGBxe4U5hNNFCIIzsMon0Wfw1Bj2sYBWDDn6mOY3VvDCElWZgM5NTS8H4/G9JltHv25msIs5XyTneqEjwOq8NURmtC/A2wzETgUUXCQcEBmGnJ7AQKCQJTFKFEeuyphY6gjtfQ0VhxAFFU3pcLGw4kg4yzeXdDRV1SrCMwyvyyStdyaLL1MEGlo/BS3IUgp+xqNBPJk8Wk1jKkjq8WUo3Pa5T5KfY6DknrpE16+AAR/KGIsmrnMWuIVNQBZBgGV8jXRprGLfL5QW3k4/Zxt3sxEBj0M+/cioDhZHpCO58Dw4FH5TKNlnZpVEs4Jqyk/thWncdnMw0l61QCQT7fGibdp5nLLbf1BikuIEfO+ZmkmYeN/PLGvAuURzDVx2ObL5+ctmQ/GzFWC3XX5LXeBVR5/TaJMWznFMBgkHzWZJkFWt40fX5ds5BlOBOBRpRjCiIdf9TDmzCupNYzOH7yIqsUjEcuFP00uFqAlDNLijaeDYE0v0hDLKR3MNijqHfkX/XzcUsqrlIBpeTdPTkt+liYwDt7ctXK0GCgQbs15HQQijOD7ga5z2qEpsdPO5ISrFHeQVBROV6kuUrfL4pCVfsj3TkwhZh8/3hwF2+VrDx3vXGGE4PEFgsZ5ZrtilO5ii2VgEwA5s5zHY4h2DQyzK07zwqTwrKV57W2zl16Im7Nh38nG+X3YJsA5vYVMOviGhsWHeSzzRRkqcRWNhlmmTQz7b8b5hjmFXBRHIUkod4hJMc7mnevnuuynagMLmMNtKlTyw6WcdzAUQ23TfMKwRGWbC/2kalQ9+qBDlWoatGNsu7kUQ01ijT5KqKCpkweYtX89IhWw4m403kNKC40XXOatLHyRxVkZ9moDmRYx2OL0h288MQ+GaSJV3Irqv9ZFF1HV6/t5M2tvB0jRQd7Xoi8jcUokN5b3Pp8KKKb3Av6XwE0HvenayRiCIKJbrjhxSSJ3mAMxz2naadr7O1gjNJLnO1prGYyM28HPiptcTiEI5lTx37TpJlVsCdqcu5285jZAO6mj2iobZ1MYrGWtwMu1nBf7rvmW2esmRrHFVoJB3jrHZRANdzgiMX0SDNHI5hswPIJDanMMsRt9MkeJOVISTICjIcykZyDYhwoqL7f9BkRmgzbNUfvcZEPXfVackVixpEwSpMspIrsIt8MD2xr48za95jIYClnBOKioS1+9hItnEPC111EhO4hC0OLinauMxlEyuSrOadUDIS8ykojaxRNvRdPRGhlmdHMD7KZ5CsAoDZqnIrmFgof8ySI8sggnv4ltMNNz2q9++G/H4NpxHz6Qb2kbuTXc/JjrurDPqYw5d4ogBmBjZnM8PR8EkRZye3hFJzUnSum+VrGDEyTYzoGMIrHckto+Zqnko/cYAXXI1bBRaT+IuqVx/l+C92kaaXAbIMMsAg77nH7T12V4sM7CrXOI51Ukhe5CdcQq+jIVScy9mMJp9c3M0/OK7pE2hMVrA7tGqTWrekDi30ZgjJvFHpv3e/Y1qL5Cv42J2ijbVc6bpJLV/TtZyF7CZWMbpH2DI0SHuvma2tEGqc5j4JVjOPyaXAvskAf8dsHsFEo5jPkY4bkhTtvMAdITakjGGxt0nAU1ilmtWguKqIR9adZ7t4O9YoLt/sI4ddpiFZLqWTeexxoJdAE+dOFvIECayStJTpVhQEbt1eZPJ7bueKUr1E3l29lCdQKCZzERlMR8txwXWkW3QLqBfLrocr2Ex7k6ogyJAKGH5ikXh5XuceRnP5plHlYELSz2LinMgeh2QIckzgVs5hM2YtmTZ9YvJ43IttBDdxFvuV7DuDFMcyhweA8znM4ehadPE494W27yra2cyGUWOjROR1nQ8Z1ZZxNSRRGPRwARv4W1dDM0mGbtaxkE210pai3q+tXBrJu6ymw9EzRBDj68A0FrtaAEgyXOdjc/n6NprEoB05ZJvW2u1bI7gbHeEVm+kh+Q/+GhYGezif5+hywZpJjsms5YtY1Q05OYSQDYfNYlyKl0KwjpdIlrgnSTGTxVzIZ113zXfyAE/51vCp0V1TlVUlVH+ok7fuP1cTUevOYbmDY9GTMniPBeygwwF4GoMBJnEbR1cHvNrOrInpKYxuMH4bLWoMPuAmljtuoJdY/ADtuqJR0suykGtPmrl2MexAdyy6YcyjPJq8hibe5Aoao8BgsTF4h3O5i0NLPQ/zM84wmfWcw9OVLm1tuOv1WLRjAYmaScjjwb5bzyIOc9hympxLfGy6WVOzH15wqtCISEs0J7GolC2Ybwv6HfoDs7fyJ7MR3Hmld7CbljMLyIwCwDPZxQLu5EAyrg5Dg0xmHQt4phzwzBoefyeX8FuSnoRMsDCkwqPwF0hj0McKVjrAoBxWYnzI8tAtYE0GRazOCptk+AzzSpcIKdrYxn8H2r9QE4ucWY+ObD8XYpOq2/mmEgFmu5peFFdiZOmvhcmLLOAuprrwJm/h3c4CtrgBz6w6EYHknzzvpxJdhVXBKMbIsO9+WmjoLqvuSd3cyCsh23YCxafpZHcD+/zBpEp1vgqb/sCz6+PRkZonDRDkOJTrCu0udZPyUW6w+O/gNi9XFgYvcB63M9Fxx3S+Nehk1nEuW5yaZhYAqhLHU8NSJlkBgeNH4AzS3MCtVRdPkeANbgrBWnFbk5Isf8ladtQJO9hMYR5Wqa5BhNCqVWNGcNeg3pkVgJd1XBw1HB2O8zEfjFCXdgvn8RPaXF2MDTJ8ivWczVZixRyIPHt62cunyzqcGC0V2PEUeVFI7uPJsp7Fxe/irOa9gG07jaCPnRzk6IAiGGQ2JzYwm56y+76CLyZqj26haGCNJTnerXIdpdEimX6ej0dkfYaFyVMs4RYMVydjgwxTuJ0FPFt0aSUag908OeSNVMOlHI8yftpqawQZVlZprqRpYydrQmgKIFE8SMIlrJIUH9V9dlcoVSbgaxdNPhoFgfORIXkrSfliCWvgFyN23hYm97G0IOeUWXi3MaOYllL06e8g3WQ4s3Go62Irm8ZVsNlG8hCP01Hqj7LP8L6BHt9vwK0OwY/yclnJmIHZwOPe5Q3uIhPgDDTtPOqKy0RU2wLbxgN0tbzbpMUEHuOe0Hr3NDLCGBu4nHjZGPOAdycz84AnC2zawRq6UY7i2tYsQI4JvM4/kxlnZ2sCxTIGXLO26eRZNoSSVKEQvMMlDBDzvMaaHJN4iNuitJARK3WCG9lDp6PzzvAlJ8sEdrKEvhGtwzkM1nIFbWWjNMiwP7fxBSxisuSifItraaMbiWrRo2lnCi8xn52BXCqYrxPY99ghLo6N5Gnup4uMa0TLA8xYo8Iu28w3sJhEDN3kWtpoJPvxBBeSxu8z8EpJGrkAo6twKjypE2zna7zPZIwW6XCSyezifN4PYJOrfH9zszdZxb/TBdiO3xD0M4k7mEnOLHnmmqt4kNP5Cvu3ZMEEWTZzL/fwhwACnAr4PcrRac8gGWoXXIHNjcyhs7Boim5+zv0hFo7ZSNbzMmcwl0M8cPhd1vMffBzA1tVGvBQGEMgR3LdHESPuOBGUtIcqdQrJ45zMNzmaqcMOTwmyPMd9bOTtQCz6BHFipbCF0TQnLQx+SIKryzpwx7E4gDu5TFTYR1OZRXtZzMmL42PwCr/ChkAYJdDsx3GOMK0mxjO8GqIBLtAczwGFIwtFks28HrJDkF+LSRxNdxMX7mgMPmI7n0AA4zeYy6TS6BRtbOV3I9KREmi+xMGOQymNyWbeCnW0+TXejxlMGdalShqDN9hWaPKvAuDlTP7M0ZhdY/IMrzXFyzyKnejoOrlvs0/SWy5orT7VGd8ZUyPxNNEYRtBfRuejo4JkS7XOGGU6LJr5SrRsckFn21WOPPyoT/lV1nqECISXNQ5u9OWwOpKjd5VbwMgYbWv0OFgdbhUva23o+v8B3cc6LV5eNKYAAAAASUVORK5CYII='
rep("function pinBandTex(body, band, glow) {\n  return canvasTex(32, 256, (g, w, h) => {\n",
    "const PIN_LOGO = { icon: '" + PIN_LOGO_ICON + "', text: '" + PIN_LOGO_TEXT + "' };   // GiverTUR 핀 로고(27)\n"
    "function pinLogo(t) {\n"
    "  const c = t.image, g = c.getContext('2d'), w = c.width, h = c.height, v = hh => (1 + hh / 15 * PIN_SEG) / (PIN_SEG + 2), y = hh => (1 - v(hh)) * h;\n"
    "  const ld = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });\n"
    "  Promise.all([ld(PIN_LOGO.icon), ld(PIN_LOGO.text)]).then(([ic, tx]) => { if (!ic || !tx) return;\n"
    "    const at = (img, hc, hi) => { const pxIn = w / (2 * Math.PI * profileR(hc)), dw = hi * img.width / img.height * pxIn, top = y(hc + hi / 2), dh = y(hc - hi / 2) - top; for (const x0 of [0, w]) g.drawImage(img, x0 - dw / 2, top, dw, dh); };\n"
    "    at(ic, 5.75, 1.5); at(tx, 4.5, 0.3); t.needsUpdate = true; });\n"
    "}\n"
    "function pinBandTex(body, band, glow) {\n  const t = canvasTex(glow ? 1024 : 32, glow ? 1024 : 256, (g, w, h) => {\n")
rep("    if (glow) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y(2), w, y(0) - y(2)); }\n  });\n}\n",
    "    if (glow) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y(2), w, y(0) - y(2)); }\n  });\n  if (glow) pinLogo(t);\n  return t;\n}\n")


# 28) 홈 정리 2차(2026-12-05 대표님 「사진 화면 제거. 이전으로 돌아가면 실제 이전화면이 나오게」「모든 모드 빼고 크레이지 모드 넣어줘」)
#   ① 「모든 모드」 목록 화면(homeView 'solo', SOLO 기록 카드 + 경기 카드 4장)을 없앰. 경기 설정·토너먼트·결과에서 뒤로 가면
#      전에는 이 목록으로 갔음 → 실제로 들어온 홈으로. openMenu('solo')는 모두 홈(main)으로 바뀜
rep("  homeView = view || 'main';\n  const S = STAGES[meta.stage];", "  homeView = view === 'solo' ? 'main' : view || 'main';   // 「모든 모드」 목록 화면은 없앰(28) → 홈으로\n  const S = STAGES[meta.stage];")
rep("  if (m === 'solo' || m === 'online') { homeView = m; renderHome(); $('#menu').scrollTop = 0; }", "  if (m === 'online') { homeView = m; renderHome(); $('#menu').scrollTop = 0; }")
#   ② 크레이지 모드: 5프레임, 프레임마다 엉뚱한 규칙 하나(쇳덩이 공·슈퍼 훅·빙판 레인·깃털 핀·달 중력). 혼자하기 전용(온라인·토너먼트 영향 없음)
#      규칙은 공 성질(sim.throw에 넘기는 ballDef 사본)과 그 투구의 물리 세계(중력·핀 무게)만 바꿈 → 매 투구 freshSim이 새 세계라 다음 프레임에 남지 않음.
#      버티는 핀(캐리 보정)은 끔 = 순수 물리. 기록(신속 최고·평균)엔 안 넣고, 코인은 신속 경기와 같음
rep("      if (!sim.firstBallRack || (typeof window !== 'undefined' && window.__noCarry)) return;", "      if (!sim.firstBallRack || sim.noCarry || (typeof window !== 'undefined' && window.__noCarry)) return;")
rep("function startRoll() {\n", r"""const CRAZY = [
  { id: 'heavy', name: '쇳덩이 공', d: '공이 쇳덩이처럼 무거워요. 핀이 사방으로 날아가요', ball: B => ({ ...B, mass: 17, bounce: null, carry: 1 }) },
  { id: 'hook', name: '슈퍼 훅', d: '공이 말도 안 되게 꺾여요. 바깥에서 던져 보세요', ball: B => ({ ...B, muOil: B.muOil * 2.2, muDry: B.muDry * 1.9, diff: B.diff + 0.035, fx: { ...(B.fx || {}), tame: null } }) },
  { id: 'ice', name: '빙판 레인', d: '레인이 꽁꽁 얼었어요. 공이 꺾이지 않고 곧게 미끄러져요', ball: B => ({ ...B, muDry: B.muOil * 0.5, muOil: B.muOil * 0.5, diff: 0, fx: { ...(B.fx || {}), keep: 0, late: null, rev: null } }) },
  { id: 'feather', name: '깃털 핀', d: '핀이 깃털처럼 가벼워요. 스치기만 해도 쓰러져요', sim: s => { for (const p of s.pins) p.col.setMass(0.45); } },
  { id: 'moon', name: '달 중력', d: '중력이 약해져서 핀이 둥실둥실 떠올라요', sim: s => { s.world.gravity = { x: 0, y: -9.81 * 0.28, z: 0 }; } },
];
const isCrazy = (S = session) => !!S && S.mode === 'crazy' && !S.online;
function crazyRule(S = session, id) {
  if (!isCrazy(S)) return null;
  if (!S.crz) { const ids = []; for (let i = 0; i < S.n; i++) { const pool = CRAZY.filter(c => !ids.includes(c.id)); ids.push(pool[Math.floor(Math.random() * pool.length)].id); } S.crz = ids; }   // 프레임마다 미리 정해 둠(이어하기 저장에 같이)
  return CRAZY.find(c => c.id === (id || S.crz[Math.min(S.fi, S.n - 1)])) || null;
}
const crazyBall = (B, r = crazyRule()) => r && r.ball ? r.ball(B) : B;
function crazyFx(s, r = crazyRule()) { if (!s || !r) return; s.noCarry = true; if (r.sim) try { r.sim(s); } catch (e) {} }
function crazyBanner() { const r = crazyRule(); if (!r || session.crzShown === session.fi) return; session.crzShown = session.fi; banner(r.name, `${Math.min(session.fi + 1, session.n)}프레임 · ${r.d}`); }
function startRoll() {
""")
rep("  syncLaneSide();\n  freshSim(session.rack, session.oil);\n", "  syncLaneSide();\n  freshSim(session.rack, session.oil);\n  crazyFx(sim);\n")
rep("  sim.throw(params, BALLS[curBall]);\n  lastThrow = { params, before,", "  const crz = crazyRule();\n  sim.throw(params, crazyBall(BALLS[curBall], crz));\n  lastThrow = { crz: crz && crz.id, params, before,")
rep("  freshSim(L.before.rack, L.before.oil);\n  buildPinMeshes();\n  sim.throw(L.params, BALLS[L.ball]);", "  freshSim(L.before.rack, L.before.oil);\n  const crz = L.crz ? crazyRule(session, L.crz) : null; crazyFx(sim, crz);\n  buildPinMeshes();\n  sim.throw(L.params, crazyBall(BALLS[L.ball], crz));")
rep("  previewSim.throw(params, BALLS[curBall]);", "  previewSim.throw(params, crazyBall(BALLS[curBall]));")
rep("  if (S.n === 5 && !S.online) { meta.quick.games++;", "  if (S.n === 5 && !S.online && !isCrazy(S)) { meta.quick.games++;")
rep("S.n === 5 ? 'QUICK GAME' : 'GAME OVER';", "isCrazy(S) ? 'CRAZY MODE' : S.n === 5 ? 'QUICK GAME' : 'GAME OVER';")
rep("$('#rsAgain').dataset.again = online ? 'on:' + online.kind : (S.n === 5 ? 'quick' : 'game');", "$('#rsAgain').dataset.again = online ? 'on:' + online.kind : isCrazy(S) ? 'crazy' : (S.n === 5 ? 'quick' : 'game');")
rep("mode: S.mode, spareRandom: S.spareRandom,", "mode: S.mode, crz: S.crz, spareRandom: S.spareRandom,")
# 설정 화면: 제목 CRAZY MODE, 경기 방식(오픈/리그) 숨김, 규칙 안내 한 줄
rep("  $('#suTitle').textContent = k === 'game' ? 'GAME' : k === 'quick' ? 'QUICK GAME' : 'PRACTICE';\n  $('#suSubWrap').hidden = k !== 'practice';\n  $('#suFmtWrap').hidden = k === 'practice';",
    "  $('#suTitle').textContent = k === 'game' ? 'GAME' : k === 'quick' ? 'QUICK GAME' : k === 'crazy' ? 'CRAZY MODE' : 'PRACTICE';\n  $('#suSubWrap').hidden = k !== 'practice';\n  $('#suFmtWrap').hidden = k === 'practice' || k === 'crazy';\n"
    "  let cz = $('#suCrazy'); if (!cz) { cz = document.createElement('div'); cz.id = 'suCrazy'; cz.className = 'crzinfo'; $('#suFmtWrap').before(cz); }\n"
    "  cz.hidden = k !== 'crazy'; if (k === 'crazy') cz.innerHTML = `<span class='cband'>CRAZY · 5 FRAMES</span><div class='cz-b'><b>프레임마다 규칙이 바뀌어요</b><span>${CRAZY.map(c => `<i>${c.name}</i>`).join('')}</span><em>크레이지 점수는 기록에 남지 않아요</em></div>`;")
rep("  const kind = k === 'practice' ? (spareMode ? 'spare' : 'practice') : 'game';", "  const kind = k === 'practice' ? (spareMode ? 'spare' : 'practice') : 'game', crazy = k === 'crazy';")
rep("frames: k === 'quick' ? 5 : 10, lanes: kind === 'game' && setup.fmt === 'league' ? 2 : 1 });\n  session.spareRandom = setup.spareRandom; session.mode = k;\n  setOilMap(kind === 'practice');\n",
    "frames: k === 'quick' || crazy ? 5 : 10, lanes: kind === 'game' && !crazy && setup.fmt === 'league' ? 2 : 1 });\n  session.spareRandom = setup.spareRandom; session.mode = k;\n  setOilMap(kind === 'practice');\n"
    "  if (crazy) { crazyFx(sim); updateHud(); crazyBanner(); return; }\n")
rep("function startRoll() {\n  syncLaneSide();", "function startRoll() {\n  if (isCrazy()) setTimeout(crazyBanner, 0);\n  syncLaneSide();")
# HUD: 지금 규칙 칩(패턴 칩 옆)
rep('<span class="chip" id="patChip"></span>', '<span class="chip" id="patChip"></span><span class="chip crzchip" id="crazyChip" hidden></span>')
rep("  $('#oilBtn').hidden = S.kind !== 'practice' && S.kind !== 'game';", "  { const r = crazyRule(S), c = $('#crazyChip'); c.hidden = !r; if (r) c.textContent = '⚡ ' + r.name; }\n  $('#oilBtn').hidden = S.kind !== 'practice' && S.kind !== 'game';")
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + """.crzinfo{display:block;overflow:hidden;border-radius:calc(14px*var(--u));border:calc(3px*var(--u)) solid var(--ink2);background:var(--paper);color:var(--ink2);box-shadow:0 calc(4px*var(--u)) 0 var(--ink2)}
.crzinfo[hidden]{display:none}
.crzinfo .cband{background:#ff3d9a;border-radius:0}
.crzinfo .cz-b{display:grid;gap:calc(7px*var(--u));padding:calc(10px*var(--u)) calc(12px*var(--u))}
.crzinfo b{font-size:calc(16px*var(--u));font-weight:900}
.crzinfo span{display:flex;flex-wrap:wrap;gap:calc(5px*var(--u))}
.crzinfo i{font-style:normal;font-size:calc(11.5px*var(--u));font-weight:900;padding:calc(2px*var(--u)) calc(9px*var(--u));border-radius:999px;background:#fff;border:calc(2px*var(--u)) solid var(--ink2);color:var(--ink2)}
.crzinfo em{font-style:normal;font-size:calc(11px*var(--u));font-weight:800;color:#6a5590}
.crzchip{background:#ff3d9a!important;color:#fff!important;font-weight:900}
.crzchip[hidden]{display:none}
""")
rep("function bumpTask(id, n = 1) {\n  if (assistOn()) return;", "function bumpTask(id, n = 1) {\n  if (assistOn() || isCrazy()) return;   // 크레이지 모드는 성장 과제에 안 넣음(28)")

# 29) 다은 그림 에셋(2026-12-05 대표님 「세아 모든 이미지를 다은 시켜서 에셋 제작해. 1 홈 중앙 이미지 2 에셋이 아닌 모든 버튼 아이콘 3 점수판(이미지 참조)」
#     → 1차 광택풍은 「이건 맞드라이브 느낌」으로 반려, 2차 평면 카툰 스티커체 사용). 그림은 game/assets/ui/*.webp
#   - 채팅·설정·뒤로 버튼: 글자(←)·선 그림 대신 그림 파일
#   - 점수판: 모니터식으로 바꿨다가 2026-12-05 대표님 「점수판은 초기버전으로 되돌려」 → 원본 점수판 그대로(기호 그림·색 CSS 뺌)
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + """/* 29 그림 버튼 */
.hbtn.backbtn{font-size:0;color:transparent;display:inline-grid;place-items:center;padding:calc(5px*var(--u)) calc(9px*var(--u))}
.hbtn.backbtn::before,.hbtn.gearbtn::before,.hmchat::before{content:'';display:block;width:calc(22px*var(--u));height:calc(22px*var(--u));background:center/contain no-repeat}
.hbtn.backbtn::before{background-image:url(assets/ui/back.webp)}
.hbtn.gearbtn::before{background-image:url(assets/ui/gear.webp)}
.hmchat::before{background-image:url(assets/ui/chat.webp)}
.hbtn.gearbtn{display:inline-grid;place-items:center;padding:calc(5px*var(--u)) calc(8px*var(--u))}
.hbtn.gearbtn > svg,.hmchat > svg{display:none}
#hudSet > svg{display:none}
#hudSet::before{content:'';display:inline-block;vertical-align:middle;width:1.35em;height:1.35em;margin-right:.3em;background:url(assets/ui/gear.webp) center/contain no-repeat}
""")

# 30) 홈 배경(2026-12-05 대표님 「홈화면 배경이 더 세련되고 간지나게」): 다은 그림 = 밤 볼링장 전체 배경(가운데 레인·핀 역광, 네온 분홍·하늘)
#   home-bg.webp를 홈 전체에 깔고(가운데 레인 그림 hm-art는 뺌), 같은 크기의 핀·빛 분리본 home-glow.webp를 위에 겹쳐 천천히 숨 쉬듯 밝아졌다 어두워짐
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + """/* 30 홈 배경 */
#menu.hm{background:#140c22;isolation:isolate}
#menu.hm::before,#menu.hm::after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:top center/cover no-repeat}
#menu.hm::before{background-image:url(assets/ui/home-bg.webp)}
#menu.hm::after{background-image:url(assets/ui/home-glow.webp);transform-origin:50% 22%;animation:hmGlow 3.6s ease-in-out infinite}
@keyframes hmGlow{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:1;transform:scale(1.025)}}
@media (prefers-reduced-motion:reduce){#menu.hm::after{animation:none;opacity:.8}}
""")

# 32) 상점 유니폼·헤어(2026-12-05 대표님 「유니폼 각종 색깔별로 상점에 출시하고 맞드라이브에 있는 머리스타일 전부 상점에 출시. 일단 가격은 전부 무료」)
#   유니폼 = 기본 유니폼(888TTC) 색 13가지, 헤어 = 맞드라이브 상점 머리 26종(모델 assets/p3d/hair/*.glb 맞드라이브 배포본 복사, 이름도 맞드라이브 것).
#   가격 0 → 「무료」로 받으면 바로 착용. 보유·착용은 이 기기 meta.cos / meta.look(서버 지갑 owned 와 따로). 볼러 모습은 BOWLER.setLook
rep('<div class="seg tabs" id="shTabs"><button data-f="event">이벤트</button>', '<div class="seg tabs" id="shTabs"><button data-f="event">이벤트</button><button data-f="uni">유니폼</button><button data-f="hair">헤어</button>')
rep("  const TABS = ['event', 'plastic', 'urethane', 'hybrid', 'solid', 'pearl'];", "  const TABS = ['event', 'uni', 'hair', 'plastic', 'urethane', 'hybrid', 'solid', 'pearl'];")
rep("function openShop() {", r"""const UNI = {
  black: { name: '블랙', shirt: '#0d0d0f', sleeve: '#141416', trim: '#f2f2f2', shorts: '#3a3f52' },
  white: { name: '화이트', shirt: '#f4f4f6', sleeve: '#e2e2e8', trim: '#1b1026', shorts: '#2a2f3a' },
  red: { name: '레드', shirt: '#c8302b', sleeve: '#a8261f', trim: '#f2f2f2', shorts: '#2a2a30' },
  orange: { name: '오렌지', shirt: '#f07a1f', sleeve: '#d0631a', trim: '#f2f2f2', shorts: '#2a2a30' },
  yellow: { name: '옐로', shirt: '#f3c21f', sleeve: '#d9a913', trim: '#1b1026', shorts: '#2a2a30' },
  green: { name: '그린', shirt: '#2e9b4f', sleeve: '#247d3f', trim: '#f2f2f2', shorts: '#24302a' },
  mint: { name: '민트', shirt: '#3fd1b0', sleeve: '#2fb194', trim: '#1b1026', shorts: '#2a3a3a' },
  sky: { name: '스카이', shirt: '#4fb8f0', sleeve: '#3a9ad0', trim: '#ffffff', shorts: '#2a3a55' },
  blue: { name: '블루', shirt: '#2f6fe0', sleeve: '#2559b8', trim: '#f2f2f2', shorts: '#1f2a44' },
  navy: { name: '네이비', shirt: '#1c2b55', sleeve: '#162246', trim: '#ffd23a', shorts: '#2a2f3a' },
  purple: { name: '퍼플', shirt: '#6b3e9b', sleeve: '#4b1e7a', trim: '#4fd3ff', shorts: '#241a33' },
  pink: { name: '네온 핑크', shirt: '#ff3d9a', sleeve: '#d92f82', trim: '#f2f2f2', shorts: '#2a1f33' },
  gray: { name: '그레이', shirt: '#8a8d96', sleeve: '#70737c', trim: '#1b1026', shorts: '#3a3f52' },
};
const HAIRS = [['std', '기본 짧은 머리'], ['twoblock', '투블럭'], ['bob', '단발'], ['long', '사이드뱅 장발'], ['straight', '긴 생머리'], ['hime', '히메컷'], ['part', '가르마펌'], ['regent', '리젠트'], ['bun', '번'], ['pony', '하이 포니테일'], ['lowpony', '로우 포니테일'], ['wolf', '울프컷'], ['wave', '웨이브 장발'], ['twin', '양갈래'], ['braid', '땋은 머리'], ['spike', '스파이크'], ['mohawk', '모히칸'], ['bowl', '바가지'], ['dumpling', '쌍경단'], ['topknot', '닌자 상투'], ['afro', '뭉게구름'], ['bald', '반짝 민머리'], ['thunder', '천둥 날개'], ['pompadour', '로큰롤'], ['drill', '공주 드릴'], ['alch', '연금술사 웨이브']];
const COS_PRICE = 0;   // 일단 전부 무료(대표님 2026-12-05)
if (!meta.look || !UNI[meta.look.kit]) meta.look = { kit: 'black', hair: (meta.look && meta.look.hair) || 'std' };
if (!HAIRS.some(h => h[0] === meta.look.hair)) meta.look.hair = 'std';
if (!Array.isArray(meta.cos)) meta.cos = [];
for (const k of ['uni:black', 'hair:std']) if (!meta.cos.includes(k)) meta.cos.push(k);
function wearLook() { try { const U = UNI[meta.look.kit]; BOWLER.setLook({ shirt: U.shirt, sleeve: U.sleeve, trim: U.trim, shorts: U.shorts, hairId: 'hair:' + meta.look.hair }); } catch (e) { console.warn('look', e); } }
const uniArt = k => `<img src="assets/ui/uni/${k}.webp" alt="" loading="lazy" draggable="false">`;   // 실제 볼러가 입은 모습(tools/s_costhumb.js, 흰 배경)
function cosHtml() {
  const tile = (key, art, name) => { const own = meta.cos.includes(key), on = key === 'uni:' + meta.look.kit || key === 'hair:' + meta.look.hair;
    return `<div class="costile ${on ? 'on' : ''}"><span class="cos-art">${art}</span><b>${name}</b>${on ? '<span class="pbadge own">착용 중</span>' : `<button class="pbuy" data-cos="${key}">${own ? '착용' : COS_PRICE ? COIN + COS_PRICE : '무료'}</button>`}</div>`; };
  if (shopFilter === 'uni') return `<div class="cosgrid">${Object.keys(UNI).map(k => tile('uni:' + k, uniArt(k), UNI[k].name)).join('')}</div>`;
  if (shopFilter === 'hair') return `<div class="cosgrid">${HAIRS.map(([k, n]) => tile('hair:' + k, `<img src="assets/ui/hair/${k}.webp" alt="" loading="lazy" draggable="false">`, n)).join('')}</div>`;
  return '';
}
$('#shop').addEventListener('click', e => {
  const c = e.target.closest('[data-cos]'); if (!c) return;
  const key = c.dataset.cos, [kind, id] = key.split(':');
  if (!meta.cos.includes(key)) meta.cos.push(key);
  if (kind === 'uni') meta.look.kit = id; else meta.look.hair = id;
  saveMeta(); wearLook(); audio.pick(); renderShop();
  toast(`착용했어요 · ${kind === 'uni' ? UNI[id].name + ' 유니폼' : HAIRS.find(h => h[0] === id)[1]}`);
});
function openShop() {""")
rep("  $('#shList').innerHTML = (shopFilter === 'event' ? bagCard + emoCards : '') + list.map(", "  $('#shList').innerHTML = (shopFilter === 'event' ? bagCard + emoCards : '') + cosHtml() + list.map(")
rep("  BOWLER.init();", "  BOWLER.init(); wearLook();")
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + """/* 32 유니폼·헤어 */
.cosgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(8px*var(--u))}
.costile{display:grid;justify-items:center;gap:calc(4px*var(--u));padding:calc(8px*var(--u)) calc(4px*var(--u)) calc(9px*var(--u));background:var(--paper);color:var(--ink2);border:calc(2.5px*var(--u)) solid var(--ink2);border-radius:calc(12px*var(--u));box-shadow:0 calc(3px*var(--u)) 0 var(--ink2)}
.costile.on{outline:calc(3px*var(--u)) solid #ff3d9a;outline-offset:calc(1px*var(--u))}
.costile .cos-art{display:grid;place-items:center;width:calc(64px*var(--u));height:calc(64px*var(--u));border-radius:calc(10px*var(--u));background:#fff;overflow:hidden}
.costile .cos-art img{width:100%;height:100%;object-fit:cover}
.costile b{font-size:calc(12px*var(--u));font-weight:900;text-align:center;line-height:1.2;min-height:2.4em;display:grid;place-items:center}
.costile .pbuy,.costile .pbadge{font-size:calc(11.5px*var(--u));padding:calc(3px*var(--u)) calc(12px*var(--u))}
""")

# 33) 새 스타일 아이콘(2026-12-05 대표님 「아이콘반영」): 다은 v4(남보라·분홍/하늘 테두리 빛) → assets/ui/*.webp (tools/mk_ui_v4.py)
#   같은 이름(rank·pass·pkg·practice·crazy·play·chat·gear·back)은 파일만 바뀜. 신속 경기·온라인·토너먼트·상점·내 정보·코인은 원래 그림 → 새 그림,
#   상점 유니폼·헤어 탭에 셔츠·빗. 점수판 기호는 원본 유지(대표님 「점수판은 초기버전으로」)
rep("${ico('quick', '#4aa3ff', HART.solo,", "${ico('quick', '#4aa3ff', UIA('quick'),")
rep("${HART.online}<b>온라인</b>", "${UIA('online')}<b>온라인</b>")
rep('<span class="hb-band">TOURNAMENT</span>${TROPHY}', '<span class="hb-band">TOURNAMENT</span>${UIA(\'tournament\')}')
rep('<button data-m="shop">${HART.shop}<span>상점</span></button><button data-m="info">${HART.info}<span>내 정보</span></button>',
    '<button data-m="shop">${UIA(\'shop\')}<span>상점</span></button><button data-m="info">${UIA(\'profile\')}<span>내 정보</span></button>')
s, k = re.subn(r"const COIN = '<img class=\"cicon\" src=\"data:image/webp;base64,[A-Za-z0-9+/=]+\"", "const COIN = '<img class=\"cicon\" src=\"assets/ui/coin.webp\"", s)
assert k == 1, 'COIN'
rep('<button data-f="uni">유니폼</button><button data-f="hair">헤어</button>',
    '<button data-f="uni"><img class="tbico" src="assets/ui/shirt.webp" alt="" draggable="false">유니폼</button><button data-f="hair"><img class="tbico" src="assets/ui/hair.webp" alt="" draggable="false">헤어</button>')
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + """/* 33 새 스타일 아이콘 */
#shTabs .tbico{width:1.35em;height:1.35em;vertical-align:-.32em;margin-right:.2em}
#menu .hmico .hi-lv b{position:absolute;width:max-content;height:auto;left:50%;bottom:-2%;transform:translateX(-50%);margin:0;padding:0 calc(6px*var(--u));min-width:calc(18px*var(--u));background:#ffd84a;border:calc(2px*var(--u)) solid var(--ink2);border-radius:calc(8px*var(--u));font-size:calc(11px*var(--u));line-height:1.3;text-align:center;font-family:var(--font-display);font-weight:400}
""")

# 34) 핀 액션 실제 물리(2026-12-05 대표님 「공 무게와 핀 무게를 설정하고 물리법칙 적용. 브루클린일 때 조작으로 핀이 안 넘어가는 게 느껴짐 →
#     실제처럼 핀 액션, 포켓팅이 되어야 스트라이크 확률이 올라가는 건 유지 / 하드볼 초구 때 핀이 갑자기 무거워지는 체감 없이 핀이 서거나 스플릿 확률 높게 /
#     플라스틱도 훅은 없지만 rpm은 유지해서 굴러가는 모션」)
#   - 핀 버티기(stub: 맞은 자리별 확률로 남을 핀을 제자리에 고정) 제거 → 모든 핀이 물리로만 쓰러짐. 맞은 자리(sim.zone)는 기록만
#   - 하드볼 초구 약화(첫 핀에 닿으면 공 속도 66%로 깎고 옆으로 꺾기, 4.6kg, 반발 0.9) 제거 → 공·핀 무게와 반발·마찰을 실제 값으로
#   - 자리 차이는 물리 값(핀 반발·핀끼리 마찰·핀덱 마찰·튀김 배수)으로 냄. 값은 tools/s_carry.js 측정으로 정함
#   - 플라스틱: 훅(축 회전)은 0 그대로, RPM은 그린 선대로(120~330)
rep("  const POP = { ballX: 1.35, ballZ: 1.08, pinX: 1.22, pinZ: 1.0 };   // 옆(x)으로 더, 앞뒤(z)는 조금만\n", "")
rep("  const TUNE = { pinRest: 0.4, pinFric: 0.15, ballRest: 0.6, ballFric: 0.12, kbRest: 0.45, deckFric: 0.3, pinPinRest: null };",
    "  // 무게(34): 핀 3파운드 6온스(1.53kg, 규정 3-6~3-10), 공은 BALLS[].mass(기본 15파운드 6.8kg). 반발·마찰은 측정으로 맞춘 값(tools/s_carry.js)\n"
    "  const TUNE = { pinKg: 1.53, ballKg: 6.8, pinRest: 0.15, pinFric: 0.15, ballRest: 0.6, ballFric: 0.12, kbRest: 0.15, deckFric: 0.3, pinPinRest: null, pop: { ballX: 1, ballZ: 1, pinX: 1, pinZ: 1 }, plasticCarry: 0.3 };"
    "\n  //   핀 반발 0.4→0.15·킥백 0.45→0.15·튀김 배수 1.35/1.22→1(끔): 핀이 너무 잘 흩어져 브루클린도 포켓만큼(80%대) 쓰러지던 것 → 포켓 84%·브루클린 약 48%(실제 투구 25번씩, 2026-12-05)"
    "\n  //   plasticCarry: 하드볼 초구가 물리 그대로 갈 확률(나머지는 맞은 자리에서 흔히 남는 핀이 기울지 않고 밀리기만 해요)")
rep("convexHull(hullPts).setMass(1.53)", "convexHull(hullPts).setMass(TUNE.pinKg)")
rep("      const spareShot = !!p.sp;   // 스페어 투구는 플라스틱 약화 없이(정상 무게·튕김 없음)\n", "")
rep("sim.ballDef = ballDef; sim.carried = spareShot; sim.rpm", "sim.ballDef = ballDef; sim.rpm")
rep("      const m = spareShot ? Math.max(6.8, ballDef.mass || 6.8) : ballDef.mass || 6.8, I = m * (ballDef.rg * IN) ** 2;   // 플라스틱(하드볼 등)은 가벼워서 핀에 더 튕겨 나가요",
    "      const m = ballDef.mass || TUNE.ballKg, I = m * (ballDef.rg * IN) ** 2;   // 공 무게 그대로(초구·스페어 같음)")
rep(".setFriction(TUNE.ballFric).setRestitution(spareShot ? TUNE.ballRest : ballDef.bounce || TUNE.ballRest)",
    ".setFriction(ballDef.pinFric || TUNE.ballFric).setRestitution(ballDef.bounce || TUNE.ballRest)")
rep("        // 플라스틱(하드볼 등): 처음 핀에 닿는 순간 힘이 빠지고 옆으로 튕겨요 → 스트라이크가 덜 나와요\n", "")
rep("kick(p, POP.ballX, POP.ballZ)", "kick(p, TUNE.pop.ballX, TUNE.pop.ballZ)")
rep("kick(pa, POP.pinX, POP.pinZ); kick(pb, POP.pinX, POP.pinZ)", "kick(pa, TUNE.pop.pinX, TUNE.pop.pinZ); kick(pb, TUNE.pop.pinX, TUNE.pop.pinZ)")
i = s.index("        if (!sim.carried && sim.ball && D && D.carry && D.carry < 1) {")
j = s.index("      });\n", i)
s = s[:i] + s[j:]
i = s.index("      if (!sim.firstBallRack || sim.noCarry ||")
j = s.index("      sim.zone.leave = sim.stub.slice();\n", i) + len("      sim.zone.leave = sim.stub.slice();\n")
s = s[:i] + s[j:]
i = s.index("      sim.zone = { po: +po.toFixed(2), ang: +ang.toFixed(2), k: CARRY.indexOf(Z), allow: +allow.toFixed(3) };\n")
i = s.index("\n", i) + 1
s = s[:i] + """      // 하드볼(플라스틱) 초구만: 훅이 없어 핀을 덜 섞어요 → 맞은 자리에서 흔히 남는 핀이 다른 핀에 맞아도 기울지 않고 밀리기만 해요(벽처럼 고정하지 않음).
      // 공이 직접 맞히거나 가까이 오면 바로 풀려 물리 그대로 쓰러지고, 공이 피트에 들어가 0.8초 뒤에는 모두 풀어요. 공 속도·무게는 건드리지 않아요
      if (!sim.firstBallRack || D.type !== 'plastic' || sim.noCarry || (typeof window !== 'undefined' && window.__noCarry)) return;
      if (sim.carryRng() < TUNE.plasticCarry) return;
      let w = sim.carryRng() * Z[3].reduce((a, x) => a + x[1], 0), pick = Z[3][0][0];
      for (const [ids, wt] of Z[3]) { if ((w -= wt) <= 0) { pick = ids; break; } }
      if (H !== 1) pick = pick.map(i => MIRROR[i]);
      for (const id of pick) {
        const p = sim.pins.find(q => q.id === id); if (!p || p === firstPin) continue;
        p.stub = true; p.body.setEnabledRotations(false, true, false, true); p.body.setLinearDamping(3); p.body.setAngularDamping(3);
        sim.stub.push(id);
      }
      sim.zone.leave = sim.stub.slice();
""" + s[i:]
rep("      ballFloor();\n      world.step(queue);\n", "      if (sim.stub.length && sim.ball && sim.ball.state === 'pit' && (sim.holdT = (sim.holdT || 0) + DT) > 0.8) for (const id of sim.stub.slice()) { const p = sim.pins.find(q => q.id === id); if (p) releaseStub(p); }\n      ballFloor();\n      world.step(queue);\n")
rep("sim.stub = []; sim.stubLog = [];", "sim.stub = []; sim.stubLog = []; sim.holdT = 0;")

rep("    // 첫 접촉: 맞은 자리 판정 → 확률로 스트라이크 허용 또는 흔히 남는 핀을 버티게\n", "    // 첫 접촉: 맞은 자리 판정(훅 공은 기록만, 물리 그대로. 하드볼 초구만 남는 핀이 기울지 않게)\n")
rep("mass: type === 'plastic' ? 4.6 : 6.8, bounce: type === 'plastic' ? 0.9 : null, carry: type === 'plastic' ? 0.66 : 1,",
    "mass: type === 'plastic' ? 6.35 : 6.8, bounce: type === 'plastic' ? 0.68 : null, pinFric: type === 'plastic' ? 0.06 : null,")
rep("  houseBall:  { n: '럭키 캐리', d: '플라스틱인데도 핀에 맞을 때 힘이 덜 빠져요', fx: { carry: 0.76 } },",
    "  houseBall:  { n: '럭키 캐리', d: '플라스틱 중 가장 무거워(15파운드) 핀을 더 밀고 들어가요', fx: { mass: 6.8 } },")
rep(" if (B.fx.carry) B.carry = B.fx.carry; }", " }")
rep("plastic: { r: [150, 150], a: [0, 0], fixed: true }", "plastic: { r: [120, 330], a: [0, 0], fixed: true }")
rep("  const R = SPIN_RANGE[BALLS[curBall].type], f = !R.fixed && s && hookShape(s.samples, settings.hand);\n  if (!f) return spinOf(curBall);   // 플라스틱 · 아직 선이 짧을 때(미리보기 처음)는 지난 훅\n",
    "  const R = SPIN_RANGE[BALLS[curBall].type], f = s && hookShape(s.samples, settings.hand);\n  if (!f) return spinOf(curBall);   // 아직 선이 짧을 때(미리보기 처음)는 지난 훅\n"
    "  if (R.fixed) return { h: 0, r: f.r, rpm: Math.round(R.r[0] + (R.r[1] - R.r[0]) * f.r), axis: 0, R };   // 플라스틱: 휘지 않지만(축 0) 그린 만큼 굴러요(34)\n")
rep("  if (SPIN_RANGE[BALLS[ball].type].fixed) { rpm = SPIN_RANGE.plastic.r[0]; ax = 0; }",
    "  if (SPIN_RANGE[BALLS[ball].type].fixed) { rpm = clamp(rpm, SPIN_RANGE.plastic.r[0], SPIN_RANGE.plastic.r[1]); ax = 0; }")
rep("<b>${sp.fixed ? `${sp.r[0]} 고정` : `${sp.r[0]}~${sp.r[1]}`}</b>", "<b>${sp.r[0]}~${sp.r[1]}</b>")
rep("toast('플라스틱 공은 회전을 조절할 수 없어요. 똑바로 굴러가요')", "toast('플라스틱 공은 휘지 않아요. 회전(RPM)은 그린 선대로 들어가 굴러가요')")
rep("sp.fixed ? '직구 고정' : `RPM ${sp.r[0]}~${sp.r[1]}`", "sp.fixed ? `직구 · RPM ${sp.r[0]}~${sp.r[1]}` : `RPM ${sp.r[0]}~${sp.r[1]}`")
rep("const NET_V = 11;", "const NET_V = 12;")

# 35) 꾸미기 창(2026-12-05 대표님 「하단 네비바의 내 정보를 꾸미기로 수정하고 세련된 캐릭터 꾸미기 창을 제작」)
#   아래 탭 「내 정보」 → 「꾸미기」(셔츠 아이콘). 내 정보는 위쪽 프로필(#homeProf)로 그대로 들어가요.
#   #closet: 위 = 내 볼러 3D 미리보기(BOWLER.preview, 끌어서 돌리기), 아래 = 유니폼·헤어 탭과 고르기 칸, 맨 아래 = 되돌리기·착용하기.
#   칸을 누르면 바로 입어 보고(아직 저장 안 함), 「착용하기」로 확정. 그냥 나가면 원래 모습으로. 보유·착용 값은 상점과 같은 meta.cos·meta.look
#   새 스타일(다은 v4): 남보라 바탕 + 하늘→보라→분홍 테두리 빛 + 먹선. 테두리는 그림을 늘리지 않고 CSS로 그려요(찌그러짐 없음)
rep('<button data-m="info">${UIA(\'profile\')}<span>내 정보</span></button>', '<button data-m="closet">${UIA(\'shirt\')}<span>꾸미기</span></button>')
rep("  else if (m === 'info') openInfo();\n", "  else if (m === 'info') openInfo();\n  else if (m === 'closet') openCloset();\n")
rep("const OVERLAYS = ['#title', '#menu', '#setup', '#tour', '#analysis', '#results', '#info', '#shop', '#online', '#settings'];",
    "const OVERLAYS = ['#title', '#menu', '#setup', '#tour', '#analysis', '#results', '#info', '#shop', '#closet', '#online', '#settings'];")
rep("  ['#menu', '#setup', '#tour', '#results', '#info', '#shop', '#online', '#analysis', '#bpick'].forEach(s => $(s).hidden = true);",
    "  ['#menu', '#setup', '#tour', '#results', '#info', '#shop', '#closet', '#online', '#analysis', '#bpick'].forEach(s => $(s).hidden = true);")
rep("  if (open('#shop') || open('#info')) { openMenu(); return true; }", "  if (open('#closet')) { closeCloset(); return true; }\n  if (open('#shop') || open('#info')) { openMenu(); return true; }")
rep("  if (open('#shop')) return { v: 'shop' };", "  if (open('#shop')) return { v: 'shop' };\n  if (open('#closet')) return { v: 'closet' };")
rep("    if (s.v === 'shop') { openMenu(); openShop(); return true; }", "    if (s.v === 'shop') { openMenu(); openShop(); return true; }\n    if (s.v === 'closet') { openMenu(); openCloset(); return true; }")
rep('    <section class="overlay" id="info" hidden>', """    <section class="overlay" id="closet" hidden>
      <div class="mapHead"><div class="mh-l"><button class="hbtn backbtn" id="clBack" aria-label="뒤로">←</button><h2>CUSTOMIZE</h2></div><div class="shopStats"><span class="coin" id="clCoins"></span></div></div>
      <div class="cl-stage"><canvas id="clCv" aria-label="내 볼러 미리보기"></canvas><div class="cl-now" id="clNow"></div><span class="cl-hint">↻ 끌어서 돌려 보기</span></div>
      <div class="cl-tabs" id="clTabs" role="tablist"><button data-cl="uni" role="tab"><img src="assets/ui/shirt.webp" alt="" draggable="false">유니폼<i>13</i></button><button data-cl="hair" role="tab"><img src="assets/ui/hair.webp" alt="" draggable="false">헤어<i>26</i></button></div>
      <div class="cl-grid" id="clGrid"></div>
      <div class="cl-bar"><button class="cl-btn2" id="clReset">되돌리기</button><button class="cl-btn1" id="clWear">착용하기</button></div>
    </section>
    <section class="overlay" id="info" hidden>""")
rep("$('#shBack').addEventListener('click', () => { audio.tick(); openMenu(); });\n", r"""$('#shBack').addEventListener('click', () => { audio.tick(); openMenu(); });
/* 35 꾸미기 창: 칸을 누르면 바로 입어 보고(CL.try), 「착용하기」로 저장 */
const CL = { tab: 'uni', try: null };
function closetWear() { const t = CL.try, U = UNI[t.kit]; try { BOWLER.setLook({ shirt: U.shirt, sleeve: U.sleeve, trim: U.trim, shorts: U.shorts, hairId: 'hair:' + t.hair }); } catch (e) { console.warn('look', e); } }
function renderCloset() {
  const t = CL.try, own = k => meta.cos.includes(k);
  $('#clCoins').innerHTML = coinTxt(meta.coins);
  document.querySelectorAll('#clTabs [data-cl]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.cl === CL.tab)));
  const tile = (key, art, name) => { const [kind, id] = key.split(':'), sel = (kind === 'uni' ? t.kit : t.hair) === id, worn = (kind === 'uni' ? meta.look.kit : meta.look.hair) === id;
    return `<button class="cl-it${sel ? ' sel' : ''}" data-clk="${key}" aria-pressed="${sel}"><span class="cl-art">${art}</span><b>${name}</b>${worn ? '<i class="cl-tag on">착용 중</i>' : own(key) ? '<i class="cl-tag">보유</i>' : `<i class="cl-tag free">${COS_PRICE ? coinTxt(COS_PRICE) : '무료'}</i>`}</button>`; };
  $('#clGrid').innerHTML = CL.tab === 'uni' ? Object.keys(UNI).map(k => tile('uni:' + k, uniArt(k), UNI[k].name)).join('')
    : HAIRS.map(([k, n]) => tile('hair:' + k, `<img src="assets/ui/hair/${k}.webp" alt="" loading="lazy" draggable="false">`, n)).join('');
  const U = UNI[t.kit], hn = (HAIRS.find(h => h[0] === t.hair) || HAIRS[0])[1];
  $('#clNow').innerHTML = `<span><i style="--k:${U.shirt};--t:${U.trim}"></i>${U.name} 유니폼</span><span><img src="assets/ui/hair.webp" alt="" draggable="false">${hn}</span>`;
  const changed = t.kit !== meta.look.kit || t.hair !== meta.look.hair, need = ['uni:' + t.kit, 'hair:' + t.hair].filter(k => !own(k));
  const w = $('#clWear'); w.disabled = !changed;
  w.innerHTML = !changed ? '착용 중' : need.length ? (COS_PRICE ? `받고 착용 · ${coinTxt(COS_PRICE * need.length)}` : '무료로 받고 착용') : '착용하기';
  $('#clReset').disabled = !changed;
}
function openCloset() {
  CL.try = { kit: meta.look.kit, hair: meta.look.hair };
  renderCloset(); showOnly('#closet'); $('#clGrid').scrollTop = 0;
  try { BOWLER.preview($('#clCv')); } catch (e) { console.warn('preview', e); }
}
function closeCloset() { try { BOWLER.preview(null); } catch (e) { } CL.try = null; wearLook(); openMenu(); }   // 확정 안 한 옷은 벗고 나가요
$('#closet').addEventListener('click', e => {
  const tb = e.target.closest('[data-cl]');
  if (tb) { audio.tick(); CL.tab = tb.dataset.cl; renderCloset(); $('#clGrid').scrollTop = 0; return; }
  const it = e.target.closest('[data-clk]');
  if (it && CL.try) { audio.pick(); const [kind, id] = it.dataset.clk.split(':'); if (kind === 'uni') CL.try.kit = id; else CL.try.hair = id; closetWear(); renderCloset(); }
});
$('#clWear').addEventListener('click', () => {
  const t = CL.try; if (!t) return;
  const need = ['uni:' + t.kit, 'hair:' + t.hair].filter(k => !meta.cos.includes(k)), cost = COS_PRICE * need.length;
  if (cost > meta.coins) { toast('코인이 부족해요'); return; }
  if (cost) meta.coins -= cost;
  for (const k of need) meta.cos.push(k);
  meta.look.kit = t.kit; meta.look.hair = t.hair; saveMeta(); wearLook(); audio.pick(); renderCloset();
  toast(`착용했어요 · ${UNI[t.kit].name} 유니폼 · ${HAIRS.find(h => h[0] === t.hair)[1]}`);
});
$('#clReset').addEventListener('click', () => { if (!CL.try) return; audio.tick(); CL.try = { kit: meta.look.kit, hair: meta.look.hair }; closetWear(); renderCloset(); });
$('#clBack').addEventListener('click', () => { audio.tick(); closeCloset(); });
""")
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + """/* 35 꾸미기 창(무대는 다은 v4 남보라, 버튼·칸은 기존 카툰풍 2026-12-09) */
#closet{--nb:linear-gradient(100deg,#27e1ff,#a46bff 52%,#ff3d9a);background:radial-gradient(90% 46% at 50% 26%,#4a2479 0%,#24113f 55%,#120a20 100%);overflow:hidden;gap:calc(8px*var(--u))}
#closet h2{background:var(--nb);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 calc(2px*var(--u)) 0 #0b0614)}
.cl-stage{position:relative;flex:1 1 0;min-height:calc(190px*var(--u));max-height:46vh;border-radius:calc(20px*var(--u));border:calc(2.5px*var(--u)) solid transparent;background:radial-gradient(60% 18% at 50% 88%,rgba(255,61,154,.55),rgba(39,225,255,.18) 55%,transparent 72%) padding-box,radial-gradient(70% 70% at 50% 35%,#3b1c63,#1b0d31 75%) padding-box,var(--nb) border-box;box-shadow:0 0 0 calc(2px*var(--u)) #0b0614,0 0 calc(22px*var(--u)) rgba(164,107,255,.35);overflow:hidden}
.cl-stage::before{content:'';position:absolute;left:50%;bottom:4%;width:62%;height:12%;transform:translateX(-50%);border-radius:50%;border:calc(2px*var(--u)) solid rgba(39,225,255,.75);box-shadow:0 0 calc(14px*var(--u)) rgba(39,225,255,.6),inset 0 0 calc(14px*var(--u)) rgba(255,61,154,.5);background:radial-gradient(closest-side,rgba(10,5,20,.55),transparent)}
.cl-stage::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.07),transparent 28%)}
#clCv{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab;z-index:1}
#clCv:active{cursor:grabbing}
.cl-now{position:absolute;left:calc(10px*var(--u));top:calc(10px*var(--u));z-index:2;display:grid;gap:calc(5px*var(--u));pointer-events:none}
.cl-now span{display:flex;align-items:center;gap:calc(6px*var(--u));width:max-content;padding:calc(3px*var(--u)) calc(10px*var(--u)) calc(3px*var(--u)) calc(5px*var(--u));border-radius:999px;background:rgba(12,6,24,.72);border:calc(1.5px*var(--u)) solid rgba(164,107,255,.6);font-size:calc(11.5px*var(--u));font-weight:800;color:#fff}
.cl-now i{width:calc(16px*var(--u));height:calc(16px*var(--u));border-radius:50%;background:var(--k);box-shadow:0 0 0 calc(2px*var(--u)) var(--t),0 0 0 calc(3.5px*var(--u)) #0b0614}
.cl-now img{width:calc(18px*var(--u));height:calc(18px*var(--u));object-fit:contain}
.cl-hint{position:absolute;right:calc(12px*var(--u));top:calc(12px*var(--u));z-index:2;font-size:calc(10.5px*var(--u));font-weight:800;color:rgba(255,255,255,.55);letter-spacing:.04em;pointer-events:none;white-space:nowrap}
.cl-tabs{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:calc(8px*var(--u))}
.cl-tabs button{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:calc(5px*var(--u));padding:calc(6px*var(--u)) 0;border-radius:calc(12px*var(--u));font-weight:900;font-size:calc(13.5px*var(--u));color:var(--ink2);background:var(--paper2);border:calc(2.5px*var(--u)) solid var(--ink2);box-shadow:0 calc(3px*var(--u)) 0 var(--ink2)}
.cl-tabs button img{width:calc(22px*var(--u));height:calc(22px*var(--u));object-fit:contain;opacity:.7}
.cl-tabs button i{font-style:normal;font-size:calc(10px*var(--u));font-weight:900;padding:0 calc(6px*var(--u));border-radius:999px;color:#fff;background:var(--ink2)}
.cl-tabs button[aria-selected="true"]{background:#ffd84a;transform:translateY(calc(2px*var(--u)));box-shadow:0 calc(1px*var(--u)) 0 var(--ink2)}
.cl-tabs button[aria-selected="true"] img{opacity:1}
.cl-tabs button[aria-selected="true"] i{background:#ff5a4e}
.cl-tabs button:focus-visible,.cl-it:focus-visible,.cl-bar button:focus-visible{outline:3px solid #4aa3ff;outline-offset:2px}
.cl-grid{flex:1 1 0;min-height:calc(150px*var(--u));overflow-y:auto;display:grid;grid-template-columns:repeat(4,1fr);align-content:start;gap:calc(7px*var(--u));padding:calc(3px*var(--u)) calc(2px*var(--u)) calc(6px*var(--u));overscroll-behavior:contain}
.cl-it{all:unset;cursor:pointer;position:relative;box-sizing:border-box;display:grid;justify-items:center;gap:calc(3px*var(--u));padding:calc(5px*var(--u)) calc(4px*var(--u)) calc(6px*var(--u));border-radius:calc(14px*var(--u));background:var(--paper);border:calc(2.5px*var(--u)) solid var(--ink2);box-shadow:0 calc(3px*var(--u)) 0 var(--ink2);transition:transform .12s}
.cl-it:active{transform:translateY(calc(2px*var(--u)));box-shadow:0 calc(1px*var(--u)) 0 var(--ink2)}
.cl-it.sel{background:#ffd84a;box-shadow:0 calc(3px*var(--u)) 0 var(--ink2),0 0 0 calc(3px*var(--u)) #fff}
.cl-art{display:grid;place-items:center;width:100%;aspect-ratio:1;border-radius:calc(9px*var(--u));background:#fff;border:calc(2px*var(--u)) solid var(--ink2);box-sizing:border-box;overflow:hidden}
.cl-art img{width:100%;height:100%;object-fit:cover}
.cl-it b{font-size:calc(10.5px*var(--u));font-weight:800;color:var(--ink2);text-align:center;line-height:1.15;min-height:2.3em;display:grid;place-items:center}
.cl-tag{position:absolute;top:calc(2px*var(--u));right:calc(2px*var(--u));z-index:1;font-style:normal;font-size:calc(9px*var(--u));font-weight:900;padding:calc(1px*var(--u)) calc(6px*var(--u));border-radius:999px;background:var(--paper);color:var(--ink2);border:calc(1.5px*var(--u)) solid var(--ink2)}
.cl-tag.on{background:#ff5a4e;color:#fff;border-color:var(--ink2)}
.cl-tag.free{background:#4aa3ff;color:#fff;border-color:var(--ink2)}
.cl-tag .cicon{width:1em;height:1em;vertical-align:-.12em}
.cl-bar{flex:none;display:grid;grid-template-columns:1fr 2fr;gap:calc(8px*var(--u));padding-bottom:env(safe-area-inset-bottom)}
.cl-bar button{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:calc(5px*var(--u));height:calc(48px*var(--u));border-radius:calc(12px*var(--u));font-weight:900;font-size:calc(15px*var(--u));color:var(--ink2);border:calc(2.5px*var(--u)) solid var(--ink2);box-shadow:0 calc(4px*var(--u)) 0 var(--ink2)}
.cl-bar .cl-btn1{background:#ffd84a}
.cl-bar .cl-btn2{background:#fff}
.cl-bar button:active{transform:translateY(calc(2px*var(--u)));box-shadow:0 calc(1px*var(--u)) 0 var(--ink2)}
.cl-bar button:disabled{cursor:default;opacity:.55;transform:none}
.cl-btn1 .cicon{width:1.1em;height:1.1em}
@media (max-height:620px){.cl-stage{min-height:calc(160px*var(--u))}.cl-grid{grid-template-columns:repeat(5,1fr)}}
""")

# 36) 등급 F~S·연습 투구·서는 위치 팝업(2026-12-08 대표님
#   「각 게임 전에 연습 투구, 스킵 가능, 레인마다 2번씩(오픈 2번 / 리그 4번)」
#   「등급을 F~A, 가장 높은 S로. 등급 미션은 이전 기록 상관없이 등급 달성 후 다시 깨야 상승. 상승 때는 홈으로 나왔을 때 화려한 연출」
#   「보드 위치는 캐릭터 슬라이드가 아니라 발·어드레스 라인을 터치하면 가운데 팝업: 발 확대, 한 보드씩 끊어 움직임, 0.n 보드 없앰」
#   → 2026-12-09 「팝업을 없애고 기존처럼 캐릭터를 드래그, 드래그하면 발 쪽으로 자연스럽게 확대되면서 화면에 크게 보드 숫자」)
import os as _os
_P36 = lambda n: open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'p36', n), encoding='utf-8').read()
P36_HTML, P36_GRADE_JS, P36_POS_JS, P36_CSS = _P36('pop.html'), _P36('grade.js'), _P36('pos.js'), _P36('p36.css')
def repx(a, b, new):   # a로 시작해 b로 끝나는 덩어리(처음 1곳)를 바꿔요
    global s
    assert s.count(a) == 1, a[:60]
    i = s.index(a); j = s.index(b, i) + len(b)
    s = s[:i] + new + s[j:]
def repall(old, new):
    global s
    assert old in s, old[:80]
    s = s.replace(old, new)

# 36-1 등급 표: 미션은 그 등급이 된 뒤에 센 것만(올라가면 meta.task·p180을 비워요)
repx("const STAGES = [", "  { name: '프로', learn: '레인 변화와 상대 전략', tasks: [], unlock: {} },\n];", """const STAGES = [
  { name: 'F', learn: '직구, 기본 조작, 스페어', tasks: [
      { id: 'g100', name: '10프레임 경기 100점 이상', need: 1 },
      { id: 'spares', name: '스페어 처리 5회', need: 5 }],
    unlock: { patterns: ['short'] } },
  { name: 'E', learn: '스트라이크 감 잡기', tasks: [
      { id: 'g130', name: '10프레임 경기 130점 이상', need: 1 },
      { id: 'strikes', name: '스트라이크 10회', need: 10 }],
    unlock: {} },
  { name: 'D', learn: '훅, 포켓 진입각, 회전', tasks: [
      { id: 'pocket4', name: '진입각 3.5° 이상으로 포켓 히트 5회', need: 5 },
      { id: 'turkey', name: '스트라이크 3연속', need: 1 }],
    unlock: { patterns: ['medium'] } },
  { name: 'C', learn: '스페어 마무리와 안정된 점수', tasks: [
      { id: 'g160', name: '10프레임 경기 160점 이상', need: 1 },
      { id: 'spares', name: '스페어 처리 15회', need: 15 }],
    unlock: {} },
  { name: 'B', learn: '패턴과 공 특성에 맞춘 조정', tasks: [
      { id: 'p180', name: '서로 다른 패턴 3개에서 180점 이상', need: 3 }],
    unlock: { balls: [], patterns: ['long'] } },
  { name: 'A', learn: '레인 변화와 상대 전략', tasks: [
      { id: 'g220', name: '10프레임 경기 220점 이상', need: 1 },
      { id: 'five', name: '스트라이크 5연속', need: 1 }],
    unlock: {} },
  { name: 'S', learn: '최고 등급', tasks: [], unlock: {} },
];
const GRADE_COL = { F: '#9a95a8', E: '#3fc98a', D: '#38b6ff', C: '#5a7bff', B: '#b25cff', A: '#ff8a2a', S: '#ffd23a' };
const gradeBadge = (g, cls = '') => `<span class="gbadge g-${g} ${cls}" style="--gc:${GRADE_COL[g]}"><b>${g}</b></span>`;
const nextGradeTxt = () => { const N = STAGES[meta.stage + 1], u = UNLOCK_TXT(STAGES[meta.stage].unlock); return N ? `${N.name}등급${u ? ` · ${u} 해금` : ''}` : ''; };
// 예전 4단계(입문·중급·상급·프로) 기록 → 새 등급(열린 패턴은 그대로): 입문 F, 중급 E, 상급 C, 프로 A. 미션 진행은 새로 시작
function migGrade(m) { if (!m || m.gv === 2) return; m.stage = [0, 1, 3, 5][m.stage | 0] ?? 0; m.task = {}; m.p180 = {}; m.gv = 2; }""")
rep("try { const m = JSON.parse(localStorage.getItem('pincrash5-meta') || '{}'); Object.assign(meta, m); } catch (e) {}",
    "try { const m = JSON.parse(localStorage.getItem('pincrash5-meta') || '{}'); Object.assign(meta, m); } catch (e) {}\nmigGrade(meta);")
rep("      Object.assign(meta, srv); meta.syncedAt", "      migGrade(srv); Object.assign(meta, srv); meta.syncedAt")
rep("        Object.assign(meta, JSON.parse(META0), keep);", "        Object.assign(meta, JSON.parse(META0), keep); meta.gv = 2;")
rep("성장 ${meta.stage + 1}단계)", "${STAGES[meta.stage].name}등급)")
repx("function checkStage() {", "  saveMeta();\n}", """function checkStage() {
  const S = STAGES[meta.stage];
  if (!S || !S.tasks.length) return;
  if (S.tasks.every(t => taskVal(t.id) >= t.need)) {
    const u = S.unlock;
    (u.balls || []).forEach(b => { if (!meta.balls.includes(b)) meta.balls.push(b); });
    (u.patterns || []).forEach(p => { if (!meta.patterns.includes(p)) meta.patterns.push(p); });
    if (u.oilChange) meta.oilChange = true;
    meta.stage++; meta.task = {}; meta.p180 = {};   // 새 등급 미션은 지금부터 다시 세요
    meta.gradeUp = { from: S.name, to: STAGES[meta.stage].name, u: UNLOCK_TXT(u) };   // 홈으로 나오면 연출(gradeUpShow)
    saveMeta();
    setTimeout(() => banner('등급 미션 완료', '홈으로 나가면 새 등급을 받아요'), 1600);
    try { newsPost(`${STAGES[meta.stage].name}등급으로 올라섰어요`); } catch (e) {}
  }
  saveMeta();
}""")
rep("    title = 'STRIKE'; S.streak++; meta.strikes++;\n    if (S.streak >= 3) bumpTask('turkey');",
    "    title = 'STRIKE'; S.streak++; meta.strikes++; bumpTask('strikes');\n    if (S.streak >= 3) bumpTask('turkey');\n    if (S.streak >= 5) bumpTask('five');")
rep("    if (score >= 100) bumpTask('g100');", "    for (const t of STAGES[meta.stage].tasks) { const g = /^g(\\d+)$/.exec(t.id); if (g && score >= +g[1]) bumpTask(t.id); }   // g100·g130·g160·g220")
repall("${S.name} 단계", "${S.name}등급")
repall("${STAGES[meta.stage].name} 단계", "${STAGES[meta.stage].name}등급")
repall("'모든 단계 완료'", "'최고 등급'")
repall("`과제 ${done}/${S.tasks.length}`", "`미션 ${done}/${S.tasks.length}`")
rep("${unlockStageOf('patterns', p)} 단계</span>", "${unlockStageOf('patterns', p)}등급</span>")
rep('aria-label="성장 단계 보기"><span class="hl-t"><b>${S.name}등급</b>', 'aria-label="등급 미션 보기"><span class="hl-t"><b>${gradeBadge(S.name, \'sm\')}${S.name}등급</b>')
rep("<span>${S.name}등급 · 모든 성장 과제를 마쳤어요</span>", "<span>${S.name}등급 · 최고 등급이에요</span>")
rep("<b>${S.name}등급 과제</b><span>다 하면: ${UNLOCK_TXT(S.unlock)}</span>", "<b>${S.name}등급 미션</b><span>다 하면: ${nextGradeTxt()}</span>")
rep("${S.tasks.length ? `<span class=\"irew\">다 하면 ${UNLOCK_TXT(S.unlock)} 해금</span>` : ''}", "${S.tasks.length ? `<span class=\"irew\">다 하면 ${nextGradeTxt()}</span>` : ''}")
rep("<i>${i < meta.stage ? '✓' : i + 1}</i><span>${st.name}</span>", "<i>${i < meta.stage ? '✓' : st.name}</i><span>${st.name}등급</span>")
rep(".isteps{display:grid;grid-template-columns:repeat(4,1fr);", ".isteps{display:grid;grid-template-columns:repeat(7,1fr);")

# 36-2 등급 상승 연출: 미션을 다 깨면 meta.gradeUp만 남기고, 홈으로 나왔을 때 보여줘요
rep("  netGlobal();\n  showOnly('#menu');\n}", "  netGlobal();\n  showOnly('#menu');\n  if (meta.gradeUp) setTimeout(gradeUpShow, 450);\n}")
rep('    <section class="overlay" id="closet" hidden>', P36_HTML + '    <section class="overlay" id="closet" hidden>')
rep("/* 35 꾸미기 창: 칸을 누르면 바로 입어 보고(CL.try), 「착용하기」로 저장 */", P36_GRADE_JS + "\n/* 35 꾸미기 창: 칸을 누르면 바로 입어 보고(CL.try), 「착용하기」로 저장 */")
rep("  if (open('#dlg')) { closeDlg(false); return true; }\n", "  if (open('#dlg')) { closeDlg(false); return true; }\n  if (open('#gradeUp')) { gradeUpClose(); return true; }\n")

# 36-3 연습 투구: 설정 화면 경기(크레이지 빼고)는 시작 전에 레인마다 2번(오픈 2 · 리그 4). 점수·기록·미션에 안 들어가고 언제든 건너뛰기
rep("const laneNow = S => S && S.lanes && S.lanes.length ? S.lanes[S.lanes.length > 1 ? S.fi % 2 : 0] : null;",
    "const laneNow = S => S && S.lanes && S.lanes.length ? S.lanes[S.lanes.length > 1 ? (S.warm ? Math.floor(S.warm.i / 2) : S.fi) % 2 : 0] : null;   // 연습 투구 중엔 2번마다 옆 레인")
rep("  if (crazy) { crazyFx(sim); updateHud(); crazyBanner(); return; }\n",
    "  if (crazy) { crazyFx(sim); updateHud(); crazyBanner(); return; }\n  if (kind === 'game') { session.warm = { i: 0, n: (session.lanes ? session.lanes.length : 1) * 2 }; updateHud(); banner('연습 투구', `${laneTxt(session)}레인마다 2번 · 점수에 안 들어가요`); return; }\n")
rep("  session.throws.push(L);\n  if (session.online) netResult(L);", "  if (!session.warm) session.throws.push(L);\n  if (session.online) netResult(L);")
rep("  if (!L.assist && !session.trial) { meta.throws++;", "  if (!L.assist && !session.trial && !session.warm) { meta.throws++;")
rep("  if (session.kind === 'game') gameRoll(knocked, standIds, ana);", "  if (session.warm) warmRoll(knocked, standIds, ana);\n  else if (session.kind === 'game') gameRoll(knocked, standIds, ana);")
rep("function finishSweep() {", """function warmRoll(knocked, standIds, ana) {
  const S = session, W = S.warm; W.i++;
  const clear = standIds.length === 0;
  banner(clear ? 'STRIKE' : ana.gutter && !knocked ? 'GUTTER' : `${knocked}`, `연습 투구 ${W.i}/${W.n}${metricLine(ana) ? ' · ' + metricLine(ana) : ''}`);
  if (clear) audio.strike(); else audio.miss();
  S.rack = 'full';
  setTimeout(() => {
    if (session !== S || !S.warm) return;
    if (W.i >= W.n) { warmEnd(false); return; }
    if (S.lanes && S.lanes.length > 1 && W.i % 2 === 0) { const LN = laneNow(S); S.oil = LN.oil; toast(`${LN.no}번 레인에서 연습 투구`); }
    mode = 'sweep'; sweepT = 0;
  }, 1300);
}
// 연습 끝(다 던졌거나 건너뛰기): 1프레임 레인으로 돌아가 새 랙으로 시작
function warmEnd(skip) {
  const S = session; if (!S || !S.warm) return;
  S.warm = null; S.rack = 'full';
  const LN = laneNow(S); if (LN) S.oil = LN.oil;
  banner(S.n === 5 ? '신속 경기' : '1프레임', `${LN ? LN.no + '번 레인 · ' : ''}경기 시작`);
  if (skip) startRoll(); else { mode = 'sweep'; sweepT = 0; }
  updateHud();
}
function finishSweep() {""")
rep("  else if (S.kind === 'game') sb.innerHTML = scoreRow(S.frames, S.n, S.fi, mode === 'over', frameScores(), frameMarks);",
    "  else if (S.warm) { sb.style.gridTemplateColumns = ''; sb.innerHTML = `<div class=\"prac\"><b>연습 투구</b><span>${laneNow(S) ? laneNow(S).no + '번 레인 · ' : ''}${Math.min(S.warm.i + 1, S.warm.n)}/${S.warm.n}</span></div>`; }\n  else if (S.kind === 'game') sb.innerHTML = scoreRow(S.frames, S.n, S.fi, mode === 'over', frameScores(), frameMarks);")
rep("  updateOppBar();\n  updateAimInfo();\n}", "  $('#warmSkip').hidden = !(S.warm && mode === 'aim');\n  updateOppBar();\n  updateAimInfo();\n}")
rep('      <div id="foulWarn" hidden role="alert"></div>\n    </div>', '      <div id="foulWarn" hidden role="alert"></div>\n      <button id="warmSkip" hidden>연습 건너뛰기 ›</button>\n    </div>')

# 36-4 서는 위치: 발·어드레스 라인을 잡고 옆으로 끌어요. 끄는 동안 큰 보드 숫자, 한 보드씩(정수 보드). 카메라 확대는 2026-12-09 제거
rep("  if (p.y > vh * 0.62) { gesture = { id: e.pointerId, phase: 'pos', x0: p.x, bx0: ballX, scale: Math.abs(toScreen(ballX + 10, BALL_START_Y, 0).x - toScreen(ballX, BALL_START_Y, 0).x) / 10 }; return; }",
    "  if (onStance(p)) { gesture = { id: e.pointerId, phase: 'pos' }; posStart(p); return; }")
repx("  if (s.phase === 'grab' && Math.abs(p.x - s.x0) > 12 && Math.abs(p.x - s.x0) > Math.abs(p.y - s.y0) * 1.2) {", "    return;\n  }\n", "")
rep("  if (gesture.phase === 'aim') setAimToward(p.x, p.y);", "  if (gesture.phase === 'pos') { posMove(p); return; }\n  if (gesture.phase === 'aim') setAimToward(p.x, p.y);")
rep("  if (gesture && e.pointerId === gesture.id) gesture = null;\n}", "  if (gesture && e.pointerId === gesture.id) { const g = gesture; gesture = null; if (g.phase === 'pos') posEnd(); }\n}")
rep("$('#aimInfo').textContent = `서는 곳 ${fmtB(boardOf(ballX))} →", "$('#aimInfo').textContent = `서는 곳 ${Math.round(boardOf(ballX))} →")
# 36-5 에이밍 스팟(화살표 조준)도 한 보드씩(2026-12-09 대표님 「에이밍 스팟도 한 보드씩 끊어 움직이게」): 손가락 위치를 가까운 정수 보드로, 바뀔 때 틱·진동
rep("  aimOff = (p.x - ballX) * (ARROW_Y - BALL_START_Y) / (p.y - BALL_START_Y);\n  clampAim(); updateAimInfo();",
    "  const b0 = Math.round(boardOf(ballX + aimOff)), u = boardOf(-lane.half + 1), v = boardOf(lane.half - 1);\n  const bd = clamp(Math.round(boardOf(ballX + (p.x - ballX) * (ARROW_Y - BALL_START_Y) / (p.y - BALL_START_Y))), Math.ceil(Math.min(u, v) - 1e-6), Math.floor(Math.max(u, v) + 1e-6));\n  aimOff = xOfBoard(bd) - ballX; updateAimInfo();\n  if (bd !== b0) { audio.tick(0.3); haptic(6); }")
rep("→ 화살표 ${fmtB(boardOf(ballX + aimOff))}`;", "→ 화살표 ${Math.round(boardOf(ballX + aimOff))}`;")
rep("function beginRoll(isReplay) {\n", "function beginRoll(isReplay) {\n  posEnd();\n")
rep("  if (quality === 'low') renderer.render(scene, camera); else composer.render();\n  requestAnimationFrame(frame);",
    "  if (quality === 'low') renderer.render(scene, camera); else composer.render();\n  if (PP.on && (mode !== 'aim' || !session || !gesture || gesture.phase !== 'pos')) posEnd();\n  requestAnimationFrame(frame);")
rep("/* 파워 게이지 */\nfunction showGauge(on) {", P36_POS_JS + "\n/* 파워 게이지 */\nfunction showGauge(on) {")
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + P36_CSS)

# 37) 60인 대회(2026-12-09 대표님 「60명 참가하는 대회, 1~10단계(1단계 1등 에버 180 언저리 · 10단계 10등 에버 250 언저리),
#   3게임 올핀, 리그전, 모든 레인 사람 꽉꽉, 커티시, 1게임 끝날 때마다 표 · 마지막에도 전체 표」). 큰 코드는 tools/p37/(cup.js·cup.css·cup.html)
_P37 = lambda n: open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'p37', n), encoding='utf-8').read()
P37_JS, P37_CSS, P37_HTML = _P37('cup.js'), _P37('cup.css'), _P37('cup.html')
# 37-1 세션: 대회는 게임 사이에 같은 레인(오일 마름 이어짐)을 그대로 쓰고, 커티시·기다리는 사람을 켜요
rep("  if (opts.lanes) { session.lanes = makeLanes(pat, opts.lanes); session.oil = session.lanes[0].oil; }",
    "  if (opts.keepLanes) { session.lanes = opts.keepLanes; session.oil = session.lanes[0].oil; }\n  else if (opts.lanes) { session.lanes = makeLanes(pat, opts.lanes); session.oil = session.lanes[0].oil; }\n  session.cup = opts.cup || null; BOWLER.setCourtesy(!!opts.cup, cupMeUp); BOWLER.setCrowd(!!opts.cup);")
rep("['#menu', '#setup', '#tour', '#results', '#info', '#shop', '#closet', '#online', '#analysis', '#bpick'].forEach(s => $(s).hidden = true);",
    "['#menu', '#setup', '#tour', '#results', '#info', '#shop', '#closet', '#online', '#analysis', '#bpick', '#cupRes'].forEach(s => $(s).hidden = true);")
rep("const OVERLAYS = ['#title', '#menu', '#setup', '#tour',", "const OVERLAYS = ['#title', '#menu', '#setup', '#tour', '#cupRes',")
rep("  if (S.tour) { tourFinish(score); return; }\n  openResults(score);", "  if (S.tour) { tourFinish(score); return; }\n  if (S.cup) { cupFinish(score); return; }\n  openResults(score);")
rep("async function askQuitSolo() {\n", """async function askQuitSolo() {
  if (session && session.cup && mode !== 'over') {
    if (mode === 'roll') return;
    if (!await pcConfirm({ title: '대회 경기를 잠시 나갈까요?', msg: '지금 치던 게임은 처음부터 다시 쳐요.\\n끝낸 게임 점수와 순위는 그대로예요.', ok: '나가기', cancel: '계속하기' })) return;
    tourTab = 'cup'; openMenu('solo'); openTour(); return;
  }
""")
rep("  if (open('#gradeUp')) { gradeUpClose(); return true; }\n", "  if (open('#gradeUp')) { gradeUpClose(); return true; }\n  if (open('#cupRes')) { cupResBack(); return true; }\n")
# 37-2 모든 레인 꽉: 대회면 보이는 다른 레인 5개 모두에 볼러(짝 레인 = 리그 상대, 내 리턴기를 같이 써요). 리턴기는 그 레인이 속한 쌍의 가운데
rep("  const retOf = k => (k < 0 ? k - 0.5 : k + 0.5) * rs * PAIR_D;", "  const retOf = k => (Math.floor(k / 2) * 2 + 0.5) * rs * PAIR_D;   // 쌍 {0,1}·{2,3}·{-2,-1}의 가운데")
rep("pins: LANEK[k].pins }).filter(Boolean)", "pins: LANEK[k].pins, k }).filter(Boolean)")
rep("npcSlots = npcSlots.map(k => 1 - k); }", "npcSlots = npcSlots.map(k => k === 1 ? 1 : 1 - k); }   // 짝 레인 볼러(리그 상대)는 늘 내 짝 레인")
rep("  const moved = laneSideSess === session && LN && laneSideNo != null",
    "  if (laneSideSess !== session) npcSlots = session && session.cup ? [-1, 1, 2, -2, 3] : [-1, 2];   // 앞의 3명만 진짜 물리(bowler.js NPC_PHYS)\n  const moved = laneSideSess === session && LN && laneSideNo != null")
# 37-3 커티시: 옆 레인이 던지는 중이면 공을 못 잡아요(위에 「옆 레인 투구 중」)
rep("  if (onBall) {\n    swing = { id: e.pointerId, phase: 'grab',", "  if (onBall && cupCourtesyBlock()) { gesture = { id: e.pointerId, phase: 'none' }; return; }\n  if (onBall) {\n    swing = { id: e.pointerId, phase: 'grab',")
rep("  if (PP.on && (mode !== 'aim' || !session || !gesture || gesture.phase !== 'pos')) posEnd();\n",
    "  if (PP.on && (mode !== 'aim' || !session || !gesture || gesture.phase !== 'pos')) posEnd();\n  cupHudTick();\n")
rep('      <button id="warmSkip" hidden>연습 건너뛰기 ›</button>\n', '      <button id="warmSkip" hidden>연습 건너뛰기 ›</button>\n      <div id="courtesy" hidden role="status">커티시 · <b>옆 레인 투구 중</b></div>\n')
# 37-4 토너먼트 화면에 탭(1:1 토너먼트 · 60인 대회), 결과 표 화면
rep("function renderTour() {\n", "function renderTour() {\n  if (tourTab === 'cup') { renderCup(); return; }\n")
rep("  $('#tourBody').innerHTML = h;\n}\n", "  $('#tourBody').innerHTML = tourTabsHtml() + h;\n}\n")
rep('    <section class="overlay" id="tour" hidden>', P37_HTML + '    <section class="overlay" id="tour" hidden>')
rep("/* 파워 게이지 */\nfunction showGauge(on) {", P37_JS + "\n/* 파워 게이지 */\nfunction showGauge(on) {")
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n' + P37_CSS)

# 38) 에이밍 스팟 모양(2026-12-09 대표님 참고 그림 「에이밍 스팟 스타일 위처럼」 + 「기존 화살표 제거」):
#   빨간 마름모 표시·크림 점선 띠 → 갈색 동그라미 보드 번호 핀(화살표를 가리킴) + 공에서 화살표까지 주황 선
rep("  markerMesh.rotation.x = -Math.PI / 2; markerMesh.renderOrder = 3; scene.add(markerMesh);",
    "  markerMesh.rotation.x = -Math.PI / 2; markerMesh.renderOrder = 3; markerMesh.visible = false;   // 2026-12-09 빨간 화살표 표시는 안 씀(#aimTag)")
repx("  const dashTex = canvasTex(32, 64, (g, w, h) => {", "  dashTex.wrapS = THREE.ClampToEdgeWrapping; dashTex.wrapT = THREE.RepeatWrapping;\n",
    """  const dashTex = canvasTex(32, 128, (g, w, h) => {   // 주황 선: 가운데 밝은 심 + 옆으로 번지는 빛, 양끝은 흐려져요
    g.clearRect(0, 0, w, h);
    const gx = g.createLinearGradient(0, 0, w, 0);
    gx.addColorStop(0, 'rgba(255,100,10,0)'); gx.addColorStop(.18, 'rgba(255,100,10,.5)'); gx.addColorStop(.32, '#ff6a12'); gx.addColorStop(.5, '#ff9a3c'); gx.addColorStop(.68, '#ff6a12'); gx.addColorStop(.82, 'rgba(255,100,10,.5)'); gx.addColorStop(1, 'rgba(255,100,10,0)');
    g.fillStyle = gx; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const gy = g.createLinearGradient(0, 0, 0, h);
    gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(.12, '#000'); gy.addColorStop(.85, '#000'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gy; g.fillRect(0, 0, w, h);
  });
  dashTex.wrapS = dashTex.wrapT = THREE.ClampToEdgeWrapping;
""")
rep("function hideAimVisuals() { markerMesh.visible = guideLine.visible = rangeLine.visible = hookLine.visible = false; if (aimRibbon) aimRibbon.visible = false; }",
    "function hideAimVisuals() { markerMesh.visible = guideLine.visible = rangeLine.visible = hookLine.visible = false; if (aimRibbon) aimRibbon.visible = false; aimTag(null); }\n" + r"""// 에이밍 스팟 핀: 갈색 동그라미 보드 번호 + 아래로 화살표를 가리키는 꼬리(화면 위 HTML, 캔버스 좌표)
let aimTagB = null;
function aimTag(p, b) {
  const el = $('#aimTag'); if (!el) return;
  if (!p || p.behind) { if (!el.hidden) el.hidden = true; return; }
  if (el.hidden) el.hidden = false;
  el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
  if (b !== aimTagB) { aimTagB = b; el.firstElementChild.textContent = b; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}""")
rep("  markerMesh.visible = show; guideLine.visible = false; rangeLine.visible = false; hookLine.visible = false;\n  if (aimRibbon) aimRibbon.visible = show;\n  if (!show) return;",
    "  markerMesh.visible = false; guideLine.visible = false; rangeLine.visible = false; hookLine.visible = false;\n  if (aimRibbon) aimRibbon.visible = show;\n  if (!show) { aimTag(null); return; }")
rep("  markerMesh.position.copy(T3(mx, ARROW_Y, 0.15)); markerMesh.scale.setScalar(pulse);",
    "  aimTag(toScreen(mx, ARROW_Y, 0), Math.round(boardOf(ballX + aimOff)));")
rep("  const endY = ARROW_Y;   // 조준선은 가운데 화살표(에이밍 스팟)까지만",
    "  const endY = ARROW_Y - 2;   // 주황 선은 화살표(에이밍 스팟) 바로 앞까지")
rep("aimRibbon.scale.set(1.5, 1, len);\n    aimRibbon.material.map.repeat.set(1, len / 16);\n    aimRibbon.material.map.offset.y = -(performance.now() / 1000 * 0.6) % 1;   // 점선이 천천히 앞으로 흘러요",
    "aimRibbon.scale.set(2.2, 1, len);")
rep('    <canvas id="cv" aria-label="볼링 레인 화면"></canvas>\n',
    '    <canvas id="cv" aria-label="볼링 레인 화면"></canvas>\n    <div id="aimTag" hidden aria-hidden="true"><b></b></div>\n')
rep('#chatFab[hidden]{display:none}\n', '#chatFab[hidden]{display:none}\n'
    '#aimTag{position:absolute;left:0;top:0;pointer-events:none;z-index:1;will-change:transform}\n'
    '#aimTag[hidden]{display:none}\n'
    '#aimTag b{position:absolute;left:0;bottom:calc(18px*var(--u));transform:translateX(-50%);display:grid;place-items:center;min-width:calc(36px*var(--u));height:calc(36px*var(--u));padding:0 calc(3px*var(--u));box-sizing:border-box;border-radius:999px;background:rgba(122,90,58,.9);border:calc(2px*var(--u)) solid rgba(255,238,214,.6);color:#fff;font:800 calc(18px*var(--u))/1 system-ui,sans-serif;letter-spacing:-.02em;box-shadow:0 calc(2px*var(--u)) calc(6px*var(--u)) rgba(40,24,10,.35)}\n'
    '#aimTag::after{content:"";position:absolute;left:calc(-2.5px*var(--u));bottom:0;width:calc(5px*var(--u));height:calc(20px*var(--u));background:#4a3424;clip-path:polygon(0 0,100% 0,50% 100%)}\n'
    '#aimTag.bump b{animation:atBump .18s ease-out}\n'
    '@keyframes atBump{0%{transform:translateX(-50%) scale(1.18)}100%{transform:translateX(-50%) scale(1)}}\n'
    '@media (prefers-reduced-motion:reduce){#aimTag.bump b{animation:none}}\n')

# 39) 패턴 3개·공 15개(2026-12-09 대표님 「예시 패턴 이미지 참고해서 패턴 추가」「공도 각 종류마다 3개씩, 특징과 성능 겹치지 않게」「패턴 이름은 지금처럼 심플 직관적」)
#   + 60인 대회: 레인 교대 대기(리그 상대가 순간이동하지 않게)·커티시 대기 뒤로 물러서기·화면 누르면 건너뛰기·최종 순위 연출(코드는 tools/p37/cup.js)
# 39-1 패턴: 예시 그림(존 구성 + 단면)처럼 길이에 따라 모양이 바뀌어요 → amount(보드, ft). 기존 패턴은 ft를 안 써서 그대로
rep("  long:   { name: '롱 플랫', len: 47, diff: '어려움', d: '47피트, 오일이 많고 길어요. 늦게 조금만 꺾이니 안쪽 라인과 마찰이 강한 공이 필요해요.', amount: () => 1.0 },\n};",
    "  long:   { name: '롱 플랫', len: 47, diff: '어려움', d: '47피트, 오일이 많고 길어요. 늦게 조금만 꺾이니 안쪽 라인과 마찰이 강한 공이 필요해요.', amount: () => 1.0 },\n"
    "  // 2026-12-09 대표님 예시 패턴 3장: 블록(가운데 넓고 바깥이 벽처럼 마름) · 크라운(가운데가 산처럼, 뒤로 갈수록 가운데만) · 테이퍼(앞이 가장 많고 뒤로 갈수록 얇아짐)\n"
    "  block:  { name: '미디엄 블록', len: 44, diff: '보통', d: '44피트. 가운데 10~30보드에 오일이 두껍고 바깥은 벽처럼 확 말라 있어요. 바깥으로 나간 공이 강하게 돌아와 실수를 많이 받아줘요.', amount: (b, ft = 10) => { const d = Math.abs(b - 20), w = ft < 25 ? 10 : ft < 35 ? 10 - (ft - 25) * 0.5 : 5, v = ft < 30 ? 1 : ft < 35 ? 0.8 : 0.55; return v * (d <= w ? 1 : d <= w + 3 ? 1 - 0.65 * (d - w) / 3 : Math.max(0.2, 0.35 - 0.02 * (d - w - 3))); } },\n"
    "  crown:  { name: '미디엄 크라운', len: 44, diff: '보통', d: '44피트. 가운데가 산처럼 가장 두껍고 바깥으로 갈수록 서서히 얇아져요. 뒤로 갈수록 가운데만 남아 한 보드 차이가 조금씩 결과를 바꿔요.', amount: (b, ft = 10) => { const d = Math.abs(b - 20), w = ft < 22 ? 6 : ft < 36 ? 6 - (ft - 22) * 4 / 14 : 2, v = ft < 28 ? 1 : ft < 36 ? 1 - (ft - 28) * 0.35 / 8 : 0.65 - (ft - 36) * 0.3 / 8; return v * (d <= w ? 1 : Math.max(0.12, 1 - 0.85 * (d - w) / 12)); } },\n"
    "  taper:  { name: '롱 테이퍼', len: 46, diff: '어려움', d: '46피트. 앞쪽에 오일이 가장 많고 뒤로 갈수록 점점 얇아져요. 길게 가다 부드럽게 꺾이지만, 늦게 꺾이는 공은 핀까지 힘이 모자라요.', amount: (b, ft = 5) => { const d = Math.abs(b - 20), v = ft < 10 ? 1 : ft < 18 ? 0.92 : ft < 27 ? 0.82 : ft < 35 ? 0.72 : ft < 40 ? 0.6 : 0.48; return v * (d <= 5 ? 1 : Math.max(0.35, 1 - 0.65 * (d - 5) / 11)); } },\n};")
rep("      let a = pat.amount(board);", "      let a = pat.amount(board, ft);")
rep("  PHYS.fillOil(grid, { len: P.len + c.len, amount: b => P.amount(b) * c.vol * (b <= 7 || b >= 33 ? c.out : 1) });",
    "  PHYS.fillOil(grid, { len: P.len + c.len, amount: (b, ft) => P.amount(b, ft) * c.vol * (b <= 7 || b >= 33 ? c.out : 1) });")
# 해금: 블록 E등급 · 크라운 C등급 · 테이퍼 A등급(이미 그 등급을 지난 사람은 불러올 때 열어 줘요)
rep("      { id: 'strikes', name: '스트라이크 10회', need: 10 }],\n    unlock: {} },", "      { id: 'strikes', name: '스트라이크 10회', need: 10 }],\n    unlock: { patterns: ['block'] } },")
rep("      { id: 'spares', name: '스페어 처리 15회', need: 15 }],\n    unlock: {} },", "      { id: 'spares', name: '스페어 처리 15회', need: 15 }],\n    unlock: { patterns: ['crown'] } },")
rep("      { id: 'five', name: '스트라이크 5연속', need: 1 }],\n    unlock: {} },", "      { id: 'five', name: '스트라이크 5연속', need: 1 }],\n    unlock: { patterns: ['taper'] } },")
rep("migGrade(meta);\n", "migGrade(meta);\n"
    "// 지난 등급에서 열렸어야 할 패턴(나중에 추가된 것 포함)을 열어요\n"
    "function syncUnlock(m) { if (!m || !Array.isArray(m.patterns)) return; for (let i = 0; i < Math.min(m.stage | 0, STAGES.length); i++) for (const p of STAGES[i].unlock.patterns || []) if (!m.patterns.includes(p)) m.patterns.push(p); }\n"
    "syncUnlock(meta);\n")
rep("migGrade(srv); Object.assign(meta, srv);", "migGrade(srv); Object.assign(meta, srv); syncUnlock(meta);")
# 39-2 공 15개(종류마다 3개). 특색(fx)은 모두 새 방식이라 기존 공·서로와 겹치지 않아요
#   speed 던진 속도 배수 · noEdge 가장자리 기울기 무시 · pc 하드볼 초구 물리 그대로 확률 · edge 바깥 8보드 마찰 배수 · spd 속도 반응(+ 느릴수록 더, - 빠를수록 더)
#   absorb 오일 걷어 내는 양 · mid [ft, ft, 배수] 중간 구간 마찰 · rpmMul 회전수 배수 · ang 비스듬히 갈수록 마찰 · spMul 스페어 투구 마찰 배수 · rev(-) 회전 적을수록 더 · pinFric 공-핀 마찰
rep("const TRAITS = {", r"""Object.assign(BALLS, {
  plRocket: B_('plastic', '스피드 스페어', 0.016, 0.055, 2.70, 0.006, '#ff4a3d', 400, '손에서 6% 더 빠르게 나가 휘기 전에 핀에 닿아요. 먼 모서리 핀도 본 각도 그대로', '빠른 만큼 조준이 조금만 어긋나도 그대로 빗나가요'),
  plRail:   B_('plastic', '엣지 스페어', 0.021, 0.068, 2.64, 0.009, '#c7d0dc', 450, '레인 가장자리 기울기를 받지 않아 7번·10번을 가장자리 따라 곧게 노릴 수 있어요', '가운데 스페어에서는 다른 하드볼과 차이가 없어요'),
  plSlam:   B_('plastic', '스트라이크 플라스틱', 0.024, 0.085, 2.60, 0.014, '#ffc93a', 700, '하드볼인데 포켓에 맞으면 핀이 물리대로 쓰러질 확률이 두 배예요', '훅이 없어 포켓 각도는 여전히 작아요. 정면에 맞으면 스플릿'),
  ureBoom:  B_('urethane', '우레탄 리커버리', 0.033, 0.185, 2.56, 0.033, '#e0663a', 600, '바깥 8보드 안으로 나간 공이 강하게 돌아와요. 바깥 라인에서 실수를 받아줘요', '가운데 라인에서는 평범한 우레탄이에요'),
  ureTempo: B_('urethane', '우레탄 템포', 0.037, 0.165, 2.53, 0.028, '#c79a5e', 550, '느리게 던지면 크게, 빠르게 던지면 곧게 — 속도로 꺾임을 조절해요', '속도가 들쭉날쭉하면 꺾임도 들쭉날쭉해요'),
  ureGuard: B_('urethane', '우레탄 가드', 0.042, 0.175, 2.57, 0.027, '#8f5f36', 500, '오일을 거의 걷어 내지 않아 레인이 오래 처음 그대로예요', '레인이 마르며 생기는 길을 쓸 수 없어요', 0.2),
  hyMid:    B_('hybrid', '하이브리드 미드', 0.021, 0.215, 2.50, 0.043, '#35cfc0', 800, '레인 중간(18~32ft)에서 먼저 읽어 일찍 부드럽게 휘기 시작해요. 긴 패턴에서 길이를 줄여줘요', '숏 패턴에서는 너무 일찍 힘을 써요'),
  hySponge: B_('hybrid', '하이브리드 흡수', 0.023, 0.200, 2.56, 0.041, '#86d94a', 700, '오일을 가장 많이 걷어 내 같은 줄을 다시 던질수록 점점 더 꺾여요', '레인이 빨리 변해 몇 프레임마다 서는 곳을 옮겨야 해요', 1.3),
  hySpin:   B_('hybrid', '하이브리드 스핀', 0.016, 0.205, 2.47, 0.046, '#1fa397', 950, '같은 동작으로 던져도 회전이 15% 더 붙어 더 크게 휘어요', '회전이 많은 스타일(투핸드·덤리스)은 과하게 꺾일 수 있어요'),
  soFeather: B_('solid', '라이트 솔리드', 0.019, 0.255, 2.51, 0.053, '#b48cff', 900, '13파운드대로 가벼워 손에서 4% 더 빨리 나가요. 길게 가서 뒤에서 힘을 써요', '가벼워서 핀에 맞으면 더 밀려나요(10번 핀이 잘 남아요)'),
  soAngle:  B_('solid', '솔리드 앵글', 0.025, 0.245, 2.48, 0.051, '#6a2fd0', 1100, '보드를 비스듬히 가로지를수록 더 강하게 돌아와요. 바깥으로 크게 던지는 라인용', '곧게 세워 던지면 평범해요'),
  soDual:   B_('solid', '듀얼 코어 솔리드', 0.021, 0.235, 2.52, 0.049, '#4b1f8a', 1000, '스페어(두 번째 공)에서는 꺾임이 절반 아래로 줄어 공 하나로 두 공을 다 쳐요', '첫 공 성능은 무난한 정도예요'),
  peFast:   B_('pearl', '펄 스피드', 0.011, 0.250, 2.53, 0.050, '#ff6fa8', 1000, '빠르게 던질수록 뒤에서 더 세게 꺾여요. 속도가 빠른 볼러용', '느리게 던지면 힘이 빠져 얇게 들어가요'),
  peSoft:   B_('pearl', '펄 소프트', 0.012, 0.235, 2.55, 0.047, '#ff5aa5', 850, '회전이 적어도 크게 휘어요. 클래식 스타일에 잘 맞아요', '회전이 많으면 오히려 덜 휘어요'),
  peGrip:   B_('pearl', '펄 그립', 0.010, 0.265, 2.50, 0.054, '#d0208a', 1300, '공과 핀의 마찰이 2.5배라 맞은 핀이 휘감겨 돌며 옆 핀을 건드려요', '핀에 더 끌려 공이 많이 꺾여 나가요'),
});
Object.assign(BALL_NAMES, { plRocket: '레드 로켓', plRail: '실버 레일', plSlam: '골드 슬래머', ureBoom: '부메랑', ureTempo: '템포', ureGuard: '가디언', hyMid: '미드 리더', hySponge: '스펀지', hySpin: '스핀 부스터', soFeather: '페더 스톰', soAngle: '앵글 헌터', soDual: '듀얼 코어', peFast: '썬더볼트', peSoft: '소프트 터치', peGrip: '스핀 크래커' });
for (const [k, acc] of [['plRocket', '#ffd84a'], ['plRail', '#4aa3ff'], ['plSlam', '#ff5a4e'], ['ureBoom', '#ffd0a0'], ['ureTempo', '#5a3a20'], ['ureGuard', '#e8c9a0'], ['hyMid', '#0f5f58'], ['hySponge', '#f4ff9a'], ['hySpin', '#b9fff0'], ['soFeather', '#ffffff'], ['soAngle', '#ffd84a'], ['soDual', '#27e1ff'], ['peFast', '#ffd84a'], ['peSoft', '#ff9fcd'], ['peGrip', '#1b1026']]) { const B = BALLS[k]; B.title = B.name; B.name = BALL_NAMES[k]; B.accent = acc; }
const TRAITS = {""")
rep("  pbJack:     { n: '호박 폭탄', d: '일찍 둥글게 꺾이고 맞은 핀이 크게 튀어요', fx: { oilMul: 1.15, blast: 0.18 } },\n};",
    "  pbJack:     { n: '호박 폭탄', d: '일찍 둥글게 꺾이고 맞은 핀이 크게 튀어요', fx: { oilMul: 1.15, blast: 0.18 } },\n"
    "  plRocket:   { n: '로켓', d: '던진 속도가 6% 빨라요', fx: { speed: 1.06 } },\n"
    "  plRail:     { n: '레일', d: '레인 가장자리 기울기를 받지 않아요(스페어)', fx: { noEdge: 1 } },\n"
    "  plSlam:     { n: '슬래머', d: '포켓에 맞으면 핀이 물리대로 쓰러질 확률 30% → 60%', fx: { pc: 0.6 } },\n"
    "  ureBoom:    { n: '리커버리', d: '바깥 8보드 안에서 마찰이 1.4배', fx: { edge: 1.4 } },\n"
    "  ureTempo:   { n: '템포', d: '느릴수록 더, 빠를수록 덜 꺾여요', fx: { spd: 0.9 } },\n"
    "  ureGuard:   { n: '레인 보호', d: '오일을 걷어 내는 양이 보통 우레탄의 1/3', fx: { absorb: 0.2 } },\n"
    "  hyMid:      { n: '미드 리드', d: '18~32ft 구간에서 마찰이 1.8배', fx: { mid: [18, 32, 1.8] } },\n"
    "  hySponge:   { n: '스펀지', d: '오일을 걷어 내는 양이 보통 하이브리드의 1.5배', fx: { absorb: 1.3 } },\n"
    "  hySpin:     { n: '스핀 부스터', d: '손을 떠날 때 회전수가 15% 더 붙어요', fx: { rpmMul: 1.15 } },\n"
    "  soFeather:  { n: '페더', d: '13.4파운드(6.1kg)로 가볍고 던진 속도가 4% 빨라요', fx: { mass: 6.1, speed: 1.04 } },\n"
    "  soAngle:    { n: '앵글 헌터', d: '비스듬히 갈수록 마찰이 최대 1.9배', fx: { ang: 0.9 } },\n"
    "  soDual:     { n: '듀얼 코어', d: '스페어 투구에서는 마찰이 45%로 줄어요', fx: { spMul: 0.45 } },\n"
    "  peFast:     { n: '썬더', d: '빠를수록 더, 느릴수록 덜 꺾여요', fx: { spd: -0.8 } },\n"
    "  peSoft:     { n: '소프트 터치', d: '회전이 적을수록 더 꺾여요', fx: { rev: -1.3 } },\n"
    "  peGrip:     { n: '스핀 크래커', d: '공과 핀 사이 마찰이 2.5배', fx: { pinFric: 0.3 } },\n};")
rep("if (B.fx.mass) B.mass = B.fx.mass; }", "if (B.fx.mass) B.mass = B.fx.mass; if (B.fx.absorb) B.absorb = B.fx.absorb; if (B.fx.pinFric) B.pinFric = B.fx.pinFric; }")
rep("      if (X.rev) mu *= Math.pow(clampN(sim.rpm / 330, 0.4, 1.5), X.rev);",
    "      if (X.rev) mu *= Math.pow(clampN(sim.rpm / 330, 0.4, 1.5), X.rev);\n"
    "      if (X.edge && Math.abs(x) > LANE_W / 2 - 8 * BOARD) mu *= X.edge;   // 바깥 8보드\n"
    "      if (X.mid && d / FT >= X.mid[0] && d / FT < X.mid[1]) mu *= X.mid[2];\n"
    "      if (X.spMul && sim.spareShot) mu *= X.spMul;\n"
    "      const vb = sim.vb;\n"
    "      if (vb && X.spd) mu *= Math.pow(clampN(7.5 / Math.max(0.5, Math.hypot(vb.x, vb.z)), 0.6, 1.7), X.spd);   // 속도 반응(초속 7.5m 기준)\n"
    "      if (vb && X.ang) mu *= 1 + X.ang * clampN(Math.abs(vb.x) / Math.max(0.3, Math.abs(vb.z)) / 0.12, 0, 1);   // 비스듬히(약 7°까지) 갈수록")
rep("          const mu = B.state === 'gutter' ? 0.2 : sim.mu(t2.x, -t2.z);", "          sim.vb = vv; const mu = B.state === 'gutter' ? 0.2 : sim.mu(t2.x, -t2.z);")
rep("        if (sim.edgeSide && B.state === 'lane' && Math.sign(t2.x) === sim.edgeSide) {",
    "        if (sim.edgeSide && B.state === 'lane' && Math.sign(t2.x) === sim.edgeSide && !(sim.ballDef.fx && sim.ballDef.fx.noEdge)) {")
rep("      if (sim.carryRng() < TUNE.plasticCarry) return;", "      if (sim.carryRng() < ((D.fx && D.fx.pc) || TUNE.plasticCarry)) return;")
rep("speed: p.speed, rpm: p.rpm, axis: p.axis, hand: settings.hand,", "speed: p.speed * (FX.speed || 1), rpm: p.rpm * (FX.rpmMul || 1), axis: p.axis, hand: settings.hand,")
rep("kmh: p.speed * 3.6, rpm: Math.round(p.rpm),", "kmh: params.speed * 3.6, rpm: Math.round(params.rpm),")
rep("const NET_V = 12;", "const NET_V = 13;")
# 39-3 대회: 레인 교대 대기 · 커티시 대기 화면 · 화면 누르면 건너뛰기 · 최종 순위 연출 닫기
rep("function finishSweep() {\n  const S = session, f = S && S.afterSweep;\n  if (f) { S.afterSweep = null; f(); return; }\n  startRoll();",
    "function finishSweep() {\n  const S = session, f = S && S.afterSweep;\n  if (f) { S.afterSweep = null; f(); return; }\n  if (cupLaneWait()) return;   // 대회: 리그 상대가 아직 다음 레인에서 치는 중이면 기다려요(sweep 그대로, 매 프레임 다시 봐요)\n  startRoll();")
rep("  const p = localPt(e);\n  if (mode !== 'aim' || gesture || swing) return;", "  const p = localPt(e);\n  if (!gesture && !swing && cupTap()) return;\n  if (mode !== 'aim' || gesture || swing) return;")
rep("  rig.pos.set(k, z); rig.look.set(k, z);", "  ({ pos, look, fov, k } = cupCam(rdt, pos, look, fov, k));\n  rig.pos.set(k, z); rig.look.set(k, z);")
rep("  if (shift) remapLanes();\n  BOWLER.setSide(rs, shift, moved);",
    "  if (shift) remapLanes();\n"
    "  if (shift && session && session.lwaitCam) { rig.pos.p.x += shift; rig.look.p.x += shift; }   // 레인 교대 대기 화면(두 레인 가운데에서 새 레인을 보던 카메라)에서 그대로 이어서\n"
    "  if (session) session.lwaitCam = false;\n"
    "  BOWLER.setSide(rs, shift, moved);")
rep("  mode = 'aim'; firstContact = false; lastThrow = lastThrow;", "  session.courtSkip = false; session.lwait = null;\n  mode = 'aim'; firstContact = false; lastThrow = lastThrow;")
rep("  if (open('#cupRes')) { cupResBack(); return true; }", "  if (open('#cupRank')) { cupRankClose(); return true; }\n  if (open('#cupRes')) { cupResBack(); return true; }")

# 40) 일반 게임 패턴 고르기(2026-12-09 대표님 「일반 게임에서 해금된 레인 중 하우스 패턴 기본 디폴트, 이전 게임 디폴트 1개만 보이고 변경하고 싶으면 볼처럼 팝업」)
#   경기 설정엔 고른 패턴 칸 하나만(처음엔 하우스, 그다음부턴 지난 경기 패턴 settings.lastPat) → 누르면 #ppick 팝업에서 고르고 바로 닫혀요
rep("let setup = { kind: 'game', sub: 'free', pattern: 'house',", "let setup = { kind: 'game', sub: 'free', pattern: settings.lastPat || 'house',")
rep("""  $('#suPats').innerHTML = Object.keys(PATTERNS).map(p => {
    const P = PATTERNS[p], on = meta.patterns.includes(p);
    return `<button class="pat ${setup.pattern === p ? 'sel' : ''} ${on ? '' : 'locked'}" data-p="${p}" ${on ? '' : 'disabled'}><span class="pt"><b>${P.name}</b><em>${P.len}ft · ${P.diff}</em></span>${oilSvg(p)}${on ? '' : `<span class="lockline">${LOCK}${unlockStageOf('patterns', p)}등급</span>`}</button>`;
  }).join('');""",
"""  { const P = PATTERNS[setup.pattern], n = Object.keys(PATTERNS).filter(p => meta.patterns.includes(p)).length;
    $('#suPats').innerHTML = `<button type="button" class="pat patsum" id="suPat"><span class="pt"><b>${P.name}</b><em>${P.len}ft · ${P.diff}</em></span>${oilSvg(setup.pattern)}<span class="bs-cta">패턴 바꾸기 <i>${n}/${Object.keys(PATTERNS).length}</i> <svg viewBox="0 0 24 24" class="ico" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span></button>`; }""")
rep("$('#suPats').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; setup.pattern = b.dataset.p; audio.tick(); renderSetup(); });",
"""$('#suPats').addEventListener('click', e => { if (e.target.closest('#suPat')) openPatPicker(); });
function openPatPicker() {
  $('#ppGrid').innerHTML = Object.keys(PATTERNS).map(p => {
    const P = PATTERNS[p], on = meta.patterns.includes(p);
    return `<button class="pat ${setup.pattern === p ? 'sel' : ''} ${on ? '' : 'locked'}" data-p="${p}" ${on ? '' : 'disabled'}><span class="pt"><b>${P.name}</b><em>${P.len}ft · ${P.diff}</em></span>${oilSvg(p)}${on ? '' : `<span class="lockline">${LOCK}${unlockStageOf('patterns', p)}등급</span>`}</button>`;
  }).join('');
  $('#ppSub').textContent = `해금 ${Object.keys(PATTERNS).filter(p => meta.patterns.includes(p)).length}/${Object.keys(PATTERNS).length}`;
  $('#ppick').hidden = false; $('#ppGrid').scrollTop = 0; audio.tick();
}
function closePatPicker() { $('#ppick').hidden = true; }
$('#ppick').addEventListener('click', e => {
  if (e.target.id === 'ppick' || e.target.closest('#ppClose')) { audio.tick(); closePatPicker(); return; }
  const b = e.target.closest('[data-p]'); if (!b || b.disabled) return;
  setup.pattern = b.dataset.p; audio.tick(); closePatPicker(); renderSetup();
});""")
rep("  newSession(kind, { pattern: setup.pattern, ball: setup.ball, oilChange: true,", "  settings.lastPat = setup.pattern; saveSettings();\n  newSession(kind, { pattern: setup.pattern, ball: setup.ball, oilChange: true,")
rep('    <div id="bpick" hidden role="dialog"', """    <div id="ppick" hidden role="dialog" aria-modal="true" aria-labelledby="ppTitle">
      <div class="bpbox"><div class="bphead"><b id="ppTitle">오일 패턴</b><span id="ppSub"></span></div>
        <div class="patgrid ppgrid" id="ppGrid"></div>
        <p class="bpnote">누르면 그 패턴으로 바뀌어요 · 다음 경기에도 그대로</p>
        <button class="btn" id="ppClose">닫기</button></div>
    </div>
    <div id="bpick" hidden role="dialog\"""")
rep("#bpick[hidden]{display:none}\n", """#bpick[hidden]{display:none}
#ppick{position:absolute;inset:0;z-index:44;display:grid;place-items:center;grid-template-columns:minmax(0,1fr);justify-items:center;padding:calc(16px*var(--u));background:rgba(10,6,18,.62);backdrop-filter:blur(3px);animation:dlgFade .15s}
#ppick[hidden]{display:none}
.ppgrid{overflow-y:auto;padding:calc(4px*var(--u));-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
#ppClose{width:100%}
#setup .patgrid:has(.patsum){grid-template-columns:1fr}
.patsum{cursor:pointer}.patsum .bs-cta i{font-style:normal;font-size:calc(10.5px*var(--u));opacity:.7}
""")
rep("['#menu', '#setup', '#tour', '#results', '#info', '#shop', '#closet', '#online', '#analysis', '#bpick', '#cupRes'].forEach(s => $(s).hidden = true);",
    "['#menu', '#setup', '#tour', '#results', '#info', '#shop', '#closet', '#online', '#analysis', '#bpick', '#ppick', '#cupRes'].forEach(s => $(s).hidden = true);")
rep("const bp = document.getElementById('bpick'); if (bp && !bp.hidden) { bp.hidden = true; BP.o = null; } }", "const bp = document.getElementById('bpick'); if (bp && !bp.hidden) { bp.hidden = true; BP.o = null; } const pq = document.getElementById('ppick'); if (pq) pq.hidden = true; }")
rep("const RPK_OVER = ['#ret', '#stylePick', '#bpick',", "const RPK_OVER = ['#ret', '#stylePick', '#bpick', '#ppick',")
rep("  if (open('#bpick')) { closeBallPicker(); return true; }", "  if (open('#bpick')) { closeBallPicker(); return true; }\n  if (open('#ppick')) { closePatPicker(); return true; }")

# 41) 60인 대회 1위 전용 공 10개(2026-12-09 대표님 「1등 보상은 새로운 공(상점에서 구매 불가)」): cup1~cup10, 단계마다 하나.
#   특색은 기존 공에 없던 두 가지 묶음이라 서로·기존과 겹치지 않아요. 상점·패스에 안 나오고, 보유는 meta.cupBalls(서버 지갑이 덮어쓰지 않게 따로)
rep("const TRAITS = {", r"""Object.assign(BALLS, {
  cup1:  B_('plastic', '프리시전 스페어', 0.020, 0.070, 2.62, 0.010, '#ffd23a', 0, '조준 오차가 30% 줄고 가장자리 기울기를 받지 않아 스페어를 정확하게', '훅이 없어 스트라이크용으로는 약해요'),
  cup2:  B_('urethane', '우레탄 세이프', 0.036, 0.180, 2.55, 0.031, '#3fc98a', 0, '바깥에서 돌아오는 힘이 있고, 마른 곳에서 과하게 꺾이지 않아요', '안쪽 라인에서는 평범한 우레탄'),
  cup3:  B_('urethane', '우레탄 해머', 0.040, 0.170, 2.54, 0.030, '#2e9b4f', 0, '무거워 핀을 밀고, 느리게 던지면 조금 더 휘어요', '빠르게 던지면 곧게 가요'),
  cup4:  B_('hybrid', '하이브리드 아크', 0.020, 0.210, 2.49, 0.044, '#38b6ff', 0, '레인 중간(16~30ft)에서 먼저 읽고 꺾인 뒤에도 조금씩 계속 휘어요', '숏 패턴에서는 일찍 힘을 써요'),
  cup5:  B_('hybrid', '하이브리드 터보', 0.018, 0.220, 2.48, 0.047, '#2f6fe0', 0, '회전이 10% 더 붙고 오일을 덜 걷어 내 레인이 오래 그대로', '레인이 마르며 생기는 길을 쓰기 어려워요'),
  cup6:  B_('solid', '솔리드 앵커', 0.024, 0.250, 2.49, 0.052, '#5a7bff', 0, '오일 위에서 일찍 잡고, 비스듬히 갈수록 더 돌아와요', '마른 레인에서는 너무 일찍 힘을 써요'),
  cup7:  B_('solid', '솔리드 블래스트', 0.022, 0.245, 2.50, 0.050, '#6b3e9b', 0, '스페어에서는 꺾임이 절반으로 줄고, 맞은 핀이 크게 흩어져요', '첫 공 꺾임은 무난한 정도'),
  cup8:  B_('pearl', '펄 딜레이', 0.011, 0.255, 2.52, 0.051, '#b25cff', 0, '42ft까지 미끄러지다 꺾이고, 핀을 휘감아 옆 핀을 건드려요', '짧은 패턴에서는 너무 늦게 꺾여요'),
  cup9:  B_('pearl', '펄 스냅', 0.010, 0.265, 2.50, 0.055, '#ff8a2a', 0, '오일 끝에서 날카롭게 꺾이고, 빠를수록 더 세게', '느리게 던지면 힘이 빠져요'),
  cup10: B_('solid', '비대칭 크라운', 0.023, 0.270, 2.47, 0.058, '#ffd23a', 0, '회전을 많이 넣을수록 크게 꺾이고, 무거워 핀을 터뜨려요', '회전이 적으면 평범하고, 다루기 어려워요'),
});
for (let i = 1; i <= 10; i++) { const B = BALLS['cup' + i]; B.cup = i; B.title = '대회 우승 한정'; B.accent = i === 10 ? '#1b1026' : '#ffd23a'; }
const TRAITS = {""")
rep("  peGrip:     { n: '스핀 크래커', d: '공과 핀 사이 마찰이 2.5배', fx: { pinFric: 0.3 } },\n};",
    "  peGrip:     { n: '스핀 크래커', d: '공과 핀 사이 마찰이 2.5배', fx: { pinFric: 0.3 } },\n"
    "  cup1:  { n: '핀포인트', d: '조준 오차 30% 줄고 가장자리 기울기 무시', fx: { aim: 0.7, noEdge: 1 } },\n"
    "  cup2:  { n: '세이프 리턴', d: '바깥 8보드 마찰 1.25배 + 마른 곳 꺾임 줄임', fx: { edge: 1.25, tame: 0.8 } },\n"
    "  cup3:  { n: '헤비 템포', d: '15.4파운드(7kg) + 느릴수록 더 꺾임', fx: { mass: 7.0, spd: 0.6 } },\n"
    "  cup4:  { n: '롱 아크', d: '16~30ft 마찰 1.5배 + 꺾인 뒤에도 계속 휨', fx: { mid: [16, 30, 1.5], keep: 0.5 } },\n"
    "  cup5:  { n: '터보 스핀', d: '회전수 10% 더 + 오일 걷어 내는 양 절반', fx: { rpmMul: 1.1, absorb: 0.5 } },\n"
    "  cup6:  { n: '앵커 그립', d: '오일 위 마찰 1.35배 + 비스듬히 갈수록 최대 1.6배', fx: { oilMul: 1.35, ang: 0.6 } },\n"
    "  cup7:  { n: '스페어 블래스트', d: '스페어 투구 마찰 50% + 맞은 핀이 흩어짐', fx: { spMul: 0.5, blast: 0.15 } },\n"
    "  cup8:  { n: '딜레이 스키드', d: '42ft까지 미끄러지다 꺾임 + 공-핀 마찰 2배', fx: { late: [42, 0.4, 1.3], pinFric: 0.2 } },\n"
    "  cup9:  { n: '스냅 플래시', d: '오일 끝에서 날카롭게 + 빠를수록 더 꺾임', fx: { snap: 4, spd: -0.6, dryMul: 1.12 } },\n"
    "  cup10: { n: '크라운 엔진', d: '회전 많을수록 폭발적으로 + 무겁고 핀이 터짐', fx: { rev: 1.3, blast: 0.18, mass: 7.2 } },\n};")
rep("const ownsBall = b => meta.balls.includes(b) || meta.owned.includes(b);", "const ownsBall = b => meta.balls.includes(b) || meta.owned.includes(b) || (Array.isArray(meta.cupBalls) && meta.cupBalls.includes(b));")
rep("  const list = Object.keys(BALLS).filter(b => BALLS[b].type === shopFilter && !BALLS[b].pass);", "  const list = Object.keys(BALLS).filter(b => BALLS[b].type === shopFilter && !BALLS[b].pass && !BALLS[b].cup);")
rep("['pass', '패스', b => !!BALLS[b].pass]];", "['pass', '패스', b => !!BALLS[b].pass], ['cup', '대회', b => !!BALLS[b].cup]];")
rep("const NET_V = 13;", "const NET_V = 14;")

# 42) 리그 시작 레인 무작위 · 대회는 게임마다 반대 레인부터 · 커티시 없음(2026-12-09 대표님 「커티시 개념 없애고 그냥 2개 레인을 나 혼자서 쓰도록. 리그도 왼쪽, 오른쪽 시작 레인 랜덤으로,
#   시합에서는 왼쪽에서 시작했으면 그다음은 오른쪽 시작 … 게임이 넘어갈 때 패턴은 그대로이지만 돌고 밀리는 건 바뀜(연습투구는 처음만)」)
#   session.lanes는 [왼쪽(홀수), 오른쪽(짝수)] 순서로 만들어져요 → 시작 레인이 오른쪽이면 순서를 뒤집어요(laneNow가 0번부터 번갈아). 원래 순서는 session.lanes0
rep("  session.cup = opts.cup || null; BOWLER.setCourtesy(!!opts.cup, cupMeUp); BOWLER.setCrowd(!!opts.cup);",
    "  if (session.lanes && session.lanes.length > 1) { session.lanes0 = session.lanes; const l0 = opts.l0 != null ? opts.l0 : Math.random() < 0.5 ? 0 : 1; if (l0) session.lanes = [session.lanes[1], session.lanes[0]]; session.oil = session.lanes[0].oil; }\n"
    "  session.cup = opts.cup || null; BOWLER.setCourtesy(false, cupMeUp); BOWLER.setCrowd(!!opts.cup);")
rep("npcSlots = session && session.cup ? [-1, 1, 2, -2, 3] : [-1, 2];", "npcSlots = session && session.cup ? [-1, 2, -2, 3] : [-1, 2];   // 대회도 짝 레인(1)은 비워 둬요 — 두 레인을 나 혼자")

# 43) 대회 새로고침 · 확인 창 다듬기(2026-12-09 대표님 「대회에서 새로고침하면 일반게임으로 넘어가지는 버그」「팝업창 가독성 좋고 스타일 좋게」)
#   원인: 새로고침 저장(screenSnap)에 session.cup이 빠져 되살린 경기가 일반 경기였음 → 끝나면 대회 기록도 안 됨.
#   이제 cup을 함께 저장하고, 대회가 그대로(같은 id·같은 게임)일 때만 그 게임을 이어서. 이미 끝났거나 기권했으면 대회 화면으로.
#   대회 결과표·순위 연출 화면에서 새로고침해도(전에는 지난 게임 마지막 프레임이 다시 열렸음) 대회 화면으로
rep("  if (session && session.tour) return { v: 'tour' };\n",
    "  if (session && session.tour) return { v: 'tour' };\n  if (!$('#cupRes').hidden || !$('#cupRank').hidden) return { v: 'cup' };\n")
rep("mode: S.mode, crz: S.crz, spareRandom: S.spareRandom,", "mode: S.mode, crz: S.crz, cup: S.cup || null, spareRandom: S.spareRandom,")
rep("""    if (s.v === 'game' && s.S) {
      const S = s.S;
      newSession(S.kind, { pattern: S.pattern, frames: S.n, ball: s.ball, oilChange: S.oilChange, spare: S.spare });""",
"""    if (s.v === 'cup' || (s.v === 'game' && s.S && s.S.cup && !(cupMeta().cur && cupMeta().cur.id === s.S.cup.id && cupMeta().cur.gi === s.S.cup.gi))) {
      SS.set('pc-screen', { v: 'tour' }); tourTab = 'cup'; openMenu('solo'); openTour(); return true;
    }
    if (s.v === 'game' && s.S) {
      const S = s.S;
      newSession(S.kind, { pattern: S.pattern, frames: S.n, ball: s.ball, oilChange: S.oilChange, spare: S.spare, cup: S.cup || null });""")
rep("""      if (S.lanes) { session.lanes = S.lanes.map(l => ({ no: l.no, c: l.c, oil: Float32Array.from(l.oil) })); session.oil = laneNow(session).oil; } else session.lanes = null;""",
"""      if (S.lanes) { session.lanes = S.lanes.map(l => ({ no: l.no, c: l.c, oil: Float32Array.from(l.oil) })); session.oil = laneNow(session).oil; } else session.lanes = null;
      if (S.cup && session.lanes) { session.lanes0 = session.lanes.slice().sort((a, b) => a.no - b.no); CUP_LANES = { id: S.cup.id, lanes: session.lanes0 }; }   // 다음 게임도 같은 레인·오일, 시작 레인 번갈아""")
rep("      startRoll(); toast('하던 경기를 이어서 해요');", "      startRoll(); toast(S.cup ? `대회 ${S.cup.gi + 1}게임을 이어서 해요` : '하던 경기를 이어서 해요');")
#   확인 창: 글 대비·크기 키움, 긴 안내는 o.html로 칸을 나눠 보여 줘요(대회 참가 창: 정보 칩 · 패턴 · 순위 보상 표 · 남는 코인)
rep('<p id="dlgMsg"></p>', '<div id="dlgMsg"></div>')
rep("  $('#dlgMsg').textContent = o.msg || '';", "  if (o.html) $('#dlgMsg').innerHTML = o.html; else $('#dlgMsg').textContent = o.msg || '';")
rep("  $('#dlg').className = o.danger ? 'danger' : '';", "  $('#dlg').className = (o.danger ? 'danger' : '') + (o.html ? ' rich' : '');")
rep("#dlgTitle{font-family:var(--font-display);font-weight:400;font-size:calc(20px*var(--u))}\n#dlgMsg{margin:0;font-size:calc(13px*var(--u));line-height:1.5;opacity:.8;white-space:pre-line}",
"""#dlgTitle{font-family:var(--font-display);font-weight:400;font-size:calc(21px*var(--u));line-height:1.25;word-break:keep-all}
#dlgMsg{margin:0;font-size:calc(14px*var(--u));line-height:1.55;color:#4a3d58;font-weight:600;white-space:pre-line;word-break:keep-all}
#dlg.rich .dlgbox{width:min(100%,calc(344px*var(--u)));max-height:calc(100% - 8px);padding-top:calc(32px*var(--u))}
#dlg.rich #dlgMsg{width:100%;white-space:normal;text-align:left;color:var(--ink2);display:grid;gap:calc(8px*var(--u))}
.cfm-chips{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(6px*var(--u))}
.cfm-chips span{display:grid;justify-items:center;gap:calc(1px*var(--u));padding:calc(6px*var(--u)) 0;border-radius:calc(10px*var(--u));background:var(--paper2);border:calc(2px*var(--u)) solid var(--ink2)}
.cfm-chips i{font-style:normal;font-size:calc(10.5px*var(--u));font-weight:800;color:#6b5a7a}
.cfm-chips b{display:flex;align-items:center;gap:calc(3px*var(--u));font-weight:900;font-size:calc(15px*var(--u));font-variant-numeric:tabular-nums}
.cfm-chips .cicon,.cfm-rw .cicon,.cfm-foot .cicon{width:calc(15px*var(--u));height:calc(15px*var(--u))}
.cfm-pat{display:grid;grid-template-columns:1fr auto;align-items:center;gap:calc(8px*var(--u));padding:calc(6px*var(--u)) calc(10px*var(--u));border-radius:calc(10px*var(--u));background:#fff;border:calc(2px*var(--u)) solid var(--ink2)}
.cfm-pat b{font-weight:900;font-size:calc(14px*var(--u))}.cfm-pat small{display:block;font-size:calc(11px*var(--u));font-weight:700;color:#6b5a7a}
.cfm-pat .oilsvg{width:calc(84px*var(--u));height:calc(24px*var(--u));fill:#e8a93a}
.cfm-h{font-size:calc(11px*var(--u));font-weight:900;letter-spacing:.06em;color:#6b5a7a;margin-top:calc(2px*var(--u))}
.cfm-rw{list-style:none;margin:0;padding:0;border-radius:calc(12px*var(--u));overflow:hidden;border:calc(2px*var(--u)) solid var(--ink2);background:#fff}
.cfm-rw li{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:calc(8px*var(--u));padding:calc(7px*var(--u)) calc(10px*var(--u));font-size:calc(13.5px*var(--u));font-weight:800}
.cfm-rw li+li{border-top:calc(1.5px*var(--u)) dashed rgba(27,16,38,.22)}
.cfm-rw li.r1{background:#fff3c2}
.cfm-rw .rk{font-size:calc(12px*var(--u));min-width:calc(24px*var(--u));height:calc(24px*var(--u))}
.cfm-rw .rk.r4{min-width:calc(42px*var(--u));background:var(--paper2);border:calc(2px*var(--u)) solid var(--ink2)}
.cfm-rw li>span{line-height:1.3;word-break:keep-all}.cfm-rw li>span small{display:block;font-size:calc(10.5px*var(--u));font-weight:700;color:#8a6a2a}
.cfm-rw li>b{display:flex;align-items:center;gap:calc(3px*var(--u));font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
.cfm-foot{display:flex;justify-content:space-between;align-items:center;padding:calc(7px*var(--u)) calc(10px*var(--u));border-radius:calc(10px*var(--u));background:var(--ink2);color:#fff;font-size:calc(13px*var(--u));font-weight:800}
.cfm-foot b{display:flex;align-items:center;gap:calc(4px*var(--u));color:#ffd84a;font-weight:900;font-size:calc(15px*var(--u));font-variant-numeric:tabular-nums}
.cfm-foot.warn{background:#fff;color:#b3261e;border:calc(2px*var(--u)) solid #b3261e;justify-content:center;text-align:center;font-size:calc(12px*var(--u))}
@media (max-height:640px){#dlg.rich .dlgbox{gap:calc(6px*var(--u))}#dlg.rich #dlgMsg{gap:calc(6px*var(--u))}.cfm-rw li{padding:calc(5px*var(--u)) calc(10px*var(--u))}}""")

# 44) 공 고르기에 대회 공(2026-12-09 대표님 「게임 공 고르기에서 대회 공 안보임」): 못 받은 대회 공도 「대회」 분류·전체 끝에 잠긴 칸으로(몇 단계 1위면 받는지)
#   랭크 가방(시즌 공 제한)에서는 안 보여요. 받은 공은 원래대로 고를 수 있어요
rep("  const cats = BAG_CATS.map(([k, name, f]) => [k, name, k === 'in' ? (b => picked.includes(b)) : f]).filter(([k, , f]) => k === 'all' || list.some(f));",
    "  const cupLock = BAG_MODE === 'rank' ? [] : Object.keys(BALLS).filter(b => BALLS[b].cup && !list.includes(b));\n"
    "  const cats = BAG_CATS.map(([k, name, f]) => [k, name, k === 'in' ? (b => picked.includes(b)) : f]).filter(([k, , f]) => k === 'all' || list.some(f) || (k === 'cup' && cupLock.length));")
rep("""  $('#bpCats').innerHTML = `<div class="bagcats" role="tablist">${cats.map(([k, name, g]) => `<button type="button" data-cat="${k}" aria-pressed="${k === BP.cat}">${name}<i>${list.filter(g).length}</i></button>`).join('')}</div>`;
  const shown = list.filter(f);""",
"""  $('#bpCats').innerHTML = `<div class="bagcats" role="tablist">${cats.map(([k, name, g]) => `<button type="button" data-cat="${k}" aria-pressed="${k === BP.cat}">${name}<i>${k === 'cup' ? `${list.filter(g).length}/${list.filter(g).length + cupLock.length}` : list.filter(g).length}</i></button>`).join('')}</div>`;
  const shown = list.filter(f), lockShown = BP.cat === 'all' || BP.cat === 'cup' ? cupLock : [];""")
rep("""<b>${B.name}</b><em>${B.title || B.cover}</em></button>`; }).join('') : '<p class="bpempty">이 분류에 고를 수 있는 공이 없어요</p>';
  bagCatsReveal($('#bpCats'));""",
"""<b>${B.name}</b><em>${B.title || B.cover}</em></button>`; }).join('') + lockShown.map(b => `<button class="balltile locked cuplock" data-lockb="${b}" aria-disabled="true">${ballIcon(b)}<b>${BALLS[b].name}</b><em>${LOCK}${BALLS[b].cup}단계 대회 1위</em></button>`).join('') : '<p class="bpempty">이 분류에 고를 수 있는 공이 없어요</p>';
  bagCatsReveal($('#bpCats'));""")
rep("const shown = list.filter(f), lockShown = BP.cat === 'all' || BP.cat === 'cup' ? cupLock : [];\n  $('#bpGrid').innerHTML = shown.length ?",
    "const shown = list.filter(f), lockShown = BP.cat === 'all' || BP.cat === 'cup' ? cupLock : [];\n  $('#bpGrid').innerHTML = shown.length || lockShown.length ?")
rep("  const c = e.target.closest('[data-cat]'); if (c) { BP.cat = c.dataset.cat; audio.tick(); renderBallPicker(); return; }",
    "  const c = e.target.closest('[data-cat]'); if (c) { BP.cat = c.dataset.cat; audio.tick(); renderBallPicker(); return; }\n"
    "  const lk = e.target.closest('[data-lockb]'); if (lk) { const B = BALLS[lk.dataset.lockb]; toast(`${B.cup}단계 「${CUP_NAMES[B.cup - 1]}」 1위 보상 공이에요 · 상점에서는 살 수 없어요`); audio.tick(); return; }")
rep("#bpick[hidden]{display:none}\n", "#bpick[hidden]{display:none}\n.balltile.cuplock{opacity:1}.balltile.cuplock em{display:flex;align-items:center;gap:2px;opacity:.9;color:#c9b6ff}.balltile.cuplock em svg{width:1em;height:1em}\n")

# 45) 메달 모으기·대회 진열장(2026-12-09 대표님 「메달은 무슨 쓸모야?」 → 세아 추천안 「좋아」, 코드 tools/p37/cup.js 끝·cup.css 끝)
#   대회 전용 유니폼 2벌(cupsilver·cupgold, cup: true) = 상점에는 안 나오고, 꾸미기에는 받은 뒤에만 나와요
#   내 정보에 「대회」 탭(진열장·메달 모으기·칭호), 프로필 위에 단 칭호
rep("  gray: { name: '그레이', shirt: '#8a8d96', sleeve: '#70737c', trim: '#1b1026', shorts: '#3a3f52' },\n",
    "  gray: { name: '그레이', shirt: '#8a8d96', sleeve: '#70737c', trim: '#1b1026', shorts: '#3a3f52' },\n"
    "  cupsilver: { name: '대회 실버', shirt: '#c9ced8', sleeve: '#a9b0bd', trim: '#4fd3ff', shorts: '#2a2f3a', cup: true },\n"
    "  cupgold: { name: '대회 골드', shirt: '#e0a91f', sleeve: '#c08d14', trim: '#ff5a4e', shorts: '#1b1026', cup: true },\n")
rep("""  if (shopFilter === 'uni') return `<div class="cosgrid">${Object.keys(UNI).map(k =>""",
    """  if (shopFilter === 'uni') return `<div class="cosgrid">${Object.keys(UNI).filter(k => !UNI[k].cup).map(k =>""")
rep("""  $('#clGrid').innerHTML = CL.tab === 'uni' ? Object.keys(UNI).map(k =>""",
    """  $('#clGrid').innerHTML = CL.tab === 'uni' ? Object.keys(UNI).filter(k => !UNI[k].cup || own('uni:' + k)).map(k =>""")
rep("""<button data-t="pf" aria-pressed="${infoTab === 'pf'}">프로필</button></div>""",
    """<button data-t="cup" aria-pressed="${infoTab === 'cup'}">대회</button><button data-t="pf" aria-pressed="${infoTab === 'pf'}">프로필</button></div>""")
rep("  } else if (infoTab === 'pf') {", "  } else if (infoTab === 'cup') {\n    body = cupCaseHtml();\n  } else if (infoTab === 'pf') {")
rep("<span>${S.name}등급 · ${COIN}${meta.coins.toLocaleString()}</span>", "${titleChip()}<span>${S.name}등급 · ${COIN}${meta.coins.toLocaleString()}</span>")
rep("  $('#clReset').disabled = !changed;\n}", "  $('#clReset').disabled = !changed;\n  const ui = $('#clTabs [data-cl=\"uni\"] i'); if (ui) ui.textContent = Object.keys(UNI).filter(k => !UNI[k].cup || own('uni:' + k)).length;\n}")
rep("$('.ip-av').addEventListener('click', () => { infoTab = 'pf'; audio.tick(); renderInfo(); });",
    "$('.ip-av').addEventListener('click', () => { infoTab = 'pf'; audio.tick(); renderInfo(); });\n  if ($('#ccase')) $('#ccase').addEventListener('click', cupCaseClick);")

# 46) 공 겉모습 2차(2026-12-09 대표님 「볼링공 외형을 더 세련되고 깔끔한 3D, 공마다 개성 · 이름 영어 로고(흰색 라인 텍스트) · 썸네일에 로고 보이게」)
#   코드 tools/p46/ball.js: ballArt(종류별 노이즈 무늬 + 로고) · ballImg(로고 정면 썸네일) · BMAT(코팅 반사 3D 재질) · BALL_EN(영어 로고 이름)
P46 = open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'p46', 'ball.js'), encoding='utf-8').read()
_i = s.index('function ballArt(g, w, h, id) {'); _j = s.index('function hashSeed(s)')
assert s.count('function ballArt(g, w, h, id) {') == 1
s = s[:_i] + s[_j:]
_i = s.index('/* 상점·선택 화면용 공 그림: 인게임과 같은 툰 재질·외곽선으로 렌더 */'); _j = s.index('const ballIcon = (id, cls')
s = s[:_i] + P46 + s[_j:]
rep("function ballTexOf(id) { return BALL_TEX[id] || (BALL_TEX[id] = canvasTex(512, 256, (g, w, h) => ballArt(g, w, h, id))); }",
    "function ballTexOf(id) { return BALL_TEX[id] || (BALL_TEX[id] = canvasTex(1024, 512, (g, w, h) => ballArt(g, w, h, id))); }")
rep("  ballMat = glossMat(TM({}));", "  ballMat = BMAT();")
rep("function setGloss(m, id) {", "function setGloss(m, id) {\n  if (m && m.userData.tb) { m.userData.tb.value.fromArray(BALL_FINISH[(BALLS[id] || {}).type] || BALL_FINISH.solid); return; }")   # 카툰 공 재질(49)
rep('family=Bungee&family=IBM+Plex+Sans+KR', 'family=Bungee&family=Russo+One&family=Racing+Sans+One&family=Audiowide&family=Bebas+Neue&family=IBM+Plex+Sans+KR')

# 47) 인게임 공 외곽선(2026-12-09 대표님 「인게임에서 볼링공 외곽선이 너무 진해, 자연스럽게」): 공 반지름의 7% 검은 선 → 3% 반투명 먹보라
#   내 공·리턴기 받침 공·옆 레인 공이 모두 outlineBallMat을 같이 써요. 썸네일 외곽선(ballImg, 0.045)은 그대로
rep("outlineBallMat = makeOutline(0.07);",
    "outlineBallMat = makeOutline(0.03); outlineBallMat.uniforms.color.value.set(0x2a1d36); outlineBallMat.transparent = true; outlineBallMat.fragmentShader = 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 0.55); }';")

# 48) 하드볼(2026-12-09 대표님 「플라스틱을 하드라고, 하드볼 너프 · 기름 없는 곳에서 아주 살짝 돌도록(능력에 따라 각 다름) · 어떤 패턴이든 같은 라인이면 포켓 → 레인·패턴에 미세하게 영향」)
#   축 0° 고정이라 모든 패턴에서 헤드핀 도착 보드가 같았음 → 공마다 작은 고정 축 HARD_AX(사용자 조절은 여전히 없음). 오일 적은 곳에서 더 휘어 패턴·레인 상태(hook/even/push)에 따라 도착 보드가 0.5~1.5보드 달라짐
rep("const spinOf = b => {", "const HARD_AX = { clearSpare: 6, plRocket: 6, plRail: 8, spare: 10, houseBall: 14, plSlam: 16 };   // 하드볼 고정 축(°): 능력(꺾임)이 클수록 크게\nconst hardAx = b => BALLS[b] && SPIN_RANGE[BALLS[b].type].fixed ? (HARD_AX[b] != null ? HARD_AX[b] : 10) : 0;\nconst spinOf = b => {")
rep("axis: Math.round(R.a[0] + (R.a[1] - R.a[0]) * s.h), R }; };", "axis: R.fixed ? hardAx(b) : Math.round(R.a[0] + (R.a[1] - R.a[0]) * s.h), R }; };")
rep("rpm: Math.round(R.r[0] + (R.r[1] - R.r[0]) * f.r), axis: 0, R };", "rpm: Math.round(R.r[0] + (R.r[1] - R.r[0]) * f.r), axis: hardAx(curBall), R };")
rep("rpm = clamp(rpm, SPIN_RANGE.plastic.r[0], SPIN_RANGE.plastic.r[1]); ax = 0; }", "rpm = clamp(rpm, SPIN_RANGE.plastic.r[0], SPIN_RANGE.plastic.r[1]); ax = hardAx(ball); }")
rep("if (R.fixed) { shot.p.rpm = R.r[0]; shot.p.axis = 0;", "if (R.fixed) { shot.p.rpm = R.r[0]; shot.p.axis = hardAx(o.ball);")
#   너프: 하드볼 초구가 물리 그대로 갈 확률 plasticCarry 0.3 → 0.15(나머지는 맞은 자리에서 흔히 남는 핀이 버팀). 스트라이크 하드(plSlam)는 「두 배」 그대로 0.6 → 0.3
rep("plasticCarry: 0.3 };", "plasticCarry: 0.15 };")
rep("plSlam:     { n: '슬래머', d: '포켓에 맞으면 핀이 물리대로 쓰러질 확률 30% → 60%', fx: { pc: 0.6 } },", "plSlam:     { n: '슬래머', d: '포켓에 맞으면 핀이 물리대로 쓰러질 확률 15% → 30%', fx: { pc: 0.3 } },")
#   측정(N=10~15/자리, 축 10°): 각도가 생기자 포켓 스트라이크가 오히려 올랐음(약 47% → 55%). 원인 = 버티게 한 10·8·9번이 공 길에 있어 공이 다가오면 풀려 쓰러짐
#   → 하드볼이 포켓(CARRY[3])에 맞으면 공 길에서 먼 4·7번이 남게(얕은 각도에서 흔한 잔핀). 물리 그대로 확률 0.3 → 0.1(스트라이크 하드 0.2 = 두 배)
rep("plasticCarry: 0.15 };", "plasticCarry: 0.1 };")
rep("확률 15% → 30%', fx: { pc: 0.3 } },", "확률 10% → 20%', fx: { pc: 0.2 } },")
rep("let w = sim.carryRng() * Z[3].reduce((a, x) => a + x[1], 0), pick = Z[3][0][0];\n      for (const [ids, wt] of Z[3])",
    "const ZL = Z === CARRY[3] ? HARD_POCKET : Z[3];   // 하드볼 포켓: 공 길에서 먼 4·7번(48)\n      let w = sim.carryRng() * ZL.reduce((a, x) => a + x[1], 0), pick = ZL[0][0];\n      for (const [ids, wt] of ZL)")
rep("  const EDGE = { boards: 11,", "  const HARD_POCKET = [[[4], .35], [[7], .3], [[4, 7], .35]];\n  const EDGE = { boards: 11,")
#   이름: 화면의 「플라스틱」 → 「하드」(영어 Plastic → Hard). 코드 값 'plastic'은 그대로
for a, b in [
    ('하드볼(플라스틱)', '하드볼'), (' (plastic)', ''),
    ("'플라스틱 공은 휘지 않아요. 회전(RPM)은 그린 선대로 들어가 굴러가요'", "'하드볼은 회전을 조절할 수 없어요. 마른 곳에서 아주 살짝만 휘고, 회전(RPM)은 그린 선대로 들어가요'"),
    ('플라스틱 공은 회전을 조절할 수 없어요. 똑바로 굴러가요', '하드볼은 회전을 조절할 수 없어요. 마른 곳에서 아주 살짝만 휘어요'),
    ("Plastic balls can't take spin. They roll straight", "Hard balls can't take spin. They curve just slightly on dry boards"),
    ('플라스틱 공은 꺾이지 않아요. 스트라이크', '하드볼은 아주 조금만 꺾여요. 스트라이크'),
    ("Plastic balls don't hook. For strike", 'Hard balls barely hook. For strike'),
    ('플라스틱 공은 꺾이지 않아요.', '하드볼은 거의 꺾이지 않아요.'), ("Plastic balls don't hook.", 'Hard balls barely hook.'),
    ('플라스틱 공만. 꺾임 없이', '하드볼만. 꺾임 거의 없이'), ('no hook"', 'almost no hook"'),
    ('플라스틱인데도', '하드볼인데도'), ('other plastic balls', 'other hard balls'),
    ('플라스틱 공', '하드볼'), ('Plastic balls', 'Hard balls'), ('플라스틱은', '하드볼은'), ('플라스틱', '하드'), ('Plastic', 'Hard')]:
    s = s.replace(a, b)

# 49) 카툰 공(2026-12-10 대표님 「실버랑 글래스 애로우 외형 색이 너무 비슷 · 볼링공 디자인은 현재 유지한 채로 카툰 렌더링」)
#   재질은 tools/p46/ball.js BMAT(툰 3단 명암 + 또렷한 하이라이트 + 가장자리 빛, 종류별 세기 BALL_FINISH)
#   색: 둘 다 옅은 회청색이었음(실버 #c7d0dc · 글래스 #c9f0ff) → 실버는 무채색 은회색, 글래스 애로우는 맑은 물빛
rep("'#c9f0ff', 300,", "'#7fe3ff', 300,")
rep("'#c7d0dc', 450,", "'#a3a9b3', 450,")

# 50) 상점 카테고리 상자 · 신발(2026-12-10 대표님 「상점에 공/신발/유니폼/헤어스타일로 카테고리 박스를 나누어줘. 박스를 2x2로 배치」)
#   상점 첫 화면(shopFilter 'home') = 2×2 상자 + 아래 이벤트·패키지(3볼백·이모티콘). 공 상자 → 종류 탭(하드~펄)만 있는 예전 목록, ←는 첫 화면으로
#   신발은 새로 만듦(tools/p50/shoes.js SHOES 11종, 캐릭터 신발 셰이더의 본색·포인트 띠·밑창 색 — bowler.js setLook shoe·shoeA·shoeS·shoeX). 꾸미기 창에도 신발 탭(p50/closet.js)
_P50 = lambda n: open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'p50', n), encoding='utf-8').read().rstrip('\n')
repx('<div class="seg tabs" id="shTabs">', '<button data-f="pearl">펄</button></div>',
     '<div class="seg tabs" id="shTabs"><button data-f="plastic">하드</button><button data-f="urethane">우레탄</button><button data-f="hybrid">하이브리드</button><button data-f="solid">솔리드</button><button data-f="pearl">펄</button></div>')
rep('<h2>BALL SHOP</h2>', '<h2 id="shTitle">SHOP</h2>')
rep("let shopFilter = 'event', compare = [];", "let shopFilter = 'home', shopBallT = 'plastic', compare = [];\nconst SHOP_BT = ['plastic', 'urethane', 'hybrid', 'solid', 'pearl'];")
rep("shopFilter = 'event'; openShop(); }", "shopFilter = 'home'; openShop(); }")
rep("  else if (m === 'shop') openShop();", "  else if (m === 'shop') { shopFilter = 'home'; openShop(); }")
rep("function wearLook() { try { const U = UNI[meta.look.kit]; BOWLER.setLook({ shirt: U.shirt, sleeve: U.sleeve, trim: U.trim, shorts: U.shorts, hairId: 'hair:' + meta.look.hair }); } catch (e) { console.warn('look', e); } }", _P50('shoes.js'))
rep("const own = meta.cos.includes(key), on = key === 'uni:' + meta.look.kit || key === 'hair:' + meta.look.hair;", "const own = meta.cos.includes(key), [kd, kid] = key.split(':'), on = meta.look[COS_F[kd]] === kid;")
rep("  if (shopFilter === 'hair') return", "  if (shopFilter === 'shoe') return `<div class=\"cosgrid\">${Object.keys(SHOES).map(k => tile('shoe:' + k, shoeArt(k), SHOES[k].name)).join('')}</div>`;\n  if (shopFilter === 'hair') return")
rep("  if (kind === 'uni') meta.look.kit = id; else meta.look.hair = id;", "  meta.look[COS_F[kind]] = id;")
rep("  toast(`착용했어요 · ${kind === 'uni' ? UNI[id].name + ' 유니폼' : HAIRS.find(h => h[0] === id)[1]}`);", "  toast(`착용했어요 · ${cosName(kind, id)}`);")
rep("  $('#shTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === shopFilter)));\n",
    "  $('#shTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === shopFilter)));\n"
    "  const bt = SHOP_BT.includes(shopFilter); if (bt) shopBallT = shopFilter;\n"
    "  $('#shTabs').style.display = bt ? '' : 'none';\n"
    "  $('#shTitle').textContent = bt ? 'BALL SHOP' : { shoe: 'SHOES', uni: 'UNIFORM', hair: 'HAIR' }[shopFilter] || 'SHOP';\n"
    "  const nb = Object.keys(BALLS).filter(b => !BALLS[b].pass && !BALLS[b].cup), nc = k => meta.cos.filter(c => c.startsWith(k + ':')).length;\n"
    "  const cats = [['ball', ballIcon('asymPearl'), '공', nb.length, nb.filter(ownsBall).length], ['shoe', shoeArt('red'), '신발', Object.keys(SHOES).length, nc('shoe')],\n"
    "    ['uni', '<img src=\"assets/ui/shirt.webp\" alt=\"\" draggable=\"false\">', '유니폼', Object.keys(UNI).filter(k => !UNI[k].cup).length, nc('uni')], ['hair', '<img src=\"assets/ui/hair.webp\" alt=\"\" draggable=\"false\">', '헤어스타일', HAIRS.length, nc('hair')]];\n"
    "  const homeHtml = `<div class=\"shcats\">${cats.map(([k, a, n, t, o]) => `<button class=\"shcat c-${k}\" data-cat=\"${k}\"><span class=\"sca\">${a}</span><b>${n}</b><small>${t}종 · 보유 ${o}</small></button>`).join('')}</div><div class=\"shsec\">이벤트 · 패키지</div>`;\n")
rep("$('#shList').innerHTML = (shopFilter === 'event' ? bagCard + emoCards : '')", "$('#shList').innerHTML = (shopFilter === 'home' ? homeHtml + bagCard + emoCards : '')")
rep("  cb.hidden = compare.length < 2;\n  $('#shCmpBar').hidden = compare.length === 0;", "  cb.hidden = !bt || compare.length < 2;\n  $('#shCmpBar').hidden = !bt || compare.length === 0;")
rep("$('#shBack').addEventListener('click', () => { audio.tick(); openMenu(); });",
    "$('#shBack').addEventListener('click', () => { audio.tick(); if (shopFilter !== 'home') { shopFilter = 'home'; renderShop(); $('#shop').scrollTop = 0; return; } openMenu(); });   // 카테고리 안 → 상점 첫 화면(50)\n"
    "$('#shList').addEventListener('click', e => { const c = e.target.closest('[data-cat]'); if (!c) return; audio.tick(); shopFilter = c.dataset.cat === 'ball' ? shopBallT : c.dataset.cat; renderShop(); $('#shop').scrollTop = 0; });")
rep("  const TABS = ['event', 'uni', 'hair', 'plastic', 'urethane', 'hybrid', 'solid', 'pearl'];", "  const TABS = SHOP_BT;   // 밀어서 넘기기는 공 종류 탭끼리만(50)")
rep("    const i = TABS.indexOf(shopFilter), j = clamp(i + (dx < 0 ? 1 : -1), 0, TABS.length - 1);", "    const i = TABS.indexOf(shopFilter); if (i < 0) return;\n    const j = clamp(i + (dx < 0 ? 1 : -1), 0, TABS.length - 1);")
rep('헤어<i>26</i></button></div>', '헤어<i>26</i></button><button data-cl="shoe" role="tab"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M9 43 L11 21 Q13 16 19 18 L27 23 Q31 26 35 30 L50 33 Q58 35 58 41 L58 45 L9 45 Z" fill="#ff6a5a" stroke="#1b1026" stroke-width="4" stroke-linejoin="round"/><rect x="6" y="44" width="55" height="9" rx="4" fill="#fff" stroke="#1b1026" stroke-width="4"/></svg>신발<i>11</i></button></div>')
rep('.cl-tabs{flex:none;display:grid;grid-template-columns:1fr 1fr;', '.cl-tabs{flex:none;display:grid;grid-template-columns:repeat(3,1fr);')
repx("/* 35 꾸미기 창: 칸을 누르면", "CL.try = { kit: meta.look.kit, hair: meta.look.hair }; closetWear(); renderCloset(); });", _P50('closet.js'))
rep('</style>', """/* 50 상점 카테고리 상자 2×2 · 신발 그림 */
#shList{grid-template-columns:minmax(0,1fr)}   /* 이벤트 카드 글자 폭이 칸을 382px로 늘려 390px 화면에서 오른쪽이 잘렸음 */
.shcats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:calc(12px*var(--u))}
.shcat{all:unset;cursor:pointer;box-sizing:border-box;display:grid;justify-items:center;align-content:center;gap:calc(5px*var(--u));aspect-ratio:1/.9;padding:calc(10px*var(--u));border-radius:calc(18px*var(--u));border:calc(3px*var(--u)) solid var(--ink2);box-shadow:0 calc(5px*var(--u)) 0 var(--ink2);background:linear-gradient(160deg,color-mix(in srgb,var(--cc) 45%,#fff),var(--cc));color:var(--ink2);-webkit-tap-highlight-color:transparent}
.shcat:active{transform:translateY(calc(3px*var(--u)));box-shadow:0 calc(2px*var(--u)) 0 var(--ink2)}
.shcat.c-ball{--cc:#3fb4ff}.shcat.c-shoe{--cc:#ff7a5a}.shcat.c-uni{--cc:#ffd84a}.shcat.c-hair{--cc:#b98bff}
.shcat .sca{display:grid;place-items:center;width:calc(78px*var(--u));height:calc(78px*var(--u));border-radius:50%;background:rgba(255,255,255,.6);border:calc(2.5px*var(--u)) solid var(--ink2)}
.shcat .sca img,.shcat .sca svg{width:80%;height:80%;min-width:0;object-fit:contain}
.shcat b{font-size:calc(18px*var(--u));font-weight:900;line-height:1.1}
.shcat small{font-size:calc(11px*var(--u));font-weight:800;opacity:.78}
.shsec{font-weight:900;font-size:calc(13px*var(--u));color:#fff;margin:calc(4px*var(--u)) calc(2px*var(--u)) calc(-4px*var(--u))}
.cl-tabs button svg{width:calc(22px*var(--u));height:calc(22px*var(--u))}
</style>""")

# 51) 상점 다듬기 · 신발 사진(2026-12-10 대표님 「상점 디자인 세련되게 개선 및 신발도 실제 착장 모습을 썸네일로」)
#   신발 그림 = 볼러가 실제로 신은 두 발 사진(assets/ui/shoe/<id>.webp, tools/s_shoethumb.js — p50/shoes.js shoeArt). **배포 때 assets/ui/shoe/ 같이**
#   첫 화면 상자: 손그림 아이콘 → 실제 상품 사진(공 썸네일·빨간 신발·스카이 유니폼·트윈테일)을 흰 진열판에, 이름 + 「n종 · 보유 m」 + 들어가기 화살표
#   목록 칸: 그림을 칸 폭 가득(정사각), 버튼 폭 맞춤, 착용 중은 분홍 테 + 체크 표시
rep("  const cats = [['ball', ballIcon('asymPearl'), '공', nb.length, nb.filter(ownsBall).length], ['shoe', shoeArt('red'), '신발', Object.keys(SHOES).length, nc('shoe')],\n"
    "    ['uni', '<img src=\"assets/ui/shirt.webp\" alt=\"\" draggable=\"false\">', '유니폼', Object.keys(UNI).filter(k => !UNI[k].cup).length, nc('uni')], ['hair', '<img src=\"assets/ui/hair.webp\" alt=\"\" draggable=\"false\">', '헤어스타일', HAIRS.length, nc('hair')]];\n"
    "  const homeHtml = `<div class=\"shcats\">${cats.map(([k, a, n, t, o]) => `<button class=\"shcat c-${k}\" data-cat=\"${k}\"><span class=\"sca\">${a}</span><b>${n}</b><small>${t}종 · 보유 ${o}</small></button>`).join('')}</div><div class=\"shsec\">이벤트 · 패키지</div>`;\n",
    "  const cats = [['ball', ballIcon('asymPearl'), '공', nb.length, nb.filter(ownsBall).length], ['shoe', shoeArt('red'), '신발', Object.keys(SHOES).length, nc('shoe')],\n"
    "    ['uni', uniArt('sky'), '유니폼', Object.keys(UNI).filter(k => !UNI[k].cup).length, nc('uni')], ['hair', '<img src=\"assets/ui/hair/twin.webp\" alt=\"\" draggable=\"false\">', '헤어스타일', HAIRS.length, nc('hair')]];   // 상자 그림 = 실제 상품 사진(51)\n"
    "  const homeHtml = `<div class=\"shcats\">${cats.map(([k, a, n, t, o]) => `<button class=\"shcat c-${k}\" data-cat=\"${k}\"><span class=\"sca\">${a}</span><span class=\"scn\"><b>${n}</b><small>${t}종 · 보유 ${o}</small></span><svg class=\"scgo\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M9 5l7 7-7 7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></button>`).join('')}</div><h3 class=\"shsec\">이벤트 · 패키지</h3>`;\n")
rep('</style>', """/* 51 상점 다듬기: 상자 = 흰 진열판 위 실제 상품 사진 + 이름 줄, 목록 칸 = 그림 칸 폭 가득 */
.shcats{gap:calc(12px*var(--u))}
.shcat{aspect-ratio:auto;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;justify-items:stretch;gap:calc(8px*var(--u)) calc(6px*var(--u));padding:calc(7px*var(--u)) calc(7px*var(--u)) calc(10px*var(--u));background:linear-gradient(170deg,color-mix(in srgb,var(--cc) 72%,#fff),var(--cc) 55%);transition:transform .12s cubic-bezier(.2,.9,.3,1),box-shadow .12s}
.shcat.c-ball{--cc:#4ab8ff}.shcat.c-shoe{--cc:#ff8566}.shcat.c-uni{--cc:#ffd24a}.shcat.c-hair{--cc:#b48aff}
.shcat .sca{grid-column:1/-1;width:auto;height:auto;aspect-ratio:1.18;border-radius:calc(12px*var(--u));border:calc(2.5px*var(--u)) solid var(--ink2);background:#fff;overflow:hidden;box-shadow:inset 0 calc(-6px*var(--u)) 0 color-mix(in srgb,var(--cc) 16%,#fff)}
.shcat .sca img{width:100%;height:100%;object-fit:contain}
.shcat.c-ball .sca img{width:78%;height:auto;filter:drop-shadow(0 calc(4px*var(--u)) calc(3px*var(--u)) rgba(27,16,38,.22))}
.shcat.c-uni .sca img,.shcat.c-hair .sca img{object-fit:cover}
.shcat .scn{display:grid;gap:calc(1px*var(--u));padding-left:calc(4px*var(--u));min-width:0;text-align:left}
.shcat .scn b{font-size:calc(17px*var(--u));font-weight:900;line-height:1.15;letter-spacing:-.01em}
.shcat .scn small{font-size:calc(11px*var(--u));font-weight:800;opacity:.72;font-variant-numeric:tabular-nums;white-space:nowrap}
.shcat .scgo{width:calc(26px*var(--u));height:calc(26px*var(--u));padding:calc(4px*var(--u));box-sizing:border-box;border-radius:50%;background:var(--ink2);color:#fff;margin-right:calc(2px*var(--u))}
.shcat:focus-visible{outline:calc(3px*var(--u)) solid #fff;outline-offset:calc(3px*var(--u))}
.shsec{display:flex;align-items:center;gap:calc(10px*var(--u));font-size:calc(14px*var(--u));font-weight:900;color:#fff;margin:calc(10px*var(--u)) calc(2px*var(--u)) calc(-2px*var(--u))}
.shsec::after{content:'';flex:1;height:calc(2px*var(--u));border-radius:2px;background:rgba(255,255,255,.14)}
.cosgrid{gap:calc(10px*var(--u))}
.costile{position:relative;gap:calc(6px*var(--u));padding:calc(6px*var(--u)) calc(6px*var(--u)) calc(8px*var(--u));border-radius:calc(14px*var(--u))}
.costile .cos-art{width:100%;height:auto;aspect-ratio:1;border-radius:calc(10px*var(--u));border:calc(2px*var(--u)) solid rgba(27,16,38,.1);box-sizing:border-box}
.costile .cos-art img{object-fit:contain}
.costile b{min-height:auto;font-size:calc(12.5px*var(--u))}
.costile .pbuy,.costile .pbadge{justify-self:stretch;justify-content:center;box-sizing:border-box;padding:calc(4px*var(--u)) calc(8px*var(--u))}
.costile.on{outline:none;border-color:#ff3d9a;box-shadow:0 calc(3px*var(--u)) 0 #b0186a}
.costile.on .pbadge{color:#d81b7a;border-color:#ff3d9a;background:#fff0f7}
.costile.on::after{content:'';position:absolute;top:calc(2px*var(--u));right:calc(2px*var(--u));width:calc(24px*var(--u));height:calc(24px*var(--u));border-radius:50%;border:calc(2.5px*var(--u)) solid #fff;box-sizing:border-box;background:#ff3d9a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='%23fff' stroke-width='3.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/70% no-repeat}
</style>""")

# 52) TV 리플레이(2026-12-10 대표님 「한번의 프레임이 끝날 때 리플레이 재생 · 캐릭터를 다시 움직이는 게 아니라 기록 후 재생 · TV 중계 같은 전환 및 카메라 연출 · 터치 또는 건너뛰기 버튼으로 스킵」)
#   화면: 왼쪽 위 REPLAY 표(그 아래 SLOW MOTION) · 오른쪽 위 건너뛰기 · 왼쪽 아래 결과·기록 자막
#   tools/p52/replay.js: 투구 차례마다 보이는 것(볼러 뼈·공·핀)을 기록 → 프레임이 끝나면 마지막 투구를 중계 카메라 4컷으로 재생. 볼러 기록은 bowler.js BOWLER.snap/put
#   온라인 대전·연습 투구에서는 안 함(상대 차례 시간이 늘어나요). 설정 「프레임 리플레이」 켬/끔(settings.tvRep)
_P52 = lambda n: open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'p52', n), encoding='utf-8').read().rstrip('\n')
rep('    <div id="banner"><div class="big" id="bBig"></div><div class="sub" id="bSub"></div></div>\n',
    '    <div id="banner"><div class="big" id="bBig"></div><div class="sub" id="bSub"></div></div>\n'
    '    <div id="tvRep" hidden role="dialog" aria-label="리플레이 · 화면을 누르면 건너뛰어요"><div class="tv-lb"></div>'
    '<div class="tv-bug"><i></i><b>REPLAY</b><span id="tvFrm"></span></div><div class="tv-slow" id="tvSlow">SLOW MOTION</div>'
    '<div class="tv-l3"><b id="tvTitle"></b><span id="tvStat"></span></div>'
    '<button class="tv-skip" id="tvSkip">건너뛰기<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" fill="currentColor"/></svg></button><div class="tv-cut" id="tvCut"></div></div>\n'
    '    <div id="tvStg" hidden aria-hidden="true"><div class="tv-band"><b>PIN CRASH</b><i>REPLAY</i></div></div>\n')
# 52-2 리플레이 중엔 레인 판자에 비치는 천장 조명 줄(광택 셰이더의 lt)을 꺼요(2026-12-10 대표님 「리플레이에서 조명 보드에 안 보이게」). REFL.lt 0 = 끔
rep("const REFL = { rT: { value: null }, rM: null, rOn: { value: 0 }, mats: [] };", "const REFL = { rT: { value: null }, rM: null, rOn: { value: 0 }, lt: { value: 1 }, mats: [] };")
rep("sh.uniforms.uRefl = REFL.rOn; pc(sh); sh.fragmentShader = 'uniform sampler2D tRefl;\\nuniform mat4 reflM;\\nuniform float uRefl;\\n'", "sh.uniforms.uRefl = REFL.rOn; sh.uniforms.uLt = REFL.lt; pc(sh); sh.fragmentShader = 'uniform sampler2D tRefl;\\nuniform mat4 reflM;\\nuniform float uRefl;\\nuniform float uLt;\\n'")
rep("lt * 1.5 * F * vec3(1.0, 0.95, 0.85)", "lt * uLt * 1.5 * F * vec3(1.0, 0.95, 0.85)")
rep('/* ================= 투구 ================= */\nfunction throwBall(p) {', _P52('replay.js') + '\n\n/* ================= 투구 ================= */\nfunction throwBall(p) {')
rep("  if (session.tour) try { tourSave(); } catch (e) {}\n}", "  if (session.tour) try { tourSave(); } catch (e) {}\n  tvReset();   // TV 리플레이: 이번 투구 차례부터 새로 기록(52)\n}")
rep("  BOWLER.released(curStyle(), ballX, settings.hand);\n  beginRoll(false);", "  BOWLER.released(curStyle(), ballX, settings.hand);\n  tvMark('rel');\n  beginRoll(false);")
rep("        sim.firstHit = { id: pin.id, t: sim.t };", "        sim.firstHit = { id: pin.id, t: sim.t }; tvMark('hit', E, px);")
rep("  audio.rollStop();\n  mode = 'wait'; waitT = 0;", "  audio.rollStop();\n  mode = 'wait'; waitT = 0; tvMark('end');")
rep("  const quick = (S.tour && frameDone) || !(frameDone && S.fi + 1 >= S.n);\n  setTimeout(() => {\n    if (frameDone) S.fi++;",
    "  const quick = (S.tour && frameDone) || !(frameDone && S.fi + 1 >= S.n);\n  const goNext = () => {\n    if (session !== S) return;\n    if (frameDone) S.fi++;")
rep("    mode = 'sweep'; sweepT = 0;\n  }, quick ? 150 : 1300);\n}\nconst lastThrowAfter",
    "    mode = 'sweep'; sweepT = 0;\n  };\n  if (frameDone && tvWant()) setTimeout(() => { if (session === S) tvPlay({ title }, goNext); }, 1150);   // 프레임 끝: 결과 문구를 잠깐 본 뒤 TV 리플레이 → 다음(52)\n  else setTimeout(goNext, quick ? 150 : 1300);\n}\nconst lastThrowAfter")
rep("  try { animLook(performance.now()); } catch (e) {}\n  if (quality === 'low') renderer.render(scene, camera); else composer.render();",
    "  try { animLook(performance.now()); } catch (e) {}\n  try { if (TV.on) tvTick(rdt); else tvRecord(rdt); } catch (e) { if (!window.__tvErr) { window.__tvErr = 1; console.error('tv', e); } }   // TV 리플레이(52)\n  if (quality === 'low') renderer.render(scene, camera); else composer.render();")
# 설정: 프레임 리플레이 켬/끔
rep('        <div class="seg" id="segSound"><button data-v="on">켬</button><button data-v="off">끔</button></div>\n      </div>\n',
    '        <div class="seg" id="segSound"><button data-v="on">켬</button><button data-v="off">끔</button></div>\n      </div>\n'
    '      <div class="setgroup"><span>프레임 리플레이</span>\n        <div class="seg" id="segRep"><button data-v="on">켬</button><button data-v="off">끔</button></div>\n      </div>\n')
rep("['#segSound', settings.sound ? 'on' : 'off'],", "['#segSound', settings.sound ? 'on' : 'off'], ['#segRep', settings.tvRep !== false ? 'on' : 'off'],")
rep("$('#segSound').addEventListener('click',", "$('#segRep').addEventListener('click', e => { const v = e.target.dataset && e.target.dataset.v; if (!v) return; settings.tvRep = v === 'on'; saveSettings(); syncSettingsUI(); });\n$('#segSound').addEventListener('click',")
rep('</style>', """/* 52 TV 리플레이: 위아래 검은 띠 · 왼쪽 위 REPLAY 표 · 아래 자막 · 건너뛰기 · 컷 번쩍임 · 시작/끝 띠 */
#tvRep{position:absolute;inset:0;z-index:40;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none}
#tvRep[hidden],#tvStg[hidden]{display:none}
.tv-on #hud,.tv-on #bottomBar,.tv-on #banner,.tv-on #pops,.tv-on #settingsBtn,.tv-on #aimTag,.tv-on #toast{visibility:hidden}
.tv-lb::before,.tv-lb::after{content:'';position:absolute;left:0;right:0;height:9%;background:#06040a;animation:tvLb .45s cubic-bezier(.2,.9,.25,1) both}
.tv-lb::before{top:0;transform-origin:top}.tv-lb::after{bottom:0;transform-origin:bottom}
@keyframes tvLb{from{transform:scaleY(0)}}
.tv-bug{position:absolute;top:calc(9% + 12px*var(--u));left:calc(14px*var(--u));display:flex;align-items:center;gap:calc(7px*var(--u));padding:calc(5px*var(--u)) calc(10px*var(--u)) calc(5px*var(--u)) calc(9px*var(--u));background:rgba(12,8,22,.78);border:calc(1.5px*var(--u)) solid rgba(255,255,255,.18);border-radius:calc(8px*var(--u));color:#fff;animation:tvIn .5s .1s cubic-bezier(.2,.9,.25,1) both}
.tv-bug i{width:calc(9px*var(--u));height:calc(9px*var(--u));border-radius:50%;background:#ff3b4e;box-shadow:0 0 calc(8px*var(--u)) #ff3b4e;animation:tvDot 1s steps(2,jump-none) infinite}
.tv-bug b{font-family:var(--font-display);font-weight:400;font-size:calc(15px*var(--u));letter-spacing:.06em}
.tv-bug span{font-size:calc(11px*var(--u));font-weight:800;color:#ffd84a;font-variant-numeric:tabular-nums;padding-left:calc(7px*var(--u));border-left:calc(1.5px*var(--u)) solid rgba(255,255,255,.25)}
@keyframes tvDot{50%{opacity:.25}}
@keyframes tvIn{from{opacity:0;transform:translateX(calc(-14px*var(--u)))}}
.tv-slow{position:absolute;top:calc(9% + 50px*var(--u));left:calc(14px*var(--u));font-family:var(--font-display);font-size:calc(12px*var(--u));letter-spacing:.12em;color:#fff;padding:calc(4px*var(--u)) calc(9px*var(--u));background:rgba(255,59,78,.9);border-radius:calc(6px*var(--u));opacity:0;transform:translateY(calc(-6px*var(--u)));transition:opacity .2s,transform .2s}
.tv-slow.on{opacity:1;transform:none}
.tv-l3{position:absolute;left:calc(14px*var(--u));bottom:calc(9% + 14px*var(--u));display:grid;gap:calc(3px*var(--u));max-width:calc(100% - 28px*var(--u));animation:tvIn .55s .2s cubic-bezier(.2,.9,.25,1) both}
.tv-l3 b{justify-self:start;font-family:var(--font-display);font-weight:400;font-size:calc(26px*var(--u));line-height:1;color:var(--ink2);background:#ffd84a;padding:calc(6px*var(--u)) calc(12px*var(--u)) calc(5px*var(--u));border-radius:calc(6px*var(--u)) calc(6px*var(--u)) calc(6px*var(--u)) 0;box-shadow:0 calc(3px*var(--u)) calc(10px*var(--u)) rgba(0,0,0,.35)}
.tv-l3 span{justify-self:start;font-size:calc(12px*var(--u));font-weight:800;color:#fff;background:rgba(12,8,22,.8);padding:calc(5px*var(--u)) calc(10px*var(--u));border-radius:0 calc(6px*var(--u)) calc(6px*var(--u)) calc(6px*var(--u));font-variant-numeric:tabular-nums;white-space:nowrap}
.tv-l3 span:empty{display:none}
.tv-skip{all:unset;position:absolute;right:calc(14px*var(--u));top:calc(9% + 10px*var(--u));display:flex;align-items:center;gap:calc(5px*var(--u));padding:calc(9px*var(--u)) calc(12px*var(--u)) calc(9px*var(--u)) calc(14px*var(--u));font-size:calc(13px*var(--u));font-weight:900;color:#fff;background:rgba(12,8,22,.72);border:calc(1.5px*var(--u)) solid rgba(255,255,255,.35);border-radius:999px;cursor:pointer}
.tv-skip svg{width:calc(15px*var(--u));height:calc(15px*var(--u))}
.tv-skip:focus-visible{outline:calc(2px*var(--u)) solid #ffd84a;outline-offset:calc(2px*var(--u))}
.tv-cut{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.tv-cut.on{animation:tvCut .22s ease-out}
@keyframes tvCut{from{opacity:.55}to{opacity:0}}
#tvStg{position:absolute;inset:0;z-index:41;overflow:hidden;pointer-events:none}
.tv-band{position:absolute;top:-20%;bottom:-20%;left:0;width:150%;display:flex;align-items:center;justify-content:center;gap:calc(14px*var(--u));background:linear-gradient(90deg,#ffd84a 0 6%,#1a1030 6% 94%,#ff3b4e 94%);transform:translateX(-110%) skewX(-14deg)}
#tvStg.go .tv-band{animation:tvBand .7s cubic-bezier(.65,0,.35,1) both}
.tv-band b{font-family:var(--font-display);font-weight:400;font-size:calc(22px*var(--u));color:#fff;transform:skewX(14deg)}
.tv-band i{font-style:normal;font-family:var(--font-display);font-size:calc(22px*var(--u));color:var(--ink2);background:#ffd84a;padding:calc(2px*var(--u)) calc(10px*var(--u));transform:skewX(14deg)}
@keyframes tvBand{0%{transform:translateX(-110%) skewX(-14deg)}40%,58%{transform:translateX(-17%) skewX(-14deg)}100%{transform:translateX(80%) skewX(-14deg)}}
@media (prefers-reduced-motion: reduce){#tvStg{display:none}.tv-cut.on{animation:none}}
</style>""")


# 53) 게임 이름 「핀 크래시(PIN CRASH)」 → 「맞스트라이크(MATSTRIKE)」(2026-12-10 대표님). 화면에 보이는 글자만 바꿔요.
#   저장 키(pincrash5-*)·로그인 저장(pincrash-auth)·온라인 채널(pincrash-*)은 그대로(바꾸면 기록이 사라지고 옛 버전과 대전이 끊겨요)
#   영문 글꼴(Bungee) 자리는 MATSTRIKE(맞드라이브 MATDRIVE처럼), 한글 문장은 맞스트라이크
for a, b in [('content="Pin Crash"', 'content="MatStrike"'), ('<title>핀 크래시</title>', '<title>맞스트라이크</title>'),
             ("document.title = 'Pin Crash';", "document.title = 'MatStrike';"),
             ('이 핀 크래시에 접속해 있어요": " playing Pin Crash now"', '이 맞스트라이크에 접속해 있어요": " playing MatStrike now"'),
             ('핀 크래시에 접속해 있어요', '맞스트라이크에 접속해 있어요'),
             ('PIN CRASH LANES', 'MATSTRIKE LANES'), ('PIN CRASH', 'MATSTRIKE')]:
    repall(a, b)
assert 'PIN CRASH' not in s and '핀 크래시' not in s and 'Pin Crash' not in s
# 53-2 핀세터 스위프(핀 치우는 가로 판) 앞면 이름판 → 54-2(2026-12-10 대표님 「가로판 폰트 스타일 대신 그냥 기버터 로고」)로 GiverTUR 로고. 옆 레인 스위프는 psRake를 복제해서 같이 보여요
rep("  const lip = new THREE.Mesh(new THREE.BoxGeometry(W, 0.9, 1.8), accent); lip.position.y = 7.3; psRake.add(lip);\n",
    "  const lip = new THREE.Mesh(new THREE.BoxGeometry(W, 0.9, 1.8), accent); lip.position.y = 7.3; psRake.add(lip);\n"
    "  { const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 116 }), g = c.getContext('2d'), w = c.width, h = c.height, tex = new THREE.CanvasTexture(c);   // 스위프 앞면 이름판(2026-12-10 대표님)\n"
    "    const draw = () => {\n"
    "      const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2b2340'); bg.addColorStop(1, '#16121f'); g.fillStyle = bg; g.fillRect(0, 0, w, h);\n"
    "      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, w, 4);\n"
    "    };\n"
    "    const white = img => { const k = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), q = k.getContext('2d'); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffffff'; q.fillRect(0, 0, k.width, k.height); return k; };\n"
    "    const ld = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });\n"
    "    Promise.all([ld(PIN_LOGO.icon), ld(PIN_LOGO.text)]).then(([ic, tx]) => { if (!ic || !tx) return;   // GiverTUR 로고(핀과 같은 그림, 54-2): 아이콘 옆에 글자, 흰색\n"
    "      draw(); const ih = 78, iw = ih * ic.width / ic.height, th = 34, tw = th * tx.width / tx.height, gap = 34, x0 = (w - iw - gap - tw) / 2;\n"
    "      g.drawImage(white(ic), x0, (h - ih) / 2, iw, ih); g.drawImage(white(tx), x0 + iw + gap, (h - th) / 2, tw, th); tex.needsUpdate = true; });\n"
    "    draw(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;\n"
    "    const sign = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 6.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sign.position.set(0, 3.6, 0.82); psRake.add(sign); }\n")

# 54) 첫 로고 화면 그림 → 다은 「맞스트라이크」 타이틀(2026-12-10 대표님 「처음 로고화면도 맞드라이브 같이 캐릭터가 역동적으로 볼링을 치는 스타일, 지금 구도는 좋음」)
#   원본 images/p55c6e6/2026-12-10-matstrike-title.png(1080×1920) → game/assets/ui/title.webp(품질 86). 옛 PIN CRASH 그림(index.html 안 데이터)은 빼요
repx(".titlebg{position:absolute;inset:0;background:url(data:image/jpeg;base64,", ") center top/cover no-repeat;",
     ".titlebg{position:absolute;inset:0;background:#0e0330 url(assets/ui/title.webp) center top/100% auto no-repeat;")
#   9:16보다 길쭉한 화면은 cover면 양옆(로고 「크」·공)이 잘려서 폭에 맞추고, 아래 남는 자리는 그림 맨 아래 색 #0e0330으로 이어요
rep("@media (prefers-reduced-motion: reduce){.titlebg{animation:none}}",
    "@media (min-aspect-ratio: 9/16){.titlebg{background-size:cover}}\n#title{background:#0e0330}\n@media (prefers-reduced-motion: reduce){.titlebg{animation:none}}")
rep('<link rel="manifest" href="manifest.webmanifest">', '<link rel="manifest" href="manifest.webmanifest">\n<link rel="preload" as="image" href="assets/ui/title.webp" type="image/webp">')

# 55) 2026-12-10 대표님 「분석 및 오일맵 제거」「리플레이 전환 효과에 맞스트라이크 로고, 전체 스타일도 그 스타일로」
#   ① 경기 화면 「분석」「오일 맵」 버튼을 없애요(분석 화면 코드는 남김 — 여는 곳은 이 버튼뿐). 새로고침 복원으로 오일 맵이 켜지지 않게 끔
rep('        <button class="hbtn accent" id="anaBtn" hidden>분석</button>\n        <button class="hbtn" id="oilBtn" hidden aria-pressed="false">오일 맵</button>\n', '')
rep("$('#anaBtn').addEventListener('click', () => openAnalysis());", "")
repall("$('#anaBtn').hidden = !!(session.online || session.tour);", "")
repall("$('#anaBtn').hidden = true;", "")
rep("  $('#oilBtn').hidden = S.kind !== 'practice' && S.kind !== 'game';\n  $('#oilBtn').setAttribute('aria-pressed', String(oilMapOn));\n", "")
repx("$('#oilBtn').addEventListener('click', () => {", "\n});\n", "")
rep("if ((S.kind === 'practice' || S.kind === 'game') && typeof setOilMap === 'function') setOilMap(!!s.oilMap);", "if (typeof setOilMap === 'function') setOilMap(false);")
assert '#anaBtn' not in s.split('</style>')[1] and "'#oilBtn'" not in s and '#oilBtn' not in s.split('</style>')[1], 'ana/oil 남음'
#   ② 리플레이: 전환 띠 가운데 맞스트라이크 로고(다은 그림, assets/ui/logo.webp 720px) + REPLAY 꼬리표, 띠는 남보라 바탕·핫핑크 테·속도선
#      화면 표·자막·건너뛰기도 로고 색(핫핑크 그라데이션 · 짙은 남보라 테 · 오른쪽 기울임 굵은 글자)으로
rep('<div class="tv-band"><b>MATSTRIKE</b><i>REPLAY</i></div>', '<div class="tv-band"><img class="tv-logo" src="assets/ui/logo.webp" alt=""><i>REPLAY</i></div>')
rep('<div class="tv-bug"><i></i><b>REPLAY</b>', '<div class="tv-bug"><i></i><img class="tv-mini" src="assets/ui/logo.webp" alt="맞스트라이크"><b>REPLAY</b>')
rep('</style>', """/* 55 리플레이 맞스트라이크 스타일 */
.tv-band{flex-direction:column;gap:calc(6px*var(--u));background:linear-gradient(90deg,#ff2f8f 0 2.6%,#ffe1f0 2.6% 3.1%,#2a0d55 3.1%,#140a2e 30% 70%,#2a0d55 96.9%,#ffe1f0 96.9% 97.4%,#ff2f8f 97.4%);transform:translateX(-110%) skewX(-14deg)}
.tv-band::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 calc(23px*var(--u)),rgba(255,79,168,.22) calc(23px*var(--u)) calc(25px*var(--u)),transparent calc(25px*var(--u)) calc(61px*var(--u)),rgba(255,255,255,.1) calc(61px*var(--u)) calc(62px*var(--u)));pointer-events:none}
.tv-band::after{content:'';position:absolute;left:30%;right:30%;top:50%;height:calc(190px*var(--u));transform:translateY(-50%);background:radial-gradient(closest-side,rgba(255,47,143,.45),transparent);pointer-events:none}
.tv-logo{position:relative;z-index:1;width:calc(340px*var(--u));max-width:80vw;height:auto;transform:skewX(14deg) scale(.7);filter:drop-shadow(0 calc(6px*var(--u)) calc(14px*var(--u)) rgba(0,0,0,.55))}
#tvStg.go .tv-logo{animation:tvLogo .95s cubic-bezier(.2,.9,.25,1) both}
@keyframes tvLogo{0%,18%{transform:skewX(14deg) scale(.6) rotate(-4deg)}38%{transform:skewX(14deg) scale(1.08) rotate(1deg)}50%,100%{transform:skewX(14deg) scale(1)}}
.tv-band i{position:relative;z-index:1;font-style:italic;font-family:var(--font-display);font-size:calc(17px*var(--u));letter-spacing:.18em;color:#fff;background:linear-gradient(100deg,#ff2f8f,#c41a8c);padding:calc(3px*var(--u)) calc(14px*var(--u)) calc(3px*var(--u)) calc(16px*var(--u));border:calc(2px*var(--u)) solid #1b0a3a;border-radius:calc(4px*var(--u));box-shadow:0 calc(3px*var(--u)) 0 #1b0a3a;transform:skewX(4deg)}
#tvStg.go .tv-band{animation:tvBand .95s cubic-bezier(.65,0,.35,1) both}
@keyframes tvBand{0%{transform:translateX(-110%) skewX(-14deg)}30%,62%{transform:translateX(-17%) skewX(-14deg)}100%{transform:translateX(80%) skewX(-14deg)}}
.tv-lb::before,.tv-lb::after{background:#0c0620}
.tv-lb::before{box-shadow:inset 0 calc(-2px*var(--u)) 0 #ff2f8f}.tv-lb::after{box-shadow:inset 0 calc(2px*var(--u)) 0 #ff2f8f}
.tv-bug{background:linear-gradient(100deg,rgba(20,10,46,.92),rgba(42,13,85,.92));border:calc(2px*var(--u)) solid #ff2f8f;border-radius:calc(6px*var(--u));transform:skewX(-8deg);box-shadow:0 calc(3px*var(--u)) 0 #1b0a3a}
.tv-bug > *{transform:skewX(8deg)}
.tv-bug i{background:#ff2f8f;box-shadow:0 0 calc(8px*var(--u)) #ff2f8f}
.tv-mini{height:calc(24px*var(--u));width:auto;margin:calc(-4px*var(--u)) 0}
.tv-bug b{font-style:italic;font-size:calc(13px*var(--u));letter-spacing:.1em}
.tv-bug span{color:#ff9fd0;border-left-color:rgba(255,79,168,.5)}
.tv-slow{top:calc(9% + 54px*var(--u));font-style:italic;background:linear-gradient(100deg,#ff2f8f,#c41a8c);border:calc(2px*var(--u)) solid #1b0a3a;border-radius:calc(4px*var(--u));box-shadow:0 calc(2px*var(--u)) 0 #1b0a3a}
.tv-l3 b{font-style:italic;color:#fff;background:linear-gradient(100deg,#ff2f8f,#c41a8c);border:calc(2.5px*var(--u)) solid #1b0a3a;border-radius:calc(6px*var(--u)) calc(6px*var(--u)) calc(6px*var(--u)) 0;text-shadow:0 calc(2px*var(--u)) 0 #1b0a3a;box-shadow:0 calc(4px*var(--u)) 0 #1b0a3a,0 0 calc(18px*var(--u)) rgba(255,47,143,.45);transform:skewX(-8deg);transform-origin:left bottom}
.tv-l3 span{background:rgba(20,10,46,.9);border:calc(1.5px*var(--u)) solid rgba(255,79,168,.6);border-top:0;color:#ffe1f0}
.tv-skip{background:rgba(20,10,46,.82);border-color:#ff2f8f;font-style:italic}
.tv-cut{background:radial-gradient(circle at 50% 50%,#fff 0 35%,#ffb3d9 100%)}
.tv-l3{transition:opacity .3s}
#tvRep.tv-pins .tv-l3{opacity:0}
</style>""")

# 55-2 그림 거터 깊이를 물리와 맞춰요(2026-12-10 대표님 「핀들이 거터에 파묻히지 않도록」): 그림은 반지름 4.6인치 반원(깊이 4.6),
#   물리 거터 바닥은 1.9인치 깊이로 평평 → 가장자리 쪽에 떨어진 핀이 그림 벽 속에 묻혀 보였어요. 반원을 세로로 눌러 깊이 1.9인치 타원으로
rep("gut.rotation.x = -Math.PI / 2; gut.position.set(side * (half + GUT / 2), 0, -(lenG / 2)); gut.receiveShadow = true; kit.add(gut);",
    "gut.rotation.x = -Math.PI / 2; gut.scale.z = PHYS.GUT_D / PHYS.IN / (GUT / 2); gut.position.set(side * (half + GUT / 2), 0, -(lenG / 2)); gut.receiveShadow = true; kit.add(gut);")

# 56) 색 체계를 대표님 팔레트로(2026-12-11 「로고페이지 및 인게임 디자인, 아이콘 등을 위 색상 조합으로. 보라 느낌이 아닌 레퍼런스 이미지 느낌으로」)
#   팔레트 #FBA17E 살몬 · #F7D794 크림 · #FF9A00 주황 · #EE6200 진주황. 그림(아이콘·로고·첫 화면·홈 배경)은 tools/warm_recolor.py로 같은 규칙
#   규칙: 파랑·보라·분홍 색상(185~350°)만 주황 쪽으로 돌림(하늘→주황 36°, 보라→진주황 22°, 분홍→살몬 17°, 분홍은 채도 덜어냄),
#         빨강·주황·노랑·초록·흰·검정은 그대로. 공·유니폼·신발·등급 색 같은 아이템 고유색, 구글 로고는 안 건드림
import colorsys
_WS, _WD, _WT = [185, 215, 250, 290, 325, 350], [36, 33, 27, 22, 17, 12], [1, 1, 1, .95, .62, .7]
def _interp(x, xs, ys):
    if x <= xs[0]: return ys[0]
    for i in range(1, len(xs)):
        if x <= xs[i]: return ys[i-1] + (ys[i] - ys[i-1]) * (x - xs[i-1]) / (xs[i] - xs[i-1])
    return ys[-1]
def warm_rgb(r, g, b):
    h, sat, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); h *= 360
    w = min(max((h - 160) / 25, 0), 1) * min(max((358 - h) / 8, 0), 1)
    if w <= 0: return r, g, b
    t = _interp(h, _WS, _WD)
    nh = (h + w * (((t - h + 180) % 360) - 180)) % 360
    ns = sat * (1 - w + w * _interp(h, _WS, _WT)) * (1 - 0.18 * w * (v < 0.35))
    R, G, B = colorsys.hsv_to_rgb(nh / 360, ns, v)
    return round(R * 255), round(G * 255), round(B * 255)
def _whex(m):
    p, hx = m.group(1), m.group(2)
    if len(hx) == 3: hx = ''.join(c * 2 for c in hx)
    r, g, b = warm_rgb(int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16))
    return f'{p}{r:02x}{g:02x}{b:02x}'
def _wrgba(m):
    r, g, b = warm_rgb(int(m.group(2)), int(m.group(3)), int(m.group(4)))
    return f'{m.group(1)}{r},{g},{b}'
def warm_txt(t):
    t = re.sub(r'(#)([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])', _whex, t)
    t = re.sub(r'(0x)([0-9a-fA-F]{6})(?![0-9a-zA-Z])', _whex, t)
    return re.sub(r'(rgba?\()\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)', _wrgba, t)
def warm_in(a, b):   # a로 시작해 b로 끝나는 덩어리(처음 1곳)의 색을 바꿔요
    global s
    i = s.find(a); assert i >= 0, ('warm_in', a[:60]); j = s.find(b, i + len(a)); assert j >= 0, ('warm_in end', b[:60]); j += len(b)
    s = s[:i] + warm_txt(s[i:j]) + s[j:]
#   ① CSS 전체(아이템 고유색: 공 종류 표시 --tc, 희귀도 --rare는 그대로)
_st0, _st1 = s.index('<style>'), s.index('</style>')
_css = s[_st0:_st1]
_keep = re.findall(r'\.shopcard\.t-[\w-]+\{--tc:#[0-9a-fA-F]+\}|--rare:#[0-9a-fA-F]+', _css)
for k, v in enumerate(_keep): _css = _css.replace(v, f'@@KEEP{k}@@', 1)
_css = warm_txt(_css)
for k, v in enumerate(_keep): _css = _css.replace(f'@@KEEP{k}@@', v, 1)
s = s[:_st0] + _css + s[_st1:]
#   첫 화면 그림 아래 빈자리 색 = 바뀐 그림 맨 아래 색
s, _n = re.subn(r'\.titlebg\{position:absolute;inset:0;background:#[0-9a-f]{6} url\(assets/ui/title\.webp\)', '.titlebg{position:absolute;inset:0;background:#350805 url(assets/ui/title.webp)', s); assert _n == 1
s, _n = re.subn(r'#title\{background:#[0-9a-f]{6}\}', '#title{background:#350805}', s); assert _n == 1
rep('<meta name="theme-color" content="#160f24">', '<meta name="theme-color" content="#241a13">')
#   ② 3D: 외곽선 먹색·공 외곽선·장면 바탕·훅 선·뒤 네온·레인 표시
warm_in("uniforms: { thick: { value: th }, color: { value: new THREE.Color(0x1b1026) } }", ')')
warm_in('outlineBallMat.uniforms.color.value.set(0x2a1d36)', ')')
warm_in('scene.background = new THREE.Color(0x0b0a0d);', 'scene.fog = new THREE.Fog(0x0b0a0d, 700, 1800);')
warm_in('hookLine = new THREE.Line(', ';')
warm_in('backNeonMat = new THREE.MeshBasicMaterial({ color: 0xff3fb4', ';')
warm_in("drawMarks(g, '#3ff0ff');", "g.fillStyle = '#ff3fb4';")
#   다은 새 그림(2026-12-11 「필터 입힌 것 같음, 같은 색상으로 새로 제작」, tools/mk_ui_warm.py)에 맞춘 화면
#   하위 화면(#menu 하위 목록·#setup·#records·#bag·#results·#info·#shop·#online·#settings·#tour·#cupRes)은 단색 짙은 갈색이라 홈과 따로 놀아서 → 홈 배경 그림을 짙은 적갈색으로 눌러 깔아요
#   창(.overlay)은 무채색 검정 반투명 → 적갈색. 홈의 밝은 주황 바탕 위 노란 글씨(코인·미션)는 안 보여서 짙은 알약·크림 글씨로
rep("</style>", """/* 57 새 그림에 맞춘 화면 */
#menu:not(.hm),#setup,#records,#bag,#results,#info,#shop,#online,#settings,#tour,#cupRes{background:linear-gradient(180deg,rgba(92,28,4,.8),rgba(52,12,2,.93) 45%,#2c0902),url(assets/ui/home-bg.webp) center top/cover no-repeat,#2c0902}
.overlay{background:rgba(44,11,2,.9)}
.shtop{background:rgba(78,22,4,.95)}
#menu.hm .coin{background:rgba(52,14,2,.62);border-radius:999px;padding:calc(3px*var(--u)) calc(10px*var(--u)) calc(3px*var(--u)) calc(6px*var(--u));color:#ffe9a8}
.hl-t em{color:#fff4e0;text-shadow:0 calc(1.5px*var(--u)) 0 var(--ink2)}
</style>""")
#   리플레이 전환 띠: 바뀐 짙은 갈색은 탁해서, 가운데를 팔레트 진주황 → 주황으로 밝게 · 가장자리 크림 · 줄무늬 크림
rep("</style>", """/* 56 리플레이 띠 팔레트 */
.tv-band{background:linear-gradient(90deg,#fba17e 0 2.6%,#f7d794 2.6% 3.1%,#c94f00 3.1%,#ee6200 22%,#ff9a00 50%,#ee6200 78%,#c94f00 96.9%,#f7d794 96.9% 97.4%,#fba17e 97.4%)}
.tv-band::before{background:repeating-linear-gradient(180deg,transparent 0 calc(23px*var(--u)),rgba(247,215,148,.28) calc(23px*var(--u)) calc(25px*var(--u)),transparent calc(25px*var(--u)) calc(61px*var(--u)),rgba(255,255,255,.14) calc(61px*var(--u)) calc(62px*var(--u)))}
.tv-band::after{background:radial-gradient(closest-side,rgba(255,240,200,.5),transparent)}
.tv-band i{background:linear-gradient(100deg,#fba17e,#ee6200)}
</style>""")
#   홈 숨 쉬는 빛: 다은 새 홈 배경(2026-12-11)은 핀 데크가 세로 34% → 빛 중심도 거기로
rep("#menu.hm::after{background-image:url(assets/ui/home-glow.webp);transform-origin:50% 22%;", "#menu.hm::after{background-image:url(assets/ui/home-glow.webp);transform-origin:50% 34%;")
#   ③ 볼링장 틀(기본 색)·분위기 LOOKS(혼자하기 보라 → 주황 갈색, 대전 파랑 → 호박빛, 랭크 자홍 → 진주황)
warm_in('const dark = TM({ color: 0x4a2f78 })', 'const wallMat = TM({ color: 0x2a1a44 })')
warm_in('const LOOKS = [', '\n];')
#   랭크 경기장: 무지개처럼 색이 한 바퀴 돌던 네온을 팔레트 안(진주황~주황~살몬)에서만 흐르게
rep("neonMat.color.copy(_lc.setHSL((0.86 + s * 0.05) % 1, 1, 0.58));", "neonMat.color.copy(_lc.setHSL(0.06 + 0.035 * Math.sin(s * 0.6), 1, 0.56));")
rep("backNeonMat.color.copy(_lc.setHSL((0.1 + s * 0.05) % 1, 1, 0.56));", "backNeonMat.color.copy(_lc.setHSL(0.09 + 0.025 * Math.sin(s * 0.8 + 1), 1, 0.56));")
rep("if (ALLEY) ALLEY.glowMat.color.copy(_lc.setHSL((0.86 + s * 0.05 + 0.5) % 1, 1, 0.6));", "if (ALLEY) ALLEY.glowMat.color.copy(_lc.setHSL(0.04 + 0.03 * Math.sin(s * 0.6 + 2), 1, 0.62));")
#   ④ 점수판·핀세터 이름판 바탕, 대신 쓰는 도형 캐릭터 옷, 수건 줄
warm_in("const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#16121c')", ';')
warm_in("bg.addColorStop(0, '#2b2340'); bg.addColorStop(1, '#16121f');", ';')
warm_in('shirt = TM({ color: 0x7b2fc9 })', ')')
warm_in('cloth = 0xf4efe4, band = 0x7b2fc9', ',')
#   ⑤ 리플레이 배경 볼링장(네온·벽·TV·간판·의자·장식 공)
warm_in("box(XW, 4, 3, TM({ color: 0x2a2232 })", "BC = [")
#   ⑥ 화면 그림: 시상 그림·꽃가루, 홈 아이콘 색 띠, 리턴기 그림, 가방 카드, 등급 올라감 꽃가루
warm_in("medal: c => `<svg", "\n")
warm_in("const col = tier === 1 ? '#ffd84a'", "\n")
warm_in("const nConf = still ? 0 :", "\n")
warm_in("${ico('rankboard', '#f3b22a'", "\n")
warm_in("${ico('quick', '#4aa3ff'", "\n")
warm_in('<linearGradient id="rtTray"', '<rect x="108" y="104" width="84" height="12" rx="6" fill="#1b1026"/>')
warm_in("const bagCard = `", "\n")
warm_in("const el = $('#gradeUp'), N = STAGES[meta.stage], col = [", "]")

# 57) 오일 패턴 미리보기 대비(2026-12-11 대표님 「패턴이 안 보임」): 원래 나무색(#efb05c) 위 파란 오일(#3c96ff)이었는데
#   56의 CSS 일괄 변환으로 오일이 주황(#ffa83c)이 돼 바탕과 같은 색이 됐어요 → 레인은 팔레트 크림, 오일은 팔레트 진주황 + 얇은 테
rep(".oilsvg{width:100%;height:calc(30px*var(--u));display:block;background:#efb05c;border-radius:calc(4px*var(--u))}\n.oilsvg rect{fill:#ffa83c;fill-opacity:.75}",
    ".oilsvg{width:100%;height:calc(30px*var(--u));display:block;background:#f7d794;border-radius:calc(4px*var(--u));box-shadow:inset 0 0 0 calc(1.5px*var(--u)) rgba(38,28,20,.22)}\n.oilsvg rect{fill:#ee6200;shape-rendering:crispEdges}")
#   막대 사이 0.4 틈이 크림색 세로줄로 보여서 막대를 붙여요(한 덩어리 오일 모양)
rep('width="${(W / 39 - 0.4).toFixed(2)}"', 'width="${(W / 39 + 0.05).toFixed(2)}"')

open(dst, 'w', encoding='utf-8').write(s)
print('ok', len(s))
