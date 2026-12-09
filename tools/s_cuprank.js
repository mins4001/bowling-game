// 최종 순위 연출 시험(2026-12-09): 1단계를 점수를 넣어 3게임 끝내고(우승 / 중간 / 꼴찌권) 연출 단계(t1~t5)·숫자·화면을 찍어요. 결과 카드 아래 점수 문구가 없는지도 봐요
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const shot = n => p.screenshot({ path: out.replace('.png', `_${n}.png`) });
  const log = [], ev = (f, ...a) => p.evaluate(f, ...a);
  await ev(() => document.querySelector('#startBtn').click()); await sleep(1200);
  await ev(() => document.querySelector('#menu [data-m="tour"]').click()); await sleep(800);
  await ev(() => document.querySelector('[data-ttab="cup"]').click()); await sleep(500);
  const finishGame = rolls => ev(r => { const S = window.__ss(); S.frames.forEach((F, i) => { F.rolls = r[i].slice(); }); S.fi = S.n; window.__go(); }, rolls);
  const G = (a, b) => Array.from({ length: 9 }, () => a).concat([b]);
  const games = { win: [G([10], [10, 10, 10]), G([10], [10, 10, 10]), G([10], [10, 10, 10])], mid: [G([5, 5], [5, 5, 5]), G([5, 5], [5, 5, 5]), G([6, 4], [6, 4, 6])], low: [G([5, 2], [5, 2]), G([4, 3], [4, 3]), G([3, 3], [3, 3])] };
  let first = true;
  for (const k of ['win', 'mid', 'low']) {
    if (first) { await ev(() => document.querySelector('[data-cup="1"]').click()); await sleep(600); await ev(() => document.querySelector('#dlgOk').click()); first = false; }
    else { await ev(() => document.querySelector('#cupRank').click()); await sleep(400); await ev(() => document.querySelector('#crAgain').click()); await sleep(600); if (await ev(() => !document.querySelector('#dlg').hidden)) await ev(() => document.querySelector('#dlgOk').click()); }
    await sleep(6000);
    for (let g = 0; g < 3; g++) {
      if (g) { await ev(() => document.querySelector('#crNext').click()); await sleep(6000); }
      await finishGame(games[k][g]); await sleep(1500);
      if (g === 0 && k === 'win') { log.push('1게임 카드: ' + await ev(() => document.querySelector('.cup-me').innerText.replace(/\s+/g, ' '))); await shot('g1'); }
    }
    await sleep(700); await shot(k + '_a');
    await sleep(2600); await shot(k + '_b');
    log.push(`${k}: ` + await ev(() => { const el = document.querySelector('#cupRank'); return `보임=${!el.hidden} 단계=${el.className} 숫자=${document.querySelector('#crNum').textContent} 제목=${el.querySelector('.cr-ttl').textContent} 문구=${el.querySelector('.cr-sub').textContent} 꽃가루=${el.querySelectorAll('.cr-conf i').length}`; }));
  }
  await ev(() => document.querySelector('#crOk').click()); await sleep(600);
  log.push('닫은 뒤: 연출 숨김=' + await ev(() => document.querySelector('#cupRank').hidden) + ' 표 줄=' + await ev(() => document.querySelectorAll('.cup-tbl tbody tr').length));
  await shot('table');
  console.log(log.join('\n'));
};
