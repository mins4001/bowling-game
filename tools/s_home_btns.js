const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => { document.querySelector('#startBtn').click(); });
  await sleep(1500);
  await p.screenshot({ path: out });
  const r = {};
  for (const [m, sel] of [['rankboard', '#rank'], ['pass', '#pass'], ['pkg', '#shop'], ['crazy', '#setup'], ['bag', '#info'], ['grow', '#info'], ['profile', '#info'], ['shop', '#shop'], ['closet', '#closet'], ['game', '#setup'], ['tour', '#tour'], ['quick', '#setup'], ['practice', '#setup'], ['chat', '#chat']]) {
    await p.evaluate(() => { window.__pc && 0; });
    await p.evaluate(() => { document.querySelectorAll('#rank,#pass,#chat').forEach(e => e.hidden = true); });
    await p.evaluate(() => { const b = [...document.querySelectorAll('#menu [data-m="back"]')][0]; });
    await p.evaluate(() => openMenu ? 0 : 0).catch(() => {});
    await p.evaluate(() => { if (window.__pcHome) window.__pcHome(); });
    const ok = await p.evaluate(async ([m, sel]) => {
      const b = document.querySelector(`#homeBody [data-m="${m}"], #menu [data-m="${m}"]`); if (!b) return 'no btn';
      b.click(); await new Promise(r => setTimeout(r, 400));
      const v = !document.querySelector(sel).hidden; return v + (m === 'pkg' ? ' tab=' + (document.querySelector('#shTabs [aria-pressed="true"]') || {}).textContent : m === 'crazy' ? ' title=' + document.querySelector('#suTitle').textContent : '') + (sel === '#info' ? ' tab=' + (document.querySelector('#ifTabs [aria-pressed="true"]') || {}).textContent : '');
    }, [m, sel]);
    r[m] = ok;
    await p.evaluate(() => window.__goHome && window.__goHome());
    await sleep(300);
  }
  console.log(JSON.stringify(r));
};
