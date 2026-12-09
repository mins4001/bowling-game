/* 37 60인 대회(2026-12-09 대표님 「60명 참가하는 대회, 1~10단계(1단계 1등 에버 180 언저리 · 10단계 10등 에버 250 언저리), 3게임 올핀, 리그전, 모든 레인 사람 꽉꽉, 커티시, 게임마다 표 · 마지막에 전체 표」)
   상대 59명의 3게임 점수는 참가할 때 정해 두고(저장), 게임이 끝날 때마다 그 게임까지의 합계로 순위표를 보여 줘요.
   단계 L은 「L등 에버 ≈ 180 + (L-1)·70/9」가 되도록 에버를 정규분포 분위로 나눠요(1단계 1등 180 · 10단계 10등 250). 10위 안에 들면 다음 단계가 열려요 */
const CUP_N = 60, CUP_G = 3, CUP_CUT = 10;
const CUP_NAMES = ['동네 볼링 대회', '구청장배', '시장배 오픈', '도지사배', '전국 아마추어 오픈', '실업 오픈', '코리아 오픈', '프로 초청 오픈', '마스터즈', '챔피언십'];
// 단계별 패턴(2026-12-09 「대회 토너먼트 레인 확장」): 새 패턴(블록·크라운·테이퍼)까지 7개를 쉬운 것부터, 8~10단계는 어려운 셋을 다시
const CUP_PAT = ['house', 'short', 'block', 'crown', 'medium', 'long', 'taper', 'medium', 'long', 'taper'];
/* 참가비·순위 보상(2026-12-09 대표님 「대회 참가비, 순위별 보상(1-3위만) 다르게 + 10위까지 골드 · 이미 그 대회에서 그 순위를 했으면 골드로 환전」「1등 보상은 새로운 공(상점에서 구매 불가)」)
   1위 = 그 단계 전용 공(cup1~cup10, 상점에 없음) · 2위 = 은메달 · 3위 = 동메달 — 단계마다 순위별로 한 번만, 다시 하면 코인으로 바꿔 줘요
   1~10위는 모두 순위별 코인(참가비 배수). 코인은 게스트 지갑(기기)만 — 로그인 서버 지갑은 서버 함수가 생기면(pc_cup_*) */
const CUP_FEE = [30, 50, 70, 100, 130, 160, 200, 240, 280, 330];
const CUP_PRIZE_X = [5, 3.5, 2.6, 2, 1.7, 1.5, 1.3, 1.2, 1.1, 1];
const cupPrize = (lv, r) => r > CUP_CUT ? 0 : Math.round(CUP_FEE[lv - 1] * CUP_PRIZE_X[r - 1] / 10) * 10;
const cupSwap = (lv, r) => r === 1 ? 400 + 100 * lv : r === 2 ? 150 + 50 * lv : r === 3 ? 80 + 30 * lv : 0;   // 이미 받은 순위 보상 → 코인
const CUP_ITEM = (lv, r) => r === 1 ? `전용 공 「${BALLS['cup' + lv].name}」` : r === 2 ? '은메달' : r === 3 ? '동메달' : '';
const cupGot = (M, lv) => (M.got[lv] = M.got[lv] || {});
let tourTab = 'solo', CUP_LANES = { id: null, lanes: null };
const cupMeta = () => { if (!meta.cup || typeof meta.cup !== 'object') meta.cup = { open: 1, best: {}, cur: null, last: null }; if (!meta.cup.best) meta.cup.best = {}; if (!meta.cup.got) meta.cup.got = {}; return meta.cup; };
// 표준정규 분위수(Acklam 근사)
function probit(p) {
  p = clamp(p, 1e-6, 1 - 1e-6);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], lo = 0.02425;
  if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - lo) return -probit(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
// 단계별 에버 분포: 기준 순위 L의 에버 A, 순위 r의 에버 = mu + sd·z(r)
function cupDist(lv) {
  const A = 180 + (lv - 1) * 70 / 9, sd = 18 - (lv - 1) / 3, zr = r => probit(1 - (r - 0.5) / (CUP_N - 1));
  return { A, sd, gsd: 24 - (lv - 1) * 0.6, mu: A - sd * zr(lv), zr };
}
const cupAvgAt = (lv, r) => { const D = cupDist(lv); return Math.round(D.mu + D.sd * D.zr(r)); };
function cupField(lv) {
  const D = cupDist(lv), names = new Set([meta.nick]), F = [];
  for (let r = 1; r < CUP_N; r++) {
    const avg = D.mu + D.sd * D.zr(r) + (Math.random() - 0.5) * 6;
    const e = [gauss(), gauss(), gauss()].map(x => x * D.gsd), m = (e[0] + e[1] + e[2]) / 3;
    const g = e.map(x => clamp(Math.round(avg + x - m * 0.6), 40, 300));   // 게임마다 흔들리되 3게임 합은 에버 근처로
    let nm, k = 0; do nm = aiName(); while (names.has(nm) && ++k < 20); names.add(nm);
    F.push({ name: nm, av: aiAvatar(), g });
  }
  return F;
}
// 순위표: 끝난 게임 수(n)까지의 합계 → 같으면 마지막 게임 점수가 높은 쪽
function cupRows(C, n) {
  const rows = C.field.map(f => ({ name: f.name, av: f.av, g: f.g.slice(0, n), me: false }));
  rows.push({ name: meta.nick || '나', av: myAvatar(), g: C.my.slice(0, n), me: true });
  for (const r of rows) { r.tot = r.g.reduce((a, b) => a + b, 0); r.avg = r.g.length ? r.tot / r.g.length : 0; }
  rows.sort((a, b) => b.tot - a.tot || (b.g[n - 1] || 0) - (a.g[n - 1] || 0) || (a.me ? -1 : b.me ? 1 : 0));
  rows.forEach((r, i) => { r.rank = i && r.tot === rows[i - 1].tot ? rows[i - 1].rank : i + 1; });
  return rows;
}
async function cupStart(lv) {
  const M = cupMeta(); if (lv > M.open) { toast(`${lv - 1}단계에서 ${CUP_CUT}위 안에 들면 열려요`); return; }
  if (M.cur && !await pcConfirm({ title: '진행 중인 대회를 그만둘까요?', msg: `${M.cur.lv}단계 대회가 아직 ${M.cur.gi + 1}게임째예요.\n새 대회를 시작하면 지금 대회는 기권 처리돼요.`, ok: '새로 시작', cancel: '취소', danger: true })) return;
  const fee = CUP_FEE[lv - 1], G = cupGot(M, lv), wallet = !ECON.on;
  if (wallet && meta.coins < fee) { toast(`참가비 ${fee} 코인이 필요해요 · ${fee - meta.coins} 코인 모자라요`); return; }
  const rw = [1, 2, 3].map(r => `${r}위 ${G[r] ? `코인 ${cupPrize(lv, r) + cupSwap(lv, r)}(${CUP_ITEM(lv, r)} 받음 → 코인)` : `${CUP_ITEM(lv, r)} + 코인 ${cupPrize(lv, r)}`}`).join('\n');
  if (!await pcConfirm({ title: `${lv}단계 · ${CUP_NAMES[lv - 1]}`, msg: `참가비 ${fee} 코인 · 참가자 ${CUP_N}명 · ${CUP_G}게임 올핀 · 리그전\n오일 패턴: ${PATTERNS[CUP_PAT[lv - 1]].name} ${PATTERNS[CUP_PAT[lv - 1]].len}ft\n\n${rw}\n4~10위 코인 ${cupPrize(lv, 10)}~${cupPrize(lv, 4)}${wallet ? `\n남는 코인: ${(meta.coins - fee).toLocaleString()}` : '\n로그인 중엔 참가비·상금 코인이 아직 빠지고 들어오지 않아요'}`, ok: '참가', cancel: '취소', icon: COIN })) return;
  if (wallet) { meta.coins -= fee; refreshCoinUI(); }
  M.cur = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), lv, pattern: CUP_PAT[lv - 1], field: cupField(lv), my: [], gi: 0 };
  saveMeta(); audio.ding(); cupPlay();
}
function cupPlay() {
  const C = cupMeta().cur; if (!C) return;
  const keep = CUP_LANES.id === C.id ? CUP_LANES.lanes : null;
  newSession('game', { pattern: C.pattern, frames: 10, lanes: 2, keepLanes: keep, cup: { id: C.id, lv: C.lv, gi: C.gi } });
  const S = session; S.mode = 'cup'; CUP_LANES = { id: C.id, lanes: S.lanes };
  if (C.gi === 0) { S.warm = { i: 0, n: S.lanes.length * 2 }; updateHud(); banner('연습 투구', `${laneTxt(S)}레인마다 2번 · 대회 점수에 안 들어가요`); return; }
  banner(`${C.gi + 1}게임`, `${C.lv}단계 ${CUP_NAMES[C.lv - 1]} · ${laneTxt(S)}올핀`);
}
function cupFinish(score) {
  const S = session, M = cupMeta(), C = M.cur;
  if (!C || !S.cup || C.id !== S.cup.id) { openResults(score); return; }
  C.my[C.gi] = score; C.gi++;
  const fin = C.gi >= CUP_G;
  if (fin) {
    const rows = cupRows(C, CUP_G), me = rows.find(r => r.me);
    M.best[C.lv] = Math.min(M.best[C.lv] || 999, me.rank);
    const up = me.rank <= CUP_CUT && C.lv < 10 && M.open <= C.lv;
    if (up) M.open = C.lv + 1;
    const rw = { coins: 0, item: '', swap: 0 };
    if (me.rank <= CUP_CUT) rw.coins = cupPrize(C.lv, me.rank);
    if (me.rank <= 3) { const G = cupGot(M, C.lv);
      if (G[me.rank]) { rw.swap = cupSwap(C.lv, me.rank); rw.coins += rw.swap; }
      else { G[me.rank] = Date.now(); rw.item = CUP_ITEM(C.lv, me.rank); if (me.rank === 1) { meta.cupBalls = meta.cupBalls || []; if (!meta.cupBalls.includes('cup' + C.lv)) meta.cupBalls.push('cup' + C.lv); } } }
    if (rw.coins && !ECON.on) { meta.coins += rw.coins; refreshCoinUI(); }
    rw.local = !ECON.on;
    M.last = { lv: C.lv, rank: me.rank, tot: me.tot, up, rw };
    M.cur = null;
    if (me.rank === 1) newsPost(`${C.lv}단계 ${CUP_NAMES[C.lv - 1]}에서 우승했어요! (${me.tot}점)`);
  }
  saveMeta();
  setTimeout(() => cupShow(C, fin), 900);
}
const cupRankCls = r => r === 1 ? 'r1' : r === 2 ? 'r2' : r === 3 ? 'r3' : r <= CUP_CUT ? 'cut' : '';
function cupTable(C, n) {
  const rows = cupRows(C, n);
  const th = `<tr><th>순위</th><th class="nm">이름</th>${Array.from({ length: CUP_G }, (_, i) => `<th class="${i === n - 1 ? 'now' : ''}">${i + 1}G</th>`).join('')}<th>합계</th><th>에버</th></tr>`;
  const tr = rows.map(r => `<tr class="${r.me ? 'me' : ''} ${r.rank === CUP_CUT ? 'cutline' : ''}"><td><i class="rk ${cupRankCls(r.rank)}">${r.rank}</i></td><td class="nm"><span class="nmw">${avatarHtml(r.av, 'sm')}<b>${esc(r.name)}</b></span></td>`
    + Array.from({ length: CUP_G }, (_, i) => `<td class="${i === n - 1 ? 'now' : ''}">${r.g[i] != null ? r.g[i] : '–'}</td>`).join('')
    + `<td class="tot">${r.tot}</td><td>${r.avg.toFixed(1)}</td></tr>`).join('');
  return { rows, html: `<div class="cup-tw"><table class="cup-tbl"><thead>${th}</thead><tbody>${tr}</tbody></table></div>` };
}
let CUP_VIEW = null;
function cupShow(C, fin) {
  const n = Math.min(C.gi, CUP_G), { rows, html } = cupTable(C, n), me = rows.find(r => r.me);
  CUP_VIEW = { fin };
  $('#crTitle').textContent = fin ? 'FINAL STANDINGS' : `GAME ${n} RESULT`;
  const head = `<section class="cup-me ${fin && me.rank <= CUP_CUT ? 'top' : ''}"><div class="cm-l"><em>${C.lv}단계 · ${CUP_NAMES[C.lv - 1]}</em><b>${fin ? '최종' : `${n}게임 뒤`} <span>${me.rank}</span>위 <small>/ ${CUP_N}명</small></b>`
    + `</div></section>`;   // 아래 점수 문구(이번 게임·합계·에버·1위·10위 차)는 2026-12-09 대표님 지시로 뺌 — 표에 다 있어요
  const M = cupMeta(), L = M.last;
  const msg = fin ? `<p class="cup-msg ${L && L.up ? 'up' : ''}">${me.rank === 1 ? '우승! ' : ''}${L && L.up ? `${C.lv + 1}단계 「${CUP_NAMES[C.lv]}」가 열렸어요` : me.rank <= CUP_CUT ? '10위 안에 들었어요' : `${CUP_CUT}위 안에 들면 다음 단계가 열려요`}</p>${L && L.rw ? cupRewHtml(L.rw) : ''}` : '';
  const btns = fin ? `<div class="cup-btns"><button class="cup-b2" id="crHome">대회 화면</button><button class="cup-b1" id="crAgain">같은 단계 다시</button></div>`
    : `<div class="cup-btns"><button class="cup-b2" id="crHome">잠시 나가기</button><button class="cup-b1" id="crNext">${n + 1}게임 시작</button></div>`;
  $('#crBody').innerHTML = head + msg + html + btns;
  ['#menu', '#tour', '#results'].forEach(s => $(s).hidden = true);
  $('#cupRes').hidden = false; $('#cupRes').scrollTop = 0;
  const meRow = $('#crBody tr.me'); if (meRow) setTimeout(() => { const w = $('#crBody .cup-tw'); if (w) w.scrollTop = Math.max(0, meRow.offsetTop - w.clientHeight / 2); }, 30);
  if (fin) cupRankShow(me.rank, C, !!(L && L.up)); else audio.ding();
}
function cupRewHtml(rw) {
  if (!rw.coins && !rw.item) return '';
  return `<p class="cup-rew">${rw.item ? `<b>${rw.item}</b>` : ''}${rw.coins ? `<span class="coin">${COIN}+${rw.coins}</span>` : ''}${rw.swap ? `<small>이미 받은 순위 보상은 코인 ${rw.swap}으로</small>` : ''}${rw.coins && !rw.local ? '<small>로그인 중엔 코인이 아직 들어오지 않아요</small>' : ''}</p>`;
}
function cupResBack() { $('#cupRes').hidden = true; tourTab = 'cup'; openMenu('solo'); openTour(); }
$('#cupRes').addEventListener('click', e => {
  if (e.target.closest('#crNext')) { audio.pick(); $('#cupRes').hidden = true; cupPlay(); }
  else if (e.target.closest('#crHome')) { audio.tick(); cupResBack(); }
  else if (e.target.closest('#crAgain')) { audio.tick(); const lv = CUP_VIEW && cupMeta().last ? cupMeta().last.lv : 1; $('#cupRes').hidden = true; cupStart(lv); }
});
$('#crBack').addEventListener('click', () => { audio.tick(); cupResBack(); });
const tourTabsHtml = () => `<div class="cup-tabs" role="tablist"><button data-ttab="solo" role="tab" aria-selected="${tourTab === 'solo'}">1:1 토너먼트</button><button data-ttab="cup" role="tab" aria-selected="${tourTab === 'cup'}">60인 대회</button></div>`;
const cupMedals = (M, lv) => { const G = M.got[lv] || {}; return G[1] || G[2] || G[3] ? `<span class="cl-md">${[1, 2, 3].map(r => G[r] ? `<i class="m${r}" title="${r}위"></i>` : '').join('')}</span>` : ''; };
function renderCup() {
  const M = cupMeta(), C = M.cur;
  let h = tourTabsHtml();
  if (C) {
    const P = PATTERNS[C.pattern];
    h += `<section class="cup-hero"><div class="ch-top"><span>${C.lv}단계 · 진행 중</span><em>${P.name} ${P.len}ft</em></div><h3>${CUP_NAMES[C.lv - 1]}</h3>`
      + `<div class="ch-g">${Array.from({ length: CUP_G }, (_, i) => `<i class="${i < C.gi ? 'done' : i === C.gi ? 'now' : ''}"><b>${i + 1}G</b><span>${C.my[i] != null ? C.my[i] : i === C.gi ? '다음' : '–'}</span></i>`).join('')}</div>`
      + (C.gi ? `<p class="ch-rank">지금 ${cupRows(C, C.gi).find(r => r.me).rank}위 / ${CUP_N}명</p>` : '')
      + `<div class="cup-btns"><button class="cup-b2" id="cupQuit">기권</button><button class="cup-b1" id="cupGo">${C.gi + 1}게임 시작</button></div></section>`;
  } else h += `<section class="cup-hero intro"><div class="ch-top"><span>LEAGUE CUP</span><em>참가자 ${CUP_N}명</em></div><h3>3게임 올핀 리그전</h3><p class="ch-sub">모든 레인이 꽉 찬 볼링장에서 두 레인을 번갈아 쳐요. 옆 레인이 던지는 중이면 기다리는 커티시가 적용돼요. ${CUP_CUT}위 안에 들면 다음 단계가 열려요.</p><p class="ch-sub ch-rw">1위 전용 공 · 2위 은메달 · 3위 동메달 · 10위까지 코인 — 이미 받은 순위 보상은 코인으로</p></section>`;
  h += `<div class="shead"><span>단계 · ${M.open}/10 열림</span></div><div class="cup-lvs">`;
  for (let lv = 1; lv <= 10; lv++) {
    const lock = lv > M.open, b = M.best[lv], P = PATTERNS[CUP_PAT[lv - 1]];
    h += `<button class="cup-lv ${lock ? 'lock' : ''} ${C && C.lv === lv ? 'cur' : ''}" data-cup="${lv}" ${lock ? 'aria-disabled="true"' : ''}><i class="cl-n">${lv}</i><span class="cl-t"><b>${CUP_NAMES[lv - 1]}</b><em>${P.name} · 참가비 ${COIN}${CUP_FEE[lv - 1]}</em></span>`
      + `<span class="cl-r">${lock ? `${LOCK}` : b ? `<small>최고</small><b>${b}위</b>` : '<small>도전</small>'}${cupMedals(M, lv)}</span></button>`;
  }
  h += '</div>';
  $('#tourBody').innerHTML = h;
}
$('#tourBody').addEventListener('click', async e => {
  const t = e.target.closest('[data-ttab]');
  if (t) { if (tourTab !== t.dataset.ttab) { tourTab = t.dataset.ttab; audio.tick(); renderTour(); } return; }
  if (tourTab !== 'cup') return;
  const lv = e.target.closest('[data-cup]');
  if (lv) { audio.tick(); cupStart(+lv.dataset.cup); return; }
  if (e.target.closest('#cupGo')) { audio.pick(); cupPlay(); return; }
  if (e.target.closest('#cupQuit')) {
    if (!await pcConfirm({ title: '대회를 기권할까요?', msg: '지금까지 친 기록은 순위에 남지 않아요.', ok: '기권', cancel: '계속하기', danger: true })) return;
    cupMeta().cur = null; saveMeta(); renderCup();
  }
});
// 커티시: 내가 어프로치에 올라가 있으면(공을 잡고 휘두르는 중 · 막 던짐) 옆 레인이 기다려요
const cupMeUp = () => !!swing || (mode === 'roll' && rollT < 1.5);
let cupWaitToast = 0;
function cupCourtesyBlock() {
  if (!session || !session.cup) return false;
  if (BOWLER.courtBack > 0.1) return true;   // 어드레스 줄 뒤에서 앞으로 돌아오는 중
  if (session.courtSkip || !BOWLER.neighborUp) return false;
  if (Date.now() - cupWaitToast > 1800) { cupWaitToast = Date.now(); toast('커티시: 옆 레인이 던지고 나면 올라가요'); }
  haptic([6, 30, 6]); return true;
}
/* 레인 교대·커티시 대기(2026-12-09 대표님 「나 순간이동 할 때 봇 캐릭터도 같이 순간이동 하지 않고 뷰를 살짝 뒤로 빼서 봇 투구 및 핀세팅 될 때까지 대기. 화면 터치하면 스킵」
   「커티시도 화면 터치하면 스킵. 커티시 대기할 때도 뷰를 살짝 뒤로 빼서 어드레스 라인 뒤에서 대기」)
   레인 교대: 핀세터가 끝나 다음 레인으로 옮길 차례인데 리그 상대(짝 레인)가 아직 그 레인에서 프레임을 치는 중이면, 옮기지 않고(sweep 그대로) 기다려요.
   카메라는 두 레인 가운데 뒤에서 상대 레인을 봐요. 상대가 다 던지고 핀이 세워지면 그때 옮기고(상대는 걸어서 내 옛 레인으로), 화면을 누르면 바로 옮겨요 */
function cupLaneWait() {
  const S = session; if (!S || !S.cup || mode !== 'sweep') return false;
  const LN = laneNow(S);
  if (!LN || laneSideSess !== S || laneSideNo == null || LN.no === laneSideNo) return false;
  if (BOWLER.pairReady) { if (S.lwait) { S.lwait = null; S.lwaitCam = true; } return false; }
  if (!S.lwait) S.lwait = { t0: performance.now() };
  return true;
}
const cupCourtOn = () => !!session && !!session.cup && mode === 'aim' && !swing && !BOWLER.busy && !session.courtSkip && BOWLER.neighborUp;
// 화면 누르기: 레인 교대 대기면 바로 옮기고, 커티시 대기면 이번 투구는 기다리지 않아요
function cupTap() {
  const S = session; if (!S || !S.cup) return false;
  if (mode === 'sweep' && S.lwait) { S.lwait = null; S.lwaitCam = true; audio.tick(); startRoll(); return true; }
  if (cupCourtOn()) { S.courtSkip = true; audio.tick(); return true; }
  return false;
}
// 대기 화면 카메라: 커티시 = 조준 구도에서 뒤로 조금 · 레인 교대 = 두 레인 가운데 뒤에서 상대 레인
const CUPV = { c: 0 };
function cupCam(rdt, pos, look, fov, k) {
  const S = session;
  CUPV.c += ((cupCourtOn() || BOWLER.courtBack > 0.05 && mode === 'aim' && !swing ? 1 : 0) - CUPV.c) * Math.min(1, rdt * 2.6);
  if (CUPV.c > 0.002 && mode === 'aim') { pos = pos.clone(); pos.z += 64 * CUPV.c; pos.y += 12 * CUPV.c; fov *= 1 + 0.08 * CUPV.c; k = Math.min(k, 6); }
  if (S && S.cup && S.lwait && mode === 'sweep') {
    const rs = BOWLER.retSide, b = CAM_BACK + 90, h = CAM_H + 22;
    pos = T3(rs * PAIR_D * 0.5, -b, h); look = T3(rs * PAIR_D * 0.85, 600, CAM_LOOK_Z(b, h)); fov = rig.vfovBase * AIM_ZOOM * 1.08; k = 4;
  }
  return { pos, look, fov, k };
}
function cupHudTick() {
  const el = $('#courtesy'); if (!el) return;
  const S = session, lw = !!S && !!S.cup && mode === 'sweep' && !!S.lwait, co = !lw && cupCourtOn();
  BOWLER.courtWait(co);
  const st = lw ? 'l' : co ? 'c' : '';
  if (el.dataset.st !== st) {
    el.dataset.st = st;
    if (st) el.innerHTML = (st === 'l' ? '레인 교대 · <b>옆 레인 투구·핀 정리 중</b>' : '커티시 · <b>옆 레인 투구 중</b>') + '<small>화면을 누르면 건너뛰어요</small>';
  }
  if (el.hidden === !!st) el.hidden = !st;
}

/* 최종 순위 연출(2026-12-09 대표님 「대회 끝났을 때 순위 애니메이션(등수별로 화려함 차등)」)
   순위 숫자가 60에서 내 순위까지 굴러 내려온 뒤 등수에 따라: 1위 = 금 트로피·빛줄기·꽃가루 가득·번쩍 / 2·3위 = 은·동 메달·빛줄기·꽃가루 /
   4~10위 = TOP 10 리본·반짝이 / 11~30위 = 배지만 / 31위 아래 = 담백하게. 화면(또는 버튼)을 누르면 순위표 */
const CUP_TIER = r => r === 1 ? 1 : r <= 3 ? 2 : r <= CUP_CUT ? 3 : r <= 30 ? 4 : 5;
const CR_ICON = {
  trophy: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M30 18h60v14c0 26-12 42-30 46-18-4-30-20-30-46z" fill="#ffd84a" stroke="#1b1026" stroke-width="5" stroke-linejoin="round"/><path d="M30 26H14c0 18 8 28 20 30M90 26h16c0 18-8 28-20 30" fill="none" stroke="#1b1026" stroke-width="5" stroke-linecap="round"/><path d="M52 78h16l3 16H49z" fill="#f3b22a" stroke="#1b1026" stroke-width="5" stroke-linejoin="round"/><rect x="34" y="94" width="52" height="14" rx="4" fill="#ff5a4e" stroke="#1b1026" stroke-width="5"/><path d="M44 28c0 18 5 30 12 36" fill="none" stroke="#fff6c2" stroke-width="5" stroke-linecap="round"/><path d="M60 36l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#fff" stroke="#1b1026" stroke-width="3" stroke-linejoin="round"/></svg>',
  medal: c => `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M38 8h18l10 34H48zM82 8H64L54 42h18z" fill="#4aa3ff" stroke="#1b1026" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="74" r="34" fill="${c}" stroke="#1b1026" stroke-width="5"/><circle cx="60" cy="74" r="24" fill="none" stroke="rgba(27,16,38,.35)" stroke-width="3"/><path d="M44 62c4-8 10-12 18-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`,
  ribbon: '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M40 70l-12 40 16-8 10 14 8-38M80 70l12 40-16-8-10 14-8-38" fill="#ff5a4e" stroke="#1b1026" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="52" r="38" fill="#4ad6ff" stroke="#1b1026" stroke-width="5"/><circle cx="60" cy="52" r="28" fill="#fff" stroke="#1b1026" stroke-width="4"/><text x="60" y="62" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="26" fill="#1b1026">10</text></svg>',
};
let crTimer = 0;
function cupRankShow(rank, C, up) {
  const el = $('#cupRank'); if (!el) return;
  const tier = CUP_TIER(rank), still = reduceMotion;
  const ttl = tier === 1 ? 'CHAMPION' : tier === 2 ? (rank === 2 ? '2ND PLACE' : '3RD PLACE') : tier === 3 ? 'TOP 10' : 'FINISH';
  const col = tier === 1 ? '#ffd84a' : tier === 2 ? (rank === 2 ? '#dfe6f0' : '#f0a868') : tier === 3 ? '#4ad6ff' : tier === 4 ? '#c7b3ff' : '#9d93b5';
  const icon = tier === 1 ? CR_ICON.trophy : tier === 2 ? CR_ICON.medal(col) : tier === 3 ? CR_ICON.ribbon : '';
  const nConf = still ? 0 : [0, 80, 40, 16, 0, 0][tier], cc = tier === 1 ? ['#ffd84a', '#fff3b8', '#ff5a4e', '#ffffff', '#f3b22a'] : ['#ff3d9a', '#27e1ff', '#ffd23a', '#a46bff', '#ffffff'];
  const conf = Array.from({ length: nConf }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * (tier === 1 ? 1.6 : 1)).toFixed(2)}s;--r:${Math.round(Math.random() * 900 - 450)}deg;--c:${cc[i % 5]};--s:${(0.6 + Math.random() * 0.8).toFixed(2)}"></i>`).join('');
  const spark = tier === 3 && !still ? Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--d:${(i * 0.05).toFixed(2)}s"></i>`).join('') : '';
  const sub = up ? `${C.lv + 1}단계 「${CUP_NAMES[C.lv]}」가 열렸어요` : tier === 1 ? `${C.lv}단계 ${CUP_NAMES[C.lv - 1]} 우승!` : tier === 2 ? `${C.lv}단계 ${CUP_NAMES[C.lv - 1]} ${rank}위 입상` : tier === 3 ? '10위 안에 들었어요' : `${CUP_CUT}위 안에 들면 다음 단계가 열려요`;
  el.style.setProperty('--rc', col);
  el.className = `t${tier}${still ? ' still' : ''}`;
  el.innerHTML = `${tier <= 2 ? '<div class="cr-rays"></div>' : ''}<div class="cr-conf">${conf}</div><div class="cr-box">`
    + `<em class="cr-lv">${C.lv}단계 · ${CUP_NAMES[C.lv - 1]}</em><div class="cr-ttl">${ttl}</div>`
    + `<div class="cr-mid">${icon ? `<span class="cr-ico">${icon}</span>` : ''}${spark ? `<span class="cr-spk">${spark}</span>` : ''}<span class="cr-ring"></span><span class="cr-ring r2"></span></div>`
    + `<div class="cr-rank"><b id="crNum">${still ? rank : CUP_N}</b><span>위</span><small>/ ${CUP_N}명</small></div>`
    + `<p class="cr-sub">${sub}</p>${cupMeta().last && cupMeta().last.rw ? cupRewHtml(cupMeta().last.rw).replace('cup-rew', 'cup-rew cr-rew') : ''}<button class="gu-ok" id="crOk">순위표 보기</button></div>`;
  el.hidden = false; void el.offsetWidth; el.classList.add('go');
  clearInterval(crTimer);
  const num = $('#crNum'), T0 = performance.now(), DUR = still ? 0 : tier === 1 ? 1700 : tier <= 3 ? 1400 : 1000;
  let last = CUP_N;
  const land = () => {
    num.textContent = rank; el.classList.add('land');
    if (tier === 1) { audio.strike(); haptic([40, 50, 140]); setTimeout(() => !el.hidden && audio.ding(), 380); }
    else if (tier === 2) { audio.strike(); haptic([30, 40, 80]); }
    else if (tier === 3) { audio.ding(); haptic(30); }
    else audio.tick(0.5);
  };
  if (!DUR) { land(); return; }
  crTimer = setInterval(() => {
    if (el.hidden) { clearInterval(crTimer); return; }
    const u = Math.min(1, (performance.now() - T0) / DUR), v = Math.round(CUP_N - (CUP_N - rank) * (1 - Math.pow(1 - u, 3)));
    if (v !== last) { last = v; num.textContent = v; audio.tick(0.15 + 0.35 * u); }
    if (u >= 1) { clearInterval(crTimer); land(); }
  }, 40);
  $('#crOk').focus({ preventScroll: true });
}
function cupRankClose() { const el = $('#cupRank'); if (!el || el.hidden) return; clearInterval(crTimer); audio.tick(); el.hidden = true; el.innerHTML = ''; el.className = ''; }
$('#cupRank').addEventListener('click', () => cupRankClose());
