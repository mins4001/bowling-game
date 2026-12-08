const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const log = [];
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(600);
  const go = async fmt => {
    await p.evaluate(() => window.__goHome()); await sleep(300);
    await p.evaluate(() => window.__pc.openSetup('game')); await sleep(400);
    await p.evaluate(fmt => document.querySelector(`#suFmt [data-v="${fmt}"]`).click(), fmt); await sleep(200);
    await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(2500);
  };
  const st = () => p.evaluate(() => { const S = window.__pc.session; return `mode=${window.__pc.mode} warm=${S.warm ? S.warm.i + '/' + S.warm.n : '없음'} 칩=${document.querySelector('#patChip').textContent} fi=${S.fi} rolls=${JSON.stringify(S.frames[0].rolls)} 점수판="${document.querySelector('#scorebar').textContent.slice(0, 40)}" 건너뛰기=${!document.querySelector('#warmSkip').hidden} 기록throws=${window.__pc.meta.throws}`; });
  const throw1 = () => p.evaluate(() => { const P = window.__pc; if (P.mode !== 'aim') return 'skip ' + P.mode; P.throwBall({ speed: 8, rpm: 300, axis: 40, perfect: false, err: 0 }); for (let i = 0; i < 240 * 20 && P.mode === 'roll'; i++) { P.physStep(); P.rollTick(1 / 240); } return 'ok'; });
  const next = async () => { await p.waitForFunction(() => window.__pc.mode !== 'wait', { timeout: 30000 }).catch(() => {}); await sleep(200); await p.evaluate(() => window.__fs()); await sleep(800); };
  await go('league');
  log.push('리그 시작: ' + await st());
  await p.screenshot({ path: out.replace('.png', '_warm.png') });
  for (let k = 0; k < 4; k++) { log.push('투구 ' + (k + 1) + ' ' + await throw1() + ' → ' + await st()); await next(); log.push('  다음: ' + await st()); }
  log.push('1프레임 투구 ' + await throw1()); log.push('  → ' + await st());
  await next(); log.push('1프레임 뒤: ' + await st());
  console.log(log.join('\n'));
};
