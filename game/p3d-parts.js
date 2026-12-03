/* ===== 3D 「선수」 꾸미기 부품 (11-27 대표님 「전부 3D로 — 2D 머리 얹기는 3D가 아니다」 → 「A 진행」: 코드로 만드는 3D 부품) =====
   머리(얼굴)·헤어·모자·헤어밴드·안경을 three.js 도형으로 만들어요. p3d-stick.js 가 Head 뼈에 붙여요.
   좌표: 머리 가운데 = 원점, 머리 반지름 = 1, y = 위, z = 얼굴 앞, x = y × z (앞에서 볼 때 오른쪽)
   a = 앞(0)에서 오른쪽(+)으로 도는 각, t = 꼭대기(0)에서 내려오는 각 (π/2 = 눈 높이 둘레)
   새 헤어·모자 넣기: 아래 HAIR·HAT 표에 함수 하나 (cap·curtain·tail·ball 도우미로 조합) */
export function mkParts(THREE, MAT) {
  const PI = Math.PI, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dir = (t, a, r = 1) => new THREE.Vector3(Math.sin(t) * Math.sin(a) * r, Math.cos(t) * r, Math.sin(t) * Math.cos(a) * r);
  // 앞·옆·뒤 가장자리 극각을 이어 주는 선 (f = 앞, s = 옆, b = 뒤)
  const line = (f, s, b, p = 1.4) => a => { const c = Math.cos(a); return c > 0 ? s + (f - s) * Math.pow(c, p) : s + (b - s) * Math.pow(-c, p); };
  const zig = (n, h, w = .35) => a => { const c = Math.cos(a); if (c < w) return 0; const u = (a * n / PI) % 1; return h * (1 - Math.abs((u < 0 ? u + 1 : u) * 2 - 1)) * sm(w, w + .25, c); };
  // 둥근 껍데기: 꼭대기(t0)에서 가장자리(t1)까지, 반지름 R(a, t)
  function cap(t1, R, t0 = null, nA = 72, nT = 22) {
    const pos = [], idx = [], uv = [];
    for (let i = 0; i <= nA; i++) { const a = -PI + i / nA * 2 * PI, e = t1(a), s = t0 ? t0(a) : 0;
      for (let j = 0; j <= nT; j++) { const t = s + (e - s) * j / nT; pos.push(...dir(t, a, R(a, t)).toArray()); uv.push(i / nA, t / PI); } }
    for (let i = 0; i < nA; i++) for (let j = 0; j < nT; j++) { const p = i * (nT + 1) + j, q = p + nT + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // 늘어지는 머리: 각 a0~a1 둘레를 y0 에서 y1 까지 곧게 내려와요 (반지름 R, 아래로 갈수록 k 만큼 벌어짐)
  function curtain(a0, a1, y0, y1, R, k = 0, nA = 40, nY = 10, cut = null, rid = 0) {
    const pos = [], idx = [], uv = [];
    for (let i = 0; i <= nA; i++) { const a = a0 + (a1 - a0) * i / nA, yb = cut ? y1 + cut(a) : y1;
      for (let j = 0; j <= nY; j++) { const u = j / nY, y = y0 + (yb - y0) * u, r = R + k * u + rid * Math.pow(Math.abs(Math.sin(a * 9)), .6) * (.4 + u); pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push((a + PI) / (2 * PI), .5 + u * .5); } }
    for (let i = 0; i < nA; i++) for (let j = 0; j < nY; j++) { const p = i * (nY + 1) + j, q = p + nY + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // 끝이 가늘어지는 다발 (포니테일·양갈래·땋은 머리)
  function tail(pts, r0, r1, seg = 24) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(cv, seg, 1, 12, false), P = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) { const u = i / seg, r = r0 + (r1 - r0) * Math.pow(u, .8); cv.getPointAt(u, c);
      for (let j = 0; j <= 12; j++) { const k = i * 13 + j; v.fromBufferAttribute(P, k).sub(c).multiplyScalar(r).add(c); P.setXYZ(k, v.x, v.y, v.z); } }
    g.computeVertexNormals(); return g;
  }
  const ball = (r, w = 20) => new THREE.SphereGeometry(r, w, Math.round(w * .7));
  const cone = (r, h) => new THREE.ConeGeometry(r, h, 14);
  // 챙: 각 a0~a1, 모자 가장자리(t, 반지름 R)에서 바깥으로 w(a) 만큼, 아래로 d(a) 만큼
  function brim(a0, a1, t, R, w, d, nA = 48) {
    const pos = [], idx = [];
    for (let i = 0; i <= nA; i++) { const a = a0 + (a1 - a0) * i / nA, p = dir(t(a), a, R), o = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), q = p.clone().addScaledVector(o, w(a)); q.y -= d(a); pos.push(...p.toArray(), ...q.toArray()); }
    for (let i = 0; i < nA; i++) { const p = i * 2; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // 고리(밴드·모자 띠): 머리를 t(a) 높이에서 반지름 R 로 두르는 굵기 th 의 띠
  const ring = (t, R, th) => cap(a => t(a) + th, () => R, a => t(a) - th, 72, 3);
  const M = (g, col, o) => { const m = new THREE.Mesh(g, MAT(col, o)); m.frustumCulled = false; return m; };
  const at = (m, p, s) => { m.position.copy(p); if (s) m.scale.set(...s); return m; };
  const dk = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

  // ---- 헤어 (색 c, 모자 쓰면 lim 으로 반지름 줄여 모자 속에) ----
  // 11-27 ~ 11-29: 결 텍스처 껍데기 → 헤어 카드(알파 가닥) → 불투명 판 · 11-30 대표님 「머리카락 하나씩 그리지 말고 카툰 머리처럼(굵은 뾰족 덩어리)」:
  //   판(카드) 수십 장 → 속이 찬 굵은 뾰족 덩어리(lockG) 몇 개 · 모양별 배치(cards·hang·다발·뭉치 공)는 그대로 두고 덩어리로 바꿔 끼워요
  //   재질(INKSH): 빛 반대쪽을 따뜻한 그늘 한 단으로 끊어요(2단 명암) · 먹선(HULL): 덩어리를 법선 쪽으로 조금 부풀린 먹색 뒷면 → 덩어리마다 윤곽선 (머리 한 벌에 한 번 더 그려요)
  const INKSH = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
    outgoingLight *= dot(normalize(normal), directionalLights[0].direction) < .3 ? vec3(.66, .55, .52) : vec3(1.);
    #endif
  #include <opaque_fragment>`); };
  const CM = (g, c) => { const m = M(g, c); m.material.onBeforeCompile = INKSH; m.material.customProgramCacheKey = () => 'hairInk'; return m; };
  const HULL = (g, th = .04) => { const m = new THREE.MeshBasicMaterial({ color: 0x1c1418, side: THREE.BackSide }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * ' + th.toFixed(3) + ';'); };
    m.customProgramCacheKey = () => 'hairHull' + th; const h = new THREE.Mesh(g, m); h.frustumCulled = false; return h; };
  const CMH = (g, c) => { const k = new THREE.Group(), m = CM(g, c); k.add(m, HULL(g)); return k; };   // 덩어리 + 먹선
  const HD = (g, c) => CM(g, dk(c, .72));   // 안쪽 껍데기·심 (그늘 색)
  // 뾰족 덩어리: 곡선 pts(뿌리 → 끝)를 따라 단면(가운데 두툼한 렌즈 · nf 바깥 쪽이 볼록)을 쓸어요 · 폭 w0(반폭) · 두께 t0 · 끝은 한 점
  //   폭은 뿌리에서 조금 부풀었다 끝으로 좁아져요(tp 클수록 빨리) · nf 없으면 첫 마디 방향을 그대로 따라가요(다발·스파이크) · 단면 6점 × 마디 seg 라 가벼워요
  const _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0);
  function lockG(pts, w0, t0, nf = RAD, seg = 7, tp = .9) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p))), K = 6, pos = [], idx = [], N = new THREE.Vector3(), B = new THREE.Vector3();
    for (let j = 0; j < seg; j++) { const v = j / seg, p = cv.getPointAt(v), T = cv.getTangentAt(v);
      if (nf) N.copy(nf(p, v)); else if (!j) N.crossVectors(T, Math.abs(T.y) < .9 ? _Y : _X);
      N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.crossVectors(T, Math.abs(T.y) < .9 ? _Y : _X); N.normalize(); B.crossVectors(T, N);
      const w = w0 * Math.pow(1 - v, tp) * (1 + .35 * Math.sin(PI * Math.min(1, v * 1.6))), th = t0 * Math.pow(1 - v, .5);
      for (let k = 0; k < K; k++) { const f = k / K * 2 * PI, s = Math.sin(f); pos.push(...p.clone().addScaledVector(B, Math.cos(f) * w).addScaledVector(N, s * th * (s < 0 ? .45 : 1)).toArray()); } }
    pos.push(...cv.getPointAt(1).toArray()); const tip = seg * K;
    for (let j = 0; j < seg; j++) for (let k = 0; k < K; k++) { const a = j * K + k, b = j * K + (k + 1) % K; if (j < seg - 1) idx.push(a, a + K, b, b, a + K, b + K); else idx.push(a, tip, b); }
    for (let k = 1; k < K - 1; k++) idx.push(0, k, k + 1);   // 뿌리 마개
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  function mergeG(gs) { const ks = Object.keys(gs[0].attributes), A = {}, idx = []; let o = 0; for (const k of ks) A[k] = [];
    for (const g of gs) { for (const k of ks) A[k].push(...g.attributes[k].array); for (const k of g.index.array) idx.push(k + o); o += g.attributes.position.count; g.dispose(); }
    const g = new THREE.BufferGeometry(); for (const k of ks) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], gs[0].attributes[k].itemSize)); g.setIndex(idx); return g; }
  const RAD = p => p.clone().normalize();
  const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  // 머리 면 덩어리: 시작 방향 S → 끝 방향 E (단위 벡터, 머리 면을 따라 큰 원으로) · 반폭 hw · 반지름 R + 끝 들림 lift·v² + 가운데 부풂 bump·sin(πv) · 모자 쓰면 L 안으로
  const arcG = (S, E, hw, R, L, lift = .05, bump = 0, th = .15) => { const ang = S.angleTo(E), ax = new THREE.Vector3().crossVectors(S, E).normalize(), q = new THREE.Quaternion(), pts = [];
    for (let i = 0; i <= 5; i++) { const v = i / 5; pts.push(S.clone().applyQuaternion(q.setFromAxisAngle(ax, ang * v)).multiplyScalar(Math.min(L - .004 - th, R + lift * v * v + bump * Math.sin(PI * v)))); }
    return lockG(pts, hw * .6, th); };
  // 머리 덮는 카드 세 겹: 가장자리 선 t1(a) 보다 ext 만큼 더 내려와요 · 가마 C(정수리 조금 뒤)에서 뻗어 나와요 · mess = 헝클어짐(끝 들림·방향 흔들림)
  //   from(a) 를 주면 시작점을 그 함수로 (가르마 등)
  const CROWN = () => dir(.38, PI);
  const cards = (c, L, t1, R = 1.075, o = {}) => { const ext = o.ext ?? .2, n = Math.max(6, Math.round((o.n ?? 20) * .5)), a0 = o.a0 ?? -PI, a1 = o.a1 ?? PI, mess = o.mess || 0, geos = [], sl = (a1 - a0) / n, C = o.C || CROWN();
    for (let i = 0; i < n; i++) { const h = hash(i + 50), a = a0 + (i + .87) * sl + (h - .5) * sl * .3, e = t1(a) + ext * (.75 + .45 * hash(i * 3 + 1));
      const E = dir(e, a + (hash(i * 5 + 1) - .5) * mess * .6), S = o.from ? o.from(a, 1) : C.clone().lerp(E, .2).normalize();   // 뿌리를 가마에서 조금 떼어 정수리에 선이 엉키지 않게
      geos.push(arcG(S, E, sl * 1.45, R + .02 + (i % 3) * .022, L, .06 + mess * .25 * hash(i * 9 + 1), o.bump ? o.bump(a) : 0)); }
    return CMH(mergeG(geos), c); };
  // 늘어지는 덩어리(장발): a0~a1 둘레를 y0 에서 y1 까지 · 머리 곡면을 따라 내려오다 곧게 · k 퍼짐 · wv 물결 · fl 끝 뻗침(울프)
  const hang = (c, a0, a1, y0, y1, R, k, n = 14, wv = 0, fl = 0) => { const geos = [], m = Math.max(3, Math.round(n * .65)), sl = (a1 - a0) / m;
    for (let i = 0; i < m; i++) { const a = a0 + (i + .5) * sl, yb = y1 - .22 * hash(i * 7 + 1), r0 = R + .04 + (i % 2) * .03, ph = hash(i * 13 + 1) * 2, pts = [];
      for (let s = 0; s <= 6; s++) { const v = s / 6, b = a + wv * .25 * Math.sin(v * 9 + ph) * v, y = y0 + (yb - y0) * v, r = r0 * (y > 0 ? Math.sqrt(Math.max(0, 1 - y * y * .8)) : 1) + k * v + wv * .06 * Math.sin(v * 9 + ph) + fl * Math.pow(v, 4); pts.push(new THREE.Vector3(Math.sin(b) * r, y, Math.cos(b) * r)); }
      geos.push(lockG(pts, sl * r0 * .85, .14, p => new THREE.Vector3(p.x, 0, p.z).normalize(), 9, .55)); }
    return CMH(mergeG(geos), c); };
  // 다발: 곡선을 따라 굵은 뾰족 덩어리 하나 · 포니테일·양갈래·스파이크·뭉치
  const tailC = (c, pts, r0, r1, seg = 16) => CMH(tailG(pts, r0, r1, seg), c);
  function tailG(pts, r0, r1, seg = 16) { return lockG(pts, r0 * 1.5, r0 * 1.1, null, Math.max(4, Math.min(10, Math.round(seg * .6))), .7); }
  // 뾰족한 뭉치(스파이크·모히칸·천둥 날개): 머리 면 p 에서 바깥 방향으로 길이 len, 끝을 조금 휘게(bend)
  const spikeP = (p, len, bend) => { const n = p.clone().normalize(), b = bend || new THREE.Vector3(); return [n.clone().multiplyScalar(.98), n.clone().multiplyScalar(1 + len * .45).addScaledVector(b, .3 * len), n.clone().multiplyScalar(1 + len).addScaledVector(b, len)].map(v => v.toArray()); };
  // 머리 뭉치 공(번·경단·상투·땋은 머리 마디): 어두운 공 + 아래에서 위로 소용돌이치며 감싸는 카드 (sw = 꼬임 방향)
  const hairBall = (c, ctr, rad, scl = [1, 1, 1], sw = 1, n = 12) => { const g = new THREE.Group(), geos = [], m = Math.max(4, Math.round(n * .45)), V = (th, ph) => new THREE.Vector3(Math.sin(th) * Math.sin(ph) * scl[0], Math.cos(th) * scl[1], Math.sin(th) * Math.cos(ph) * scl[2]).multiplyScalar(rad).add(ctr);
    for (let i = 0; i < m; i++) { const p0 = i / m * 2 * PI, pts = []; for (let s = 0; s <= 4; s++) { const v = s / 4; pts.push(V(PI * (.9 - .8 * v), p0 + sw * 1.4 * v)); } geos.push(lockG(pts, rad * 2 * PI / m * .45, rad * .14, p => p.clone().sub(ctr).normalize(), 6, .8)); }
    g.add(CMH(mergeG(geos), c)); g.add(at(CM(ball(rad * .98), c), ctr, scl)); return g; };
  // 흔들림 묶음: pv(붙은 곳)를 축으로, tip(붙은 곳에서 끝까지) 쪽이 머리 움직임에 늦게 따라와요 · max = 최대 기울기(라디안) · k 탄성 · d 감쇠
  const pk = (g, c, gs) => { if (gs.length) g.add(CMH(mergeG(gs), c)); return g; };   // 11-28 대표님 「머리 때문에 느려짐」: 뾰족한 뭉치·곱슬 뭉치를 하나로 합쳐 한 번에 그려요 (아프로 140번 → 1번)
  const sway = (pv, tip, kids, max = .6, k = 55, d = 7) => { const g = new THREE.Group(), n = new THREE.Group(); g.position.copy(pv); n.position.copy(pv).negate(); for (const m of kids) n.add(m); g.add(n); g.userData.sw = { tip: new THREE.Vector3(...tip).sub(pv), max, k, d }; return g; };
  const SHORT = line(1.0, 1.72, 2.08);
  const shell = (c, L, t1, R) => CM(cap(a => t1(a) - .05, (a, t) => Math.min(L - .012, R + .02 * Math.sin(t * 2))), dk(c, .86));
  const base = (c, L, t1 = SHORT, R = 1.075, o) => { const g = new THREE.Group(); g.add(shell(c, L, t1, R)); g.add(cards(c, L, t1, R, o)); return g; };
  const LONG = (c, L, y1, k = .08, a = 1.05, wv = 0, fl = 0) => { const g = new THREE.Group(); g.add(base(c, L, line(1.0, 1.55, 1.75)));
    g.add(sway(new THREE.Vector3(0, .1, -.2), [0, y1, -1.1], [...(wv ? [] : [HD(curtain(a + .15, 2 * PI - a - .15, .08, Math.min(-.2, y1 + .45), 1.0, k * .35, 40, 10), c)]), hang(c, a - .12, 2 * PI - a + .12, .62, y1, 1.07, k, 14, wv, fl)], .28, 80, 10)); return g; };
  // 가르마: 오른쪽 위 가르마 선에서 양옆으로 갈라져 내려와요 (앞머리는 왼쪽으로 쓸림)
  const PART = .5, partFrom = (a, ly) => { const s = Math.sin(a - PART) >= 0 ? 1 : -1, tp = .25 + .55 * Math.max(0, Math.cos(a)); return dir(ly === 0 ? tp + .15 : tp, PART + s * .07); };
  // 넘긴 머리(리젠트·폼파두르): 앞 이마선에서 위로 솟았다 뒤로 넘어가요 · up = 앞쪽 솟음
  const BACKSWEEP = (c, L, up, R = 1.075) => { const g = new THREE.Group(), T = line(1.05, 1.65, 2.0); g.add(shell(c, L, T, R)); const geos = [];
    for (let ly = 0; ly < 1; ly++) for (let i = 0; i < 9; i++) { const a = (i + .5 + ly * .5) / 9 * 2.4 - 1.2, f = Math.cos(a);
      geos.push(arcG(dir(.95 + .1 * (1 - f), a), dir(1.0 + .25 * hash(i + ly), PI - a * .5), .42, R + .015 + ly * .02, L, 0, up * f * (1 - ly * .25))); }
    g.add(CMH(mergeG(geos), c)); g.add(cards(c, L, T, R, { a0: 1.15, a1: 2 * PI - 1.15, n: 14, ext: .12 })); return g; };
  const HAIR = {
    'hair:std': (c, L) => base(c, L),
    'hair:gaon': (c, L) => base(c, L, line(.95, 1.7, 2.05), 1.075, { mess: 1, n: 22 }),   // 헝클어진 짧은 머리
    'hair:part': (c, L) => base(c, L, line(1.0, 1.7, 2.05), 1.075, { from: partFrom }),
    'hair:regent': (c, L) => { const g = BACKSWEEP(c, L, .22); if (L > 1.2) g.add(tailC(c, [[.25, .62, .86], [.32, .45, 1.02], [.22, .2, 1.07], [.3, .02, 1.02]], .1, .02, 10, false, 2)); return g; },   // 이마로 내려온 한 가닥
    'hair:pompadour': (c, L) => BACKSWEEP(c, L, L > 1.2 ? .48 : 0),
    'hair:thunder': (c, L) => { const g = new THREE.Group(), gs = [], T = line(1.45, 1.75, 2.05); g.add(HD(cap(a => T(a) - .05, () => Math.min(L - .012, 1.06), a => Math.cos(a) > .5 ? T(a) - .05 : 1.08), c)); g.add(cards(c, L, T, 1.07, { a0: .95, a1: 2 * PI - .95, n: 16, from: (a, ly) => dir(1.05 + ly * .05, a), ext: .14 }));
      if (L > 1.2) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) gs.push(tailG(spikeP(dir(1.2 + k * .14, s * (1.45 + k * .12)), 1.0 - k * .2, new THREE.Vector3(s * .2, .45, -.1 * k)), .3 - k * .04, .015, 10)); return pk(g, c, gs); },
    'hair:twoblock': (c, L) => { const g = new THREE.Group(), T = a => line(1.0, 1.18, 1.28)(a); g.add(shell(c, L, T, 1.12)); g.add(cards(c, L, T, 1.12, { ext: .16 })); g.add(HD(cap(line(1.05, 1.7, 2.0), () => Math.min(L, 1.035), line(.9, 1.0, 1.1)), c)); return g; },
    'hair:pony': (c, L) => { const g = new THREE.Group(), p = dir(.95, PI, 1.06), P = [[p.x, p.y, p.z], [0, p.y + .12, p.z - .38], [0, p.y - .25, p.z - .72], [0, -.5, -1.5], [0, -1.05, -1.32]]; g.add(base(c, L, line(.85, 1.55, 1.85), 1.065, { C: p.clone().normalize() }));
      g.add(sway(p, P[4], [hairBall(c, p, .15), tailC(c, P, .2, .05, 16, true, 4)])); return g; },
    'hair:lowpony': (c, L) => { const g = new THREE.Group(), p = dir(1.95, PI, 1.04), P = [[p.x, p.y, p.z], [0, p.y - .3, p.z - .22], [0, -1.05, -1.2], [0, -1.6, -1.1]]; g.add(base(c, L, line(.95, 1.6, 2.05), 1.07));
      g.add(sway(p, P[3], [hairBall(c, p, .13), tailC(c, P, .17, .05, 16, true, 4)], .5)); return g; },
    'hair:twin': (c, L) => { const g = new THREE.Group(); g.add(base(c, L, line(.95, 1.55, 1.9), 1.07));
      for (const s of [-1, 1]) { const p = dir(1.35, s * 1.85, 1.05), P = [[p.x, p.y, p.z], [p.x + s * .3, p.y - .2, p.z - .1], [p.x + s * .4, -.8, p.z - .15], [p.x + s * .3, -1.45, p.z - .1]]; g.add(sway(p, P[3], [hairBall(c, p, .13), tailC(c, P, .18, .05, 16, true, 4)])); } return g; },
    'hair:bun': (c, L) => { const g = new THREE.Group(), p = dir(.55, PI, 1.18); g.add(base(c, L, line(.9, 1.55, 1.9), 1.065, { C: p.clone().normalize() })); g.add(hairBall(c, p, .36)); return g; },
    'hair:topknot': (c, L) => { const g = new THREE.Group(), p = dir(.12, PI, 1.22); g.add(base(c, L, line(.85, 1.5, 1.85), 1.065, { C: dir(.1, PI) })); g.add(hairBall(c, p, .26, [1, 1.15, 1])); g.add(at(M(new THREE.CylinderGeometry(.13, .13, .12, 14), '#c23b3b'), dir(.1, PI, 1.06))); return g; },
    'hair:dumpling': (c, L) => { const g = new THREE.Group(); g.add(base(c, L, line(.95, 1.55, 1.9), 1.07)); for (const s of [-1, 1]) g.add(hairBall(c, dir(.62, s * 1.75, 1.12), .3, [1, 1, 1], s)); return g; },
    'hair:spike': (c, L) => { const g = new THREE.Group(), gs = []; g.add(base(c, L, SHORT, 1.075, { ext: .14 })); if (L > 1.2) for (let i = 0; i < 13; i++) { const t = .2 + (i % 3) * .32, a = PI * (i / 13 * 2 - 1) * .95, p = dir(t, a), b = dir(t + .5, a).sub(p).multiplyScalar(.35); gs.push(tailG(spikeP(p, .55 + .15 * hash(i), b), .2, .015, 10)); } return pk(g, c, gs); },
    'hair:mohawk': (c, L) => { const g = new THREE.Group(), gs = []; g.add(HD(cap(line(.95, 1.7, 2.05), () => 1.02), c)); g.add(cards(c, L, line(.95, 1.7, 2.05), 1.03, { ext: .06, n: 26 }));
      if (L > 1.2) for (let i = 0; i < 9; i++) { const t = -.95 + i * .29, p = dir(Math.abs(t), t < 0 ? 0 : PI); gs.push(tailG(spikeP(p, .6 - Math.abs(t) * .12, new THREE.Vector3(0, 0, -.25)), .17, .015, 10)); } return pk(g, c, gs); },
    'hair:afro': (c, L) => { const g = new THREE.Group(), gs = []; g.add(base(c, L, line(1.0, 1.6, 1.95))); if (L > 1.2) { const C0 = new THREE.Vector3(0, .45, -.32), S = [1.4, 1.25, 1.22];   /* 얼굴은 비우고 머리 위·뒤로 (11-27 검사: 예전 자리는 얼굴을 덮음) */ g.add(at(CM(ball(1, 28), c), C0, S.map(v => v * .97)));
      for (let i = 0; i < 60; i++) { const y = 1 - 2 * (i + .5) / 60, r = Math.sqrt(1 - y * y), ph = i * 2.39996, n = new THREE.Vector3(r * Math.sin(ph), y, r * Math.cos(ph)); if (n.z > .4 && n.y < .15) continue; const p = n.clone().multiply(new THREE.Vector3(...S)).add(C0), b = new THREE.Vector3(hash(i) - .5, hash(i + 9) - .5, hash(i + 17) - .5).multiplyScalar(.3);
        gs.push(lockG([p.clone().addScaledVector(n, -.15), p.clone().addScaledVector(n, .08).addScaledVector(b, .3), p.clone().addScaledVector(n, .2).addScaledVector(b, .5)], .32, .14, () => n, 4)); } } return pk(g, c, gs); },
    'hair:bowl': (c, L) => { const g = new THREE.Group(), T = line(1.12, 1.6, 1.85, 3); g.add(shell(c, L, T, 1.09)); g.add(cards(c, L, T, 1.09, { ext: .12, n: 26, C: dir(.05, 0) })); return g; },
    'hair:bob': (c, L) => LONG(c, L, -.75, .1, .95),
    'hair:long': (c, L) => LONG(c, L, -1.9, .1),
    'hair:straight': (c, L) => LONG(c, L, -2.0, .04),
    'hair:hime': (c, L) => { const g = LONG(c, L, -2.0, .04); g.add(hang(c, .62, 1.05, .5, -.75, 1.07, 0, 3)); g.add(hang(c, -1.05, -.62, .5, -.75, 1.07, 0, 3)); return g; },
    'hair:wave': (c, L) => LONG(c, L, -1.8, .14, 1.05, 1),
    'hair:wolf': (c, L) => LONG(c, L, -1.1, .12, 1.05, 0, .3),
    'hair:alch': (c, L) => LONG(c, L, -1.8, .14, 1.05, .7),
    'hair:braid': (c, L) => { const g = new THREE.Group(); g.add(base(c, L, line(.9, 1.55, 1.9), 1.065)); const p = dir(1.9, PI, 1.03), bs = []; for (let i = 0; i < 6; i++) bs.push(hairBall(c, new THREE.Vector3(0, p.y - .05 - i * .27, p.z - .15 - i * .05), .17 - i * .015, [1, 1.25, 1], i % 2 ? 1 : -1, 8)); g.add(sway(p, [0, p.y - 1.4, p.z - .4], bs, .5)); return g; },
    'hair:drill': (c, L) => { const g = LONG(c, L, -.6, .05); for (const s of [-1, 1]) { const P = []; for (let k = 0; k <= 14; k++) { const u = k / 14, an = u * 5 * PI * s, rr = .17 - .07 * u; P.push([s * 1.0 + Math.sin(an) * rr, -.2 - 1.2 * u, -.1 + Math.cos(an) * rr]); }   // 세로 롤: 나선을 따라 감긴 다발
      g.add(sway(new THREE.Vector3(...P[0]), P[14], [tailC(c, P, .13, .07, 40, true, 3)], .45)); } return g; },
    'hair:bald': () => null,
  };

  // ---- 모자 (lim = 그 아래 머리 반지름 한계) ----
  const HAT = {
    'hat:cap': { lim: 1.08, f: () => { const g = new THREE.Group(), c = '#e3251f', T = line(1.28, 1.36, 1.5);
      g.add(M(cap(T, (a, t) => 1.12 + .04 * Math.cos(t)), c)); g.add(M(brim(-1.15, 1.15, T, 1.12, a => .75 * Math.pow(Math.cos(a), 1.6), a => .16 * Math.pow(Math.cos(a), 1.6)), dk(c, .85), { side: 2 }));
      g.add(at(M(ball(.09), c), new THREE.Vector3(0, 1.16, 0))); return g; } },
    'hat:beanie': { lim: 1.09, f: () => { const g = new THREE.Group(), c = '#26315f';
      g.add(M(cap(line(1.25, 1.35, 1.5), (a, t) => 1.13 + .07 * Math.cos(t)), c)); g.add(M(cap(line(1.4, 1.5, 1.65), () => 1.2, line(1.03, 1.12, 1.27)), dk(c, .85))); return g; } },
    'hat:bucket': { lim: 1.08, f: () => { const g = new THREE.Group(), c = '#e3d2a8', T = () => 1.3;
      g.add(M(cap(T, (a, t) => 1.13 + .02 * Math.cos(t)), c)); g.add(M(brim(-PI, PI, T, 1.13, () => .45, () => .35, 72), dk(c, .92), { side: 2 })); return g; } },
    'hat:beret': { lim: 1.07, f: () => { const g = new THREE.Group(), c = '#a31a45', m = M(ball(1, 28), c);
      m.position.set(.12, .55, -.05); m.scale.set(1.25, .5, 1.2); m.rotation.z = -.22; g.add(m); g.add(at(M(new THREE.CylinderGeometry(.04, .05, .18, 8), c), new THREE.Vector3(.02, 1.12, 0))); return g; } },
    'hat:fedora': { lim: 1.08, f: () => { const g = new THREE.Group(), c = '#6b6b6e', T = () => 1.3;
      g.add(M(cap(T, (a, t) => 1.14 + .12 * Math.cos(t) - .1 * Math.exp(-((a % (2 * PI)) ** 2) * 2) * Math.cos(t) ** 4), c)); g.add(M(ring(() => 1.22, 1.16, .1), '#232326'));
      g.add(M(brim(-PI, PI, T, 1.14, a => .42 + .1 * Math.cos(a), a => -.08 + .14 * Math.pow(Math.abs(Math.cos(a)), 3)), dk(c, .9), { side: 2 })); return g; } },
    'hat:straw': { lim: 1.08, f: () => { const g = new THREE.Group(), c = '#e9cf86', T = () => 1.25;
      g.add(M(cap(T, () => 1.14), c)); g.add(M(ring(() => 1.12, 1.16, .1), '#d8282c')); g.add(M(brim(-PI, PI, T, 1.14, () => .8, () => .2, 72), dk(c, .95), { side: 2 })); return g; } },
    'hat:hunting': { lim: 1.07, f: () => { const g = new THREE.Group(), c = '#8a6a4a', m = M(ball(1, 28), c);
      m.position.set(0, .42, -.06); m.scale.set(1.2, .68, 1.24); g.add(m); g.add(M(brim(-.9, .9, () => 1.3, 1.12, a => .38 * Math.cos(a), a => .12 * Math.cos(a)), dk(c, .85), { side: 2 })); return g; } },
    'hat:santa': { lim: 1.08, f: () => { const g = new THREE.Group(), T = line(1.15, 1.25, 1.35);
      g.add(M(tail([[0, .55, 0], [0, 1.25, -.2], [.2, 1.55, -.7], [.55, 1.05, -1.25]], .95, .08), '#e0262b')); g.add(M(ring(T, 1.22, .17), '#ffffff')); g.add(at(M(ball(.22), '#ffffff'), new THREE.Vector3(.6, .98, -1.32))); return g; } },
    'hat:crown': { lim: 9, f: () => { const g = new THREE.Group(), c = '#f2c230'; g.add(M(curtain(-PI, PI, .62, .2, .82, .12, 48, 2), c, { side: 2 }));
      for (let i = 0; i < 5; i++) { const a = -PI * .8 + i * PI * .4, p = new THREE.Vector3(Math.sin(a) * .78, .9, Math.cos(a) * .78); g.add(at(M(cone(.14, .4), c), p)); g.add(at(M(ball(.08), c), p.clone().setY(1.14))); }
      g.add(at(M(ball(.09), '#d62a3a'), new THREE.Vector3(0, .42, .97))); return g; } },
    // 11-29 대표님 「로봇 모델링 — 지금은 그냥 사람 같음」: 연습 봇 헬멧(2D drawPbotHat 과 같은 구성) — 머리 위를 넘는 흰 머리띠 · 양옆 귀 장치(흰 원통 + 색 원판) · 회색 안테나 + 색 공 (색 = 난이도 색 st.rc)
    'hat:pbot': { lim: 9, f: st => { const g = new THREE.Group(), c = st && st.rc || '#ff5c8a', w = '#f6f1f4';
      g.add(M(new THREE.TorusGeometry(1.1, .1, 10, 40, PI), w));
      for (const s of [-1, 1]) { const e = M(new THREE.CylinderGeometry(.34, .34, .2, 28), w); e.rotation.z = PI / 2; e.position.set(s * 1.06, 0, 0); g.add(e);
        const d = M(new THREE.CylinderGeometry(.2, .2, .06, 24), c); d.rotation.z = PI / 2; d.position.set(s * 1.18, 0, 0); g.add(d); }
      g.add(at(M(new THREE.CylinderGeometry(.06, .07, .5, 10), '#8a8aa0'), new THREE.Vector3(0, 1.38, 0))); g.add(at(M(ball(.21, 18), c), new THREE.Vector3(0, 1.72, 0)));
      g.add(at(M(ball(.07, 10), '#ffffff'), new THREE.Vector3(-.08, 1.82, .1))); return g; } },
    'hat:bunny': { lim: 9, f: () => { const g = new THREE.Group(); g.add(M(ring(a => .55, 1.06, .07), '#f4f4f6'));
      for (const s of [-1, 1]) { const e = M(ball(1, 18), '#f7f7f9'); e.position.set(s * .42, 1.62, -.1); e.scale.set(.22, .7, .1); e.rotation.z = -s * .2; g.add(e); const n = M(ball(1, 14), '#f3a5b5'); n.position.set(s * .42, 1.6, -.0); n.scale.set(.12, .52, .06); n.rotation.z = -s * .2; g.add(n); } return g; } },
  };

  // ---- 조립 ----
  const root = new THREE.Group();
  const fcv = document.createElement('canvas'); fcv.width = 768; fcv.height = 384;   // 11-29 렉: 표정이 바뀔 때마다(스윙마다 몇 번) 다시 그려 올리는 그림 → 1024×512 에서 .75배로(올리는 양 약 절반) · 그리는 좌표는 1024 기준 그대로(.75배 변환)
  const ftx = new THREE.CanvasTexture(fcv); ftx.colorSpace = THREE.SRGBColorSpace; ftx.anisotropy = 4;
  const head = M(new THREE.SphereGeometry(1, 48, 32), '#ffffff', { map: ftx }); root.add(head);
  // 11-29 로봇 머리: 같은 구(uv 그대로 → 얼굴 화면이 같은 자리)를 정육면체 쪽으로 반쯤 당긴 둥근 상자
  const HSG = head.geometry; let HRG = null;
  const robotHead = on => { if (on && !HRG) { HRG = HSG.clone(); const P = HRG.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) || 1; v.lerp(v.clone().divideScalar(m).multiplyScalar(.9), .6); P.setXYZ(i, v.x, v.y * .96, v.z); }
      HRG.computeVertexNormals(); }
    const g = on ? HRG : HSG; if (head.geometry !== g) head.geometry = g; };
  const slot = { hair: null, hat: null, band: null, acc: null };
  const key = {};
  const put = (k, v, mk) => { if (key[k] === v) return; key[k] = v; if (slot[k]) { root.remove(slot[k]); slot[k].traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } slot[k] = mk() || null; if (slot[k]) root.add(slot[k]); };
  // st: { hairId, hairCol, hatId, band(색|null), acc, skin, faceKey, drawFace(ctx, cx, cy, hr) }
  function set(st) {
    const H = HAT[st.hatId], L = H ? H.lim : 9;
    robotHead(!!st.robot);
    put('hat', (st.hatId || '') + '|' + (st.rc || ''), () => H ? H.f(st) : null);
    put('hair', (st.hairId || 'hair:std') + '|' + st.hairCol + '|' + L, () => { const f = HAIR[st.hairId] || HAIR['hair:std']; return f(st.hairCol || '#2a211e', L); });
    put('band', H ? '' : st.band || '', () => !H && st.band ? M(ring(line(1.08, 1.22, 1.4), 1.13, .1), st.band) : null);
    put('acc', st.acc || '', () => { if (st.acc !== 'acc:tyspecs') return null; const g = new THREE.Group(), c = '#7f8a9c';
      for (const s of [-1, 1]) { const p = dir(1.58, s * .4, 1.04), r = M(new THREE.TorusGeometry(.2, .035, 8, 28), c); r.position.copy(p); r.lookAt(p.clone().multiplyScalar(2)); g.add(r);
        const l = new THREE.Mesh(new THREE.CircleGeometry(.19, 24), new THREE.MeshBasicMaterial({ color: 0xebf5ff, transparent: true, opacity: .28 })); l.position.copy(p); l.lookAt(p.clone().multiplyScalar(2)); g.add(l); }
      const b = M(new THREE.CylinderGeometry(.025, .025, .22, 6), c); b.position.copy(dir(1.55, 0, 1.1)); b.rotation.z = PI / 2; g.add(b); return g; });
    if (key.face !== st.faceKey) { key.face = st.faceKey; const x = fcv.getContext('2d'); x.setTransform(.75, 0, 0, .75, 0, 0); x.fillStyle = st.skin || '#fffaf2'; x.fillRect(0, 0, 1024, 512);
      try { st.drawFace && st.drawFace(x, 256, 256, 1024 / (2 * PI)); } catch (e) { } ftx.needsUpdate = true; }
  }
  // 흔들림 계산(본 기반 물리 대신 관성 수식): 묶음 끝(tip)을 용수철로 원래 자리에 끌어당기고(k) 감쇠(d) → 머리가 움직이면 끝이 늦게 따라와 찰랑여요
  //   길이는 그대로 · 원래 방향에서 max 까지만 기울어요 · 프레임 간격이 .25초를 넘거나 한 번에 멀리 옮겨지면(장면 전환) 처음부터
  let last = 0; const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _a = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q0 = new THREE.Quaternion();
  function tick(now) {
    const dt0 = last ? (now - last) / 1000 : 0; if (last && Math.abs(dt0) < .001) return; last = now; const rs = !(dt0 > 0 && dt0 < .25), dt = Math.min(dt0, 1 / 30);
    if (!slot.hair) return; root.updateMatrixWorld(true);
    slot.hair.traverse(g => { const u = g.userData.sw; if (!u) return; const pm = g.parent.matrixWorld;
      _p.copy(g.position).applyMatrix4(pm); _t.copy(g.position).add(u.tip).applyMatrix4(pm); const Lw = _t.distanceTo(_p); if (Lw < 1e-6) return;
      if (rs || !u.X || u.X.distanceTo(_t) > Lw * 3) { u.X = _t.clone(); u.V = new THREE.Vector3(); }
      else for (let s = 0; s < 2; s++) { const h = dt / 2; _a.copy(_t).sub(u.X).multiplyScalar(u.k).addScaledVector(u.V, -u.d); u.V.addScaledVector(_a, h); u.X.addScaledVector(u.V, h); u.X.sub(_p).setLength(Lw).add(_p); }
      _a.copy(u.X).applyMatrix4(_m.copy(pm).invert()).sub(g.position).normalize(); _q.setFromUnitVectors(_t.copy(u.tip).normalize(), _a);
      const an = 2 * Math.acos(Math.min(1, Math.abs(_q.w))); if (an > u.max) _q.slerp(_q0.identity(), 1 - u.max / an); g.quaternion.copy(_q); });
  }
  return { root, set, head, HAIR, HAT, tick };
}

// ===== 몸 색 바꾸기 · 텍스처 색 재기 · 머리 구 맞추기 (p3d-stick.js 와 검사 페이지가 같이 써요) =====
export function mkRecolor(THREE) {
const RU = { uRc: { value: 0 }, uShirt: { value: new THREE.Color() }, uSleeve: { value: new THREE.Color() }, uShorts: { value: new THREE.Color() }, uTrim: { value: new THREE.Color() },
  uShoe: { value: new THREE.Color() }, uSkin: { value: new THREE.Color() }, uHem: { value: -1e9 }, uUn: { value: 0 }, uShoeY: { value: -1e9 } /* 신발 윗선 높이(shoeLine) */, uUm: { value: null } /* 구운 유니폼이 덮은 칸(uUm 겹 그림 알파)은 색 바꾸기 끔, 11-27 */, uPurL: { value: .05 }, uOrgL: { value: .2 }, uWhtL: { value: .8 } };
const HSV_GLSL = `float hue3(vec3 c, out float s) { float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn; s = mx > 1e-3 ? d / mx : 0.; if (d < 1e-4) return 0.;
  float h = mx == c.r ? mod((c.g - c.b) / d, 6.) : (mx == c.g ? (c.b - c.r) / d + 2. : (c.r - c.g) / d + 4.); return h / 6.; }\n`;
function recolor(sh) {
  Object.assign(sh.uniforms, RU);
  sh.vertexShader = 'attribute float aPart, aY;\nvarying float vPart, vY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = aPart; vY = aY;');
  sh.fragmentShader = 'varying float vPart, vY;\nuniform float uRc, uHem, uShoeY, uPurL, uOrgL, uWhtL, uUn;\nuniform sampler2D uUm;\nuniform vec3 uShirt, uSleeve, uShorts, uTrim, uShoe, uSkin;\n' + HSV_GLSL + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  if (uRc > .5 && !(uUn > .5 && texture2D(uUm, vMapUv).a > .5)) { vec3 c = diffuseColor.rgb; float s; float h = hue3(c, s), lum = dot(c, vec3(.2126, .7152, .0722));
    if (s > .3 && h > .62 && h < .92) diffuseColor.rgb = (vY <= uHem ? uShorts : (vPart > 1.5 && vPart < 2.5 ? uSleeve : (vPart < 3.5 ? uShirt : uShorts))) * clamp(lum / uPurL, .55, 1.5);
    else if (s > .4 && (h < .14 || h > .96)) diffuseColor.rgb = uTrim * clamp(lum / uOrgL, .55, 1.5);
    else if (s < .25 && lum > .3) diffuseColor.rgb = ((uShoeY > -1e8 ? vY < uShoeY : vPart > 3.5 && vPart < 4.5) ? uShoe : uSkin) * clamp(lum / uWhtL, .6, 1.2); }`);
}
return { RU, recolor };
}

export function texStats(img) {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.drawImage(img, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data;
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, A = { p: [0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0], w: [0, 0, 0, 0, 0] };
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const r = lin(d[i]), gg = lin(d[i + 1]), b = lin(d[i + 2]), mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), dd = mx - mn, s = mx > 1e-3 ? dd / mx : 0, l = .2126 * r + .7152 * gg + .0722 * b;
    let h = 0; if (dd > 1e-4) { h = mx === r ? (((gg - b) / dd) % 6 + 6) % 6 : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4; h /= 6; }
    const k = s > .3 && h > .62 && h < .92 ? 'p' : s > .4 && (h < .14 || h > .96) ? 'o' : s < .25 && l > .3 ? 'w' : null; if (!k) continue; const a = A[k]; a[0] += r; a[1] += gg; a[2] += b; a[3] += l; a[4]++; }
  const avg = (a, df) => a[4] ? { c: [a[0] / a[4], a[1] / a[4], a[2] / a[4]], l: a[3] / a[4] } : df;
  return { p: avg(A.p, { c: [.12, .05, .4], l: .07 }), o: avg(A.o, { c: [.9, .3, .05], l: .4 }), w: avg(A.w, { c: [.9, .9, .9], l: .9 }) };
}

// 머리 구 맞추기: 머리 정점 중 꼭대기 쪽(위 25%)만으로 구를 맞춰요 — 머리 뼈에 붙은 정점엔 목·어깨 둘레가 섞여 상자로 재면 머리가 2배로 커져요(11-27 검사)
//   꼭대기에서 h 만큼 내려온 곳의 축 거리 d → 반지름 = (d² + h²) / 2h 의 가운데값
export function headFit(THREE, ps) {
  let top = -1e9, bot = 1e9; for (const q of ps) { top = Math.max(top, q.y); bot = Math.min(bot, q.y); } const band = (top - bot) * .25, up = ps.filter(q => q.y > top - band); if (up.length < 10) return null;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of up) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rs = [];
  for (const q of up) { const h = top - q.y, d2 = (q.x - cx) ** 2 + (q.z - cz) ** 2; if (h > band * .3) rs.push((d2 + h * h) / (2 * h)); }
  if (rs.length < 5) return null; rs.sort((a, b) => a - b); const r = rs[rs.length >> 1];
  return { c: new THREE.Vector3(cx, top - r, cz), r };
}

// 11-28 대표님 「신발 깔끔하게」: 신발 윗부분(발목 둘레·뒤꿈치)이 종아리 뼈에 붙어 있어 뼈로 나누면 신발 색과 다리 색이 들쭉날쭉 섞였어요 → 높이 한 줄로 나눠요
//   발 뼈 정점(aPart 4)으로 발 높이를 잡고, 그 위 다리의 가운데·굵기(rL)를 잰 뒤, 다리보다 1.3배 넘게 굵은 가장 높은 칸의 윗변 = 신발 윗선 (양발 중 낮은 쪽) · 못 재면 null(예전처럼 뼈로)
//   뼈 좌표는 정점(바인드) 좌표와 배율이 달라 쓰지 않아요
export function shoeLine(THREE, geo, bindMatrix) {
  const ys = geo.attributes.aY, P = geo.attributes.position, Pt = geo.attributes.aPart; if (!ys || !Pt) return null;
  const q = new THREE.Vector3(), V = []; let f0 = 1e9, f1 = -1e9;
  for (let i = 0; i < P.count; i++) { const k = Pt.getX(i); if (k !== 3 && k !== 4) continue; const y = ys.getX(i); if (k === 4) { f0 = Math.min(f0, y); f1 = Math.max(f1, y); } V.push(i); }
  const hF = f1 - f0; if (!(hF > 0)) return null; const md = a => { a.sort((x, y) => x - y); return a[a.length >> 1]; };
  const A = []; for (const i of V) { const y = ys.getX(i); if (y > f1 + 2 * hF) continue; q.fromBufferAttribute(P, i).applyMatrix4(bindMatrix); A.push([q.x, y, q.z]); } if (A.length < 20) return null;
  // 양발이 벌어진 방향(x 또는 z — 이 모델은 바인드 좌표에서 z 로 벌어져 있어요)을 골라 왼발·오른발로 나눠요
  const mx = md(A.map(p => p[0])), mz = md(A.map(p => p[2])), sx = A.reduce((t, p) => t + Math.abs(p[0] - mx), 0), sz = A.reduce((t, p) => t + Math.abs(p[2] - mz), 0), ax = sx >= sz ? 0 : 2, m0 = ax ? mz : mx;
  const S = { L: [], R: [] }; for (const p of A) S[p[ax] < m0 ? 'L' : 'R'].push(p);
  let best = null;
  for (const k of ['L', 'R']) { const leg = S[k].filter(p => p[1] > f1 + hF && p[1] < f1 + 2 * hF); if (leg.length < 10) return null;
    const cx = md(leg.map(p => p[0])), cz = md(leg.map(p => p[2])), rd = p => Math.hypot(p[0] - cx, p[2] - cz), rs = leg.map(rd); const rL = md(rs.slice()) * .5 + rs.sort((x, y) => x - y)[Math.floor(rs.length * .9)] * .5;
    const N = 16, dy = (f1 + hF - f0) / N, Bk = Array.from({ length: N }, () => []); for (const p of S[k]) { const j = Math.floor((p[1] - f0) / dy); if (j >= 0 && j < N) Bk[j].push(rd(p)); }
    let top = -1e9; for (let j = 0; j < N; j++) { const r = Bk[j]; if (r.length < 6) continue; r.sort((x, y) => x - y); if (r[Math.floor(r.length * .75)] > rL * 1.3) top = f0 + (j + 2) * dy; }   // 신발 입구 테두리까지 한 칸 더 · 높이를 얇게 나눠 칸마다 굵기(75%)로 — 튀는 점 하나에 끌려가지 않게
    if (top < -1e8) return null; best = best == null ? top : Math.min(best, top); }
  return best;
}

// 셔츠 아랫단 높이: 보라(옷) 텍스처 칸 정점 중 몸통 뼈 쪽 아래 5% 와 골반·다리 뼈 쪽 가운데값의 중간 (바인드 좌표 y)
// 뼈 가중치로만 나누면 아랫단이 들쭉날쭉해서(11-27 검사) 이 높이 한 줄로 셔츠·반바지를 나눠요 (RU.uHem)
export function hemSplit(THREE, geo, bindMatrix, img) {
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d'); x.drawImage(img, 0, 0); const D = x.getImageData(0, 0, img.width, img.height).data;
  const ga = geo.attributes, P = ga.aPart, q = new THREE.Vector3(), up = [], lo = [], ys = new Float32Array(ga.position.count), pur = new Uint8Array(ga.position.count);
  for (let i = 0; i < ga.position.count; i++) { q.fromBufferAttribute(ga.position, i).applyMatrix4(bindMatrix); ys[i] = q.y;
    const px = Math.min(img.width - 1, Math.max(0, Math.floor(ga.uv.getX(i) * img.width))), py = Math.min(img.height - 1, Math.max(0, Math.floor(ga.uv.getY(i) * img.height))), k = (py * img.width + px) * 4, r = D[k], g = D[k + 1], b = D[k + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 20 || (mx - mn) / mx < .3 || !(b > r && b > g)) continue; pur[i] = 1; const c = P.getX(i); if (c === 1) up.push(q.y); else if (c === 3) lo.push(q.y); }
  if (up.length < 20 || lo.length < 20) return null; up.sort((a, b) => a - b); lo.sort((a, b) => a - b);
  const hem = (up[Math.floor(up.length * .05)] + lo[lo.length >> 1]) / 2;
  geo.setAttribute('aY', new THREE.BufferAttribute(ys, 1)); geo.userData.pur = pur; return hem;  // 셔츠·반바지는 픽셀마다 이 높이(aY)로 나눠요 — 정점으로 나누면 삼각형 안에서 경계가 들쭉날쭉해요
}
