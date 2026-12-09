/* 35 꾸미기 창: 칸을 누르면 바로 입어 보고(CL.try), 「착용하기」로 저장. 탭 = 유니폼 · 헤어 · 신발(50) */
const CL = { tab: 'uni', try: null };
function closetWear() { try { BOWLER.setLook(lookOf(CL.try)); } catch (e) { console.warn('look', e); } }
const clKeys = t => ['uni:' + t.kit, 'hair:' + t.hair, 'shoe:' + t.shoe];
function renderCloset() {
  const t = CL.try, own = k => meta.cos.includes(k);
  $('#clCoins').innerHTML = coinTxt(meta.coins);
  document.querySelectorAll('#clTabs [data-cl]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.cl === CL.tab)));
  const tile = (key, art, name) => { const [kind, id] = key.split(':'), f = COS_F[kind], sel = t[f] === id, worn = meta.look[f] === id;
    return `<button class="cl-it${sel ? ' sel' : ''}" data-clk="${key}" aria-pressed="${sel}"><span class="cl-art">${art}</span><b>${name}</b>${worn ? '<i class="cl-tag on">착용 중</i>' : own(key) ? '<i class="cl-tag">보유</i>' : `<i class="cl-tag free">${COS_PRICE ? coinTxt(COS_PRICE) : '무료'}</i>`}</button>`; };
  $('#clGrid').innerHTML = CL.tab === 'uni' ? Object.keys(UNI).filter(k => !UNI[k].cup || own('uni:' + k)).map(k => tile('uni:' + k, uniArt(k), UNI[k].name)).join('')
    : CL.tab === 'shoe' ? Object.keys(SHOES).map(k => tile('shoe:' + k, shoeArt(k), SHOES[k].name)).join('')
    : HAIRS.map(([k, n]) => tile('hair:' + k, `<img src="assets/ui/hair/${k}.webp" alt="" loading="lazy" draggable="false">`, n)).join('');
  const U = UNI[t.kit], hn = (HAIRS.find(h => h[0] === t.hair) || HAIRS[0])[1], S = SHOES[t.shoe] || SHOES.basic;
  $('#clNow').innerHTML = `<span><i style="--k:${U.shirt};--t:${U.trim}"></i>${U.name} 유니폼</span><span><img src="assets/ui/hair.webp" alt="" draggable="false">${hn}</span><span><i style="--k:${S.shoe};--t:${S.band ? S.acc : S.sole}"></i>${S.name} 신발</span>`;
  const changed = clKeys(t).join() !== clKeys(meta.look).join(), need = clKeys(t).filter(k => !own(k));
  const w = $('#clWear'); w.disabled = !changed;
  w.innerHTML = !changed ? '착용 중' : need.length ? (COS_PRICE ? `받고 착용 · ${coinTxt(COS_PRICE * need.length)}` : '무료로 받고 착용') : '착용하기';
  $('#clReset').disabled = !changed;
  const ui = $('#clTabs [data-cl="uni"] i'); if (ui) ui.textContent = Object.keys(UNI).filter(k => !UNI[k].cup || own('uni:' + k)).length;
}
function openCloset() {
  CL.try = { kit: meta.look.kit, hair: meta.look.hair, shoe: meta.look.shoe };
  renderCloset(); showOnly('#closet'); $('#clGrid').scrollTop = 0;
  try { BOWLER.preview($('#clCv')); } catch (e) { console.warn('preview', e); }
}
function closeCloset() { try { BOWLER.preview(null); } catch (e) { } CL.try = null; wearLook(); openMenu(); }   // 확정 안 한 옷은 벗고 나가요
$('#closet').addEventListener('click', e => {
  const tb = e.target.closest('[data-cl]');
  if (tb) { audio.tick(); CL.tab = tb.dataset.cl; renderCloset(); $('#clGrid').scrollTop = 0; return; }
  const it = e.target.closest('[data-clk]');
  if (it && CL.try) { audio.pick(); const [kind, id] = it.dataset.clk.split(':'); CL.try[COS_F[kind]] = id; closetWear(); renderCloset(); }
});
$('#clWear').addEventListener('click', () => {
  const t = CL.try; if (!t) return;
  const need = clKeys(t).filter(k => !meta.cos.includes(k)), cost = COS_PRICE * need.length;
  if (cost > meta.coins) { toast('코인이 부족해요'); return; }
  if (cost) meta.coins -= cost;
  for (const k of need) meta.cos.push(k);
  meta.look.kit = t.kit; meta.look.hair = t.hair; meta.look.shoe = t.shoe; saveMeta(); wearLook(); audio.pick(); renderCloset();
  toast(`착용했어요 · ${UNI[t.kit].name} 유니폼 · ${HAIRS.find(h => h[0] === t.hair)[1]} · ${SHOES[t.shoe].name} 신발`);
});
$('#clReset').addEventListener('click', () => { if (!CL.try) return; audio.tick(); CL.try = { kit: meta.look.kit, hair: meta.look.hair, shoe: meta.look.shoe }; closetWear(); renderCloset(); });
