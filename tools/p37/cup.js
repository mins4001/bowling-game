/* 37 60인 대회(2026-12-09 대표님 「60명 참가하는 대회, 1~10단계(1단계 1등 에버 180 언저리 · 10단계 10등 에버 250 언저리), 3게임 올핀, 리그전, 모든 레인 사람 꽉꽉, 커티시, 게임마다 표 · 마지막에 전체 표」)
   상대 59명의 3게임 점수는 참가할 때 정해 두고(저장), 게임이 끝날 때마다 그 게임까지의 합계로 순위표를 보여 줘요.
   단계 L은 「L등 에버 ≈ 180 + (L-1)·70/9」가 되도록 에버를 정규분포 분위로 나눠요(1단계 1등 180 · 10단계 10등 250). 10위 안에 들면 다음 단계가 열려요 */
const CUP_N = 60, CUP_G = 3, CUP_CUT = 10;
const CUP_NAMES = ['동네 볼링 대회', '구청장배', '시장배 오픈', '도지사배', '전국 아마추어 오픈', '실업 오픈', '코리아 오픈', '프로 초청 오픈', '마스터즈', '챔피언십'];
const CUP_PAT = ['house', 'house', 'short', 'short', 'medium', 'medium', 'long', 'long', 'medium', 'long'];
let tourTab = 'solo', CUP_LANES = { id: null, lanes: null };
const cupMeta = () => { if (!meta.cup || typeof meta.cup !== 'object') meta.cup = { open: 1, best: {}, cur: null, last: null }; if (!meta.cup.best) meta.cup.best = {}; return meta.cup; };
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
  if (!M.cur && !await pcConfirm({ title: `${lv}단계 · ${CUP_NAMES[lv - 1]}`, msg: `참가자 ${CUP_N}명 · ${CUP_G}게임 올핀 · 리그전\n오일 패턴: ${PATTERNS[CUP_PAT[lv - 1]].name} ${PATTERNS[CUP_PAT[lv - 1]].len}ft\n1게임 전에 연습 투구 4번(건너뛰기 가능)`, ok: '참가', cancel: '취소' })) return;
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
    M.last = { lv: C.lv, rank: me.rank, tot: me.tot, up };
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
  const n = Math.min(C.gi, CUP_G), { rows, html } = cupTable(C, n), me = rows.find(r => r.me), top = rows[0], cut = rows[CUP_CUT - 1];
  CUP_VIEW = { fin };
  $('#crTitle').textContent = fin ? 'FINAL STANDINGS' : `GAME ${n} RESULT`;
  const gap = me.rank <= CUP_CUT ? `10위 안 · 11위와 ${me.tot - rows[CUP_CUT].tot}점 차` : `10위까지 ${cut.tot - me.tot}점`;
  const head = `<section class="cup-me ${fin && me.rank <= CUP_CUT ? 'top' : ''}"><div class="cm-l"><em>${C.lv}단계 · ${CUP_NAMES[C.lv - 1]}</em><b>${fin ? '최종' : `${n}게임 뒤`} <span>${me.rank}</span>위 <small>/ ${CUP_N}명</small></b>`
    + `<p>이번 게임 <b>${C.my[n - 1]}</b>점 · 합계 <b>${me.tot}</b> · 에버 <b>${me.avg.toFixed(1)}</b></p><p class="cm-sub">1위 ${esc(top.name)} ${top.tot}점(에버 ${top.avg.toFixed(1)}) · ${gap}</p></div></section>`;
  const M = cupMeta(), L = M.last;
  const msg = fin ? `<p class="cup-msg ${L && L.up ? 'up' : ''}">${me.rank === 1 ? '우승! ' : ''}${L && L.up ? `${C.lv + 1}단계 「${CUP_NAMES[C.lv]}」가 열렸어요` : me.rank <= CUP_CUT ? '10위 안에 들었어요' : `${CUP_CUT}위 안에 들면 다음 단계가 열려요`}</p>` : '';
  const btns = fin ? `<div class="cup-btns"><button class="cup-b2" id="crHome">대회 화면</button><button class="cup-b1" id="crAgain">같은 단계 다시</button></div>`
    : `<div class="cup-btns"><button class="cup-b2" id="crHome">잠시 나가기</button><button class="cup-b1" id="crNext">${n + 1}게임 시작</button></div>`;
  $('#crBody').innerHTML = head + msg + html + btns;
  ['#menu', '#tour', '#results'].forEach(s => $(s).hidden = true);
  $('#cupRes').hidden = false; $('#cupRes').scrollTop = 0;
  const meRow = $('#crBody tr.me'); if (meRow) setTimeout(() => { const w = $('#crBody .cup-tw'); if (w) w.scrollTop = Math.max(0, meRow.offsetTop - w.clientHeight / 2); }, 30);
  if (fin && me.rank <= 3) audio.strike(); else audio.ding();
}
function cupResBack() { $('#cupRes').hidden = true; tourTab = 'cup'; openMenu('solo'); openTour(); }
$('#cupRes').addEventListener('click', e => {
  if (e.target.closest('#crNext')) { audio.pick(); $('#cupRes').hidden = true; cupPlay(); }
  else if (e.target.closest('#crHome')) { audio.tick(); cupResBack(); }
  else if (e.target.closest('#crAgain')) { audio.tick(); const lv = CUP_VIEW && cupMeta().last ? cupMeta().last.lv : 1; $('#cupRes').hidden = true; cupStart(lv); }
});
$('#crBack').addEventListener('click', () => { audio.tick(); cupResBack(); });
const tourTabsHtml = () => `<div class="cup-tabs" role="tablist"><button data-ttab="solo" role="tab" aria-selected="${tourTab === 'solo'}">1:1 토너먼트</button><button data-ttab="cup" role="tab" aria-selected="${tourTab === 'cup'}">60인 대회</button></div>`;
function renderCup() {
  const M = cupMeta(), C = M.cur;
  let h = tourTabsHtml();
  if (C) {
    const P = PATTERNS[C.pattern];
    h += `<section class="cup-hero"><div class="ch-top"><span>${C.lv}단계 · 진행 중</span><em>${P.name} ${P.len}ft</em></div><h3>${CUP_NAMES[C.lv - 1]}</h3>`
      + `<div class="ch-g">${Array.from({ length: CUP_G }, (_, i) => `<i class="${i < C.gi ? 'done' : i === C.gi ? 'now' : ''}"><b>${i + 1}G</b><span>${C.my[i] != null ? C.my[i] : i === C.gi ? '다음' : '–'}</span></i>`).join('')}</div>`
      + (C.gi ? `<p class="ch-rank">지금 ${cupRows(C, C.gi).find(r => r.me).rank}위 / ${CUP_N}명</p>` : '')
      + `<div class="cup-btns"><button class="cup-b2" id="cupQuit">기권</button><button class="cup-b1" id="cupGo">${C.gi + 1}게임 시작</button></div></section>`;
  } else h += `<section class="cup-hero intro"><div class="ch-top"><span>LEAGUE CUP</span><em>참가자 ${CUP_N}명</em></div><h3>3게임 올핀 리그전</h3><p class="ch-sub">모든 레인이 꽉 찬 볼링장에서 두 레인을 번갈아 쳐요. 옆 레인이 던지는 중이면 기다리는 커티시가 적용돼요. ${CUP_CUT}위 안에 들면 다음 단계가 열려요.</p></section>`;
  h += `<div class="shead"><span>단계 · ${M.open}/10 열림</span></div><div class="cup-lvs">`;
  for (let lv = 1; lv <= 10; lv++) {
    const lock = lv > M.open, b = M.best[lv], P = PATTERNS[CUP_PAT[lv - 1]];
    h += `<button class="cup-lv ${lock ? 'lock' : ''} ${C && C.lv === lv ? 'cur' : ''}" data-cup="${lv}" ${lock ? 'aria-disabled="true"' : ''}><i class="cl-n">${lv}</i><span class="cl-t"><b>${CUP_NAMES[lv - 1]}</b><em>1위 에버 약 ${cupAvgAt(lv, 1)} · 10위 약 ${cupAvgAt(lv, 10)} · ${P.name}</em></span>`
      + `<span class="cl-r">${lock ? `${LOCK}` : b ? `<small>최고</small><b>${b}위</b>` : '<small>도전</small>'}</span></button>`;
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
  if (!session || !session.cup || !BOWLER.neighborUp) return false;
  if (Date.now() - cupWaitToast > 1800) { cupWaitToast = Date.now(); toast('커티시: 옆 레인이 던지고 나면 올라가요'); }
  haptic([6, 30, 6]); return true;
}
function cupHudTick() {
  const el = $('#courtesy'); if (!el) return;
  const on = !!session && !!session.cup && mode === 'aim' && !swing && BOWLER.neighborUp;
  if (el.hidden === on) el.hidden = !on;
}
