const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(1500);
  await p.evaluate(() => { __sh.openCloset(); }); await sleep(3000);
  await p.evaluate(() => document.querySelector('[data-cl="shoe"]').click()); await sleep(300);
  for (const k of ['basic', 'white', 'red', 'navy', 'yellow', 'retro']) {
    await p.evaluate(k => document.querySelector(`[data-clk="shoe:${k}"]`).click(), k); await sleep(2500);
    await p.screenshot({ path: out.replace('.png', `_${k}.png`), clip: { x: 120, y: 200, width: 150, height: 150 } });
  }
};
