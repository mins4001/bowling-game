const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }).catch(() => console.log('NO GLB'));
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 })); await sleep(400);
  await p.evaluate(() => window.__bag(['urethane', 'reactive', 'spare']));
  await p.evaluate(() => window.__pc.setMode('menu')); await sleep(300);
  await p.evaluate(() => window.__pc.setMode('aim'));
  const ui = () => p.evaluate(() => !document.querySelector('#rackPick').hidden);
  for (let i = 0; i < 200 && !(await ui()); i++) await sleep(300);
  const log = ['choosing ui: ' + await ui()];
  await p.screenshot({ path: out.replace('.png', '-0.png') });
  for (const [name, open, close] of [
    ['settings', "document.querySelector('#settings').hidden = false", "document.querySelector('#settings').hidden = true"],
    ['stylePick', "window.__chipVis = getComputedStyle(document.querySelector('#bottomBar')).display + '/' + document.querySelector('#bottomBar').hidden; document.querySelector('#stylePick').hidden = false", "document.querySelector('#stylePick').hidden = true"],
    ['ret', "document.querySelector('#ret').hidden = false", "document.querySelector('#ret').hidden = true"],
    ['chat', "document.querySelector('#chat').hidden = false", "document.querySelector('#chat').hidden = true"],
    ['dlg', "document.querySelector('#dlg').hidden = false", "document.querySelector('#dlg').hidden = true"],
  ]) {
    await p.evaluate(open); await sleep(400);
    if (name === 'stylePick') { const seq = []; for (let k = 0; k < 8; k++) { seq.push(await p.evaluate(() => document.querySelector('#rackPick').hidden ? 'H' : 'V')); await sleep(250); } log.push('seq ' + seq.join('')); }
    await sleep(1500); const during = await ui() + ' ' + await p.evaluate(() => JSON.stringify({ ch: !!window.__pcBowler.choosing, set: document.querySelector('#settings').hidden, sp: document.querySelector('#stylePick').hidden, rp: document.querySelector('#rackPick').hidden, ov: ['#title','#menu','#setup','#tour','#analysis','#results','#info','#shop','#online','#settings','#ret','#stylePick','#bpick','#rank','#tourRes','#pass','#season','#chat','#diag','#binfo','#dlg','#shCompare'].filter(o => !document.querySelector(o).hidden).join(','), t: performance.now() | 0 }));
    if (name === 'settings') await p.screenshot({ path: out.replace('.png', '-1.png') });
    await p.evaluate(close); await sleep(1800);
    log.push(`${name}: 열림 중 창=${during} · 닫은 뒤 창=${await ui()}`);
  }
  log.push('하단바: ' + await p.evaluate(() => window.__chipVis)); console.log(log.join('\n'));
};
