/* 공 겉모습 2차(2026-12-09 대표님 「볼링공 외형을 더 세련되고 깔끔한 3D 볼링공으로, 공마다 개성 · 공 이름 영어 로고(흰색 라인 텍스트, 튀지 않게) · 썸네일은 로고가 보이게」)
   겉면 무늬 = 종류별 노이즈 바탕(펄 대리석 · 하이브리드 두 색 소용돌이 · 솔리드 얼룩 · 우레탄 구름 · 플라스틱 맑은 줄), 공마다 위치·보조색이 달라요.
   재질 = 코팅 반사가 있는 3D 재질(BMAT, 종류별 광택 BALL_FINISH). 로고 = 영어 이름(BALL_EN) 흰 테두리 글자, 무늬 1024×512의 (0.72, 0.5)에. 실제 볼링공 이름·회사 이름(Storm·Hammer·Phantom 등)은 피했어요 */
const BALL_EN = {
  spare: 'HARD BALL', urethane: 'URETHANE CLASSIC', reactive: 'REACTIVE', clearSpare: 'GLASS ARROW', houseBall: 'RED ROOKIE', urePearl: 'AMBER WAVE', ureSolid: 'BRONZE MALLET', retroUre: 'VINTAGE THUNDER',
  hyBalance: 'EQUALIZER', hyControl: 'CONTROL TOWER', hyStrong: 'GREEN TITAN', hyAngle: 'ANGLE BREAKER', hyFlash: 'LIME FLASH', solidCore: 'DARK CORE', heavyOil: 'OIL CRUSHER', solidMid: 'MIDNIGHT TEMPEST',
  gripSolid: 'IRON GRIP', asymSolid: 'CHAOS ENGINE', pearlSkid: 'SPECTRE SKID', pearlFlare: 'PHOENIX FLARE', lightPearl: 'CHERRY BLOSSOM', asymPearl: 'BLACK TWISTER', sparklePearl: 'STARDUST',
  pbJack: "JACK O'LANTERN", pbGhost: 'GHOST PEARL', pbWitch: 'WITCH BREW', pbNight: 'NIGHTMARE CORE', plRocket: 'RED ROCKET', plRail: 'SILVER RAIL', plSlam: 'GOLD SLAMMER', ureBoom: 'BOOMERANG',
  ureTempo: 'TEMPO', ureGuard: 'GUARDIAN', hyMid: 'MID LEADER', hySponge: 'SPONGE', hySpin: 'SPIN BOOSTER', soFeather: 'FEATHER GALE', soAngle: 'ANGLE HUNTER', soDual: 'DUAL CORE', peFast: 'THUNDERBOLT',
  peSoft: 'SOFT TOUCH', peGrip: 'SPIN CRACKER', cup1: 'PRECISION SPARE', cup2: 'URETHANE SAFE', cup3: 'URETHANE MALLET', cup4: 'HYBRID ARC', cup5: 'HYBRID TURBO', cup6: 'SOLID ANCHOR', cup7: 'SOLID BLAST',
  cup8: 'PEARL DELAY', cup9: 'PEARL SNAP', cup10: 'ASYM CROWN',
};
const BALL_TYPE_EN = { plastic: 'POLYESTER', urethane: 'URETHANE', hybrid: 'HYBRID REACTIVE', solid: 'SOLID REACTIVE', pearl: 'PEARL REACTIVE' };
const BALL_FONT = { solid: 'Russo One', pearl: 'Racing Sans One', hybrid: 'Audiowide', urethane: 'Bebas Neue', plastic: 'Bebas Neue' };
/* 카툰 렌더링(2026-12-10 대표님 「볼링공 디자인은 현재 유지한 채로 카툰 렌더링」): 무늬·로고는 그대로, 명암만 툰으로.
   빛은 카메라 기준 왼쪽 위(캐릭터 mdLit와 같은 쪽)에서 3단 명암 + 끝이 또렷한 하이라이트(로고 앞 단어를 가리지 않게 왼쪽 위 가장자리 쪽) + 오른쪽 아래 가장자리 빛.
   종류별 광택 BALL_FINISH = [하이라이트 세기, 하이라이트 크기(작을수록 큼), 가장자리 빛] — 하드·펄 크게 반짝, 솔리드 은은, 우레탄 거의 없음 */
const BALL_FINISH = { plastic: [0.92, 0.984, 0.3], pearl: [0.88, 0.986, 0.3], hybrid: [0.72, 0.989, 0.24], solid: [0.48, 0.992, 0.18], urethane: [0.22, 0.995, 0.12] };
const BALL_TOON = `{ vec3 tN = normalize(normal), tV = normalize(vViewPosition), tL = normalize(vec3(-.5, .6, .6));
  float kd = dot(tN, tL), ak = fwidth(kd) + 1e-4;
  vec3 col = diffuseColor.rgb * mix(.7, mix(.87, 1., smoothstep(.45 - ak, .45 + ak, kd)), smoothstep(.05 - ak, .05 + ak, kd));
  float nh = dot(tN, normalize(normalize(vec3(-.65, .65, .4)) + tV)), ah = fwidth(nh) + 1e-4, sp = smoothstep(uTB.y - ah, uTB.y + ah, nh);
  float nh2 = dot(tN, normalize(normalize(vec3(.6, -.3, .75)) + tV)), t2 = 1. - (1. - uTB.y) * .45, sp2 = smoothstep(t2 - ah, t2 + ah, nh2) * .5;
  float nv = 1. - max(dot(tN, tV), 0.), av = fwidth(nv) + 1e-4, rim = smoothstep(.7 - av, .7 + av, nv) * smoothstep(-.1, .3, dot(tN, normalize(vec3(.7, -.4, .2))));
  col = mix(col, vec3(1.), uTB.x * max(sp, sp2)) + uTB.z * rim * vec3(.72, .84, 1.);
  outgoingLight = col; }`;
function BMAT() {
  const m = new THREE.MeshToonMaterial({ gradientMap: toonGrad }), u = m.userData.tb = { value: new THREE.Vector3(0.7, 0.989, 0.24) };
  m.onBeforeCompile = sh => { sh.uniforms.uTB = u; sh.fragmentShader = 'uniform vec3 uTB;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', BALL_TOON + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'ballToon';
  return m;
}
const rgbHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l]; };
const hslRgb = (h, s, l) => { h = ((h % 1) + 1) % 1; s = clamp(s, 0, 1); l = clamp(l, 0, 1); const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = ((t % 1) + 1) % 1; return 255 * (t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p); }; return [f(h + 1 / 3), f(h), f(h - 1 / 3)]; };
const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
/* 종류별 바탕 노이즈(512×256, 가로로 이어짐 — 공을 한 바퀴 돌아도 이음매 없음). 한 번 만들어 두고 공마다 밀기·뒤집기로 다르게 써요 */
const BALL_FIELD = {};
function ballField(kind) {
  if (BALL_FIELD[kind]) return BALL_FIELD[kind];
  const W = 512, H = 256, F = new Float32Array(W * H);
  let sd = hashSeed('pc-field-' + kind);
  const R = () => { sd = (Math.imul(sd ^ (sd >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return sd / 4294967296; };
  const mkLat = () => Array.from({ length: 6 }, (_, o) => { const cx = 4 << o, cy = 2 << o, a = new Float32Array(cx * (cy + 1)); for (let i = 0; i < a.length; i++) a[i] = R(); return { cx, cy, a }; });
  const L1 = mkLat(), L2 = mkLat(), L3 = mkLat();
  const vn = (L, x, y) => {
    y = clamp(y, 0, 0.9999); const fx = x * L.cx, fy = y * L.cy; let ix = Math.floor(fx); const iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    ix = ((ix % L.cx) + L.cx) % L.cx; const ix1 = (ix + 1) % L.cx, w = L.cx, a = L.a, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const v0 = a[iy * w + ix] + (a[iy * w + ix1] - a[iy * w + ix]) * sx, v1 = a[(iy + 1) * w + ix] + (a[(iy + 1) * w + ix1] - a[(iy + 1) * w + ix]) * sx; return v0 + (v1 - v0) * sy;
  };
  const fbm = (L, x, y, o0, n) => { let s = 0, amp = 0.5, t = 0; for (let o = o0; o < o0 + n; o++) { s += amp * vn(L[o], x, y); t += amp; amp *= 0.5; } return s / t; };
  let mn = 9, mx = -9;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i / W, y = j / H; let v;
    if (kind === 'marble') { const qx = fbm(L2, x, y, 0, 4) - 0.5, qy = fbm(L3, x, y, 0, 4) - 0.5; v = fbm(L1, x + 0.32 * qx, y + 0.55 * qy, 0, 5); }
    else if (kind === 'swirl') { const qx = fbm(L2, x, y, 0, 3) - 0.5, qy = fbm(L3, x, y, 0, 3) - 0.5; v = fbm(L1, x + 0.5 * qx, y + 0.8 * qy, 0, 4); }
    else if (kind === 'mottle') v = fbm(L1, x, y, 2, 4) * 0.7 + fbm(L2, x, y, 0, 2) * 0.3;
    else v = fbm(L1, x, y, 0, 3);
    F[j * W + i] = v; if (v < mn) mn = v; if (v > mx) mx = v;
  }
  for (let k = 0; k < F.length; k++) F[k] = (F[k] - mn) / (mx - mn || 1);
  return (BALL_FIELD[kind] = F);
}
const BALL_SRC = [512, 256].map(n => Object.assign(document.createElement('canvas'), { width: n, height: n / 2 }));   // 게임용 512×256 · 썸네일용 256×128로 칠해서 늘려요
function ballArt(g, w, h, id) {
  const B = BALLS[id] || { color: id, type: 'solid' }, T = B.type in BALL_FINISH ? B.type : 'solid';
  let seed = hashSeed(id);
  const rnd = (lo, hi) => { seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return lo + (seed / 4294967296) * (hi - lo); };
  const c1 = hexRgb(B.color), [h1, s1, l1] = rgbHsl(c1), dark = l1 < 0.28;
  // 보조색: 한정 공은 accent, 아니면 공마다 고른 짝(보색 어둠 · 남색 · 이웃 색 어둠 · 먹색 · 밝은 색)
  const pick = Math.floor(rnd(0, 5));
  const c2 = B.accent ? hexRgb(B.accent) : dark ? hslRgb(h1 + rnd(-0.12, 0.12), Math.max(0.55, s1), rnd(0.5, 0.66))
    : T === 'solid' || T === 'urethane' ? hslRgb(h1 + rnd(-0.04, 0.04), s1, l1 * rnd(0.45, 0.62))
    : [hslRgb(h1 + 0.5, 0.55, 0.2), [20, 26, 62], hslRgb(h1 + rnd(0.08, 0.16), s1, l1 * 0.45), [16, 11, 22], hslRgb(h1 - 0.1, 0.35, 0.86)][pick];
  const c3 = hslRgb(h1, s1 * 0.8, Math.min(0.93, l1 + 0.3));
  const kind = T === 'pearl' ? 'marble' : T === 'hybrid' ? 'swirl' : T === 'solid' ? 'mottle' : 'cloud';
  const F = ballField(kind), FW = 512, FH = 256, sh = Math.floor(rnd(0, FW)), flip = rnd(0, 1) < 0.5, mid = rnd(0.42, 0.58), freq = rnd(1.8, 2.8);
  const st = w > 512 ? 1 : 2, OW = FW / st, OH = FH / st, SRC = BALL_SRC[st - 1], sg = SRC.getContext('2d'), img = sg.createImageData(OW, OH), D = img.data;
  const spk = T === 'pearl' || /sparkle|Ghost/i.test(id), sk = seed >>> 0;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
    const v = F[(flip ? FH - 1 - y * st : y * st) * FW + ((x * st + sh) % FW)];
    let t = 0, hl = 0, k = 1;
    if (T === 'pearl') { const s = 0.5 + 0.5 * Math.sin((v - mid) * Math.PI * 2 * freq); t = sm(0.3, 0.7, s); hl = Math.max(0, 1 - Math.abs(s - 0.5) * 9) * 0.55; }
    else if (T === 'hybrid') { t = sm(mid - 0.05, mid + 0.05, v); hl = Math.max(0, 1 - Math.abs(v - mid) * 22) * 0.35; k = 1 - Math.max(0, 1 - Math.abs(v - mid - 0.07) * 30) * 0.25; }
    else if (T === 'solid') t = sm(mid - 0.12, mid + 0.22, v) * 0.6;
    else if (T === 'urethane') { t = 0; k = 0.9 + 0.2 * v; }
    else { t = 0; hl = sm(0.66, 0.84, v) * 0.4; }
    const o = (y * OW + x) * 4;
    if (spk && (Math.imul((x * st) ^ Math.imul(y * st, 668265263) ^ sk, 374761393) >>> 0) % 997 < 4 * st * st) hl = Math.max(hl, 0.75);   // 고운 반짝이
    for (let ch = 0; ch < 3; ch++) { const a = c1[ch] + (c2[ch] - c1[ch]) * t; D[o + ch] = clamp((a + (c3[ch] - a) * hl) * k, 0, 255); }
    D[o + 3] = 255;
  }
  sg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(SRC, 0, 0, w, h);
  const S = w / 512;
  // 손가락 구멍(로고 반대편 위쪽): 테두리에 옅은 빛
  for (const [u, v, sz] of [[0.22, 0.2, 1], [0.3, 0.2, 1], [0.26, 0.34, 1.25]]) {
    g.fillStyle = '#0c0812'; g.beginPath(); g.ellipse(u * w, v * h, 10 * sz * S, 8.5 * sz * S, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.2 * S; g.beginPath(); g.ellipse(u * w, v * h, 10.8 * sz * S, 9.2 * sz * S, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  }
  // 로고 자리(가운데 u 0.72) 밝기를 재서 글자색을 정해요: 밝으면 먹색 라인
  let ls = 0, ln = 0; for (let y = 104 / st; y < 152 / st; y += 2) for (let x = 330 / st; x < 410 / st; x += 2) { const o = (y * OW + x) * 4; ls += (0.2126 * D[o] + 0.7152 * D[o + 1] + 0.0722 * D[o + 2]) / 255; ln++; }
  ballLogo(g, w, h, B, id, T, ls / ln > 0.62, T === 'pearl' || T === 'hybrid');
}
/* 로고: 이름 마지막 단어를 크게, 앞 단어는 위에 작게, 아래 가는 줄 + PIN CRASH · 재질. 흰 테두리 글자(밝은 공은 먹색), 튀지 않게 옅은 그림자만 */
function ballLogo(g, w, h, B, id, T, light, busy) {
  const en = BALL_EN[id] || String(B.name || id).toUpperCase(), words = en.split(' '), big = words.length > 1 ? words.pop() : words[0], small = words.length && en !== big ? words.join(' ') : '';
  const font = BALL_FONT[T] || 'Russo One', cx = w * 0.72, cy = h * 0.5, maxW = w * 0.2;
  const ink = light ? 'rgba(27,16,38,.92)' : 'rgba(255,255,255,.95)', halo = light ? `rgba(255,255,255,${busy ? 0.5 : 0.35})` : `rgba(8,5,16,${busy ? 0.6 : 0.38})`;
  let fs = h * (T === 'urethane' || T === 'plastic' ? 0.135 : 0.105);
  g.save(); g.translate(cx, cy); if (T === 'pearl' || T === 'hybrid') g.transform(1, 0, -0.16, 1, 0, 0);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `${fs}px "${font}", "Arial Black", sans-serif`;
  const bw = g.measureText(big).width; if (bw > maxW) { fs *= maxW / bw; g.font = `${fs}px "${font}", "Arial Black", sans-serif`; }
  const W1 = Math.min(maxW, g.measureText(big).width), sf = Math.max(fs * 0.36, h * 0.022), y0 = small ? fs * 0.18 : 0;
  // 큰 글자: 그림자 테두리 → 흰 라인, 속은 아주 옅게
  g.strokeStyle = halo; g.lineWidth = fs * (busy ? 0.22 : 0.16); g.strokeText(big, 0, y0);
  g.fillStyle = light ? 'rgba(27,16,38,.12)' : 'rgba(255,255,255,.14)'; g.fillText(big, 0, y0);
  g.strokeStyle = ink; g.lineWidth = Math.max(1.4, fs * 0.055); g.strokeText(big, 0, y0);
  const line = (y, x0, x1) => { g.strokeStyle = halo; g.lineWidth = fs * 0.09; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.strokeStyle = ink; g.lineWidth = Math.max(1, fs * 0.035); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); };
  const tiny = (txt, y, size, sp) => { g.font = `${size}px "Bebas Neue", "Arial Narrow", sans-serif`; if ('letterSpacing' in g) g.letterSpacing = `${sp}px`; g.lineWidth = size * 0.22; g.strokeStyle = halo; g.strokeText(txt, 0, y); g.fillStyle = ink; g.fillText(txt, 0, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; };
  if (small) tiny(small, y0 - fs * 0.78, sf * 1.15, sf * 0.22);
  if (T === 'urethane') { const pw = W1 / 2 + fs * 0.35, ph = fs * 0.7; g.strokeStyle = halo; g.lineWidth = fs * 0.09; g.strokeRect(-pw, y0 - ph, pw * 2, ph * 2); g.strokeStyle = ink; g.lineWidth = Math.max(1, fs * 0.035); g.strokeRect(-pw, y0 - ph, pw * 2, ph * 2); }
  else if (T === 'hybrid') { g.strokeStyle = ink; g.lineWidth = Math.max(1, fs * 0.04); g.beginPath(); g.ellipse(0, y0 + fs * 0.05, W1 * 0.62, fs * 0.78, 0, Math.PI * 0.08, Math.PI * 0.92); g.stroke(); }
  else line(y0 + fs * 0.62, -W1 / 2, W1 / 2);
  if (T === 'pearl') { g.fillStyle = ink; const sx = W1 / 2 + fs * 0.12, sy = y0 - fs * 0.5, r = fs * 0.16; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; g.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } g.fill(); }
  tiny(`PIN CRASH · ${BALL_TYPE_EN[T] || ''}`, y0 + fs * (T === 'urethane' ? 1.08 : 0.98), sf * 0.85, sf * 0.3);
  g.restore();
}
/* 글꼴이 늦게 오면 이미 만든 공 무늬를 다시 그리고 썸네일은 새로 찍어요 */
if (document.fonts && document.fonts.load) Promise.all(['Russo One', 'Racing Sans One', 'Audiowide', 'Bebas Neue'].map(f => document.fonts.load(`40px "${f}"`).catch(() => null))).then(() => {
  try {
    for (const id in BALL_TEX) { const t = BALL_TEX[id], c = t.image; ballArt(c.getContext('2d'), c.width, c.height, id); t.needsUpdate = true; }
    for (const k in BALL_IMG) delete BALL_IMG[k];
  } catch (e) { console.warn('ball font redraw', e); }
});
/* 상점·선택 화면용 공 그림: 게임과 같은 3D 재질, 로고가 정면에 오게(무늬의 u 0.72 → 카메라 쪽). 무늬는 썸네일용으로 따로 만들고 바로 버려요(메모리) */
const BALL_IMG = {};
let portrait = null;
function ballImg(id) {
  if (BALL_IMG[id]) return BALL_IMG[id];
  if (!renderer || !BALLS[id]) return '';
  try {
    const S = 192;
    if (!portrait) {
      const sc = new THREE.Scene();
      sc.add(new THREE.HemisphereLight(0xfff2e4, 0x2a1a30, 1.2));
      const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(-2.5, 3, 4); sc.add(dl);
      const rl = new THREE.DirectionalLight(0x9fd8ff, 0.9); rl.position.set(3, -1, -2); sc.add(rl);
      const mat = BMAT();
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 44), mat);
      addOutline(m, makeOutline(0.045));
      // 구 무늬 u의 방향 = (-cos 2πu, 0, sin 2πu) → y축으로 π/2 - 2π·0.72 돌리면 로고 한가운데가 정확히 카메라(+z)를 봐요(기울이면 로고가 한쪽으로 쏠림)
      m.rotation.set(0, Math.PI / 2 - 0.72 * Math.PI * 2, 0); sc.add(m);
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0, 0, 4.4); cam.lookAt(0, 0, 0);
      const rt = new THREE.WebGLRenderTarget(S, S, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
      portrait = { sc, m, mat, cam, rt, buf: new Uint8Array(S * S * 4), c: document.createElement('canvas') };
      portrait.c.width = portrait.c.height = S;
    }
    const P = portrait, own = BALL_TEX[id], tex = own || canvasTex(512, 256, (g, w, h) => ballArt(g, w, h, id));
    P.sc.environment = (typeof scene !== 'undefined' && scene && scene.environment) || null;
    P.mat.map = tex; P.mat.needsUpdate = true; setGloss(P.mat, id);
    const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
    renderer.setRenderTarget(P.rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(P.sc, P.cam);
    renderer.readRenderTargetPixels(P.rt, 0, 0, S, S, P.buf);
    renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA);
    if (!own) { P.mat.map = null; tex.dispose(); }
    const g = P.c.getContext('2d'), img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) img.data.set(P.buf.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
    g.clearRect(0, 0, S, S); g.putImageData(img, 0, 0);
    return (BALL_IMG[id] = P.c.toDataURL('image/png'));
  } catch (e) { return ''; }
}
