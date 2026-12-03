const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.newSession('practice', { pattern: 'house' })); await sleep(1500);
  const st = () => p.evaluate(() => window.__pcBowler.state.style);
  const set = d => p.evaluate(d => { window.__pc.setMode('spectate'); window.__setSpec(d); }, d);
  const base = { x: 0, off: 0, ball: 'urethane', sw: 0, ph: '', hd: 1 };
  const r = [];
  await set({ ...base, st: 'cranker' }); await sleep(600); r.push('크랭커 조준: ' + await st());
  await set({ ...base, st: 'adae' }); await sleep(600); r.push('→ adae 조준: ' + await st());
  await p.evaluate(() => { window.__setSpec(null); window.__pc.setMode('wait'); window.__pcBowler.released('adae', 0, 1); }); await sleep(300); r.push('→ adae 투구: ' + await st());
  await set({ ...base, st: 'cranker' }); await sleep(600); r.push('다시 크랭커 조준: ' + await st());
  await p.evaluate(() => { window.__setSpec(null); window.__pc.setMode('wait'); window.__pcBowler.released('adae', 0, 1); }); await sleep(300); r.push('→ 바로 adae 투구: ' + await st());
  await set({ ...base, st: 'cranker' }); await sleep(600);
  await set({ x: 0, off: 0, ball: 'urethane', sw: 0.5 }); await sleep(600); r.push('크랭커 뒤 st 없는 구버전 조준: ' + await st());
  await p.evaluate(() => { window.__setSpec(null); window.__pc.setMode('wait'); window.__pcBowler.released(undefined, 0, 1); }); await sleep(300); r.push('→ st 없는 투구: ' + await st());
  console.log(r.join('\n'));
};
