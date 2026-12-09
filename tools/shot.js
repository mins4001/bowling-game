const puppeteer = require('puppeteer-core');
(async () => {
  const [,, out, script, w, h] = process.argv;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 3600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--lang=ko-KR'] });
  const p = await b.newPage(); await p.evaluateOnNewDocument((Q) => { Object.defineProperty(navigator, 'languages', { get: () => ['ko-KR'] }); Object.defineProperty(navigator, 'language', { get: () => 'ko-KR' }); if (!localStorage.getItem('pincrash5-settings')) localStorage.setItem('pincrash5-settings', JSON.stringify({ quality: Q })); }, process.env.Q || 'low');   // Q=medium|high 화질 지정
  await p.setViewport({ width: +(w || 390), height: +(h || 780), deviceScaleFactor: +(process.env.DPR || 1) });
  const errs = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto('http://localhost:8765/index.html', { waitUntil: 'load' });
  await p.waitForFunction('window.__pcBooted', { timeout: 60000 });
  if (script) {
    const steps = require(script);
    await steps(p, out);
  } else await p.screenshot({ path: out });
  console.log(errs.slice(0, 15).join('\n'));
  await b.close();
})();
