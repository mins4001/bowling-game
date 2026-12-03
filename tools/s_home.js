const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => { document.querySelector('#startBtn').click(); });
  await sleep(1500);
  await p.screenshot({ path: out });
  await p.evaluate(() => { const b = document.querySelector('[data-m="solo"]'); b && b.click(); });
  await sleep(600);
  await p.screenshot({ path: out.replace('.png', '_solo.png') });
};
