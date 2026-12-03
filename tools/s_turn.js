// 세레모니(만세) 뒤 리턴기로 갈 때 도는 방향 점검(2026-12-03). 회전값(yaw)을 시간순으로 출력: 한 방향으로만 바뀌어야 해요
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => window.__pc.newSession('practice', { pattern: 'house' })); await sleep(800);
  for (const hd of [1, -1]) {
    const seq = [];
    await p.evaluate(() => window.__pcBowler.skip()); await sleep(800);
    await p.evaluate(hd => { window.__pc.setMode('wait'); window.__pcBowler.released('classic', hd); }, hd);
    await sleep(1200);
    await p.evaluate(() => window.__pcBowler.react('cheer'));
    for (let i = 0; i < +(process.env.N || 8); i++) { seq.push(await p.evaluate(() => window.__pcBowler.state.yaw)); await sleep(250); }
    seq.push('|리턴기|');
    await p.evaluate(() => window.__pc.setMode('aim'));
    for (let i = 0; i < 30; i++) { const s = await p.evaluate(() => { const st = window.__pcBowler.state; return st.yaw + (st.pick ? st.pick.st[0] : ''); }); seq.push(s); await sleep(400); }
    console.log((hd === 1 ? '오른손 ' : '왼손 ') + seq.join(' '));
  }
};
