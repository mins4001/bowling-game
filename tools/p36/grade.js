/* 36 등급 상승 연출: 옛 등급 배지가 떨리다 터지고 → 번쩍 → 새 배지가 돌며 튀어나와요(빛줄기·고리·꽃가루) */
function gradeUpShow() {
  const G = meta.gradeUp; if (!G || $('#menu').hidden || !$('#gradeUp').hidden) return;
  const el = $('#gradeUp'), N = STAGES[meta.stage], col = ['#ff3d9a', '#27e1ff', '#ffd23a', '#a46bff', '#ffffff'];
  const conf = reduceMotion ? '' : Array.from({ length: 40 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(Math.random() * 1.1).toFixed(2)}s;--r:${Math.round(Math.random() * 900 - 450)}deg;--c:${col[i % 5]};--s:${(0.6 + Math.random() * 0.8).toFixed(2)}"></i>`).join('');
  el.style.setProperty('--gc', GRADE_COL[G.to] || '#ffd23a');
  el.className = reduceMotion ? 'still' : '';
  el.innerHTML = `<div class="gu-rays"></div><div class="gu-conf">${conf}</div><div class="gu-box"><div class="gu-title">RANK UP</div>`
    + `<div class="gu-badges"><span class="gu-old">${gradeBadge(G.from, 'big')}</span><span class="gu-new">${gradeBadge(G.to, 'big')}<span class="gu-ring"></span><span class="gu-ring r2"></span></span></div>`
    + `<p class="gu-txt"><span>${G.from}등급</span> → <b>${G.to}등급</b> 달성!</p>${G.u ? `<p class="gu-un">새로 열림 · ${G.u}</p>` : ''}`
    + `<div class="gu-next"><em>${N.tasks.length ? `${G.to}등급 미션` : '최고 등급'}</em>${N.tasks.length ? N.tasks.map(t => `<span>${t.name}</span>`).join('') : '<span>모든 등급 미션을 마쳤어요</span>'}</div>`
    + `<button class="gu-ok" id="guOk">확인</button></div>`;
  el.hidden = false; void el.offsetWidth; el.classList.add('go');
  meta.gradeUp = null; saveMeta();
  const at = (ms, f) => setTimeout(() => { if (!el.hidden) f(); }, reduceMotion ? 0 : ms);
  [650, 750, 850, 950].forEach((ms, k) => at(ms, () => audio.tick(0.3 + k * 0.2)));
  at(1080, () => { audio.strike(); haptic([40, 50, 120]); });
  at(1350, () => audio.ding());
  $('#guOk').focus({ preventScroll: true });
}
function gradeUpClose() { const el = $('#gradeUp'); if (el.hidden) return; audio.tick(); el.hidden = true; el.innerHTML = ''; el.classList.remove('go'); renderHome(); }
$('#gradeUp').addEventListener('click', e => { if (e.target.closest('#guOk')) gradeUpClose(); });
