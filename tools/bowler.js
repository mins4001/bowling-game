
/* ================= 볼러 캐릭터(맞드라이브) · 투구 스타일 =================
   캐릭터는 대표님이 트리포로 만든 맞드라이브 「선수」 모델(bowler.glb, 뼈대 포함)을 써요.
   자세는 보이지 않는 관절 뼈대(j.*)로 계산하고, 그 회전을 모델 뼈에 그대로 옮겨 입혀요(모델을 못 불러오면 도형 캐릭터로 대신).
   스타일 4종(클래식·크랭커·투핸드·덤리스)은 동작(4스텝 어프로치·백스윙·릴리스·팔로스루·피니시)과 공(RPM·축·속도·정확도)을 함께 바꿔요. 오른손 기준, 왼손은 좌우 반전. */
const STYLES = {
  classic:   { name: '클래식', d: '곧고 부드러운 스윙. 회전은 적지만 가장 덜 흔들려요. 엄지가 빠지는 타이밍이 넉넉해요.', rpm: 0.86, axis: -6, speed: 1.0, scatter: 0.75, thumb: 1.6, stat: [3, 4, 2] },
  cranker:   { name: '크랭커', d: '높은 백스윙과 손목 스냅. 빠르고 많이 돌지만 흔들림이 크고, 엄지 타이밍이 까다로워요.', rpm: 1.25, axis: 4, speed: 1.05, scatter: 1.2, thumb: 1.15, stat: [5, 2, 4] },
  twohand:   { name: '투핸드', d: '두 손으로 들고 엄지 없이 던져요. 회전이 가장 많고 각도가 커요.', rpm: 1.4, axis: 10, speed: 1.02, scatter: 1.15, stat: [4, 2, 5] },
  thumbless: { name: '덤리스', d: '한 손, 엄지를 빼고 던져요. 회전은 많지만 컨트롤이 가장 어려워요.', rpm: 1.32, axis: 8, speed: 0.96, scatter: 1.3, stat: [3, 1, 5] },
};
const STYLE_KEYS = Object.keys(STYLES);
if (!STYLES[settings.style]) settings.style = 'classic';
const curStyle = () => STYLES[settings.style] ? settings.style : 'classic';
// 상대가 보낸 스타일: 값이 왔는데 지원하지 않으면(예: 없앤 아대볼러 adae) 클래식. 필드가 없을 때(구버전)는 호출하는 쪽이 마지막 값을 써요
const normSt = v => STYLES[v] ? v : 'classic';
function styleSpin(sp, st = curStyle()) {
  const S = STYLES[st];
  if (sp.R.fixed) return { rpm: sp.rpm, axis: sp.axis };   // 플라스틱 공은 누가 던져도 직구
  return { rpm: Math.round(clamp(sp.rpm * S.rpm, 120, 560)), axis: Math.round(clamp(sp.axis + S.axis, 0, 88)) };
}

const BOWLER = (() => {
  // 치수(인치)는 트리포 모델(키 1 → 66인치)의 관절 위치에서 잰 값. 모델 다리 길이가 좌우 조금 달라 따로 둬요
  const GS = 66, GLB_URL = 'bowler.glb';
  // 2026-12-03 대표님 「볼링장을 더 키워서 캐릭터가 거터로 튀어나오지 않게」: 볼러를 레인 대비 0.85배로(= 볼링장이 1.18배 커 보임). 카메라도 같은 비율로 당겨 화면 속 볼러 크기는 그대로
  const KS = 0.68;   // 볼러 배율(2026-12-04 「레인에 비해 사람이 너무 큼」 0.85→0.77, 「화면에서도 더 작게」 0.68. 카메라 AIM_ZOOM 0.88과 짝)
  const LEG = { R: { x: 3.70, L1: 14.96, L2: 18.30, F: 0.69 }, L: { x: -3.70, L1: 16.16, L2: 16.14, F: 1.64 } };
  const PELVIS_Y = 33.96, SH = { R: [6.25, 16.15, -0.23], L: [-6.26, 16.15, -0.23] }, NECK_Y = 15.35;
  const ARM = { R: { UA: 11.28, FA: 7.70 }, L: { UA: 10.78, FA: 8.32 } };
  const APPROACH = 66, TOE = 3.6, FOUL_GAP = 1.0;
  // 슬라이드(2026-12-08 대표님 「마지막 스텝을 뒷발로 밀며 살짝 앞으로 미끄러지게, 스텝은 그대로, 파울 선은 넘지 않게 → 뒤에서 시작」): 어프로치 전체를 SLIDE만큼 뒤로 물리고, 드라이브→릴리스 구간에서 그만큼 더 미끄러져요(릴리스 자리는 그대로)
  const CW_BACK = 30;   // 커티시 대기: 어드레스 줄 뒤로 물러서는 거리(인치)
  const SLIDE = 12 * KS;   // 어프로치 길이, 발목→발끝, 파울 선과 발끝 사이 최소 간격
  const SHOE_TIP = 2.3;   // 트리포 모델 신발 앞끝은 뼈대 발끝(j.toe)보다 2.05인치 앞(스킨 메시 꼭짓점으로 잼) + 여유
  const j = {};
  let root = null, anchor = null, fallback = [], ready = false, glb = null;
  const B = { phase: 'idle', t: 0, relT: 0, style: 'classic', rel: null, react: null, reactT: 0, prTop: 0, depthTop: 0, last: null, x: 0, z: 0, push: 0 };
  const _w = new V3(), _w2 = new V3();
  const relCache = {};
  // 공 드는 자리(손목 기준): 보통은 손가락 쪽 4.6·손바닥 쪽 0.8인치. 투핸드는 손바닥이 공을 감싸게(2026-12-04 대표님 「공이 손 밖으로 튀어나오면 안 돼, 감싸고 있어야」) 손바닥 쪽으로 깊이 — 포워드 스윙 끝에서 보통 자리로 돌아가 릴리스·물리는 그대로
  const ANC0 = new V3(0, -4.6 / KS, -0.8 / KS), ANC_CUP = new V3(0, -2.6 / KS, -4.4 / KS);
  // lean 상체 숙임, twist 어깨 열기(-: 백스윙 쪽), sh 팔 앞(+)/뒤(-), ab 벌림, el 팔꿈치, tw 손목 돌림, wr 손목 컵,
  // hip 다리 앞(+)/뒤(-), knee 무릎, ad 뒷다리를 몸 뒤로 가로지르기(스윕), toe 발끝 세우기
  const P0 = { lean: 0, twist: 0, side: 0, head: 0, shR: 0, abR: 0, elR: 0, twR: 0, wrR: 0, shL: 0, abL: 0, elL: 0, hipR: 0, kneeR: 0, adR: 0, toeR: 0, hipL: 0, kneeL: 0, adL: 0, toeL: 0, lift: 0, yaw: 0, look: 0, sway: 0 };   // sway = 골반·몸통을 왼쪽으로 비키기(인치, +). 발은 제자리(다리를 그만큼 기울임). 투핸드 백스윙에서 어깨를 덜 열어도 공이 몸을 뚫지 않게   // look = 어깨를 연 것과 별도로 머리를 레인 쪽으로 더 되돌리기(+)
  const P = o => Object.assign({}, P0, o);
  const mix = (a, b, t) => { const o = {}; for (const k in P0) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
  const ease = t => t * t * (3 - 2 * t), easeOut = t => 1 - (1 - t) * (1 - t);
  const LEGK = ['hipR', 'kneeR', 'adR', 'toeR', 'hipL', 'kneeL', 'adL', 'toeL'];
  const legsOf = (p, legs) => { const o = Object.assign({}, p); for (const k of LEGK) o[k] = legs[k]; return o; };

  /* ---- 자세: 실제 선수 폼을 모티브로 한 4스텝 키프레임(오른손 기준, 라디안) ----
     스텝: ① 오른발+푸시어웨이 ② 왼발+다운스윙 ③ 오른발(파워 스텝)+백스윙 탑 ④ 왼발 슬라이드+포워드 스윙 → 릴리스 → 팔로스루 → 피니시(자세 유지)
     공통: 슬라이드 무릎을 깊게 굽히고, 뒷다리는 몸 뒤로 뻗어 왼쪽으로 쓸어(스윕) 균형, 왼팔은 옆으로 펴서 균형. */
  const legSet = (o) => ({
    address: { hipR: 0.08, kneeR: 0.18, hipL: 0.08, kneeL: 0.18, ...o.address },
    push: { hipR: 0.42, kneeR: 0.32, hipL: -0.2, kneeL: 0.24, toeL: 0.25, ...o.push },               // ① 오른발 짧게
    down: { hipR: -0.32, kneeR: 0.36, toeR: 0.35, hipL: 0.48, kneeL: 0.38, ...o.down },             // ② 왼발
    top: { hipR: 0.58, kneeR: 0.6, hipL: -0.42, kneeL: 0.5, toeL: 0.5, ...o.top },                   // ③ 오른발 파워 스텝(낮게)
    drive: { hipR: -0.5, kneeR: 0.42, toeR: 0.6, adR: 0.12, hipL: 0.72, kneeL: 1.05, ...o.drive },    // ④ 왼발 슬라이드 시작, 오른발로 밀기
    release: { hipR: -0.86, kneeR: 0.06, toeR: 0.9, adR: 0.38, hipL: 1.2, kneeL: 1.6, ...o.release }, // 슬라이드 끝: 뒷다리 뻗어 스윕
  });
  // 팔 각도(sh)·벌림(ab)은 몸(골반) 기준 = 바닥 기준(0 = 바로 아래, + 앞, - 뒤)으로 적어요. 상체를 숙이거나 어깨를 열어도 스윙 면은 레인과 나란히 남아요(apply의 armQ)
  const mkStyle = (legs, arms) => {
    const L = legSet(legs), o = {};
    const mk1 = (lg, a) => P(Object.assign({}, lg, a));
    for (const k of ['address', 'push', 'down', 'top', 'drive', 'release']) o[k] = mk1(L[k], arms[k]);
    o.follow = mk1(L.release, arms.follow);
    o.finish = mk1(L.release, arms.finish || arms.follow);
    return o;
  };
  // 왼팔(균형 팔): 다운스윙부터 옆으로 펴고, 릴리스 때 어깨 높이 아래에서 살짝 뒤로
  const BAL = { down: { shL: 0.1, abL: 0.6, elL: 0.35 }, top: { shL: -0.1, abL: 1.0, elL: 0.3 }, drive: { shL: -0.2, abL: 1.2, elL: 0.25 }, release: { shL: -0.3, abL: 1.25, elL: 0.2 } };
  const POSES = {
    // 클래식(크리스 반즈 Chris Barnes, 2026-12-03 대표님 지정): 오른어깨를 왼쪽보다 낮게(side -0.15, 약 1.3인치) 셋업부터 피니시까지, 곧은 스윙,
    // 깊은 슬라이드에 뒷다리는 바닥에 끌며 길게, 팔로스루는 팔을 곧게 펴 머리 위 거의 수직까지
    classic: mkStyle({}, {
      address: { lean: 0.14, side: -0.1, head: 0.05, shR: 0.3, abR: 0.08, elR: 1.55, twR: 0.1, shL: 0.5, abL: -0.45, elL: 1.4 },
      push: { lean: 0.2, side: -0.12, shR: 0.78, abR: 0.02, elR: 0.22, shL: 0.75, abL: -0.3, elL: 0.5 },
      down: { lean: 0.3, side: -0.12, twist: -0.1, head: 0.1, shR: -0.3, elR: 0.03, ...BAL.down },
      top: { lean: 0.55, side: -0.12, twist: -0.35, head: 0.22, shR: -1.6, abR: 0.04, elR: 0.03, ...BAL.top },
      drive: { lean: 0.6, side: -0.15, twist: -0.15, head: 0.3, shR: -0.75, elR: 0.02, ...BAL.drive },
      release: { lean: 0.62, side: -0.15, head: 0.36, shR: 0.12, twR: -0.25, ...BAL.release },
      follow: { lean: 0.5, side: -0.15, twist: 0.1, head: 0.3, shR: 2.65, abR: -0.04, elR: 0.12, twR: -0.3, ...BAL.release },
      finish: { lean: 0.5, side: -0.15, twist: 0.08, head: 0.32, shR: 2.8, abR: -0.06, elR: 0.15, twR: -0.3, shL: -0.35, abL: 1.15, elL: 0.25 },
    }),
    // 크랭커(박상필, 2026-12-03 대표님 지정): 어드레스는 상체를 세우고 팔꿈치를 굽혀 공을 가슴 높이에, 머리보다 높은 백스윙, 어깨를 45° 가까이 열고 손목을 컵, 팔꿈치를 굽혀 '들어 올리는' 릴리스, 손이 귀 옆으로
    cranker: mkStyle({
      address: { hipR: 0.14, kneeR: 0.32, hipL: 0.14, kneeL: 0.32 },
      top: { hipR: 0.62, kneeR: 0.72, kneeL: 0.6 },
      release: { kneeL: 1.62, hipL: 1.22, hipR: -0.9, adR: 0.42 },
    }, {
      address: { lean: 0.16, head: 0.1, shR: 0.4, abR: 0.02, elR: 1.75, twR: 0.2, shL: 0.45, abL: -0.45, elL: 1.3 },
      push: { lean: 0.34, shR: 0.55, elR: 0.45, twR: 0.2, wrR: 0.2, shL: 0.6, abL: -0.3, elL: 0.6 },
      down: { lean: 0.45, twist: -0.3, head: 0.15, shR: -0.5, elR: 0.1, wrR: 0.3, ...BAL.down },
      top: { lean: 0.75, twist: -0.75, head: 0.35, shR: -2.55, abR: 0.15, elR: 0.12, wrR: 0.3, shL: 0.0, abL: 1.15, elL: 0.2 },
      drive: { lean: 0.8, twist: -0.35, head: 0.4, shR: -1.1, elR: 0.25, wrR: 0.5, ...BAL.drive },
      release: { lean: 0.85, twist: 0.05, head: 0.45, shR: -0.2, elR: 0.45, twR: -1.1, wrR: 0.4, ...BAL.release, abL: 1.35 },
      follow: { lean: 0.66, twist: 0.45, head: 0.38, shR: 1.7, abR: -0.4, elR: 1.9, twR: -1.6, ...BAL.release, abL: 1.35 },
      finish: { lean: 0.68, twist: 0.4, head: 0.4, shR: 1.55, abR: -0.35, elR: 2.0, twR: -1.6, shL: -0.35, abL: 1.25, elL: 0.2 },
    }),
    // 투핸드(제이슨 벨몬테 Jason Belmonte, 2026-12-03 대표님 지정): 탑에서 공이 오른쪽 머리 옆(두 손), 릴리스 뒤 뒷다리를 무릎 굽혀 높이 차올리고 왼팔은 뒤·위로. 깊게 앉은 어드레스에서 공을 무릎 앞에 낮게, 왼팔이 가슴 앞을 가로질러 공 위를 덮은 채 백스윙 탑까지,
    // 탑에서 상체 60° 이상 숙이고 어깨를 크게 열어(오른어깨 뒤) 공은 오른쪽 등보다 높이, 오른팔꿈치 살짝 굽힘. 왼손은 포워드 스윙 중 떼고 뒤로
    twohand: mkStyle({
      address: { hipR: 0.24, kneeR: 0.46, hipL: 0.24, kneeL: 0.46 },
      push: { kneeR: 0.48, kneeL: 0.4 },
      down: { kneeR: 0.5, kneeL: 0.55 },
      top: { hipR: 0.7, kneeR: 0.85, kneeL: 0.62 },
      drive: { hipL: 0.85, kneeL: 1.3 },
      release: { hipL: 1.3, kneeL: 1.75, hipR: -1.12, kneeR: 0.04, adR: 0.5, toeR: 1.0 },
    }, {
      address: { lean: 0.5, head: 0.25, shR: 0.12, abR: -0.12, elR: 1.0, twR: 0.4, wrR: 0.45, shL: 0.3, abL: -0.5, elL: 1.0 },
      push: { lean: 0.55, twist: -0.1, head: 0.3, shR: 0.35, abR: -0.1, elR: 0.6, twR: 0.4, wrR: 0.45, shL: 0.4, abL: -0.4, elL: 0.6 },
      down: { lean: 0.85, twist: -0.15, side: -0.1, sway: 3, head: 0.45, look: 0.05, shR: -0.55, abR: 0, elR: 0.45, twR: 0.4, wrR: 0.45 },
      top: { lean: 1.15, twist: -0.15, side: -0.15, sway: 6, head: 0.8, look: 0, shR: -2.0, abR: 0.12, elR: 1.25, twR: 0.3, wrR: 0.45 },   // (2026-12-04 대표님 「투핸드 백스윙 수정」, 벨몬테 사진) 상체를 깊이 숙이고, 윗팔은 뒤로 수평보다 조금 위·팔꿈치 굽혀 공이 오른어깨 뒤 머리 높이(전엔 shR -2.55로 팔이 위로 솟아 공이 머리 위). 왼손은 공에 붙은 채(왼손목-공 중심 6.2인치). look 0.55 = 어깨를 열어도 시선은 레인(전엔 머리가 34° 옆을 봄). abR 0.06 = 공·팔꿈치가 밖으로 빠지지 않고 몸 뒤 일자(공 x 다운 3.5·탑 3.5인치, 전 4.3→8.9). wrR 0.45 = 어드레스부터 커핑 유지(2026-12-04 대표님). (2026-12-04 「몸이 바깥으로 빠지면서 공이 몸을 뚫지 않게」「어깨 더 들리면 안 되고 수평」) 숙인 채 어깨를 크게 열면(twist -1.2) 오른어깨가 9인치 들리고 다운~탑 사이 공이 몸통에 2.6인치까지 파고들었음 → 어깨 열기 -0.15·side로 수평(높이차 1인치 이하), sway 6 = 골반·몸통을 왼쪽으로 비켜 공이 몸 오른쪽 옆을 지남(몸통-공 9.8인치 이상), abR은 손·팔꿈치가 몸 옆선과 일자(2026-12-04 「손은 몸과 1자가 되게끔」: 0.3이면 손이 오른어깨선보다 6인치 바깥 → down 0·top 0.12·drive 0, 손이 어깨선 0~2.5인치 안. 0.05는 공이 엉덩이와 겹쳐 뺌)
      drive: { lean: 1.15, twist: -0.25, side: -0.1, sway: 3, head: 0.72, look: 0.1, shR: -1.2, abR: 0, elR: 0.2, wrR: 0.4, shL: -0.9, abL: 0.9, elL: 0.3 },
      release: { lean: 1.05, twist: 0.05, head: 0.7, shR: -0.25, elR: 0.8, twR: -0.9, wrR: 0.35, shL: -1.3, abL: 1.0, elL: 0.15 },   // elR 0.3→0.65→0.8(2026-12-04 볼러 KS 0.77·0.68로 줄이며 손이 낮아져 공이 바닥 1인치 아래 → 팔꿈치를 굽혀 바닥 위로)
      follow: { lean: 1.0, twist: 0.45, head: 0.7, shR: 1.9, abR: -0.15, elR: 0.4, twR: -1.3, shL: -1.7, abL: 0.7, elL: 0.15, hipR: -1.25, kneeR: 1.3, toeR: 0.3 },
      finish: { lean: 0.96, twist: 0.4, head: 0.68, shR: 2.1, abR: -0.12, elR: 0.5, twR: -1.3, shL: -1.8, abL: 0.7, elL: 0.2, hipR: -1.4, kneeR: 1.5, toeR: 0.3 },
    }),
    // 덤리스(톰 도허티 Tom Daugherty, 2026-12-03 대표님 지정: 릴리스에서 상체를 거의 수평까지 숙이고 공은 발목 옆, 피니시에 뒷다리를 높이 차올리고 팔은 머리 위로)(한 손, 엄지 없이): 손을 공 밑에 컵 모양으로 받치고, 팔꿈치를 굽힌 채 스윙(2026-12-03 대표님 「백스윙이 그렇게 높으면 안 되고 팔꿈치가 굽어져야」 → 허리~가슴 높이), 손목을 크게 돌리며 팔꿈치 굽힌 팔로스루
    thumbless: mkStyle({
      address: { hipR: 0.12, kneeR: 0.28, hipL: 0.12, kneeL: 0.28 },
      down: { kneeR: 0.5, kneeL: 0.55 },
      top: { hipR: 0.7, kneeR: 0.85, kneeL: 0.62 },
      drive: { hipL: 0.85, kneeL: 1.3 },
      release: { kneeL: 1.62, hipL: 1.22, hipR: -0.92, adR: 0.42 },
    }, {
      address: { lean: 0.26, head: 0.1, shR: 0.25, abR: -0.04, elR: 1.35, twR: 0.9, wrR: 0.5, shL: 0.45, abL: -0.45, elL: 1.35 },
      push: { lean: 0.3, shR: 0.6, elR: 0.4, twR: 0.9, wrR: 0.5, shL: 0.6, abL: -0.3, elL: 0.6 },
      down: { lean: 0.85, twist: -0.15, side: -0.1, sway: 3, head: 0.45, look: 0.05, shR: -0.55, elR: 0.45, wrR: 0.45, shL: -1.0, abL: 0.8, elL: 0.25 },
      top: { lean: 1.15, twist: -0.15, side: -0.15, sway: 6, head: 0.8, shR: -2.0, abR: 0.12, elR: 1.25, wrR: 0.45, shL: -2.45, abL: 0.6, elL: 0.12 },   // (2026-12-04 대표님 「공이 몸을 통과, 손이 공 중앙에, 투핸드인데 한손으로 한다고 생각해」) down·top·drive의 몸·오른팔·다리는 투핸드와 같은 값(어깨 수평, 몸을 왼쪽으로 비킴, 팔 일자, 공은 옆구리 높이). 전 값은 손목을 몸 쪽으로 돌려(twR 0.9~1.1) 공이 몸 안쪽으로 들어가 몸통-공 4.4인치(통과)였음. twR 0 = 손이 공 뒤 한가운데(좌우 어긋남 0). 왼팔(2026-12-04 대표님 「반대손이 더 올라가야」, 참고 사진)은 뒤쪽 위로 머리보다 높이(전엔 BAL.top 옆으로 어깨 높이 아래)
      drive: { lean: 1.15, twist: -0.25, side: -0.1, sway: 3, head: 0.72, look: 0.1, shR: -1.2, elR: 0.2, wrR: 0.4, shL: -1.8, abL: 0.8, elL: 0.15 },
      release: { lean: 1.0, twist: 0.1, head: 0.45, shR: -0.22, elR: 0.6, twR: -1.4, wrR: 0.55, ...BAL.release },
      follow: { lean: 0.72, twist: 0.4, head: 0.4, shR: 2.3, abR: -0.45, elR: 0.55, twR: -1.7, ...BAL.release, hipR: -1.2, kneeR: 1.25, toeR: 0.3 },
      finish: { lean: 0.78, twist: 0.35, head: 0.42, shR: 2.55, abR: -0.4, elR: 0.6, twR: -1.7, shL: -0.35, abL: 1.2, elL: 0.25, hipR: -1.35, kneeR: 1.45, toeR: 0.3 },
    }),
  };
  // 백스윙(손가락을 당기는 양)에 따른 키: 0 어드레스 → 0.3 푸시어웨이 → 0.62 다운스윙 → 1 탑. 몸 위치(pr)는 스텝 진행
  const BACK_KEYS = [['address', 0], ['push', 0.3], ['down', 0.62], ['top', 1]];
  const PR = { address: 0, push: 0.16, down: 0.4, top: 0.64, drive: 0.82, release: 1 };
  // 크랭커 손목 털기(2026-12-04 대표님 「던지기 직전에 한번 손목을 털어줘야」「손목을 젖혔다가 다시 손목이 앞으로 오면서 공을 던져야」, 동작만·물리 그대로):
  // 포워드 스윙 u 0.4~0.75에 손목을 뒤로 젖힘(wrR -, 공이 손 뒤로 처짐: -1.3이면 공이 6.8인치 뒤) → u 0.75~1에 점점 빠르게(1-t²) 앞으로 채며 릴리스 자세로.
  // u=1이면 덧입힌 값이 0이라 릴리스 자세·공 위치는 그대로. 놓은 뒤 0.22초는 손목이 앞으로 조금 더 따라 나감(시간 기준이라 손가락을 빨리 밀어도 보임).
  // (wrR + = 앞으로 감기(컵), - = 뒤로 젖힘. 전 버전은 반대로 컵 → 풀기라 「너무 약해서 티가 안 남」, 놓은 뒤 팔꿈치 튕김도 「아니」로 뺌)
  const FLICK = { wr: -1.6, el: 0.5, u0: 0.4, u1: 0.75, s0: 0.75, after: 0.22, wrA: 1.1 };   // el = 젖힐 때 팔꿈치도 살짝 굽혔다가 채면서 같이 폄(2026-12-04 「팔꿈치도 살짝 굽혔다 펴지게」)
  function flickFwd(p, u) {
    const s = clamp((u - FLICK.s0) / (1 - FLICK.s0), 0, 1);
    const h = ease(clamp((u - FLICK.u0) / (FLICK.u1 - FLICK.u0), 0, 1)) * (1 - s * s);
    p.wrR += (FLICK.wr - p.wrR) * h; p.elR += FLICK.el * h;
  }
  function flickAfter(p, t) { if (t < FLICK.after) p.wrR += FLICK.wrA * Math.sin(Math.PI * t / FLICK.after); }
  function backPose(PS, w) {
    w = clamp(w, 0, 1);
    for (let i = 1; i < BACK_KEYS.length; i++) {
      const [k1, t1] = BACK_KEYS[i], [k0, t0] = BACK_KEYS[i - 1];
      if (w <= t1) { const u = ease((w - t0) / (t1 - t0)); return { pose: mix(PS[k0], PS[k1], u), pr: PR[k0] + (PR[k1] - PR[k0]) * u }; }
    }
    return { pose: Object.assign({}, PS.top), pr: PR.top };
  }
  const WATCH = P({ lean: 0.12, shR: 0.25, elR: 0.55, abR: 0.05, shL: 0.25, elL: 0.55, abL: 0.05, hipR: 0.04, kneeR: 0.08, hipL: 0.04, kneeL: 0.08 });
  const IDLE = P({ lean: 0.04, shR: 0.05, abR: 0.12, elR: 0.25, shL: 0.05, abL: 0.12, elL: 0.25, hipR: 0.02, kneeR: 0.05, hipL: 0.02, kneeL: 0.05 });

  function faceTex() {
    return canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = '#f7f4f0'; g.fillRect(0, 0, w, h);
      const cx = w * 0.75, cy = h * 0.5;
      g.fillStyle = '#17121d';
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 38, cy - 16, 10, 18, 0, 0, Math.PI * 2); g.fill(); }
      g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#17121d';
      g.beginPath(); g.arc(cx, cy + 6, 26, 0.22 * Math.PI, 0.78 * Math.PI); g.stroke();
    });
  }
  // 관절 뼈대(+ 모델을 불러오기 전·실패 시 보일 도형 캐릭터)
  function build() {
    const oMat = makeOutline(0.2);
    const skin = TM({ color: 0xf4f1ec }), shirt = TM({ color: 0x7b2fc9 }), trim = TM({ color: 0xff9a1f }), shoe = TM({ color: 0xffffff });
    const head = TM({ color: 0xffffff, map: faceTex() });
    const mk = (geo, mat, parent, x = 0, y = 0, z = 0, ol = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; if (ol) addOutline(m, oMat); parent.add(m); fallback.push(m); return m; };
    const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const cyl = (r, l, s = 14) => new THREE.CylinderGeometry(r, r, l, s);
    const ring = (r, t) => { const g = new THREE.TorusGeometry(r, t, 8, 28); g.rotateX(Math.PI / 2); return g; };
    root = new THREE.Group(); root.name = 'bowler'; root.scale.setScalar(KS);
    const shTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false);
    j.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
    j.shadow.rotation.x = -Math.PI / 2; j.shadow.position.y = 0.1; j.shadow.scale.set(24, 34, 1); j.shadow.renderOrder = 2; root.add(j.shadow);
    j.pelvis = grp(root, 0, PELVIS_Y, 0);
    const shorts = mk(new THREE.CylinderGeometry(5.6, 6.2, 6, 22), shirt, j.pelvis, 0, -1.2, 0); shorts.scale.z = 0.8;
    for (const k of ['R', 'L']) {
      const G = LEG[k];
      const hip = j['hip' + k] = grp(j.pelvis, G.x, 0, 0);
      mk(cyl(1.1, G.L1), skin, hip, 0, -G.L1 / 2, 0);
      const kn = j['kn' + k] = grp(hip, 0, -G.L1, 0);
      mk(cyl(1.05, G.L2), skin, kn, 0, -G.L2 / 2, 0);
      const ank = j['ank' + k] = grp(kn, 0, -G.L2, 0);
      const sh = mk(new THREE.CapsuleGeometry(1.6, 3.2, 4, 12), shoe, ank, 0, -G.F * 0.5, -1.3); sh.rotation.x = Math.PI / 2;
      j['toe' + k] = grp(ank, 0, -G.F, -TOE);
    }
    j.spine = grp(j.pelvis, 0, 0, 0);
    const torso = mk(new THREE.CapsuleGeometry(6.4, 6.5, 6, 22), shirt, j.spine, 0, 8.6, 0); torso.scale.z = 0.62;
    j.neck = grp(j.spine, 0, NECK_Y, 0);
    const hd = mk(new THREE.SphereGeometry(9.5, 32, 20), head, j.neck, 0, 11, 0);
    const band = mk(new THREE.TorusGeometry(8.6, 1.4, 10, 32), shirt, hd, 0, 4.2, 0.15); band.rotation.x = Math.PI / 2 - 0.12;
    for (const k of ['R', 'L']) {
      const A = ARM[k], sp = SH[k];
      const sh = j['sh' + k] = grp(j.spine, sp[0], sp[1], sp[2]);
      mk(new THREE.CylinderGeometry(2.1, 2.5, 4, 14), shirt, sh, 0, -1.4, 0);
      mk(ring(2.5, 0.45), trim, sh, 0, -3.4, 0, false);
      mk(cyl(0.95, A.UA), skin, sh, 0, -A.UA / 2, 0);
      const el = j['el' + k] = grp(sh, 0, -A.UA, 0);
      mk(cyl(0.95, A.FA), skin, el, 0, -A.FA / 2, 0);
      const hdk = j['hd' + k] = grp(el, 0, -A.FA, 0);
      mk(new THREE.SphereGeometry(1.7, 16, 12), skin, hdk, 0, -0.6, 0);
      if (k === 'R') {
        anchor = new THREE.Object3D(); anchor.position.copy(ANC0); hdk.add(anchor);   // 공은 실제 크기 그대로라 손목→공 중심 거리는 월드에서 4.6인치로
      }
    }
    root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    scene.add(root);
    try { mkReturn(); } catch (e) { RET = null; console.warn('bowler return', e); }   // 리턴기를 못 만들면 예전처럼 손에 든 채로 시작
    ready = true;
  }

  /* ---- 볼 리턴기 (2026-12-03 대표님 「볼 리턴기를 만들어 치기 전에 리턴기에 올라오는 공을 들고 자세를 잡도록」) ----
     레인 왼쪽 덮개 뒤(어프로치 바닥 위)에 둬요. 후드(파울 선 쪽)에서 공이 올라와 레일을 타고 뒤쪽 받침까지 굴러오면
     볼러가 걸어가 허리를 숙여 두 손으로 들고, 서는 곳으로 걸어가 어드레스 자세를 잡아요. 화면을 누르면 바로 어드레스로 건너뛰어요. */
  let RET = null;
  // 리턴기·수건 외곽선(2026-12-03 대표님 「리턴기에도 외곽선」): 공·핀과 같은 먹색·두께(OUT ≈ 0.3인치).
  // 상자는 면 법선으로 부풀리면 모서리가 벌어져서, 뒷면 상자를 두께만큼 크게 겹쳐요. 둥근 것(후드·레일)은 공과 같은 makeOutline
  const INKB = new THREE.MeshBasicMaterial({ color: 0x1b1026, side: THREE.BackSide });
  function olBox(m, w, h, d) { const o = new THREE.Mesh(m.geometry, INKB); o.scale.set((w + 2 * OUT) / w, (h + 2 * OUT) / h, (d + 2 * OUT) / d); o.name = 'outline'; o.castShadow = false; m.add(o); return o; }
  // 두 레인(2026-12-03 대표님 「실제로 레인 2개를 사용하도록, 리턴기를 중앙에 두고」): 리턴기는 짝 레인 사이 한가운데(PAIR_D/2).
  // 지금 치는 레인은 늘 x=0이라, 짝수 레인(오른쪽)이면 리턴기가 왼쪽(side -1), 홀수 레인(왼쪽)이면 오른쪽(+1). 줍기 동작은 side로 좌우를 뒤집어요
  const retX = s => s * PAIR_D / 2;
  function mkReturn() {
    const g = new THREE.Group(); g.name = 'ballReturn';
    const olR = makeOutline(OUT);
    const RX = 0, zH = 30, zS = 76, RAIL = 17, GAP = 3.2, cy = RAIL + Math.sqrt(BALL_R * BALL_R - GAP * GAP);
    const add = (geo, col, x, y, z) => { const m = new THREE.Mesh(geo, TM({ color: col })); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    // 겉모양(2026-12-04 대표님 「리턴기 외형 수정」, 참고 사진): 회색 금속 후드(위 모서리 둥근 상자, 정면 둥근 구멍) + 볼러 쪽으로 뻗은 트레이(둥근 검은 테) + 끝을 받치는 기둥 하나.
    // 공 길(레일 높이 RAIL·간격 GAP, 후드 속 zH에서 나와 zS까지). 높이는 모두 RAIL 기준(2026-12-04 「리턴기 높이를 낮춰줘」 RAIL 23→17, 후드 40→32)
    const GREY = 0x8d9097, GREY_D = 0x5f6268, BLK = 0x1b1b20;
    const hF = zH + 6, hB = zH - 12, hW = 18, hH = RAIL + 15, hR = 6;   // 후드 앞면 z·뒷면 z·폭·높이·위 모서리 반지름
    const hs = new THREE.Shape(); hs.moveTo(-hW / 2, 0); hs.lineTo(hW / 2, 0); hs.lineTo(hW / 2, hH - hR); hs.quadraticCurveTo(hW / 2, hH, hW / 2 - hR, hH); hs.lineTo(-hW / 2 + hR, hH); hs.quadraticCurveTo(-hW / 2, hH, -hW / 2, hH - hR); hs.closePath();
    const hole = new THREE.Path(); hole.absarc(0, RAIL + 4, 6.2, 0, Math.PI * 2, true); hs.holes.push(hole);   // 공 나오는 구멍(공 중심 높이 근처)
    const hood = add(new THREE.ExtrudeGeometry(hs, { depth: hF - hB, bevelEnabled: false, curveSegments: 10 }), GREY, RX, 0, hB); addOutline(hood, olR);   // 후드
    add(new THREE.CircleGeometry(6.2, 24), 0x0b0a10, RX, RAIL + 4, hF - 9);                                    // 구멍 속 어둠
    const ring = add(new THREE.TorusGeometry(6.5, 0.6, 8, 28), GREY_D, RX, RAIL + 4, hF + 0.1); addOutline(ring, olR);   // 구멍 테
    olBox(add(new THREE.BoxGeometry(hW + 0.2, 0.5, 0.2), GREY_D, RX, RAIL - 6, hF + 0.05), hW + 0.2, 0.5, 0.2);   // 앞면 이음선
    olBox(add(new THREE.BoxGeometry(hW + 4, 0.8, hF - hB + 4), BLK, RX, 0.4, (hF + hB) / 2), hW + 4, 0.8, hF - hB + 4);   // 바닥 받침판
    const tB = hF - 1, tE = zS + 6, tL = tE - tB, tW = 14;   // 트레이: 후드 앞에서 볼러 쪽 끝(tE, 여기서 반원으로 마감)까지
    olBox(add(new THREE.BoxGeometry(tW, 4.6, tL), GREY, RX, RAIL - 4.1, tB + tL / 2), tW, 4.6, tL);              // 트레이 몸통(회색)
    const cap = add(new THREE.CylinderGeometry(tW / 2, tW / 2, 4.6, 24, 1, false, -Math.PI / 2, Math.PI), GREY, RX, RAIL - 4.1, tE); addOutline(cap, olR);   // 끝 반원
    olBox(add(new THREE.BoxGeometry(tW - 3, 0.4, tL), BLK, RX, RAIL - 1.65, tB + tL / 2), tW - 3, 0.4, tL);     // 트레이 바닥(검정)
    add(new THREE.CircleGeometry(tW / 2 - 1.5, 20, Math.PI, Math.PI), BLK, RX, RAIL - 1.64, tE).rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) { const r = add(new THREE.CylinderGeometry(1.25, 1.25, tL, 12), BLK, RX + s * (tW / 2 - 1.1), RAIL - 0.4, tB + tL / 2); r.rotation.x = Math.PI / 2; addOutline(r, olR); }   // 옆 테(둥근 검은 고무)
    const rim = add(new THREE.TorusGeometry(tW / 2 - 1.1, 1.25, 10, 24, Math.PI), BLK, RX, RAIL - 0.4, tE); rim.rotation.set(-Math.PI / 2, 0, Math.PI); addOutline(rim, olR);   // 끝 둥근 테
    for (const s of [-1, 1]) { const r = add(new THREE.CylinderGeometry(0.6, 0.6, tL, 10), 0x2c2c33, RX + s * GAP, RAIL - 0.1, tB + tL / 2); r.rotation.x = Math.PI / 2; }   // 공이 구르는 레일(트레이 속)
    const post = add(new THREE.CylinderGeometry(1.6, 1.9, RAIL - 6.4, 14), GREY_D, RX, (RAIL - 6.4) / 2, tE - 1); addOutline(post, olR);   // 받침 기둥
    const foot = add(new THREE.CylinderGeometry(5, 5.4, 1, 24), BLK, RX, 0.5, tE - 1); addOutline(foot, olR);         // 둥근 발판
    scene.add(g);
    RET = { RX: retX(-1), side: -1, zH, zS, cy, rail: RAIL, g };
    g.position.x = RET.RX;
    mkTowel();
  }
  // 리턴기 쪽 바꾸기(레인이 바뀔 때). shift: 세상을 옆으로 옮긴 만큼(리그에서 옆 레인으로 옮기면 볼러도 그만큼 옮겨 제자리에 보이게), cross: 다음 줍기에서 옆 레인에서 걸어와요
  function setSide(s, shift, cross) {
    if (!RET) return;
    s = s > 0 ? 1 : -1;
    RET.side = s; RET.RX = retX(s); RET.g.position.x = RET.RX;
    if (TWL.rest) { TWL.rest.position.x = RET.RX; TWL.rest.scale.x = -s; }   // 수건은 볼러 쪽 가장자리에
    if (shift) { root.position.x += shift; if (B.rel) B.rel.x += shift; B.x = (B.x || 0) + shift; }
    B.cross = !!cross;
    if (cross && B.court) pairSwap(shift);
  }
  /* ---- 리그 상대의 레인 교대(2026-12-09 대표님 「나 순간이동 할 때 봇 캐릭터도 같이 순간이동 하지 않고 … 봇 투구 및 핀세팅 될 때까지 대기」)
     짝 레인(자리 1)은 세상을 옮겨도 늘 자리 1이라, 그대로 두면 상대가 나와 같이 순간이동해요.
     → 교대 순간 지금 서 있는 곳(세상 좌표, 옮긴 만큼 더해서)에서 리턴기 뒤로 돌아 새 레인 쪽으로 걸어가요. 아직 던지는 중이면(건너뛰기) 그 투구는 끝낸 것으로 */
  const pairNpc = () => NPCS.find(o => o.on && o.L && o.L.k === 1);
  function pairSwap(shift) {
    const n = pairNpc(); if (!n) return;
    if (n.sim || n.roll) { n.sim = null; n.roll = null; n.ball.visible = false; }
    if (n.ps || n.S) npcPsFinish(n, 'full');
    n.rack = null; if (!n.S) npcPinsReset(n);
    n.fdone = false; n.park = false; n.rw = null;
    n.xw = { fx: n.root.position.x + shift, fz: n.root.position.z, way: null };
    n.ph = 'xret'; n.t = 0;
  }
  /* ---- 볼 타월(2026-12-03 대표님 「볼 집기 전에 볼 타올로 볼 닦는 모션」) ----
     리턴기 볼러 쪽 가장자리에 걸쳐 둔 수건(rest)을 오른손으로 집어, 고른 공을 문질러 닦고, 그 자리 가장자리에 내려놓아요.
     손에 든 수건(cap)은 공에 씌운 듯한 반구 조각: 닦을 땐 실제 공 위에, 옮길 땐 손바닥 밑 '가상 공'(anchor) 위에 둬요 */
  const TWL = { z: 0, rest: null, cap: null, on: false };
  const _q = new THREE.Quaternion();   // 손에 든 수건 방향(부드럽게 따라가기)
  function mkTowel() {
    const R = RET, cloth = 0xf4efe4, band = 0x7b2fc9, olT = makeOutline(OUT);
    const g = new THREE.Group(); g.name = 'towelRest';
    // (2026-12-04 「타올 더 부드럽게, 너무 각져있음」) 상자 3개 → 트레이 옆 둥근 테(중심 x 5.9, y rail-0.4, 반지름 1.25)를 감싸 바깥으로 늘어진 천 한 장. 밑단은 물결
    const cx = 5.9, cyR = R.rail - 0.4, rr = 1.25 + 0.35, DROP = 6.5, W = 8, a0 = 2.4, arcL = rr * a0;
    const drape = (u, out) => {   // u: 천 길이 방향 거리(0 = 트레이 안쪽 끝) → 중심선 점(x, y)
      if (u < arcL) { const a = a0 - u / rr; return out.set(cx + rr * Math.cos(a), cyR + rr * Math.sin(a)); }
      const d = u - arcL; return out.set(cx + rr + 0.35 * Math.sin(Math.min(1, d / DROP) * Math.PI) , cyR - d);
    };
    const cloth2 = (u0, u1, col, off) => {
      const geo = new THREE.PlaneGeometry(1, W, 18, 10), pos = geo.attributes.position, v = new THREE.Vector2(), v2 = new THREE.Vector2();
      for (let i = 0; i < pos.count; i++) {
        const fx = pos.getX(i) + 0.5, z = pos.getY(i), u = u0 + (u1 - u0) * fx;
        drape(u, v); drape(u + 0.05, v2); const nx = v2.y - v.y, ny = -(v2.x - v.x), nl = Math.hypot(nx, ny) || 1;
        const wave = 0.22 * Math.sin(z * 1.3 + u * 0.5) * clamp((u - arcL) / DROP, 0, 1);   // 늘어진 쪽으로 갈수록 주름
        const o = off + wave;
        pos.setXYZ(i, v.x + nx / nl * o, v.y + ny / nl * o + (u > arcL + DROP - 0.6 ? 0.25 * Math.sin(z * 2.1) : 0), z);
      }
      geo.computeVertexNormals();
      const mt = TM({ color: col }); mt.side = THREE.DoubleSide;
      const m = new THREE.Mesh(geo, mt); m.castShadow = true; addOutline(m, olT); g.add(m); return m;
    };
    cloth2(0, arcL + DROP, cloth, 0);
    cloth2(arcL + DROP - 2.2, arcL + DROP - 1.2, band, 0.05);   // 줄무늬
    scene.add(g);
    // 손에 든 수건: 공에 씌운 반구 조각(면을 촘촘히, 가장자리는 주름 물결로 처지게)
    const mt = TM({ color: cloth }); mt.side = THREE.DoubleSide;
    const cg = new THREE.SphereGeometry(BALL_R + 0.35, 36, 14, 0, Math.PI * 2, 0, 1.05), cp = cg.attributes.position, _c = new THREE.Vector3();
    for (let i = 0; i < cp.count; i++) {
      _c.fromBufferAttribute(cp, i); const r = _c.length(), th = Math.acos(clamp(_c.y / r, -1, 1)), ph = Math.atan2(_c.z, _c.x), e = (th / 1.05) ** 2;
      _c.multiplyScalar(1 + 0.07 * Math.sin(ph * 6) * e); _c.y -= 0.5 * e;   // 주름·처짐
      cp.setXYZ(i, _c.x, _c.y, _c.z);
    }
    cg.computeVertexNormals();
    const cap = new THREE.Mesh(cg, mt); cap.castShadow = true; cap.visible = false; addOutline(cap, olT); scene.add(cap);
    TWL.rest = g; TWL.cap = cap; TWL.z = slotZ(0) + 2;
    g.position.set(R.RX, 0, TWL.z);
  }
  const towelGrip = (z, out) => out.set(RET.RX - RET.side * 7.4, RET.rail + 2.3, z);   // 수건을 집고 내려놓는 손목 자리(볼러 쪽 가장자리)
  // 받침 칸: 0 = 볼러 쪽 끝, 하나에 공 지름만큼 후드 쪽으로
  const slotZ = i => RET.zS - i * (BALL_R * 2 + 0.3);
  // 공 중심(월드): 후드 속에서 올라와(0~0.45초) 레일을 타고 칸(zEnd)까지 굴러와(~1.3초) 살짝 튕겨요
  function retBall(t, zEnd, out) {
    const R = RET;
    const em = clamp(zEnd - R.zH, 4, 14);   // 후드에서 레일로 나오는 거리
    if (t < 0.45) { const ky = easeOut(clamp(t / 0.3, 0, 1)), kz = (t / 0.45) ** 2; return out.set(R.RX, R.rail - 2 + (R.cy - R.rail + 2) * ky, R.zH + em * kz); }
    const k = easeOut(clamp((t - 0.45) / 0.85, 0, 1)), b = Math.sin(clamp((t - 1.3) / 0.25, 0, 1) * Math.PI) * 1.2;
    return out.set(R.RX, R.cy, R.zH + em + (zEnd - R.zH - em) * k - b);
  }
  /* 줍기 단계(2026-12-03 2차 「공 올라오고 고를 때 공 고르는 UI · 리턴기에 보유 공 모두 · 고른 공을 들고 · 부드럽게」)
     come  : 던진 공이 올라와 굴러오는 동안 리턴기 앞으로 걸어가요(1.5초). 다시 고르기(repick)면 공은 이미 받침에
     choose: 가방에 공이 둘 이상이면 고르기 UI(게임 쪽 #rackPick)를 띄우고 고를 때까지 기다려요(숨쉬기·공 보기)
     take  : 고른 공 칸 앞으로 옮겨 서며 숙여 잡고 → 일어서기 → 서는 곳으로 걷기 → 어드레스 */
  // 고수 방식(2026-12-03 대표님 「볼링공 닦는 모션을 고수 모션 참고해서」, 참고 영상 「볼링공 닦는 유형 -고수-」: 한 손으로 가볍게 공을 들고 공중에서 닦는다)
  // tw 수건 집기 → tgo 수건 쥔 채 고른 공 앞으로 → grab 두 손으로 공 양옆 감싸기 → up 가슴 앞으로 들어 올리기
  // → wipe 왼손으로 공을 공중에 받치고 돌려 가며 오른손 수건으로 닦기 끝 → drop 수건을 리턴기에 내려놓기 → give 공을 오른손으로 넘겨 들기 → walk 서는 곳 → end 어드레스
  const yawRet = () => -RET.side * Math.PI / 2;   // 리턴기 옆에 서서 리턴기를 보는 방향(왼쪽 리턴기 = π/2, -x를 봐요)
  const PUT_DOWN = 0.55, PUT_T = 1.0;
  const TK = { tw: 0.55, tgo: 0.95, grab: 1.25, up: 1.85, wipe: 3.0, drop: 3.45, give: 3.8, walk: 4.9, end: 5.3 }, COME = 1.5, BLEND = 0.45, WIPE_T = 0.55;   // WIPE_T 0.42→0.55(2026-12-04 「타올 더 부드럽게」)
  const TOWEL = P({ lean: 0.42, head: -0.2, shR: 0.7, abR: 0.1, elR: 0.5, shL: 0.15, abL: 0.12, elL: 0.45, hipR: 0.35, kneeR: 0.6, hipL: 0.35, kneeL: 0.6 });
  const REACH = P({ lean: 0.62, head: -0.15, shR: 1.0, abR: 0.02, elR: 0.3, shL: 1.0, abL: 0.02, elL: 0.3, hipR: 0.55, kneeR: 0.95, hipL: 0.55, kneeL: 0.95 });
  const HOLD = P({ lean: 0.06, head: -0.38, shR: 0.6, abR: 0.1, elR: 1.6, shL: 0.6, abL: 0.1, elL: 1.6, hipR: 0.04, kneeR: 0.08, hipL: 0.04, kneeL: 0.08 });   // 공을 가슴 앞에 들고 내려다봐요
  const TOSS = P({ lean: 0.36, head: -0.25, shR: 0.7, abR: 0.15, elR: 0.6, shL: 0.55, abL: 0.1, elL: 1.3, hipR: 0.3, kneeR: 0.45, hipL: 0.3, kneeL: 0.45 });     // 수건을 리턴기에 내려놓으며 살짝 숙여요
  const LOOKR = P({ lean: 0.12, head: -0.12, shR: 0.1, abR: 0.1, elR: 0.35, shL: 0.1, abL: 0.1, elL: 0.35, hipR: 0.03, kneeR: 0.07, hipL: 0.03, kneeL: 0.07 });
  // 걷는 다리·팔: 지나온 거리만큼 번갈아(무릎은 뒤로 갈 때 굽혀요). arms=0이면 공을 들고 있어 팔은 그대로
  function walkLegs(p, d, amp, arms = 1) {
    const ph = d * 0.36, s = Math.sin(ph) * amp;
    p.hipR += 0.34 * s; p.hipL -= 0.34 * s;
    p.kneeR += 0.4 * Math.max(0, -Math.cos(ph)) * amp; p.kneeL += 0.4 * Math.max(0, Math.cos(ph)) * amp;
    p.shR -= 0.16 * s * arms; p.shL += 0.16 * s * arms;
    p.lift += 0.5 * Math.abs(Math.sin(ph)) * amp;
    return p;
  }
  const _pb = new V3(), _pa = new V3();
  const RACK = { ids: [], meshes: [] };
  // 리턴기 받침의 공: 던진 공(roll)은 맨 끝(후드 쪽) 칸으로 굴러오고, 나머지는 그대로 받침에
  function rackFill(rollId) {
    let ids = []; try { ids = rackBag(); } catch (e) { }
    if (!ids.includes(curBall)) ids.push(curBall);
    if (rollId) { ids = ids.filter(i => i !== rollId); ids.push(rollId); }
    RACK.ids = ids.slice(0, 6);
  }
  // 받침 공 그리기: 볼러가 들고 있거나 굴러오는 공(= 게임 공, curBall)은 빼고
  function rackDraw(on) {
    if (!RET) return;
    const R = RET;
    RACK.ids.forEach((id, i) => {
      let m = RACK.meshes[i];
      if (!m) { m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), BMAT()); m.scale.setScalar(BALL_R); m.castShadow = true; try { addOutline(m, outlineBallMat); } catch (e) { } scene.add(m); RACK.meshes[i] = m; }
      if (m.userData.id !== id) { m.userData.id = id; try { m.material.map = ballTexOf(id); m.material.needsUpdate = true; setGloss(m.material, id); } catch (e) { } }
      m.visible = on && id !== curBall; m.position.set(R.RX, R.cy, slotZ(i));
    });
    for (let i = RACK.ids.length; i < RACK.meshes.length; i++) RACK.meshes[i].visible = false;
    if (TWL.rest) { TWL.rest.visible = on && !TWL.on; TWL.cap.visible = on && TWL.on; }
  }
  const slotOf = id => Math.max(0, RACK.ids.indexOf(id));
  function startPick(roll) {
    if (!roll && B.pick) return;
    rackFill(roll ? curBall : null);
    // 지금 방향을 리턴기 쪽(YAW_RET)에서 가장 가까운 같은 각도로 바꿔 짧은 쪽으로 돌아요. 만세는 리턴기 반대쪽(시계 방향)으로 돌아서
    // 리턴기로 갈 때 같은 방향으로 이어 돌아요(2026-12-03 「세레모니하고 리턴기로 돌아갈 때 반대로 돌아가지 않고 바로」)
    // 만세 중(덜 돌았어도)이면 시계 방향(각도가 줄어드는 쪽)으로만 이어 돌아요
    // 리턴기가 오른쪽(side +1)이면 모두 거울: 만세는 반시계로 돌았고 같은 방향(각도가 커지는 쪽)으로 이어 돌아요
    const T2 = Math.PI * 2, YR = yawRet(), sg = -RET.side, dy = root.rotation.y - YR, yaw0 = YR + (B.react === 'cheer' ? sg * ((((sg * dy) % T2) + T2) % T2) : dy - T2 * Math.round(dy / T2));
    const k = B.pick = { st: 'come', t: 0, roll, x0: root.position.x, z0: root.position.z, yaw0, from: B.last ? Object.assign({}, B.last) : null, id: null, T: COME, put: !roll };   // put: 볼 교체 — 들고 있던 공을 들고 가서 받침에 내려놓고 골라요
    // 리그에서 옆 레인으로 옮겨 오면: 걸어오지 않고 새 레인 리턴기 앞에 바로 서 있어요(2026-12-09 대표님 「내 캐릭터도 걸어서 레인 바꾸는 애니메이션 제거」)
    // TV 리플레이가 끝난 뒤(B.jump)도 같아요 — 걸어오는 시간(come) 없이 바로 공 고르기(2026-12-10 「리플레이가 끝났을 때는 캐릭터가 공 고르는 순간으로」)
    if (B.cross || B.jump) {
      if (B.jump) k.t = k.T;
      B.cross = B.jump = false;
      const px = RET.RX - RET.side * 17, pz = pickZ();
      root.position.x = k.x0 = px; root.position.z = k.z0 = pz; root.rotation.set(0, k.yaw0 = YR, 0); k.from = null;
    }
  }
  const pickZ = () => (slotZ(0) + slotZ(Math.max(0, RACK.ids.length - 1))) / 2 + 1;   // 받침 앞에 서는 자리(z)
  const angNear = (a, ref) => a - Math.PI * 2 * Math.round((a - ref) / (Math.PI * 2));
  // 꺾인 길 만들기: 점 [[x, z], …] → { way, segs, len } (wayAt에 넘겨요)
  function mkWay(pts) { const segs = []; let len = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); len += l; } return { way: pts, segs, len }; }
  const _wo = [0, 0, 0];
  // 꺾인 길(way) 위 거리 d의 자리 → out[x, z, 진행 방향 yaw]
  function wayAt(k, d, out) {
    for (let i = 0; i < k.segs.length; i++) {
      const l = k.segs[i];
      if (d <= l || i === k.segs.length - 1) { const a = k.way[i], b = k.way[i + 1], u = l > 0 ? clamp(d / l, 0, 1) : 1; out[0] = a[0] + (b[0] - a[0]) * u; out[1] = a[1] + (b[1] - a[1]) * u; out[2] = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); return out; }
      d -= l;
    }
    return out;
  }
  const _wa = [0, 0, 0];
  function pickNext() {
    const k = B.pick;
    if (k.st === 'come' && k.put) { k.st = 'put'; k.put = false; k.way = null; }
    else if (k.st === 'come' || k.st === 'put') { k.st = RACK.ids.length > 1 ? 'choose' : 'take'; if (k.st === 'take') k.id = curBall; k.way = null; }
    else if (k.st === 'choose') k.st = 'take';
    k.t = 0; k.xs = root.position.x; k.zs = root.position.z;
  }
  // 줍는 동안의 자세·위치 → { pose, x, z }
  function pickPose(PS, xA, zA) {
    const k = B.pick, R = RET, px = R.RX - R.side * 17, YAW = yawRet();
    const carry = Object.assign({}, PS.address), t = k.t;
    let pose, x, z, yaw = YAW;
    if (k.st === 'come' && k.way) {   // 옆 레인에서 리턴기 뒤를 돌아와요
      const e = ease(clamp(t / k.T, 0, 1)), d = k.L * e;
      wayAt(k, d, _wa); x = _wa[0]; z = _wa[1];
      const dt = Math.max(0, t - k.lt); k.lt = t;
      const hd = angNear(_wa[2], k.yc); k.yc += (hd - k.yc) * Math.min(1, dt * 7);   // 걷는 쪽으로 부드럽게 돌아요
      yaw = k.yc + (angNear(YAW, k.yc) - k.yc) * ease(clamp((e - 0.72) / 0.28, 0, 1));   // 마지막에 리턴기 쪽으로
      pose = walkLegs(Object.assign({}, LOOKR), d, Math.sin(Math.PI * Math.min(1, e * 1.05)) * clamp(d / 6, 0, 1));
      if (k.from) pose = mix(k.from, pose, ease(clamp(t / BLEND, 0, 1)));
    } else if (k.st === 'come') {
      const pz = pickZ(), e = ease(clamp(t / COME, 0, 1)), d = Math.hypot(px - k.x0, pz - k.z0) * e;
      x = k.x0 + (px - k.x0) * e; z = k.z0 + (pz - k.z0) * e;
      pose = k.put ? walkLegs(Object.assign({}, carry), d, Math.sin(Math.PI * Math.min(1, e * 1.1)) * clamp(d / 6, 0, 1), 0)   // 볼 교체: 공을 든 채로 걸어가요
        : walkLegs(Object.assign({}, LOOKR), d, Math.sin(Math.PI * Math.min(1, e * 1.1)) * clamp(d / 6, 0, 1));
      yaw = k.yaw0 + (YAW - k.yaw0) * ease(clamp(e / 0.75, 0, 1));   // 걷기 시작과 함께 바로 리턴기 쪽으로 돌아요
      if (k.from) pose = mix(k.from, pose, ease(clamp(t / BLEND, 0, 1)));   // 던진 뒤 자세에서 부드럽게 이어서
    } else if (k.st === 'put') {   // 숙여 들고 있던 공을 그 칸에 내려놓고 일어나요
      x = k.xs; z = k.zs;
      pose = t < PUT_DOWN ? mix(carry, REACH, ease(t / PUT_DOWN)) : mix(REACH, LOOKR, ease(clamp((t - PUT_DOWN) / (PUT_T - PUT_DOWN), 0, 1)));
    } else if (k.st === 'choose') {
      x = k.xs; z = k.zs; pose = Object.assign({}, LOOKR); pose.lean += Math.sin(B.t * 2.2) * 0.02; pose.head -= 0.08;
    } else {
      const sz = slotZ(slotOf(k.id)) + 1, tz = k.tz != null ? k.tz : (k.tz = TWL.z - 1);
      x = px; z = sz;
      if (t < TK.tw) {   // 수건 앞으로 옮겨 서며 숙여 오른손을 뻗어요
        const e0 = ease(t / TK.tw); x = k.xs + (px - k.xs) * e0; z = k.zs + (tz - k.zs) * e0;
        pose = walkLegs(mix(LOOKR, TOWEL, e0), Math.abs(tz - k.zs) * e0, 0.5 * (1 - e0) * clamp(Math.abs(tz - k.zs) / 6, 0, 1), 0);
      } else if (t < TK.tgo) {   // 수건을 들고 고른 공 칸 앞으로
        const e = ease((t - TK.tw) / (TK.tgo - TK.tw)); z = tz + (sz - tz) * e;
        pose = walkLegs(mix(TOWEL, REACH, e), Math.abs(sz - tz) * e, 0.4 * Math.sin(Math.PI * e) * clamp(Math.abs(sz - tz) / 6, 0, 1), 0);
      } else if (t < TK.grab) pose = Object.assign({}, REACH);   // 수건 쥔 채 두 손을 공 양옆으로
      else if (t < TK.up) pose = mix(REACH, HOLD, ease((t - TK.grab) / (TK.up - TK.grab)));   // 가슴 앞으로 들어 올려요
      else if (t < TK.wipe) { pose = Object.assign({}, HOLD); const a = (t - TK.up) / WIPE_T * Math.PI * 2; pose.lean += 0.02 * Math.sin(a); pose.twist += 0.03 * Math.cos(a); }
      else if (t < TK.drop) pose = mix(HOLD, TOSS, ease((t - TK.wipe) / (TK.drop - TK.wipe)));
      else if (t < TK.give) pose = mix(TOSS, carry, ease((t - TK.drop) / (TK.give - TK.drop)));
      else if (t < TK.walk) {
        const e = ease((t - TK.give) / (TK.walk - TK.give)), d = Math.hypot(xA - px, zA - sz) * e;
        x = px + (xA - px) * e; z = sz + (zA - sz) * e;
        pose = walkLegs(Object.assign({}, carry), d, Math.sin(Math.PI * e), 0);
        yaw = YAW * (1 - ease(clamp((t - TK.give) / (TK.walk - TK.give) * 1.2, 0, 1)));
      } else { x = xA; z = zA; pose = carry; yaw = 0; }
    }
    pose.yaw = yaw;
    return { pose, x, z };
  }
  // 줍는 동안 게임 공(curBall) 위치(월드): 굴러오는 공 → 받침 칸 → 잡는 순간부터 손으로
  function pickBall() {
    const k = B.pick, zc = slotZ(slotOf(curBall));
    if (k.st === 'come') return k.roll ? retBall(k.t, zc, _pb) : k.put ? null : _pb.set(RET.RX, RET.cy, zc);
    if (k.st === 'put') { if (k.t >= PUT_DOWN) return _pb.set(RET.RX, RET.cy, zc); anchor.getWorldPosition(_pb); return _pb.lerp(_pa.set(RET.RX, RET.cy, zc), ease(clamp(k.t / PUT_DOWN, 0, 1))); }   // 손에서 칸으로
    if (k.st === 'choose') return _pb.set(RET.RX, RET.cy, zc);
    if (k.t >= TK.give) return null;
    if (k.t >= TK.grab && k.bp) return _pb.copy(k.bp);   // 들어 올리기·공중에서 닦기·오른손으로 넘기기(towelTick이 계산)
    return _pb.set(RET.RX, RET.cy, zc);
  }

  // 리턴기에서 나온 공의 회전(게임 손 회전 handQ 앞에 곱하는 월드 회전): 레일을 굴러온 만큼 돌고, 닦을 때 왼손이 돌려 가며, 오른손에 넘길 때 원래대로
  const _QI = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qs = new THREE.Quaternion(), _AX = new V3(1, 0, 0), _rp = new V3();
  function pickQ() {
    const k = B.pick; if (!k) return null;
    if (!k.qr) k.qr = new THREE.Quaternion();
    if (k.st === 'come' && k.roll) { retBall(k.t, slotZ(slotOf(curBall)), _rp); k.qr.setFromAxisAngle(_AX, (_rp.z - RET.zH) / BALL_R); }   // 볼러 쪽(+z)으로 굴러요
    if (k.st !== 'take') return k.qr;
    const t = k.t;
    _qs.setFromAxisAngle(_UP, 2.4 * ease(clamp((t - TK.up) / (TK.wipe - TK.up), 0, 1))); _qp.copy(_qs).multiply(k.qr);
    if (t >= TK.drop) _qp.slerp(_QI, ease(clamp((t - TK.drop) / (TK.give - TK.drop), 0, 1)));
    return _qp;
  }
  // 수건·공·두 손(2026-12-03 고수 방식): 오른손 수건 집기 → 수건 쥔 채 두 손으로 공 양옆을 감싸 가슴 앞으로 →
  // 왼손 손바닥으로 공 밑·왼쪽을 받쳐 공중에 들고, 오른손 수건이 공 위·오른쪽을 원 그리며 문질러요(공은 왼손이 조금씩 돌려요) →
  // 수건을 닦은 공 칸 가장자리에 내려놓고 → 공을 오른손(드는 자리 anchor)으로 넘겨요
  const _anc = new V3(), _lat = new V3(), _bc = new V3(), _wr = new V3(), _n = new V3(), _s = new V3(), _sh = new V3(), _tg = new V3(), _tg2 = new V3(), _fw = new V3(), _hold = new V3(), _UP = new V3(0, 1, 0);
  function towelTick(k) {
    const t = k.t, R = RET, zc = slotZ(slotOf(k.id || curBall));
    _bc.set(R.RX, R.cy, zc);   // 받침 위 공 중심
    TWL.on = t >= TK.tw && t < TK.drop;
    if (t >= TK.drop && !k.dropped) { k.dropped = true; TWL.z = zc + 1; TWL.rest.position.z = TWL.z; }   // 닦은 공 칸 가장자리에 내려놓아요
    j.shR.getWorldPosition(_sh); j.shL.getWorldPosition(_s);
    _lat.copy(_sh).sub(_s); _lat.y = 0; _lat.normalize();                                  // 몸 오른쪽
    _fw.set(0, 0, -1).applyQuaternion(root.quaternion); _fw.y = 0; _fw.normalize();           // 몸 앞
    // 공중에서 받치는 자리: 두 어깨 가운데에서 앞으로 11, 아래로 10, 왼쪽으로 1.5인치(명치~가슴 높이). 가볍게 들고 있어 닦는 손 따라 조금 출렁여요
    _hold.copy(_sh).add(_s).multiplyScalar(0.5).addScaledVector(_fw, 11).addScaledVector(_UP, -10).addScaledVector(_lat, -1.5);
    if (t >= TK.up && t < TK.drop) _hold.y += 0.6 * Math.sin((t - TK.up) / WIPE_T * Math.PI * 2 + 1);
    anchor.getWorldPosition(_anc);   // 손 IK 전, 지금 자세의 공 드는 자리(오른손)
    k.bp = k.bp || new V3();
    if (t >= TK.grab) {
      if (t < TK.up) { const e = ease((t - TK.grab) / (TK.up - TK.grab)); k.bp.lerpVectors(_bc, _hold, e); k.bp.y += 2 * Math.sin(Math.PI * e); }
      else if (t < TK.drop) k.bp.copy(_hold);
      else k.bp.lerpVectors(_hold, _anc, ease(clamp((t - TK.drop) / (TK.give - TK.drop), 0, 1)));
    }
    const ballNow = t >= TK.grab ? k.bp : _bc;
    const sideAt = (sg, out) => { j['sh' + (sg > 0 ? 'R' : 'L')].getWorldPosition(_n); _n.sub(ballNow); _n.y = 0; _n.normalize(); return out.copy(_lat).multiplyScalar(sg).addScaledVector(_n, 0.35).addScaledVector(_UP, 0.15).normalize().multiplyScalar(BALL_R + 1.9).add(ballNow); };
    const wipeAt = (a, out) => out.copy(_UP).multiplyScalar(0.85).addScaledVector(_lat, 0.4 + 0.25 * Math.sin(a)).addScaledVector(_fw, 0.35 * Math.cos(a)).normalize().multiplyScalar(BALL_R + 1.6).add(ballNow);
    const under = out => out.copy(_lat).multiplyScalar(-0.5).addScaledVector(_UP, -0.85).addScaledVector(_fw, -0.1).normalize().multiplyScalar(BALL_R + 1.6).add(ballNow);
    // 오른손(수건)
    let wR = 0;
    const wa = (t - TK.up) / WIPE_T * Math.PI * 2;
    if (t < TK.tw) { wR = ease(clamp((t - (TK.tw - 0.35)) / 0.35, 0, 1)); towelGrip(TWL.z, _tg); }
    else if (t < TK.tgo) { wR = 1; towelGrip(TWL.z, _tg2); sideAt(1, _tg); _tg.lerpVectors(_tg2, _tg, ease((t - TK.tw) / (TK.tgo - TK.tw))); }
    else if (t < TK.up) { wR = 1; sideAt(1, _tg); }
    else if (t < TK.wipe) { wR = 1; wipeAt(wa, _tg); const e = ease(clamp((t - TK.up) / 0.25, 0, 1)); if (e < 1) { sideAt(1, _tg2); _tg.lerpVectors(_tg2, _tg, e); } }
    else if (t < TK.drop) { wR = 1; wipeAt((TK.wipe - TK.up) / WIPE_T * Math.PI * 2, _tg2); towelGrip(zc + 1, _tg); _tg.lerpVectors(_tg2, _tg, ease((t - TK.wipe) / (TK.drop - TK.wipe))); }
    else if (t < TK.give) { const e = ease((t - TK.drop) / (TK.give - TK.drop)); towelGrip(zc + 1, _tg2); sideAt(1, _tg); _tg.lerpVectors(_tg2, _tg, e); wR = 1 - e; }
    if (wR > 0) { handTo('R', _tg, wR); root.updateMatrixWorld(true); }
    // 왼손: 공 칸 앞에 서면 공 왼쪽을 감싸 함께 들고 → 일어서며 손바닥을 공 밑으로 → 오른손에 넘긴 뒤 0.3초 동안 원래 받치는 손 자리로(update가 이어받아요)
    const wL = t < TK.tgo - 0.25 || t >= TK.give + 0.3 ? 0 : ease(clamp((t - (TK.tgo - 0.25)) / 0.3, 0, 1));
    if (wL > 0) {
      if (t < TK.grab) sideAt(-1, _tg);
      else if (t < TK.up) { sideAt(-1, _tg2); under(_tg); _tg.lerpVectors(_tg2, _tg, ease((t - TK.grab) / (TK.up - TK.grab))); }
      else under(_tg);
      handTo('L', _tg, wL); root.updateMatrixWorld(true);
    }
    // 수건: 옮길 땐 손바닥 밑 가상 공(anchor) 위, 공을 잡고 닦는 동안엔 실제 공 위(손목 쪽을 향해), 내려놓으러 갈 땐 다시 손바닥으로
    if (TWL.on) {
      j.hdR.getWorldPosition(_wr); anchor.getWorldPosition(_tg2);
      const onBall = t < TK.tgo ? ease(clamp((t - (TK.tgo - 0.2)) / 0.2, 0, 1)) : t < TK.wipe ? 1 : 1 - ease(clamp((t - TK.wipe) / 0.15, 0, 1));
      _tg2.lerp(ballNow, onBall);
      _n.copy(_wr).sub(_tg2).normalize();
      // 부드럽게 따라가기(2026-12-04 「타올 더 부드럽게」): 처음 잡을 땐 바로, 그 뒤엔 위치·방향을 짧게 감쇠해 툭툭 꺾이지 않게
      _q.setFromUnitVectors(_UP, _n);
      const dt = k.twT == null ? 1 : clamp(t - k.twT, 0, 0.1), f = 1 - Math.exp(-dt * 22); k.twT = t;
      if (f >= 1) { TWL.cap.position.copy(_tg2); TWL.cap.quaternion.copy(_q); } else { TWL.cap.position.lerp(_tg2, f); TWL.cap.quaternion.slerp(_q, f); }
    }
  }

  /* ---- 다른 레인의 볼러(2026-12-03 대표님 「안쓰는 레인에도 리턴기 넣어주고, 거기서도 모르는 캐릭터가 볼링 치고 있도록」) ----
     내 캐릭터 모델을 복제해 유니폼 색만 바꾸고, 같은 자세 계산(apply → 관절 j)을 빌려 복제 모델 뼈로 옮겨요(내 볼러는 그 뒤 update에서 다시 계산).
     공·핀은 그림만(물리 없음). 자리는 레인 기준(lx)이라 리그에서 세상을 옮겨도 이어져요.
     순서: 어드레스 → 백스윙·스텝 → 포워드·릴리스(공이 훅을 그리며 굴러가 핀을 쓰러뜨림) → 팔로스루·지켜보기 → 리턴기로 가서 공 집기 → 서는 곳 */
  const NPC_KIT = [{ shirt: '#1d4f9c', sleeve: '#183f7c', trim: '#ffd23a', shorts: '#2a2f3a' }, { shirt: '#a8322e', sleeve: '#8c2826', trim: '#f2f2f2', shorts: '#33302c' },
    // 대회(2026-12-09 「모든 레인 사람 꽉꽉」): 볼러·기다리는 사람이 늘어나서 색을 더
    { shirt: '#2f8a4e', sleeve: '#256e3e', trim: '#f2f2f2', shorts: '#2a2f3a' }, { shirt: '#e0a21c', sleeve: '#b9820f', trim: '#1b1026', shorts: '#33302c' },
    { shirt: '#6b3fa0', sleeve: '#55307f', trim: '#ffd23a', shorts: '#2a2f3a' }, { shirt: '#f2f2f2', sleeve: '#d9d9de', trim: '#1d4f9c', shorts: '#3a3f52' },
    { shirt: '#1f9fb0', sleeve: '#187f8d', trim: '#f2f2f2', shorts: '#33302c' }, { shirt: '#d4507a', sleeve: '#b03e63', trim: '#f2f2f2', shorts: '#2a2f3a' }];
  const NPC_ST = ['cranker', 'classic', 'thumbless'];
  const NPC_LEAVE = [[10], [7], [4], [6, 10], [8], [2, 4, 5]];
  const NT = { back: 1.25, fwd: 0.42, after: 3.6, ret: 1.8, grab: 1.1, walk: 1.8 };
  const NPCS = [], NRET = []; let npcSrc = null, bodyLook = null, npcLanes = [], npcRets = [];
  function npcBodyMat(src, K) {
    const { RU, recolor } = bodyLook.PM.mkRecolor(THREE);
    for (const k in bodyLook.RU) { const a = bodyLook.RU[k] && bodyLook.RU[k].value; if (!RU[k]) continue; if (a && a.copy && RU[k].value && RU[k].value.copy) RU[k].value.copy(a); else RU[k].value = a; }
    RU.uShirt.value.set(K.shirt); RU.uSleeve.value.set(K.sleeve); RU.uTrim.value.set(K.trim); RU.uShorts.value.set(K.shorts);
    const m = new THREE.MeshToonMaterial({ map: src.map, gradientMap: ramp });
    m.onBeforeCompile = mdLit(sh => { clothShade(sh); recolor(sh); inShade(sh); }); m.customProgramCacheKey = () => 'bwBody';
    return m;
  }
  function mkNpc(i) {
    const r = new THREE.Group(); r.name = 'npcBowler';
    const box = new THREE.Group(); box.rotation.y = Math.PI / 2; box.scale.setScalar(GS);
    const sc = SkeletonUtils.clone(npcSrc); box.add(sc); r.add(box);
    const bones = {}, K = NPC_KIT[i % NPC_KIT.length];
    sc.traverse(o => {
      if (o.isBone) bones[o.name] = o;
      if (o.isMesh) { o.frustumCulled = false; if (o.isSkinnedMesh && o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey() === 'bwBody') o.material = npcBodyMat(o.material, K); }
    });
    for (const m of glb.maps) if (bones[m.b.name]) bones[m.b.name].userData.m = m;
    // 대회 최적화(2026-12-09): 다른 레인 사람은 레이어 1 — 본 화면에만 그리고 그림자 지도·레인 반사 그림에는 안 그려요(그림자 조명은 핀 덱 쪽이라 원래 안 보였어요)
    r.traverse(o => { o.layers.set(1); if (o.isMesh) o.castShadow = false; });
    try { camera.layers.enable(1); } catch (e) { }
    scene.add(r);
    const bag = npcBag(i), balls = { [bag[0]]: npcBallMesh(bag[0]) };   // 나머지 가방 공은 리턴기에 처음 놓을 때 만들어요(기다리는 사람은 안 만듦)
    return { i, root: r, bones, sz: KS * (0.96 + 0.05 * (i % 3)), ball: balls[bag[0]], bag, balls, cur: bag[0], st: NPC_ST[i % NPC_ST.length], ph: 'addr', t: 0, wait: 0.8 + i * 2.6, bx: 8 + i * 3, roll: null, pins: null, pt: 0 };
  }
  /* 봇 가방(2026-12-10 대표님 「봇들도 공 여러 개를 리턴기에 놓고 원하는 공 들도록 · 지금은 공을 들면 색이 바뀜」)
     스트라이크 공(aiThrowFor의 reactive) · 스페어 공(spare 하드볼) · 장식 공 하나를 리턴기 받침에 두고, 다음 투구 공(npcPlan)을 그 칸에서 집어요 */
  function npcBag(i) { const d = Object.keys(BALLS).filter(b => b !== 'reactive' && b !== 'spare' && !BALLS[b].cup); return ['reactive', 'spare', d[(i * 7 + 3) % d.length]].filter(b => BALLS[b]); }
  function npcBallMesh(id) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), BMAT()); m.scale.setScalar(BALL_R); m.castShadow = true; m.visible = false;
    try { addOutline(m, outlineBallMat); } catch (e) { }
    try { m.material.map = ballTexOf(id); m.material.needsUpdate = true; setGloss(m.material, id); } catch (e) { }
    scene.add(m); return m;
  }
  function npcUse(n, id) {   // 손에 들 공 바꾸기(전에 들던 공은 받침 자기 칸으로)
    if (!BALLS[id]) return; if (!n.bag.includes(id)) n.bag.push(id);
    if (!n.balls[id]) n.balls[id] = npcBallMesh(id);
    if (n.cur === id) return; const old = n.ball; n.cur = id; n.ball = n.balls[id]; n.ball.quaternion.identity(); n.ball.visible = old.visible; old.quaternion.identity();
  }
  const npcSlot = (n, id) => slotZ(Math.max(0, n.bag.indexOf(id)));
  function npcRackDraw(n, L, on) {   // 받침의 다른 가방 공(손에 든 공·굴러가는 공 = n.ball 은 npcStep이 그려요)
    for (const id of n.bag) { if (id === n.cur) continue; if (!n.balls[id]) { if (!on) continue; n.balls[id] = npcBallMesh(id); } const m = n.balls[id]; m.visible = on && !!RET; if (m.visible) m.position.set(L.rx, RET.cy, npcSlot(n, id)); }
  }
  function npcRetarget(n) {
    for (const m of glb.maps) rlQuat(j[m.drv], m.D);
    const H = n.bones.Hip;
    _w2.copy(glb.hipRest); _w2.y += j.pelvis.position.y - glb.pelvisRest; _w2.x += j.pelvis.position.x;
    H.position.copy(_w2.applyMatrix4(glb.hipInv));
    solveBone(H, glb.topRL);
  }
  /* ---- 다른 레인도 진짜 물리(2026-12-03 「항상 치는 게 다르게, 핀 액션도」): 볼러마다 따로 물리 세계(PHYS.create)를 두고
     AI 투구 만들기(aiThrowFor)로 매번 다른 줄·속도·회전을 골라 굴려요. 핀이 서로 부딪혀 튀는 건 내 레인과 같은 계산.
     첫 공에 남으면 다음은 스페어(남은 핀 노림), 끝나면 핀세터가 쓸고 새로 세워요(「다른 레인도 핀세터」) */
  const NPC_LV = [4, 5];
  const NPC_STEPS = 8;   // 옆 레인 물리: 한 프레임에 최대 8스텝(1/240초씩 = 30fps까지는 제 속도). 전에는 30스텝까지 따라잡아 느린 프레임이 더 느려졌어요
  const NPC_PHYS = 3;   // 진짜 물리는 앞의 3명까지(대회에서 볼러가 5명으로 늘어도 휴대폰 부담을 줄여요). 나머지는 그림 방식
  function npcSimOk() { try { return !!RAP && typeof aiThrowFor === 'function'; } catch (e) { return false; } }
  function npcSim(n) {
    if (n.S) return n.S;
    const S = PHYS.create(RAP);
    const pk = session && PATTERNS[session.pattern] ? session.pattern : 'house';
    PHYS.fillOil(S.oil, PATTERNS[pk]);
    S.rackFull(); for (const p of S.pins) p.body.sleep();
    n.S = S; n.rack = null; return S;
  }
  // 다음 투구 고르기(공을 들어 올린 뒤): 첫 공은 가끔 일부러 흐트러지게(keep), 스페어는 남은 핀을 노려요. 스타일마다 회전·속도를 조금씩
  function npcPlan(n) {
    if (!npcSimOk() || n.i >= NPC_PHYS) { n.shot = null; npcUse(n, n.bag[0]); return; }
    const rack = n.rack || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], spare = !!n.rack;
    const keep = spare ? (Math.random() < 0.25 ? 1 : 0) : Math.random() < 0.25 ? 1 : 0;
    const sh = aiThrowFor(rack, keep, null, NPC_LV[n.i % NPC_LV.length], 1, spare);
    const P = sh.p;   // 줄·속도·회전·축은 aiThrowFor가 매번 무작위로(스타일별로 회전을 더 바꾸면 포켓을 자주 놓쳐서 그대로 둬요)
    n.shot = sh; n.bx = sh.aim.x;
    npcUse(n, sh.ball);
  }
  function npcThrow(n) {
    const S = npcSim(n), sh = n.shot;
    S.throw(sh.p, BALLS[sh.ball]);
    n.sim = { st: { rollT: 0, doneT: 0, quietT: 0 }, acc: 0, n0: S.pins.length };
    n.roll = { phys: true };
    for (const p of S.pins) p.body.wakeUp();
  }
  // 물리 한 프레임: 공·핀 메시를 맞춰요(핀 메시 순서 = 핀 번호 1~10, 레인 그룹 안 좌표)
  function npcSimTick(n, L, rdt) {
    const S = n.S, R = n.sim; if (!S || !R) return;
    R.acc += Math.min(rdt, 0.1);
    let k = 0, done = false;
    while (R.acc >= PHYS.DT && k < NPC_STEPS) {
      S.step(); npcSound(n, L, S); S.events.length = 0; R.acc -= PHYS.DT; k++;
      R.st.rollT += PHYS.DT;
      if (rollEndCheck(S, R.st, PHYS.DT)) { done = true; break; }
    }
    if (k >= NPC_STEPS) R.acc = Math.min(R.acc, PHYS.DT);   // 못 따라가면 옆 레인만 살짝 느리게
    npcPinSync(n, L);
    if (n.roll && S.ball) {
      const t = S.ball.body.translation(), q = S.ball.body.rotation(), d = -t.z / IN;
      n.ball.position.set(L.lx + t.x / IN, t.y / IN, t.z / IN); n.ball.quaternion.set(q.x, q.y, q.z, q.w);
      n.ball.visible = d < lane.deckEnd + 6 && t.y > PHYS.PIT_Y;
      if (S.ball.state === 'pit' || d > lane.deckEnd + 14) { n.roll = null; n.ball.visible = false; n.ball.quaternion.identity(); }
    }
    if (done) {
      n.sim = null; n.roll = null;
      const up = S.pins.filter(p => S.pinStanding(p)).map(p => p.id).sort((a, b) => a - b);
      const first = R.n0 === 10 && !n.rack;
      n.rack = first && up.length ? up : null;   // 첫 공에 남으면 다음은 스페어, 아니면 새 10핀
      if (!n.rack) n.fdone = true;   // 한 프레임 끝(스트라이크·두 번째 공) — 리그 상대는 레인 교대까지 기다려요
      npcPsStart(n, n.rack ? 'respot' : 'full');
    }
  }
  // 옆 레인 소리(작게): 공이 레인에 닿을 때 · 핀에 처음 맞을 때 크게 · 핀끼리 부딪힐 때 (한 프레임에 몇 개만)
  function npcSound(n, L, S) {
    if (!S.ball || !S.events.length || typeof audio === 'undefined' || !audio.farHit) return;
    const R = n.sim, bh = S.ball.body.collider(0).handle, now = performance.now();
    for (const e of S.events) {
      if (e.type !== 'force') continue;
      const isBall = e.c1 === bh || e.c2 === bh, pin = S.pins.find(p => p.col.handle === (isBall ? (e.c1 === bh ? e.c2 : e.c1) : e.c1));
      if (!pin) { if (isBall && !R.land && e.f > 3000) { R.land = true; audio.farThunk(L.lx); } continue; }
      const x = L.lx + pin.body.translation().x / IN;
      if (isBall && !R.hit) { R.hit = true; R.lastS = now; audio.farHit(clamp(e.f / 30000, 0.05, 1), x); continue; }
      if (now - (R.lastS || 0) < 35) continue;
      R.lastS = now; audio.farClack(isBall ? clamp(e.f / 30000, 0.05, 1) : clamp(e.f / 6000, 0.03, 1), x);
    }
  }
  function npcPinSync(n, L) {
    const S = n.S, P = L.pins; if (!S || !P) return;
    const live = new Set();
    for (const p of S.pins) {
      const m = P.children[p.id - 1]; if (!m) continue;
      const t = p.body.translation(), q = p.body.rotation();
      m.position.set(t.x / IN, t.y / IN, t.z / IN); m.quaternion.set(q.x, q.y, q.z, q.w);
      m.visible = t.y > PHYS.PIT_Y - 0.1; live.add(p.id);
    }
    P.children.forEach((m, i) => { if (!live.has(i + 1)) m.visible = false; });
  }
  // 핀세터: 내 레인 것(psRake·psTable)을 복제해 그 레인 위에서 같은 순서로 움직여요(소리 없음)
  function npcPsStart(n, next) {
    const L = n.L; if (!L || !L.pins || !psRake || !psTable) { npcPsFinish(n, next); return; }
    if (!n.rake) {
      n.rake = psRake.clone(); n.table = psTable.clone(); scene.add(n.rake, n.table);
      n.tpins = {}; for (let i = 1; i <= 10; i++) n.tpins[i] = n.table.children[psTable.children.indexOf(psTablePins[i])];
    }
    const S = n.S, lift = [], dead = [];
    L.pins.children.forEach((m, i) => {
      if (!m.visible) return;
      const p = S && S.pins.find(q => q.id === i + 1);
      const rec = { m, x: m.position.x, h: m.position.y, y: -m.position.z, q: m.quaternion.clone(), vh: 0, spin: (Math.random() - 0.5) * 3 };
      if (next !== 'full' && p && S.pinStanding(p)) lift.push(rec); else dead.push(rec);
    });
    const P = lift.length
      ? { rd: [0, 0.28], td1: [0.22, 0.58], tu1: [0.7, 1.0], sw: [1.0, 1.5], sr: [1.5, 1.82], td2: [1.8, 2.16], tu2: [2.26, 2.56], ru: [2.42, 2.7] }
      : { rd: [0, 0.28], sw: [0.3, 0.8], sr: [0.8, 1.1], td2: [1.02, 1.42], tu2: [1.52, 1.82], ru: [1.68, 1.96] };
    n.ps = { T: -0.4 - Math.random() * 0.5, P, dur: (lift.length ? 2.7 : 1.96) + 0.05, lift, dead, full: next === 'full', next };
  }
  function npcPsFinish(n, next) {
    const S = n.S, L = n.L;
    if (n.rake) { n.rake.visible = false; n.table.visible = false; for (let i = 1; i <= 10; i++) n.tpins[i].visible = false; }
    n.ps = null;
    if (!S) return;
    if (next === 'full') S.rackFull(); else S.setPinState(pinsAfter(S));   // 서 있던 핀은 똑바로 다시 세워요
    for (const p of S.pins) p.body.sleep();
    if (L) npcPinSync(n, L);
  }
  function npcPsTick(n, L, rdt) {
    const X = n.ps; if (!X) return;
    X.T += rdt; const T = X.T; if (T < 0) return;   // 공이 핏에 떨어지고 잠깐 뒤에 내려와요
    if (T > X.dur) { npcPsFinish(n, X.next); return; }
    const P = X.P, DY = PHYS.PIN_SPOTS[10][1];
    const yFront = lane.headY - 9, yBack = lane.deckEnd + 14, yTable = lane.headY + DY / 2;
    const down = psSeg(T, ...P.rd) - psSeg(T, ...P.ru), sweep = psSeg(T, ...P.sw) - psSeg(T, ...P.sr), ry = lerp(yFront, yBack, sweep);
    n.rake.visible = true; n.rake.position.set(L.lx, lerp(46, 0.3, down), -ry);
    const HUP = 62, HGRAB = PIN_H + 0.6, HSET = PIN_H + 0.2;
    let th = HUP, carry = 0;
    if (P.td1) {
      const d1 = psSeg(T, ...P.td1), u1 = psSeg(T, ...P.tu1);
      if (T < P.tu1[1]) { th = lerp(HUP, HGRAB, d1); th = lerp(th, HUP - 18, u1); carry = u1 > 0 ? th - HGRAB : 0; }
      else { th = HUP - 18; carry = th - HGRAB; }
    }
    const d2 = psSeg(T, ...P.td2), u2 = psSeg(T, ...P.tu2);
    if (T >= P.td2[0]) { const from = P.td1 ? HUP - 18 : HUP; th = lerp(from, HSET, d2); th = lerp(th, HUP, u2); carry = T < P.tu2[0] ? th - HSET : 0; }
    n.table.visible = th < HUP - 0.5; n.table.position.set(L.lx, th, -yTable);
    for (const r of X.lift) { r.m.position.set(r.x, r.h + Math.max(0, carry), -r.y); r.m.quaternion.copy(r.q); }
    if (X.full) {
      const showNew = T >= P.td2[0] && T < P.tu2[0];
      for (let i = 1; i <= 10; i++) n.tpins[i].visible = showNew;
      if (T >= P.tu2[0]) L.pins.children.forEach((m, i) => { const [x, y] = PHYS.PIN_SPOTS[i + 1]; m.visible = true; m.position.set(x, 0, -(LANE_LEN + y)); m.quaternion.identity(); });
    }
    const edge = ry + 3.6;
    for (const r of X.dead) {
      if (r.gone || (X.full && T >= P.tu2[0])) continue;
      if (sweep > 0 && r.y < edge && r.y > yFront - 30) { const push = edge - r.y; r.y = edge; r.m.rotateY(push * 0.02 * r.spin); }
      if (r.y > lane.deckEnd + 1) { r.vh -= 520 * rdt; r.h += r.vh * rdt; r.y += 30 * rdt; }
      r.m.position.set(r.x, r.h, -r.y);
      if (r.h < -26) { r.gone = true; r.m.visible = false; }
    }
  }
  // (물리를 못 쓰는 경우) 예전 그림: 훅을 그리며 포켓 쪽으로 굴러가요. 스트라이크 60%, 아니면 몇 개 남겨요
  function npcRelease(n, xs) {
    if (n.shot && npcSimOk()) { try { npcThrow(n); return; } catch (e) { console.warn('npc sim', e); n.S = null; n.shot = null; } }
    n.roll = { t: 0, xs, xp: 2.4 + (Math.random() - 0.5) * 3, T: 2.2 + Math.random() * 0.5, hit: false, d: BALL_START_Y };
    n.leave = Math.random() < 0.6 ? [] : NPC_LEAVE[Math.floor(Math.random() * NPC_LEAVE.length)];
    n.fdone = true;   // 그림 방식은 한 번 던지면 한 프레임
  }
  function npcPinsHit(n, P, xp) {
    if (!P) return;
    P.children.forEach((pm, i) => {
      if (!pm.userData.base) pm.userData.base = pm.position.clone();
      if (n.leave.includes(i + 1)) { pm.userData.fall = null; return; }
      const b = pm.userData.base, dx = b.x - xp + (Math.random() - 0.5) * 6, dz = Math.min(-2, b.z + LANE_LEN) * 0.6 - 4 - Math.random() * 4, l = Math.hypot(dx, dz) || 1;
      pm.userData.fall = { dx: dx / l, dz: dz / l, dist: 8 + Math.random() * 26, t0: -(b.z + LANE_LEN) / 260 + Math.random() * 0.05, ax: new V3(dz / l, 0, -dx / l) };   // 쓰러지는 쪽(dx, dz)으로 넘어가는 축   // 뒤 줄일수록 조금 늦게
    });
    n.pins = P; n.pt = 0;
  }
  function npcPinsTick(n, rdt) {
    if (!n.pins) return;
    n.pt += rdt;
    for (const pm of n.pins.children) {
      const f = pm.userData.fall; if (!f) continue;
      const k = easeOut(clamp((n.pt - f.t0) / 0.45, 0, 1)), b = pm.userData.base;
      pm.position.set(b.x + f.dx * f.dist * k, b.y, b.z + f.dz * f.dist * k);
      pm.quaternion.setFromAxisAngle(f.ax, 1.5 * k);
    }
  }
  function npcPinsReset(n) {
    if (!n.pins) return;
    for (const pm of n.pins.children) if (pm.userData.base) { pm.position.copy(pm.userData.base); pm.quaternion.identity(); pm.userData.fall = null; }
    n.pins = null;
  }
  const _np = new V3();
  function npcStep(n, L, rdt) {
    let t = n.t;
    const go = ph => { n.ph = ph; n.t = 0; t = 0; };
    if (n.ph === 'addr' && t >= n.wait && !n.ps && !n.sim && !npcHold(n)) go('back');   // 핀세터가 다 세울 때까지 기다려요 · 커티시(옆 레인이 먼저면 기다려요)
    if (n.ph === 'back' && t >= NT.back) go('fwd');
    if (n.ph === 'fwd' && t >= NT.fwd) { npcRelease(n, n.bx); go('after'); }
    const RXl = L.rx - L.lx, sN = Math.sign(RXl) || 1, px = RXl - sN * 17, pz = RET ? slotZ(0) - 4 : 72, faceRet = -sN * Math.PI / 2, zP = (RET ? slotZ(0) : 76) + 24;
    // 리그 상대(짝 레인, 대회): 한 프레임을 마치면 리턴기 뒤(zP)에서 기다렸다가, 내가 레인을 옮기면 걸어서 다른 레인으로 가요(pairSwap → xret)
    if (n.ph === 'after' && t >= NT.after) {
      n.from = { x: n.x, z: n.z }; n.park = !!(B.court && L.k === 1 && n.fdone);
      n.rw = n.park ? mkWay([[n.x, n.z], [px, zP], [RXl, zP]]) : null; n.retT = n.rw ? Math.max(NT.ret, n.rw.len / 55) : NT.ret;
      go('ret');
    }
    const toGrab = () => { n.bx = 6 + Math.random() * 9; n.pl0 = !!n.sim; npcPlan(n); go('grab'); };   // 고를 공을 먼저 정해 그 칸에서 집어요
    if (n.ph === 'ret' && t >= (n.retT || NT.ret)) { if (!n.S) npcPinsReset(n); if (n.park) go('park'); else toGrab(); }
    if (n.ph === 'xret' && n.xw && n.xw.T && t >= n.xw.T) { n.xw = null; toGrab(); }
    if (n.ph === 'grab' && t >= NT.grab) { if (n.pl0) { const c = n.cur; npcPlan(n); if (n.cur !== c) npcUse(n, c); } n.wait = 1.2 + Math.random() * 3.5; go('walk'); }   // 집을 때 핀이 아직 덜 멈췄으면 남은 핀으로 다시 노려요(공은 이미 든 것)
    if (n.ph === 'walk' && t >= NT.walk) go('addr');
    const PS = POSES[n.st], off = relOff(n.st, 1);
    const zRel = -BALL_START_Y - off.z, zSt = zRel + APPROACH * KS, xA = n.bx - off.x;
    let pose, x = xA, z = zSt, yaw = 0, hold = true;
    if (n.ph === 'park') {   // 리턴기 뒤에서 레인을 보며 기다려요(공은 리턴기에)
      hold = false; x = RXl; z = zP;
      pose = Object.assign({}, WATCH); const br = Math.sin(B.t * 2 + n.i * 1.3) * 0.02; pose.lean += br; pose.elR += br; pose.elL += br;
    } else if (n.ph === 'xret') {   // 레인 교대: 지금 자리 → 리턴기 뒤로 돌아 → 새 레인 쪽 받침 앞(세상 좌표 길)
      hold = false;
      if (!n.xw.way) {
        const mx = RET ? RET.RX - RET.side * 17 : 1e9, F = [n.xw.fx, n.xw.fz], tx = L.lx + px;
        let x1 = F[0]; if (Math.abs(x1 - mx) < 16) x1 = mx + (x1 >= mx ? 16 : -16);   // 리턴기 앞에 막 선 내 볼러를 비켜 가요
        Object.assign(n.xw, mkWay([F, [x1, Math.max(F[1], zP)], [tx, zP], [tx, pz]]));
        n.xw.T = Math.max(1.2, n.xw.len / 50);
      }
      const e = clamp(t / n.xw.T, 0, 1), d = n.xw.len * ease(e), o = wayAt(n.xw, d, _wo);
      x = o[0] - L.lx; z = o[1];
      yaw = angNear(o[2], 0); yaw += (angNear(faceRet, yaw) - yaw) * ease(clamp((e - 0.75) / 0.25, 0, 1));
      pose = walkLegs(Object.assign({}, LOOKR), d, Math.sin(Math.PI * e) * clamp(d / 6, 0, 1));
    }
    else if (n.ph === 'addr') { pose = Object.assign({}, PS.address); const br = Math.sin(B.t * 2.2 + n.i * 1.7) * 0.02; pose.lean += br; pose.elR += br; }
    else if (n.ph === 'back') { const r = backPose(PS, ease(t / NT.back)); pose = r.pose; z = zSt + (zRel - zSt) * r.pr; }
    else if (n.ph === 'fwd') {
      const u = clamp(t / NT.fwd, 0, 1);
      if (u < 0.55) { const e = ease(u / 0.55); pose = mix(PS.top, PS.drive, e); z = zSt + (zRel - zSt) * (PR.top + (PR.drive - PR.top) * e); }
      else { const e = ease((u - 0.55) / 0.45); pose = mix(PS.drive, PS.release, e); z = zSt + (zRel - zSt) * (PR.drive + (1 - PR.drive) * e); }
      if (n.st === 'cranker') flickFwd(pose, u);
    } else if (n.ph === 'after') {
      hold = false; z = zRel - 2 * easeOut(clamp(t / 0.3, 0, 1));
      if (t < 0.38) { pose = mix(PS.release, PS.follow, easeOut(t / 0.38)); if (n.st === 'cranker') flickAfter(pose, t); }
      else if (t < 0.9) pose = mix(PS.follow, PS.finish, ease((t - 0.38) / 0.52));
      else if (t < 1.9) pose = Object.assign({}, PS.finish);
      else pose = mix(PS.finish, WATCH, ease(clamp((t - 1.9) / 0.7, 0, 1)));
      n.x = x; n.z = z;
    } else if (n.ph === 'ret') {   // 리턴기로 걸어가요(걷는 쪽을 보다가 리턴기 쪽으로)
      hold = false;
      if (n.rw) {   // 리그 상대가 한 프레임을 마치면: 리턴기 옆을 지나 뒤(기다리는 자리)로, 마지막엔 레인 쪽을 봐요
        const e = ease(clamp(t / n.retT, 0, 1)), d = n.rw.len * e, o = wayAt(n.rw, d, _wo);
        x = o[0]; z = o[1]; yaw = angNear(o[2], 0) * ease(clamp(e / 0.2, 0, 1)); yaw *= 1 - ease(clamp((e - 0.8) / 0.2, 0, 1));
        pose = walkLegs(Object.assign({}, LOOKR), d, Math.sin(Math.PI * e) * clamp(d / 6, 0, 1));
      } else {
      const f = n.from || { x: xA, z: zRel }, e = ease(clamp(t / NT.ret, 0, 1)), d = Math.hypot(px - f.x, pz - f.z) * e;
      x = f.x + (px - f.x) * e; z = f.z + (pz - f.z) * e;
      const hd = Math.atan2(-(px - f.x), -(pz - f.z)), fr = angNear(faceRet, hd);
      yaw = hd * ease(clamp(e / 0.25, 0, 1)); yaw += (fr - hd) * ease(clamp((e - 0.65) / 0.35, 0, 1)) * (e > 0.65 ? 1 : 0);
      pose = walkLegs(Object.assign({}, LOOKR), d, Math.sin(Math.PI * e) * clamp(d / 6, 0, 1));
      }
      pose = mix(WATCH, pose, ease(clamp(t / 0.4, 0, 1)));
    } else if (n.ph === 'grab') {   // 숙여 두 손으로 들어 올려요
      x = px; z = pz; yaw = faceRet;
      hold = t >= 0.55;
      pose = t < 0.55 ? mix(LOOKR, REACH, ease(t / 0.55)) : mix(REACH, PS.address, ease((t - 0.55) / 0.55));
    } else {   // 서는 곳으로
      const e = ease(clamp(t / NT.walk, 0, 1)), d = Math.hypot(xA - px, zSt - pz) * e;
      x = px + (xA - px) * e; z = pz + (zSt - pz) * e;
      yaw = faceRet * (1 - ease(clamp(e * 1.3, 0, 1)));
      pose = walkLegs(Object.assign({}, PS.address), d, Math.sin(Math.PI * e), 0);
    }
    pose.yaw = yaw;
    if (!n.vis) { n.root.position.set(L.lx + x, 0, z); n.root.rotation.y = yaw; if (hold) n.ball.visible = false; return; }   // 화면 밖: 자리만 옮기고 자세 계산은 건너뛰어요
    // 내 볼러의 관절·root를 잠깐 빌려 자세를 계산(이어서 내 볼러 update가 다시 덮어써요)
    root.position.set(L.lx + x, 0, z); root.scale.setScalar(n.sz);
    anchor.position.copy(ANC0); apply(pose); anchor.updateWorldMatrix(true, false);
    if (hold) {
      anchor.getWorldPosition(_np);
      if (n.ph === 'grab' && t < 1.0 && RET) { const e = ease(clamp((t - 0.55) / 0.45, 0, 1)); _w.set(L.rx, RET.cy, npcSlot(n, n.cur)); _np.lerp(_w, 1 - e); }
      n.ball.position.copy(_np); n.ball.visible = true;
    } else if (!n.roll && RET && (n.ph === 'ret' || n.ph === 'grab' || n.ph === 'park' || n.ph === 'xret')) { n.ball.position.set(L.rx, RET.cy, npcSlot(n, n.cur)); n.ball.visible = true; }   // 돌아온 공이 받침에
    npcRetarget(n);
    n.root.position.copy(root.position); n.root.rotation.y = yaw; n.root.scale.setScalar(n.sz);
  }
  /* ---- 커티시(2026-12-09 대표님 「커티시 적용」): 바로 옆 레인 사람이 어프로치에 올라가 던지는 중이면 기다려요.
     레인 자리 k(내 레인 0)가 1 차이면 옆 레인. 둘 다 준비됐으면 먼저 준비된 사람(같으면 앞 번호)이 먼저 */
  const onAppr = o => o.ph === 'back' || o.ph === 'fwd';
  const readyFor = o => o.ph === 'addr' && o.t >= o.wait && !o.ps && !o.sim ? o.t - o.wait : -1;
  function npcHold(n) {
    if (!B.court || !n.L || n.L.k == null) return false;
    if (Math.abs(n.L.k) === 1 && B.meUp && B.meUp()) return true;
    const mine = readyFor(n);
    return NPCS.some(o => o !== n && o.L && o.on && o.L.k != null && Math.abs(o.L.k - n.L.k) === 1 && (onAppr(o) || (readyFor(o) > mine || (readyFor(o) === mine && mine >= 0 && o.i < n.i))));
  }
  function neighborUp() { return !!B.court && NPCS.some(o => o.on && o.L && Math.abs(o.L.k) === 1 && onAppr(o)); }
  /* ---- 기다리는 사람(대회): 다른 쌍 리턴기 뒤에 둘씩 서서 레인을 봐요(숨쉬기·가끔 고개) */
  const CROWD = [];
  function idleTick(show) {
    const nI = B.crowd ? npcRets.length * 2 : 0;
    while (show && CROWD.length < nI) { try { const n = mkNpc(20 + CROWD.length); n.idle = true; n.ball.visible = false; CROWD.push(n); } catch (e) { console.warn('idle', e); B.crowd = false; return; } }
    const off = relOff('classic', 1), zA = -BALL_START_Y - off.z + APPROACH * KS;
    CROWD.forEach((n, i) => {
      const sgn = i & 1 ? 1 : -1, x = npcRets[i >> 1] + sgn * 15, z = zA + 34 + (i & 1) * 10, ph = B.t * 0.9 + i * 2.3;
      const on = show && i < nI && inView(x, z); n.root.visible = on; n.ball.visible = false; if (!on) return;
      const pose = Object.assign({}, WATCH); const br = Math.sin(B.t * 2 + i * 1.3) * 0.02; pose.lean += br; pose.elR += br; pose.elL += br;
      pose.yaw = -sgn * 0.25 + Math.sin(ph * 0.37) * 0.18;
      root.position.set(x, 0, z); root.scale.setScalar(n.sz);
      anchor.position.copy(ANC0); apply(pose); npcRetarget(n);
      n.root.position.copy(root.position); n.root.rotation.y = pose.yaw; n.root.scale.setScalar(n.sz);
    });
  }
  // 사람이 화면 안에 있는지(키 66인치 안팎을 감싸는 구, 넉넉히)
  const _fr = new THREE.Frustum(), _frM = new THREE.Matrix4(), _frS = new THREE.Sphere(new V3(), 48); let _frOk = false;
  function inView(x, z) { if (!_frOk) return true; _frS.center.set(x, 34, z); return _fr.intersectsSphere(_frS); }
  function npcRollTick(n, L, rdt) {
    const r = n.roll; if (!r) return;
    r.t += rdt;
    const u = clamp(r.t / r.T, 0, 1.6), head = LANE_LEN - 3;
    const dPrev = r.d; r.d = BALL_START_Y + (head - BALL_START_Y) * u;
    const xl = u <= 1 ? r.xs + (r.xp - r.xs) * Math.pow(u, 2.4) : r.xp - 1.5 * (u - 1);
    n.ball.position.set(L.lx + xl, BALL_R, -r.d); n.ball.visible = r.d < lane.deckEnd + 6;
    n.ball.rotateX(-(r.d - dPrev) / BALL_R);
    if (!r.hit && u >= 1) { r.hit = true; npcPinsHit(n, L.pins, r.xp); }
    if (r.d > lane.deckEnd + 14) n.roll = null;
  }
  function npcTick(rdt) {
    if (!glb || !npcSrc || !bodyLook || !anchor) return;
    try { camera.updateMatrixWorld(); _frM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_frM); _frOk = true; } catch (e) { _frOk = false; }
    if (RET) while (NRET.length < npcRets.length) { const g = RET.g.clone(); g.name = 'npcReturn'; scene.add(g); NRET.push(g); }
    NRET.forEach((g, i) => { g.visible = i < npcRets.length; if (g.visible) g.position.x = npcRets[i]; });
    const show = !!session && mode !== 'title' && mode !== 'menu' && mode !== 'boot';
    const keepP = root.position.clone(), keepY = root.rotation.y, keepS = root.scale.clone();   // 내 볼러 자리(줍기 시작·건너뛰기가 읽어요)는 그대로 돌려놔요
    while (show && NPCS.length < npcLanes.length) { try { NPCS.push(mkNpc(NPCS.length)); } catch (e) { console.warn('npc', e); npcSrc = null; return; } }
    NPCS.forEach((n, i) => {
      const L = npcLanes[i], on = show && !!L;
      n.on = on; n.root.visible = on; npcRackDraw(n, L, on); if (!on) { n.ball.visible = false; return; }
      n.t += rdt; n.L = L;
      n.vis = inView(n.root.position.x, n.root.position.z); n.root.visible = n.vis;
      if (!n.planned) { n.planned = true; npcPlan(n); }
      if (!n.roll || !n.roll.phys) { npcRollTick(n, L, rdt); if (!n.S) npcPinsTick(n, rdt); }
      npcSimTick(n, L, rdt); npcPsTick(n, L, rdt);
      npcStep(n, L, rdt);
    });
    idleTick(show);
    root.position.copy(keepP); root.rotation.y = keepY; root.scale.copy(keepS);
  }

  /* ---- 트리포 모델 입히기: 뼈대 회전을 모델 뼈로 옮겨요(볼러 기준 좌표에서 계산해 왼손 반전에도 그대로) ---- */
  const MAP = [
    ['spine', 'Waist'], ['neck', 'NeckTwist01'],
    ['shR', 'R_Upperarm', 'R_Forearm'], ['elR', 'R_Forearm', 'R_Hand'], ['hdR', 'R_Hand'],
    ['shL', 'L_Upperarm', 'L_Forearm'], ['elL', 'L_Forearm', 'L_Hand'], ['hdL', 'L_Hand'],
    ['hipR', 'R_Thigh', 'R_Calf'], ['knR', 'R_Calf', 'R_Foot'], ['ankR', 'R_Foot'],
    ['hipL', 'L_Thigh', 'L_Calf'], ['knL', 'L_Calf', 'L_Foot'], ['ankL', 'L_Foot'],
  ];
  const Q = THREE.Quaternion, _qa = new Q(), _qb = new Q();
  function rlQuat(o, out) { out.identity(); for (; o && o !== root; o = o.parent) out.premultiply(o.quaternion); return out; }
  /* ---- 맞드라이브 3D 「선수」 모습 (2026-12-03 대표님 「선수 + 맞드라이브 3D 머리·헤어·색 칠하기」) ----
     맞드라이브 테섭 p3d-stick.js 와 같은 방식: 툰 명암 + 옷 2단 명암 + 텍스처 보라·주황·흰 칸을 유니폼 색으로 다시 칠하기(p3d-parts.js mkRecolor)
     + 모델 머리를 숨기고 그 자리에 3D 카툰 머리(얼굴)·헤어·헤어밴드(p3d-parts.js mkParts)를 Head 뼈에 붙여요. 부품 파일(p3d-parts.js)은 맞드라이브 것을 그대로 복사.
     옷 색은 맞드라이브 기본 유니폼 t8(888TTC KOREA: 검정 상의, 흰 테두리, 반바지 #3a3f52 — 맞드라이브 partsSet 규칙 그대로) */
  // 2026-12-05 대표님 「유니폼 색깔별·맞드라이브 머리스타일 상점 출시」: 게임이 setLook 으로 KIT 을 바꿔요(모델 오기 전이면 KIT 만 바꿔 두고, 오면 그 값으로 칠해요)
  let lookRU = null, lookHair = null;
  const KIT = { shirt: '#0d0d0f', sleeve: '#141416', trim: '#f2f2f2', shorts: '#3a3f52', shoe: '#2c2f3d', shoeA: '#2c2f3d', shoeS: '#ece8f0', shoeX: 0, skin: '#fffaf2', hair: '#2a211e', hairId: 'hair:std', band: '#f2f2f2' };
  const ramp = (() => { const d = new Uint8Array([205, 205, 205, 255, 232, 232, 232, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  function clothShade(sh) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
  { vec3 c3 = diffuseColor.rgb; float mx = max(c3.r, max(c3.g, c3.b)), mn = min(c3.r, min(c3.g, c3.b));
    float ck = mix(.6, 1., smoothstep(.3, .5, mx > .02 ? (mx - mn) / mx : 0.)), nl = dot(normalize(normal), directionalLights[0].direction);
    outgoingLight *= mix(1., nl < -.05 ? .68 : (nl < .35 ? .85 : 1.), ck); }
  #endif
  #include <opaque_fragment>`);
  }
  // 2026-12-03 대표님 「머리 스타일 맞드라이브처럼」: 볼링장 조명(따뜻한 스포트·반구광)이 캐릭터에 그대로 먹어 머리가 갈색으로 번져 보였어요
  //   → 캐릭터 재질만 맞드라이브 선수 화면처럼 흰 주광 한 개 + 3단 툰(.8 · .91 · 1)으로 칠해요. 옷 2단 명암·머리 그늘(INKSH)도 같은 빛 방향(카메라 기준 왼쪽 위 앞)
  const MD_KEY = 'normalize(vec3(-.35, .55, .75))';
  // 신발(2026-12-10 상점 신발): 이 모델은 신발이 반바지와 같은 보라 칸이라 반바지 색으로 칠해졌어요 → 신발선 아래는 언제나 신발 칸(흰 칸 분기)으로 보내 신발 색 · 밑창 · 포인트 띠를 받게
  const shoeFix = sh => { sh.fragmentShader = sh.fragmentShader.replace('if (s > .3 && h > .62 && h < .92)', 'if (uShoeY > -1e8 && vY < uShoeY) { s = 0.; lum = uWhtL; }\n    if (s > .3 && h > .62 && h < .92)'); };
  const mdLit = f => sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ float kd = dot(normalize(normal), ${MD_KEY}); outgoingLight = diffuseColor.rgb * (kd < -.05 ? .8 : (kd < .35 ? .91 : 1.)); }\n#include <opaque_fragment>`);
    if (f) f(sh);
    sh.fragmentShader = sh.fragmentShader.replace(/directionalLights\[0\]\.direction/g, MD_KEY);
  };
  // 외곽선(2026-12-03 대표님 「캐릭터 외곽선 추가」): 법선 쪽으로 부풀린 먹색 뒷면. 맞드라이브는 모델 머리의 오목한 눈·입에 선이 비쳐 껐지만, 여기선 모델 머리를 숨기고 매끈한 구 머리를 써서 그 문제가 없어요
  const INK = 0x15141c;
  // 외곽선 두께(인치, 실제 크기): 공 외곽선과 같게 — 게임 공은 반지름 1 구에 0.07을 BALL_R배로 키워요(2026-12-03 대표님 「캐릭터 외곽선 두께를 공 외곽선 두께랑 통일」)
  const OUT = 0.07 * BALL_R;
  function inkHull(o, th) {
    const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    if (o.isSkinnedMesh) {
      m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed += normalize(objectNormal) * ' + th.toFixed(4) + ';'); };
      m.customProgramCacheKey = () => 'bwInkS' + th;
      const h = new THREE.SkinnedMesh(o.geometry, m); h.bind(o.skeleton, o.bindMatrix); h.frustumCulled = false; h.name = 'bwInk'; o.parent.add(h); return h;
    }
    const h = new THREE.Mesh(o.geometry, m); h.scale.setScalar(1 + th); h.frustumCulled = false; h.name = 'bwInk'; o.add(h); return h;
  }
  const inShade = sh => {
    sh.vertexShader = 'attribute float aIn;\nvarying float vIn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = aIn;');
    sh.fragmentShader = 'varying float vIn;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(.007, .006, .011), gl_FrontFacing ? smoothstep(.45, .55, vIn) : 1.);\n#include <opaque_fragment>');
  };
  // 반바지 가랑이 안쪽을 먹색으로 (맞드라이브 innerShade 그대로)
  function innerShade(o, hem) {
    const sk = o.skeleton, ga = o.geometry.attributes, pur = o.geometry.userData.pur, ys = ga.aY && ga.aY.array; if (!pur || !ys || !ga.normal) return;
    const pi = sk.bones.findIndex(b => b.name === 'Pelvis'); if (pi < 0) return;
    let bot = Infinity; for (let i = 0; i < ys.length; i++) if (pur[i] && ys[i] <= hem && ga.aPart.getX(i) === 3) bot = Math.min(bot, ys[i]); if (!isFinite(bot) || bot >= hem) return;
    const lo = bot - .1 * (hem - bot), px = new V3().setFromMatrixPosition(sk.boneInverses[pi].clone().invert()).x, p = new V3(), n = new V3(), nm = new THREE.Matrix3().getNormalMatrix(o.bindMatrix);
    let W = 0; for (let i = 0; i < ys.length; i++) if (ys[i] <= hem && ys[i] >= lo && ga.aPart.getX(i) === 3) W = Math.max(W, Math.abs(p.fromBufferAttribute(ga.position, i).applyMatrix4(o.bindMatrix).x - px)); if (W < 1e-6) return;
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, inn = new Float32Array(ys.length);
    for (let i = 0; i < ys.length; i++) { if (ys[i] > hem || ys[i] < lo || ga.aPart.getX(i) !== 3) continue;
      p.fromBufferAttribute(ga.position, i).applyMatrix4(o.bindMatrix); n.fromBufferAttribute(ga.normal, i).applyMatrix3(nm).normalize();
      const dx = p.x - px, zone = ss(.55, .2, Math.abs(dx) / W) * ss(.15, .6, (hem - ys[i]) / (hem - bot)), face = Math.max(-Math.sign(dx) * n.x, -n.y);
      inn[i] = Math.min(1, Math.max(0, face * 1.6)) * zone; }
    o.geometry.setAttribute('aIn', new THREE.BufferAttribute(inn, 1)); o.material.side = THREE.DoubleSide;
  }
  // 기본 얼굴(맞드라이브 drawFace 의 face:std, 힘 안 줄 때): 세로 타원 눈 + 웃는 입
  function drawFace(g, x, y, hr) {
    g.save(); g.lineCap = 'round'; g.fillStyle = '#111'; g.strokeStyle = '#111';
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(x + sd * hr * .36, y - hr * .05, hr * .11, hr * .15, 0, 0, 7); g.fill(); }
    const my = y + hr * .42, mw = hr * .26, cv = hr * .2; g.lineWidth = Math.max(1.5, hr * .07);
    g.beginPath(); g.moveTo(x - mw, my - cv * .3); g.quadraticCurveTo(x, my + cv, x + mw, my - cv * .3); g.stroke(); g.restore();
  }
  // 몸: 부위 표시(aPart) · 셔츠/반바지 경계(hemSplit) · 신발선(shoeLine) · 모델 머리 정점 숨기고 머리 틀 계산 (맞드라이브 prepBody 그대로)
  function mdBody(o, PM, RU) {
    const sk = o.skeleton, ga = o.geometry.attributes, n = ga.position.count, nm = sk.bones.map(b => b.name);
    const cls = nm.map(s => /Head/.test(s) ? 5 : /(Foot|Toe)/.test(s) ? 4 : /(Pelvis|Thigh|Calf)/.test(s) ? 3 : /Upperarm/.test(s) ? 2 : /(Waist|Spine|Clavicle)/.test(s) ? 1 : 0);
    const part = new Float32Array(n), hi = nm.indexOf('Head'), hv = [];
    for (let i = 0; i < n; i++) { let bw = -1, bb = 0, hw = 0; for (let c = 0; c < 4; c++) { const w = ga.skinWeight.getComponent(i, c), jj = ga.skinIndex.getComponent(i, c); if (w > bw) { bw = w; bb = jj; } if (jj === hi) hw += w; } part[i] = cls[bb] || 0; if (hw > .5) hv.push(i); }
    o.geometry.setAttribute('aPart', new THREE.BufferAttribute(part, 1));
    try { const im = o.material.map && o.material.map.image; if (im) { const h = PM.hemSplit(THREE, o.geometry, o.bindMatrix, im); if (h != null) { RU.uHem.value = h; innerShade(o, h); } } } catch (e) { }
    try { const sl = PM.shoeLine(THREE, o.geometry, o.bindMatrix); RU.uShoeY.value = sl == null ? -1e9 : sl; if (sl != null && PM.shoeLine.f0 < sl) RU.uShoeB.value = PM.shoeLine.f0; /* 신발 바닥 높이(밑창·띠 위치) — 안 넣으면 0이라 신발 전체가 밑창 색이었음 */ } catch (e) { RU.uShoeY.value = -1e9; }
    if (hi < 0 || hv.length < 20) return null;
    const HS_ = PM.headFit(THREE, hv.map(i => new V3().fromBufferAttribute(ga.position, i).applyMatrix4(o.bindMatrix))); if (!HS_) return null;
    const { c, r } = HS_, ci = c.clone().applyMatrix4(o.bindMatrixInverse), p = new V3();
    // 모델 머리 정점 숨기기는 새 머리를 다 붙인 뒤에만(hide) — 중간에 실패하면 원래 머리가 그대로 남게
    const hide = () => {
      for (const i of hv) if (p.fromBufferAttribute(ga.position, i).applyMatrix4(o.bindMatrix).distanceTo(c) < r * 1.2) ga.position.setXYZ(i, ci.x, ci.y, ci.z);
      ga.position.needsUpdate = true; o.geometry.boundingBox = null; o.geometry.boundingSphere = null;
    };
    const ib = sk.boneInverses[hi], bi = nn => sk.bones.findIndex(b => b.name === nn), bp = nn => new V3().setFromMatrixPosition(sk.boneInverses[bi(nn)].clone().invert());
    const rq = new Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(ib)), fw = bi('L_ToeBase') >= 0 && bi('L_Foot') >= 0 ? bp('L_ToeBase').sub(bp('L_Foot')) : new V3(0, 0, 1); fw.y = 0; fw.normalize();
    const Y = new V3(0, 1, 0).applyQuaternion(rq).normalize(), Z = fw.applyQuaternion(rq); Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    return { hide, lc: c.clone().applyMatrix4(ib), rl: r * new V3().setFromMatrixScale(ib).x, Y, Z, X: new V3().crossVectors(Y, Z) };
  }
  function mdLook(sc, bones, PM) {
    // 볼링 게임은 three 0.160 이라 맞드라이브 코드가 쓰는 getComponent 가 없어요 → getX~getW 로 같은 값(정규화 포함)
    const gc = function (i, c) { return c === 0 ? this.getX(i) : c === 1 ? this.getY(i) : c === 2 ? this.getZ(i) : this.getW(i); };
    for (const BA of [THREE.BufferAttribute.prototype, THREE.InterleavedBufferAttribute.prototype]) if (!BA.getComponent) BA.getComponent = gc;
    const { RU, recolor } = PM.mkRecolor(THREE);
    let HM = null, BASEC = null;
    sc.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const map = o.material.map; if (map) map.colorSpace = THREE.SRGBColorSpace;
      o.material = new THREE.MeshToonMaterial({ map, gradientMap: ramp });
      o.material.onBeforeCompile = mdLit(sh => { clothShade(sh); recolor(sh); shoeFix(sh); inShade(sh); }); o.material.customProgramCacheKey = () => 'bwBody';
      try { HM = mdBody(o, PM, RU); if (map && map.image) BASEC = PM.texStats(map.image); } catch (e) { HM = null; console.warn('bowler look', String(e && e.stack || e)); }
    });
    if (BASEC) {
      RU.uShirt.value.set(KIT.shirt); RU.uSleeve.value.set(KIT.sleeve); RU.uTrim.value.set(KIT.trim); RU.uShorts.value.set(KIT.shorts);
      RU.uShoe.value.set(KIT.shoe); RU.uShoeA.value.set(KIT.shoeA); RU.uShoeS.value.set(KIT.shoeS); RU.uShoeX.value = KIT.shoeX; RU.uSkin.value.set(KIT.skin);
      RU.uPurL.value = BASEC.p.l; RU.uOrgL.value = BASEC.o.l; RU.uWhtL.value = BASEC.w.l; RU.uRc.value = 1;
    }
    bodyLook = { PM, RU }; if (BASEC) lookRU = RU;   // 다른 레인 볼러의 유니폼 색을 다시 칠할 때 같은 값을 써요
    if (HM && bones.Head) {
      const pmat = (col, o = {}) => { const m = new THREE.MeshToonMaterial({ color: col, gradientMap: ramp, map: o.map || null, side: THREE.DoubleSide }); m.onBeforeCompile = m.userData.mdl = mdLit(clothShade); m.customProgramCacheKey = () => 'bwPart'; return m; };
      const HG = new THREE.Group(); HG.position.copy(HM.lc); HG.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(HM.X, HM.Y, HM.Z)); HG.scale.setScalar(HM.rl);
      try {
        // 12-03 대표님 「맞드라이브 기본 머리스타일로」: 맞드라이브는 12-01부터 헤어를 블렌더 모델(assets/p3d/hair/std.glb)로 그려요 → 같은 모델을 받아 써요
        //   부품 파일은 '/assets/p3d/...' 절대 주소로 받으니 게임 폴더 기준(./assets/p3d/...)으로 바꿔요. 모델이 오기 전·못 받으면 코드 헤어 그대로
        let reset = null;
        const load = u => { const p = new GLTFLoader().loadAsync(u.replace(/^\/assets\//, './assets/')); p.then(() => setTimeout(() => reset && reset(), 0), () => { }); return p; };
        const parts = PM.mkParts(THREE, pmat, { load, clone: o => SkeletonUtils.clone(o) }); HG.add(parts.root);
        const st = { hairId: KIT.hairId, hairCol: KIT.hair, band: KIT.band, skin: KIT.skin, faceKey: 'std', drawFace: (g, x, y, hr) => drawFace(g, x, y, hr) };
        // 머리카락 덩어리는 부품 파일이 재질 명암(INKSH·GHS)을 바꿔 끼워요 → 같은 맞드라이브 빛으로 한 번 더 감싸요(먹선 HULL은 그대로). 감싼 재질은 mdl 표시로 다시 안 감싸요
        // 머리 반지름(월드 인치) = 머리 틀 반지름 × Head 뼈 배율 ÷ 볼러 배율 × KS → 머리 공간(반지름 1)에서 외곽선 두께는 OUT / headW
        bones.Head.updateWorldMatrix(true, false); root.updateWorldMatrix(false, false);
        const headW = HM.rl * bones.Head.getWorldScale(new V3()).x / Math.abs(root.getWorldScale(new V3()).y) * KS, hairTh = (OUT / headW).toFixed(4);
        const dress = () => {
          parts.set(st);
          // 머리 모델 먹선(부품 파일 HULLM, 머리 공간 .028)을 공 외곽선 두께로
          HG.traverse(o => { const m = o.isMesh && o.material; if (!m || m.userData.bwOut || !m.customProgramCacheKey || m.customProgramCacheKey() !== 'hairHull3') return;
            const f = m.onBeforeCompile; m.onBeforeCompile = sh => { f(sh); sh.vertexShader = sh.vertexShader.replace('normalize(normal) * .028', 'normalize(normal) * ' + hairTh); };
            m.customProgramCacheKey = () => 'bwHairHull' + hairTh; m.userData.bwOut = 1; m.needsUpdate = true; });
          HG.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
          HG.traverse(o => { const m = o.isMesh && o.material; if (!m || !m.isMeshToonMaterial || m.onBeforeCompile === m.userData.mdl) return; const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = m.userData.mdl = mdLit(f); m.customProgramCacheKey = () => 'bwMd|' + k; m.needsUpdate = true; });
        };
        dress();
        inkHull(parts.head, OUT / headW);   // 머리(구) 외곽선. 머리카락 먹선은 dress()가 같은 두께로 바꿔요
        bones.Head.add(HG); HM.hide(); glbParts = parts;   // 새 머리가 다 만들어진 뒤에만 붙이고 원래 머리를 숨겨요
        reset = () => { try { dress(); } catch (e) { console.warn('bowler hair', String(e && e.stack || e)); } lookVer++; };   // lookVer: 꾸미기 미리보기가 복제를 새로 떠요
        lookHair = id => { st.hairId = id; reset(); };   // 머리 모델이 오면 다시 꾸며요(실패하면 코드 헤어 유지)
      } catch (e) { console.warn('bowler head', String(e && e.stack || e)); }   // 실패하면 새 머리는 버리고 모델 원래 머리 그대로
    }
  }
  let glbParts = null, lookVer = 0;
  /* ---- 꾸미기 창 미리보기(2026-12-05 대표님 「세련된 캐릭터 꾸미기 창」): 내 볼러 모델을 복제해 꾸미기 창 캔버스에 따로 그려요.
     재질은 원본과 같이 써서 옷 색은 바로 바뀌고, 머리를 바꾸면(lookVer) 복제를 새로 떠요. 자세는 다른 레인 볼러처럼 뼈대(j)를 빌려 서 있는 자세로 */
  const PV_POSE = P({ shR: 0.06, abR: 0.16, elR: 0.22, shL: 0.06, abL: 0.16, elL: 0.22, hipR: 0.02, adR: 0.05, adL: 0.05, head: -0.04 });
  const PV = { r: null, sc: null, cam: null, piv: null, bones: null, ver: -1, on: false, yaw: -0.42, vy: 0, drag: null, t: 0, raf: 0, cv: null };
  function pvPose(t) {
    const b = Math.sin(t * 1.9) * 0.5 + 0.5;   // 숨쉬기(어깨·팔이 아주 살짝)
    const p = Object.assign({}, PV_POSE, { lean: 0.015 * b, abR: PV_POSE.abR + 0.025 * b, abL: PV_POSE.abL + 0.025 * b, head: PV_POSE.head - 0.02 * b });
    const keepP = root.position.clone(), keepY = root.rotation.y, keepS = root.scale.clone();
    root.position.set(0, 0, 0); root.scale.set(1, 1, 1);
    apply(p); root.rotation.y = 0; root.updateMatrixWorld(true);
    for (const m of glb.maps) rlQuat(j[m.drv], m.D);
    const H = PV.bones.Hip;
    _w2.copy(glb.hipRest); _w2.y += j.pelvis.position.y - glb.pelvisRest; _w2.x += j.pelvis.position.x;
    H.position.copy(_w2.applyMatrix4(glb.hipInv)); solveBone(H, glb.topRL);
    root.position.copy(keepP); root.rotation.y = keepY; root.scale.copy(keepS);
  }
  function pvBuild() {
    if (PV.model) { PV.piv.remove(PV.model); PV.model = null; }
    const src = glb.box.children[0], keepUD = [];
    src.traverse(o => { if (o.isBone) { keepUD.push([o, o.userData]); o.userData = {}; } });   // 뼈 대응 표는 순환 참조라 복제 전에 잠깐 빼 둬요
    let sc; try { sc = SkeletonUtils.clone(src); } finally { for (const [o, u] of keepUD) o.userData = u; }
    const box = new THREE.Group(); box.rotation.y = Math.PI / 2; box.scale.setScalar(GS); box.add(sc);
    const bones = {}; sc.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });
    for (const m of glb.maps) if (bones[m.b.name]) bones[m.b.name].userData.m = m;
    PV.bones = bones; PV.model = box; PV.piv.add(box); PV.ver = lookVer;
  }
  function pvFrame(now) {
    if (!PV.on) return;
    PV.raf = requestAnimationFrame(pvFrame);
    const dt = Math.min(0.05, (now - (PV.last || now)) / 1000); PV.last = now; PV.t += dt;
    const cv = PV.cv; if (!cv.offsetParent) { PV.on = false; cancelAnimationFrame(PV.raf); return; }   // 창이 닫히면(다른 화면으로) 멈춰요
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (!glb) return;   // 모델이 아직 안 왔어요(오면 그려요)
    if (!PV.model || PV.ver !== lookVer) try { pvBuild(); } catch (e) { console.warn('preview', e); PV.on = false; return; }
    const pr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) { PV.r.setPixelRatio(pr); PV.r.setSize(w, h, false); PV.cam.aspect = w / h; PV.cam.updateProjectionMatrix(); }
    if (!PV.drag) { PV.yaw += PV.vy * dt; PV.vy *= Math.exp(-3 * dt); if (Math.abs(PV.vy) < 0.05) PV.yaw += (-0.42 + Math.sin(PV.t * 0.5) * 0.28 - PV.yaw) * (1 - Math.exp(-0.8 * dt)); }
    PV.piv.rotation.y = Math.PI + PV.yaw;
    pvPose(PV.t);
    PV.r.render(PV.sc, PV.cam);
  }
  function preview(cv) {
    if (!cv) { PV.on = false; cancelAnimationFrame(PV.raf); PV.last = 0; return; }
    if (PV.cv !== cv) {
      PV.cv = cv;
      if (PV.r) PV.r.dispose();
      PV.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' });
      PV.r.setClearColor(0x000000, 0); PV.r.outputColorSpace = renderer.outputColorSpace; PV.r.toneMapping = renderer.toneMapping; PV.r.toneMappingExposure = renderer.toneMappingExposure;
      PV.sc = new THREE.Scene(); PV.piv = new THREE.Group(); PV.sc.add(PV.piv);
      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-40, 80, 90); PV.sc.add(key, new THREE.AmbientLight(0xffffff, 0.6));
      PV.cam = new THREE.PerspectiveCamera(24, 1, 5, 2000); PV.cam.position.set(0, 40, 193); PV.cam.lookAt(0, 33, 0);
      const pt = e => e.touches ? e.touches[0].clientX : e.clientX;
      const down = e => { PV.drag = { x: pt(e), t: performance.now() }; PV.vy = 0; };
      const move = e => { if (!PV.drag) return; const x = pt(e), now = performance.now(), d = (x - PV.drag.x) * 0.012; PV.yaw += d; PV.vy = d / Math.max(0.008, (now - PV.drag.t) / 1000); PV.drag = { x, t: now }; if (e.cancelable) e.preventDefault(); };
      const up = () => { if (PV.drag && performance.now() - PV.drag.t > 80) PV.vy = 0; PV.drag = null; };
      cv.addEventListener('pointerdown', down); window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    }
    if (PV.on) return;
    PV.on = true; PV.last = 0; PV.raf = requestAnimationFrame(pvFrame);
  }
  function attachGlb(sc, PM) {
    const box = new THREE.Group(); box.name = 'bowlerModel';
    box.rotation.y = Math.PI / 2; box.scale.setScalar(GS);   // 모델 정면(+x) → 레인 쪽(-z)
    sc.position.set(0.0006, 0, 0.0064); box.add(sc); root.add(box);
    const bones = {};
    sc.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material.roughness = 0.75; o.material.metalness = 0; } } });
    if (!bones.Hip || MAP.some(m => !bones[m[1]])) { root.remove(box); console.warn('bowler: 모델 뼈 이름이 달라요'); return; }
    if (PM) try { mdLook(sc, bones, PM); } catch (e) { console.warn('bowler look', String(e && e.stack || e)); }   // 부품 파일을 못 불러오면 트리포 원래 모습(보라 옷) 그대로
    try { const sk = []; sc.traverse(o => { if (o.isSkinnedMesh && o.name !== 'bwInk') sk.push(o); }); for (const o of sk) inkHull(o, OUT / (GS * KS)); } catch (e) { console.warn('bowler ink', e); }   // 몸 외곽선(공 외곽선과 같은 약 0.3인치)
    try { npcSrc = SkeletonUtils.clone(sc); } catch (e) { npcSrc = null; console.warn('npc clone', e); }   // 다른 레인 볼러용 원본(뼈 대응 표 userData를 붙이기 전에 복제)
    // 기본 자세(A자)를 잴 때는 볼러를 원점·정면·오른손으로
    const keep = [root.position.clone(), root.rotation.y, root.scale.clone()];
    root.position.set(0, 0, 0); root.rotation.y = 0; root.scale.set(1, 1, 1);
    apply(P0); root.updateMatrixWorld(true);
    const pos = n => bones[n].getWorldPosition(new V3());
    const maps = [];
    for (const [drv, bn, child] of MAP) {
      const b = bones[bn], m = { drv, b, D: new Q(), A: new Q(), rest: b.getWorldQuaternion(new Q()) };
      if (child) {
        const dir = pos(child).sub(pos(bn)).normalize();
        const want = new V3(0, -1, 0);   // 뼈대의 팔·다리는 기본이 아래로 곧게
        m.A.setFromUnitVectors(dir, want);
      } else if (drv !== 'spine' && drv !== 'neck') m.A.copy(maps[maps.length - 1].A);   // 손·발은 바로 위 뼈와 같은 보정
      b.userData.m = m; maps.push(m);
    }
    const hipParent = bones.Hip.parent;
    glb = { box, bones, maps, top: hipParent, topRL: hipParent.getWorldQuaternion(new Q()), hipRest: pos('Hip'), hipInv: hipParent.matrixWorld.clone().invert(), pelvisRest: j.pelvis.position.y };
    root.position.copy(keep[0]); root.rotation.y = keep[1]; root.scale.copy(keep[2]);
    for (const m of fallback) m.visible = false;
    window.__bwGlb = true;
  }
  function solveBone(o, pRL) {
    const m = o.userData.m, rl = o.userData.rl || (o.userData.rl = new Q());
    if (m) { rl.copy(m.D).multiply(m.A).multiply(m.rest); o.quaternion.copy(_qa.copy(pRL).invert()).multiply(rl); }
    else rl.copy(pRL).multiply(o.quaternion);
    for (const c of o.children) if (c.isBone) solveBone(c, rl);
  }
  function retarget() {
    if (!glb) return;
    for (const m of glb.maps) rlQuat(j[m.drv], m.D);
    const H = glb.bones.Hip;
    _w2.copy(glb.hipRest); _w2.y += j.pelvis.position.y - glb.pelvisRest; _w2.x += j.pelvis.position.x;
    H.position.copy(_w2.applyMatrix4(glb.hipInv));
    solveBone(H, glb.topRL);
  }

  // 팔 방향을 몸(골반) 기준으로 정하고 상체 회전만큼 되돌려 어깨에 넣어요: 어깨를 열어도 공은 레인과 나란한 면에서 오르내려요(실제 스윙)
  const DOWN = new V3(0, -1, 0), _ad = new V3(), _aq = new Q(), _ab = new THREE.Matrix4(), _bx = new V3(), _by = new V3(), _bz = new V3();
  function armQ(J, a, b, side) {
    const cb = Math.cos(b);
    _ad.set(side * Math.sin(b), -Math.cos(a) * cb, -Math.sin(a) * cb);
    _aq.setFromUnitVectors(DOWN, _ad);
    J.quaternion.copy(j.spine.quaternion).invert().multiply(_aq);
  }
  function reach(G, h, k) { return G.L1 * Math.cos(h) + G.L2 * Math.cos(h - k); }
  function apply(p) {
    j.spine.rotation.set(-p.lean, p.twist, p.side);
    j.neck.rotation.set(p.head * 0.5 + p.lean * 0.35, -p.twist * 0.5 + p.look, 0);
    armQ(j.shR, p.shR, p.abR, 1); j.elR.rotation.set(p.elR, 0, 0); j.hdR.rotation.set(p.wrR, p.twR, 0);
    armQ(j.shL, p.shL, p.abL, -1); j.elL.rotation.set(p.elL, 0, 0); j.hdL.rotation.set(0, 0, 0);
    const sw = Math.atan2(p.sway, PELVIS_Y * 0.8);
    j.hipR.rotation.set(p.hipR, 0, 0.03 - p.adR + sw); j.knR.rotation.set(-p.kneeR, 0, 0); j.ankR.rotation.set(-(p.hipR - p.kneeR) * 0.85 - p.toeR, 0, 0);
    j.hipL.rotation.set(p.hipL, 0, -0.03 + p.adL + sw); j.knL.rotation.set(-p.kneeL, 0, 0); j.ankL.rotation.set(-(p.hipL - p.kneeL) * 0.85 - p.toeL, 0, 0);
    // 골반 높이: 더 긴(덜 굽힌) 다리가 바닥에 닿게
    const yR = reach(LEG.R, p.hipR, p.kneeR) * Math.cos(p.adR) + LEG.R.F * Math.cos(p.toeR * 0.6), yL = reach(LEG.L, p.hipL, p.kneeL) * Math.cos(p.adL) + LEG.L.F;
    j.pelvis.position.y = Math.max(yR, yL) * Math.cos(sw) + p.lift; j.pelvis.position.x = -p.sway;
    root.rotation.y = p.yaw;
  }
  // 릴리스 자세에서 손(공 중심)이 몸 기준점에서 얼마나 떨어져 있는지: 공이 파울 라인에서 나가도록 몸 위치를 맞춰요
  function relOff(st, hand) {
    const key = st + hand; if (relCache[key]) return relCache[key];
    const px = root.position.clone(), sx = root.scale.clone(), ry = root.rotation.y;
    root.position.set(0, 0, 0); root.scale.set(hand * KS, KS, KS); anchor.position.copy(ANC0);
    apply(POSES[st].release); root.updateMatrixWorld(true); anchor.getWorldPosition(_w);
    root.position.copy(px); root.scale.copy(sx); root.rotation.y = ry;
    return (relCache[key] = { x: _w.x, z: _w.z });
  }
  // 파울 선: 두 발끝 중 앞선 쪽이 선(z=0) 뒤 FOUL_GAP 안으로 들어오면 몸을 뒤로 물려요. 볼러 원점에서 발끝까지 거리를 돌려줘요
  function toeFront() {
    root.updateMatrixWorld(true);
    j.toeR.getWorldPosition(_w); let z = _w.z; j.toeL.getWorldPosition(_w); z = Math.min(z, _w.z);
    return z - root.position.z;
  }
  // 왼손을 공에 붙이는 간단한 2관절 IK(어드레스는 모두, 투핸드는 릴리스 직전까지)
  const _t = new V3(), _sp = new V3(), _t2 = new V3();
  // 팔꿈치는 아래·바깥·앞쪽을 향하게 정해(hint) 팔이 몸통을 뚫지 않고 가슴 앞으로 지나가요(투핸드: 앞으로 왔다가 공과 함께 뒤로)
  const ELH = new V3(-0.45, -1, -0.75).normalize(), _u = new V3(), _f = new V3(), _h = new V3(), _ql = new Q();
  const ELH_R = new V3(0.45, -1, -0.75).normalize();
  function leftHandTo(target, w) { handTo('L', target, w); }
  function handTo(k, target, w) {
    if (w <= 0.001) return;
    const UA = ARM[k].UA, FA = ARM[k].FA, sh = j['sh' + k], el = j['el' + k];
    j.spine.updateMatrixWorld(true);
    _t.copy(target); j.spine.worldToLocal(_t); _t.sub(sh.position);
    const L = Math.min(_t.length(), UA + FA - 0.05), tn = _t.clone().normalize();
    const elA = Math.PI - Math.acos(clamp((UA * UA + FA * FA - L * L) / (2 * UA * FA), -1, 1));
    const al = Math.acos(clamp((UA * UA + L * L - FA * FA) / (2 * UA * L), -1, 1));
    // 팔꿈치 힌트는 몸(골반) 기준 → 상체 좌표로
    _h.copy(k === 'L' ? ELH : ELH_R).applyQuaternion(_ql.copy(j.spine.quaternion).invert());
    _h.addScaledVector(tn, -_h.dot(tn)); if (_h.lengthSq() < 1e-6) _h.set(0, -1, 0); _h.normalize();
    _u.copy(tn).multiplyScalar(Math.cos(al)).addScaledVector(_h, Math.sin(al));
    _f.copy(tn).multiplyScalar(L).addScaledVector(_u, -UA); _f.addScaledVector(_u, -_f.dot(_u)); if (_f.lengthSq() < 1e-6) _f.copy(_h); _f.normalize();
    _by.copy(_u).negate(); _bz.copy(_f).negate(); _bx.crossVectors(_by, _bz);
    _ab.makeBasis(_bx, _by, _bz); _ql.setFromRotationMatrix(_ab);
    sh.quaternion.slerp(_ql, w);
    el.rotation.x += (elA - el.rotation.x) * w;
  }
  function reactPose(kind, t) {
    if (kind === 'cheer') {
      const hop = Math.max(0, Math.sin(t * 9)) * (t < 2.2 ? 1 : 0);
      return P({ yaw: Math.PI, lean: -0.08, shR: 2.85, abR: 0.45 + 0.15 * Math.sin(t * 9), elR: 0.15, shL: 2.85, abL: 0.45 + 0.15 * Math.sin(t * 9), elL: 0.15, head: 0.15, lift: hop * 7, kneeR: 0.12 + hop * 0.3, kneeL: 0.12 + hop * 0.3, hipR: 0.05, hipL: 0.05 });
    }
    if (kind === 'good') return P({ lean: 0.05, shR: 1.0, abR: 0.1, elR: 2.2 + 0.25 * Math.sin(t * 10) * (t < 1 ? 1 : 0), shL: 0.15, abL: 0.15, elL: 0.4, hipR: 0.05, kneeR: 0.1, hipL: 0.05, kneeL: 0.1 });
    return P({ lean: 0.3, head: -0.45, shR: 2.5, abR: 0.75, elR: 2.35, shL: 2.5, abL: 0.75, elL: 2.35, hipR: 0.05, kneeR: 0.12, hipL: 0.05, kneeL: 0.12 });
  }
  // 관전: 상대가 330ms마다 보내는 조준(st 스타일, hd 손잡이, sw 당김, ph 단계)을 부드럽게 이어 붙여요
  const SS = { cur: 0, depth: 0, phase: '' };
  function specSwing(rdt) {
    const d = specAim, ph = d && (d.ph || (d.sw > 0 ? 'back' : ''));   // 구버전·AI 상대는 ph 없이 sw만 보내요
    if (!d || !(d.sw > 0) || !ph || ph === 'grab') { SS.cur = 0; SS.depth = 0; SS.phase = ''; return ph === 'grab' ? { phase: 'grab', cur: 0, depth: 0 } : null; }
    SS.cur += (d.sw - SS.cur) * Math.min(1, rdt * 9);
    if (ph === 'back') SS.depth = Math.max(SS.depth, SS.cur);
    else if (!SS.depth) SS.depth = Math.max(0.08, d.sw);
    SS.phase = ph;
    return { phase: SS.phase, cur: SS.cur, depth: Math.max(0.08, SS.depth) };
  }
  const isHand = v => v === -1 ? -1 : 1;
  function update(rdt) {
    if (!ready) return;
    B.t += rdt;
    try { npcTick(rdt); } catch (e) { console.warn('npc', e); npcSrc = null; }
    const spect = mode === 'spectate';
    if (spect && specAim) { if (specAim.st != null) B.oppSt = normSt(specAim.st); if (specAim.hd) B.oppHand = isHand(specAim.hd); }
    const aimLike = mode === 'aim' || spect;
    if (aimLike && B.phase !== 'aim' && !(B.dbg && B.dbg.thrown != null)) {
      // 내 차례가 시작되면 리턴기에서 공을 집어 들고 시작해요(관전·점검 중엔 바로 어드레스)
      B.pick = null;
      if (mode === 'aim' && RET && !B.dbg) startPick(true);
      B.phase = 'aim'; B.react = null; B.depthTop = 0; B.prTop = 0;
    }
    else if (!aimLike && (mode === 'title' || mode === 'menu' || mode === 'boot') && B.phase !== 'idle') { B.phase = 'idle'; B.react = null; }
    if (B.pick && (B.phase !== 'aim' || mode !== 'aim' || B.dbg)) B.pick = null;
    const hand = B.phase === 'thrown' ? B.hand : B.dbg && B.dbg.hand ? isHand(B.dbg.hand) : spect ? (B.oppHand || 1) : isHand(settings.hand);   // 점검용 debug({hand})는 조준 단계에도 적용
    B.handNow = hand;
    root.scale.set(hand * KS, KS, KS);
    const swing = B.dbg ? B.dbg.swing : spect ? specSwing(rdt) : window.__pcSwing ? window.__pcSwing() : null;   // 이 함수 안에서는 '지금 보이는 볼러'의 스윙
    const st = B.phase === 'aim' ? (B.dbg ? B.dbg.st : spect ? B.oppSt || 'classic' : curStyle()) : B.style;
    const PS = POSES[st];
    let pose, x, z;
    if (B.phase === 'aim' || B.phase === 'idle') {
      B.style = st;
      const bx = B.phase === 'aim' ? ballX : 0;
      const off = relOff(st, hand);
      x = bx - off.x; const zRel = -BALL_START_Y - off.z, zSt = zRel + APPROACH * KS + SLIDE, zW = -APPROACH * KS;   // zW = 걷는 거리(슬라이드 뺀 스텝)
      const breathe = Math.sin(B.t * 2.2) * 0.02;
      if (B.phase === 'idle') { pose = mix(IDLE, P({ lean: breathe }), 0.5); pose.lean += breathe; z = zSt; }
      else if (B.pick) {
        const k = B.pick; k.t += rdt;
        if (k.st === 'come' && k.t >= (k.T || COME)) pickNext();
        else if (k.st === 'put' && k.t >= PUT_T) pickNext();
        else if (k.st === 'choose' && k.id) pickNext();
        const r = pickPose(PS, x, zSt); pose = r.pose; x = r.x; z = r.z;
      }
      else if (swing && swing.phase !== 'grab') {
        const s = swing; B.cw = 0;
        if (s.phase === 'back') {
          // 팔·상체는 지금 당긴 만큼, 발은 가장 많이 당긴 만큼(뒤로 걷지 않게)
          const arm = backPose(PS, s.cur + Math.max(0, s.cur - 1) * 0.3), legs = backPose(PS, s.depth);
          pose = legsOf(arm.pose, legs.pose);
          B.prTop = legs.pr; B.depthTop = Math.max(0.08, s.depth);
          z = zSt + zW * legs.pr;
        } else {
          // 포워드 스윙: (당긴 곳) → 드라이브(슬라이드 시작) → 릴리스
          const dTop = B.depthTop || Math.max(0.08, s.depth);
          const u = clamp(1 - s.cur / dTop, 0, 1);
          const start = backPose(PS, dTop), from = start.pose, prFrom = B.prTop || start.pr;
          if (u < 0.55) { const e = ease(u / 0.55); pose = mix(from, PS.drive, e); z = zSt + zW * (prFrom + (PR.drive - prFrom) * e); }
          else { const e0 = (u - 0.55) / 0.45, zD = zSt + zW * PR.drive; pose = mix(PS.drive, PS.release, ease(e0)); z = zD + (zRel - zD) * easeOut(e0); }   // 슬라이드: 처음 빠르고 점점 느려지며 릴리스 자리에 멈춰요
          if (st === 'cranker') flickFwd(pose, u);
        }
      } else {
        pose = Object.assign({}, PS.address); pose.lean += breathe; pose.elR += breathe; z = zSt;
        if (swing && swing.phase === 'grab') { pose.shR += 0.12; pose.elR -= 0.15; }
        // 커티시 대기(2026-12-09 「커티시 대기할 때도 … 어드레스 라인 뒤에서 대기」): 공을 든 채 CW_BACK만큼 뒤로 물러섰다가 끝나면 다시 앞으로
        const cw0 = B.cw || 0; B.cw = cw0 + ((B.cwOn && !swing ? 1 : 0) - cw0) * Math.min(1, rdt * 2.4);
        if (B.cw > 0.002) { const d = B.cw * CW_BACK; z = zSt + d; walkLegs(pose, d, clamp(Math.abs(B.cw - cw0) / Math.max(rdt, 1e-3) * 1.6, 0, 1), 0); }
      }
      B.x = x; B.z = z; B.rel = { x, z: zRel };
      B.last = pose;
    } else {
      // 던진 뒤: 팔로스루 → 피니시(자세 유지) → 지켜보기 → (결과) 반응. 슬라이드는 2인치만 더 미끄러지고 파울 선 앞에서 멈춰요
      B.relT = B.dbg && B.dbg.thrown != null ? B.dbg.thrown : B.relT + rdt;
      const t = B.relT, R = B.rel || { x: B.x, z: B.z };
      if (t < 0.38) { pose = mix(PS.release, PS.follow, easeOut(t / 0.38)); if (st === 'cranker') flickAfter(pose, t); }
      else if (t < 0.9) pose = mix(PS.follow, PS.finish, ease((t - 0.38) / 0.52));
      else if (t < 1.9) pose = Object.assign({}, PS.finish);
      else pose = mix(PS.finish, WATCH, ease(clamp((t - 1.9) / 0.7, 0, 1)));
      x = R.x; z = R.z - 2 * easeOut(clamp(t / 0.3, 0, 1));
      if (B.react) {
        B.reactT += rdt;
        const rp = reactPose(B.react, B.reactT), k = ease(clamp(B.reactT / 0.35, 0, 1));
        pose = mix(pose, rp, k);
        if (B.react === 'cheer') pose.yaw = (RET ? RET.side : -1) * Math.PI * k;   // 리턴기 반대로 돌아 뒤를 봐요(왼손·오른손 같은 방향: 회전은 거울 뒤에 적용)
      }
      B.last = pose;
    }
    root.position.set(x, 0, z);
    apply(pose);
    // 파울 선을 넘지 않게(발끝이 선 뒤 FOUL_GAP 안으로 오면 몸째 뒤로)
    const tz = z + toeFront() - (glb ? SHOE_TIP * KS : 0);   // 모델이 있으면 실제 신발 앞끝 기준
    if (tz < FOUL_GAP) { z += FOUL_GAP - tz; root.position.z = z; }
    B.toeZ = Math.max(tz, FOUL_GAP);
    root.updateMatrixWorld(true);
    { let c = 0; if (B.phase === 'aim' && (st === 'twohand' || st === 'thumbless')) c = swing && swing.phase === 'fwd' ? clamp(swing.cur / (B.depthTop || 1) / 0.3, 0, 1) : 1;
      anchor.position.lerpVectors(ANC0, ANC_CUP, ease(c)); anchor.updateMatrixWorld(true); }
    if (B.phase === 'aim' && B.pick && B.pick.st === 'take' && TWL.cap) towelTick(B.pick);
    else if (TWL.cap) TWL.on = false;
    if (B.phase === 'aim') {
      let w = !B.pick ? 1 : B.pick.put ? 1 : B.pick.st === 'put' ? 1 - ease(clamp((B.pick.t - PUT_DOWN + 0.15) / 0.2, 0, 1)) : B.pick.st === 'take' ? ease(clamp((B.pick.t - TK.give) / 0.3, 0, 1)) : 0;   // 줍는 동안 왼손은 towelTick이 맡고, 들고 선 뒤 0.3초에 걸쳐 넘겨받아요
      if (swing && swing.phase !== 'grab') {
        if (st === 'twohand') w = swing.phase === 'back' ? 1 : clamp((1 - clamp(1 - swing.cur / (B.depthTop || 1), 0, 1)) / 0.3, 0, 1);
        else w = swing.phase === 'back' ? clamp(1 - swing.cur * 3.5, 0, 1) : 0;
      }
      if (w > 0) {
        anchor.getWorldPosition(_w);
        if (st === 'twohand') {
          // 투핸드: 반대손(왼손)이 공 표면을 덮고 백스윙 탑까지 따라가요(손목은 공 중심에서 왼어깨 쪽·위로 BALL_R+2인치)
          j.shL.getWorldPosition(_sp); _sp.sub(_w); _sp.y = Math.max(_sp.y, 0) + 3; _sp.setLength(BALL_R + 2).add(_w);
          // 팔 계산이 근사식이라, 손목이 실제로 간 곳과의 차이만큼 목표를 옮겨 몇 번 다시 맞춰요
          const r0 = j.shL.quaternion.clone(), e0 = j.elL.rotation.x;
          _t2.copy(_sp);
          for (let it = 0; it < 4; it++) {
            j.shL.quaternion.copy(r0); j.elL.rotation.x = e0; leftHandTo(_t2, 1);
            j.hdL.updateMatrixWorld(true); j.hdL.getWorldPosition(_w2);
            _t2.add(_w2.sub(_sp).negate());
          }
          j.shL.quaternion.copy(r0); j.elL.rotation.x = e0; _sp.copy(_t2);
        } else _sp.set(_w.x - 2.8 * hand, _w.y - 1.8, _w.z + 0.4);
        leftHandTo(_sp, w);
        root.updateMatrixWorld(true);
      }
    }
    retarget();
    if (glb) glb.box.updateMatrixWorld(true);
    if (glbParts) try { glbParts.tick(performance.now()); } catch (e) { }
    B.pickBall = B.pick ? pickBall() : null; B.pickQ = B.pick ? pickQ() : null;
    if (B.pick && B.pick.st === 'take' && B.pick.t >= TK.end) { B.pick = null; B.pickBall = null; B.pickQ = null; }
    rackDraw(!!session && mode !== 'title' && mode !== 'menu' && mode !== 'boot' && mode !== 'spectate');
  }
  return {
    // 옷 색(shirt·sleeve·trim·shorts)·머리 모양(hairId) 바꾸기. 머리 모델은 처음 쓸 때 받아 오고, 오기 전엔 코드 헤어
    preview,   // 꾸미기 창: preview(canvas)로 켜고 preview(null)로 꺼요
    // TV 리플레이(2026-12-10): 화면에 보인 자세를 그대로 기록(snap)하고 되돌려 놓아요(put — a·b 사이 k만큼). 다시 계산하지 않아요
    //   배열 = root 위치·회전·배율(10) + 모델 뼈마다 위치(3)·회전(4)
    snap() {
      if (!glb || !root) return null;
      const L = glb.list || (glb.list = Object.values(glb.bones)), a = new Float32Array(10 + L.length * 7);
      root.position.toArray(a, 0); a[3] = root.rotation.x; a[4] = root.rotation.y; a[5] = root.rotation.z; root.scale.toArray(a, 7);   // 몸 방향은 쿼터니언이 아니라 각도로(아래 put)
      for (let i = 0; i < L.length; i++) { L[i].position.toArray(a, 10 + i * 7); L[i].quaternion.toArray(a, 13 + i * 7); }
      return a;
    },
    jumpPick() { B.jump = true; },   // 다음 내 차례: 리턴기 앞에서 바로 공 고르기(TV 리플레이 뒤)
    put(a, b, k, a0, b1, r) {   // a0·b1·r(간격 비율)이 있으면 곡선(캣멀롬) 보간 — 슬로에서 툭툭 끊기지 않게(2026-12-10)
      if (!glb || !root || !a) return;
      const L = glb.list || (glb.list = Object.values(glb.bones)); if (!b || b.length !== a.length) { b = a; k = 0; }
      if (!a0 || a0.length !== a.length) a0 = a; if (!b1 || b1.length !== a.length) b1 = b;
      const r0 = r ? r[0] : 0.5, r1 = r ? r[1] : 0.5, k2 = k * k, k3 = k2 * k, h1 = 2 * k3 - 3 * k2 + 1, h2 = k3 - 2 * k2 + k, h3 = -2 * k3 + 3 * k2, h4 = k3 - k2;
      const cr = (p0, p1, p2, p3) => h1 * p1 + h2 * (p2 - p0) * r0 + h3 * p2 + h4 * (p3 - p1) * r1;
      const lp = (o, i) => o.set(cr(a0[i], a[i], b[i], b1[i]), cr(a0[i + 1], a[i + 1], b[i + 1], b1[i + 1]), cr(a0[i + 2], a[i + 2], b[i + 2], b1[i + 2]));
      const sg = (x, i) => x[i] * a[i] + x[i + 1] * a[i + 1] + x[i + 2] * a[i + 2] + x[i + 3] * a[i + 3] < 0 ? -1 : 1;
      const lq = (q, i) => { const s0 = sg(a0, i), s2 = sg(b, i), s3 = sg(b1, i);
        q.set(cr(s0 * a0[i], a[i], s2 * b[i], s3 * b1[i]), cr(s0 * a0[i + 1], a[i + 1], s2 * b[i + 1], s3 * b1[i + 1]), cr(s0 * a0[i + 2], a[i + 2], s2 * b[i + 2], s3 * b1[i + 2]), cr(s0 * a0[i + 3], a[i + 3], s2 * b[i + 3], s3 * b1[i + 3])).normalize(); };
      // 몸 방향은 각도 그대로 넣어요(2026-12-10 「리플레이 이후 캐릭터가 거꾸로」: 쿼터니언으로 넣으면 90°보다 많이 돈 방향이 x·z 180°로 풀려
      //   남고, 평소 코드는 rotation.y만 바꾸니 그 뒤로 방향이 뒤집혀 보였어요). 이웃 각도는 a 기준 가까운 쪽으로 펴서 곡선
      const un = (x, i) => a[i] + Math.atan2(Math.sin(x[i] - a[i]), Math.cos(x[i] - a[i]));
      const ang = (i) => cr(un(a0, i), a[i], un(b, i), un(b1, i));
      lp(root.position, 0); root.rotation.set(ang(3), ang(4), ang(5)); lp(root.scale, 7);
      for (let i = 0; i < L.length; i++) { lp(L[i].position, 10 + i * 7); lq(L[i].quaternion, 13 + i * 7); }
      root.updateMatrixWorld(true);
    },
    setLook(k = {}) {
      for (const n of ['shirt', 'sleeve', 'trim', 'shorts', 'hairId', 'shoe', 'shoeA', 'shoeS']) if (k[n]) KIT[n] = k[n];
      if (k.shoeX != null) KIT.shoeX = k.shoeX;   // 신발(2026-12-10 상점 신발): 본색 · 포인트 띠(shoeA, shoeX 1이면 보임) · 밑창(shoeS)
      if (lookRU) { lookRU.uShirt.value.set(KIT.shirt); lookRU.uSleeve.value.set(KIT.sleeve); lookRU.uTrim.value.set(KIT.trim); lookRU.uShorts.value.set(KIT.shorts); lookRU.uShoe.value.set(KIT.shoe); lookRU.uShoeA.value.set(KIT.shoeA); lookRU.uShoeS.value.set(KIT.shoeS); lookRU.uShoeX.value = KIT.shoeX; }
      if (lookHair) lookHair(KIT.hairId);
    },
    init() {
      try { build(); } catch (e) { console.error('bowler', e); return; }
      const pm = import('./p3d-parts.js?v=1203a').catch(e => { console.warn('bowler parts', e); return null; });
      try { new GLTFLoader().load(GLB_URL, g => { pm.then(PM => { try { attachGlb(g.scene, PM); } catch (e) { console.error('bowler glb', e); } }); }, undefined, e => console.warn('bowler glb', e)); } catch (e) { console.warn('bowler glb', e); }
    },
    update,
    // 손에 든 공의 위치(인치, 레인 좌표): handPos가 써요
    ballPos() { if (!ready) return null; const b = B.pickBall || anchor.getWorldPosition(_w); return { x: b.x, y: -b.z, h: b.y - BALL_R, q: B.pickQ }; },   // q: 리턴기 공 회전(handQ 앞에 곱함)
    // 리턴기에서 공을 집는 중(이때 화면을 누르면 skip으로 바로 어드레스)
    get busy() { return !!B.pick; },
    // 줍는 동안 카메라를 리턴기 쪽으로 돌리는 정도(0~1): 들고 일어설 때까지 1, 서는 곳으로 걸어가며 0으로
    get pan() { const k = B.pick; if (!k) return 0; return k.st === 'come' ? ease(clamp(k.t / 0.7, 0, 1)) : k.st === 'choose' || k.t < TK.give ? 1 : 1 - ease(clamp((k.t - TK.give) / (TK.walk - TK.give), 0, 1)); },
    // 리턴기 쪽(-1 왼쪽, +1 오른쪽)과 레인 바꾸기(게임 placeLanes가 불러요)
    get retSide() { return RET ? RET.side : -1; },
    // 다른 레인 볼러: lanes = [{ lx 레인 가운데, rx 그 레인 리턴기, pins 핀 그룹 }], rets = 다른 쌍의 리턴기 x
    setNpcLanes(lanes, rets) { npcLanes = lanes || []; npcRets = rets || []; },
    get npcs() { return NPCS; }, npcTick(dt) { npcTick(dt); },   // 시험용(tools/s_npc.js)
    // 대회(2026-12-09): 커티시 켜기(meUp = 내가 어프로치에 올라가 있는지), 기다리는 사람 켜기. neighborUp = 바로 옆 레인이 던지는 중
    setCourtesy(on, meUp) {
      B.court = !!on; B.meUp = meUp || null; B.cwOn = false;
      for (const n of NPCS) { n.fdone = false; n.park = false; n.rw = null; if (n.ph === 'park' || n.ph === 'xret' || n.ph === 'ret') { n.ph = 'addr'; n.t = 0; n.xw = null; } }   // 새 게임: 리그 상대는 제 레인에서 새로
    },
    // 레인 교대해도 되는지: 리그 상대가 한 프레임을 다 던지고 핀세터까지 끝났어요(상대가 없으면 늘 됨)
    get pairReady() { const n = pairNpc(); return !n || (!!n.fdone && !n.ps && !n.sim && !n.roll); },
    // 커티시로 기다리는 중: 내 볼러가 어드레스 줄 뒤로 물러서요(courtBack 0~1 = 물러선 정도)
    courtWait(on) { B.cwOn = !!on; },
    get courtBack() { return B.cw || 0; },
    setCrowd(on) { B.crowd = !!on; },
    get neighborUp() { return neighborUp(); },
    setSide,
    // 옆 레인에서 걸어오는 동안 카메라가 볼러를 따라가게: 볼러가 서게 될 자리에서 아직 떨어진 거리(x)
    get camX() { const k = B.pick; return k && k.way && RET ? root.position.x - (RET.RX - RET.side * 17) : 0; },
    // 고르기 UI를 띄울 때: 받침 공 목록(게임 공 = curBall)
    get choosing() { return B.pick && B.pick.st === 'choose' ? RACK.ids.slice() : null; },
    // 고르기: 공 id(게임이 curBall을 이미 바꾼 뒤) → 그 칸으로 가서 집어요
    choose(id) { const k = B.pick; if (k && k.st === 'choose') k.id = RACK.ids.includes(id) ? id : curBall; },
    // 다시 고르기(볼 교체 버튼): 리턴기로 걸어가 고르기부터
    // 볼 교체 중(걸어가는 중·내려놓는 중·새 공 들고 돌아가는 중)에 다시 누르면: 그 자리 걸음 없이 리턴기 앞에 공을 바로 내려놓고 고르기로(2026-12-10 대표님)
    repick() {
      if (!ready || !RET || B.phase !== 'aim' || mode !== 'aim') return false;
      const k = B.pick; if (!k) { startPick(false); return true; }
      if (k.st === 'choose' || RACK.ids.length < 2) return true;
      const px = RET.RX - RET.side * 17, pz = pickZ();
      root.position.x = px; root.position.z = pz; root.rotation.set(0, yawRet(), 0);
      Object.assign(k, { st: 'choose', t: 0, put: false, way: null, id: null, from: null, roll: false, tz: null, dropped: false, xs: px, zs: pz, x0: px, z0: pz });
      return true;
    },
    // 화면 누르기: 고르는 중이면 지금 공으로, 그 밖엔 바로 어드레스로
    skip() { const k = B.pick; if (!k) return; if (k.st === 'choose') { k.id = curBall; return; } if (k.st === 'come' || k.st === 'put') { k.id = curBall; k.st = 'take'; k.put = false; k.xs = root.position.x; k.zs = root.position.z; } k.t = TK.end; },
    // st: 던진 사람의 스타일(모르면 관전 중엔 상대 마지막 값, 아니면 내 것), hd: 던진 사람의 손잡이(params.hand)
    released(st, bx, hd) {
      if (!ready) return;
      const spect = mode === 'spectate' || !!(replay && (replay.spect || replay.tourOpp));
      B.style = st != null ? normSt(st) : spect ? B.oppSt || 'classic' : curStyle(); B.phase = 'thrown'; B.relT = 0; B.react = null; B.reactT = 0;
      B.hand = hd != null ? isHand(hd) : spect ? B.oppHand || 1 : isHand(settings.hand);
      if (spect && st != null) B.oppSt = B.style;
      if (bx != null) { const off = relOff(B.style, B.hand); B.rel = { x: bx - off.x, z: -BALL_START_Y - off.z }; }
    },
    // 새 상대·새 경기: 지난 상대의 스타일·손잡이·관전 스윙을 비워요
    resetOpp() { B.oppSt = null; B.oppHand = null; SS.cur = 0; SS.depth = 0; SS.phase = ''; },
    get hand() { return B.handNow || isHand(settings.hand); },
    react(kind) { if (ready && B.phase === 'thrown') { B.react = kind; B.reactT = 0; } },
    get root() { return root; },
    // 화면 점검용: 스타일·스윙을 직접 넣어 자세를 고정해 봐요(null이면 해제)
    debug(d) { B.dbg = d; if (d && d.thrown != null) { B.phase = 'thrown'; B.style = d.st; B.hand = d.hand || 1; B.relT = d.thrown; B.rel = B.rel || { x: B.x, z: B.z }; } },
    get state() { return { phase: B.phase, style: B.style, z: root && root.position.z, yaw: root && +root.rotation.y.toFixed(2), toeZ: B.toeZ, glb: !!glb, pick: B.pick && { st: B.pick.st, t: +B.pick.t.toFixed(2) }, towel: TWL.on }; },
    get poses() { return POSES; },   // 점검용: 자세 값 확인·시험 조정
  };
})();
