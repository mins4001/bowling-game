// 자세 촬영: 스타일 하나 = 가로 8자세 × 세로 3시점(정면·오른쪽 옆·뒤), 흰 배경, 볼러와 공만
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.newSession('game', { pattern: 'house', frames: 10 }));
  await p.waitForFunction('window.__bwGlb', { timeout: 60000 }).catch(() => console.log('NO GLB'));
  await sleep(1500);
  const styles = (process.env.STS || 'classic,cranker,twohand,thumbless').split(',');
  const keys = [['address', null], ['push', { phase: 'back', cur: 0.3, depth: 0.3 }], ['down', { phase: 'back', cur: 0.62, depth: 0.62 }], ['top', { phase: 'back', cur: 1, depth: 1 }],
    ['drive', { phase: 'fwd', cur: 0.45, depth: 1 }], ['release', { phase: 'fwd', cur: 0, depth: 1 }], ['follow', 0.38], ['finish', 1.3]];
  if (process.env.KJ) keys.splice(0, keys.length, ...JSON.parse(process.env.KJ));   // 자세 목록 직접 지정: [[이름, swing 또는 던진 뒤 시간]]
  if (process.env.KEYS) { const ks = process.env.KEYS.split(','); for (let i = keys.length - 1; i >= 0; i--) if (!ks.includes(keys[i][0])) keys.splice(i, 1); }
  const W = +(process.env.CW || 240), H = +(process.env.CH || 300);
  await p.evaluate((d, v, ov, c) => { window.__D = d; window.__V = v; window.__OV = ov; [window.__CX, window.__CY, window.__CZ] = c; }, process.env.D || 260, process.env.V ? process.env.V.split(',') : null, process.env.OV ? JSON.parse(process.env.OV) : null, [process.env.CX, process.env.CY, process.env.CZ]);
  const res = await p.evaluate(async (styles, keys, W, H) => {
    const G = window.__g, T = G.THREE, Bw = window.__pcBowler, R = G.renderer, sc = G.scene;
    const raf = () => new Promise(r => requestAnimationFrame(() => r()));
    if (window.__OV) for (const st in window.__OV) for (const k in window.__OV[st]) Object.assign(Bw.poses[st][k], window.__OV[st][k]);
    const LH = Bw.root.getObjectByName('L_Hand'), _lh = new T.Vector3();
    const ball = new T.Mesh(new T.SphereGeometry(4.25, 32, 20), new T.MeshStandardMaterial({ color: 0x6a2bc2, roughness: 0.35 }));
    const floor = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshBasicMaterial({ color: 0xeeeeee })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.05;
    const line = new T.Mesh(new T.PlaneGeometry(200, 0.6), new T.MeshBasicMaterial({ color: 0xd03030 })); line.visible = false;
    sc.add(ball, floor, line);
    const hidden = [];
    for (const o of sc.children) if (o !== Bw.root && o !== ball && o !== floor && o !== line && !o.isLight && o.visible) { o.visible = false; hidden.push(o); }
    const bg = sc.background, fog = sc.fog; sc.background = new T.Color(0xffffff); sc.fog = null;
    const views = [['정면', 'front'], ['옆(오른쪽)', 'side'], ['뒤', 'back'], ['앞 45°', 'q']].filter(v => window.__V ? window.__V.includes(v[1]) : v[1] !== 'q');
    const sheets = [];
    const cam = new T.PerspectiveCamera(24, W / H, 2, 5000);
    const sz = new T.Vector2(); R.getSize(sz); const pr = R.getPixelRatio();
    R.setPixelRatio(1); R.setSize(W, H, false);
    const info = [];
    for (const st of styles) {
      const cv = document.createElement('canvas'); cv.width = W * keys.length; cv.height = H * views.length + 30;
      const g2 = cv.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, cv.width, cv.height);
      g2.fillStyle = '#222'; g2.font = 'bold 18px sans-serif'; g2.fillText(st, 8, 21);
      for (let ki = 0; ki < keys.length; ki++) {
        const [k, v] = keys[ki];
        Bw.debug(null); window.__pc.setMode('aim');
        if (typeof v === 'number') { Bw.debug({ st, swing: { phase: 'fwd', cur: 0, depth: 1 } }); await raf(); await raf(); Bw.debug({ st, thrown: v, hand: 1 }); }
        else Bw.debug({ st, swing: v });
        await raf(); await raf(); await raf();
        const rt = Bw.root.position, bp = Bw.ballPos();
        // 게임 공(손에 붙어 있음)은 던진 뒤 장면에서 숨기고 굴러가는 공을 따로 그려요
        const thrown = typeof v === 'number';
        // 던진 뒤엔 손에 붙은 게임 공(볼러 밖, 손 4.25인치 위 공 중심 근처의 메시)을 숨겨요
        const hc = bp ? new T.Vector3(bp.x, bp.h + 4.25, -bp.y) : null, wp = new T.Vector3();
        sc.traverse(o => { if (!o.isMesh || o === ball || o === floor || Bw.root.getObjectById(o.id)) return; if (o.userData.__v == null) o.userData.__v = o.visible; if (!thrown) { o.visible = o.userData.__v; return; } o.getWorldPosition(wp); if (hc && wp.distanceTo(hc) < 3) o.visible = false; });
        ball.visible = thrown; ball.position.set(rt.x + 6, 4.25, rt.z - 40 - (thrown ? v : 0) * 60);
        LH.getWorldPosition(_lh); info.push(`${st}.${k} LH-ball=${bp ? _lh.distanceTo(new T.Vector3(bp.x, bp.h + 4.25, -bp.y)).toFixed(1) : '-'} ball h=${bp ? bp.h.toFixed(1) : '-'} rel z=${bp ? (-bp.y - rt.z).toFixed(1) : '-'} x=${bp ? (bp.x - rt.x).toFixed(1) : '-'} 어깨높이차(R-L)=${(() => { const a = new T.Vector3(), b = new T.Vector3(); Bw.root.getObjectByName('R_Upperarm').getWorldPosition(a); Bw.root.getObjectByName('L_Upperarm').getWorldPosition(b); return (a.y - b.y).toFixed(1) + ' 어깨x R=' + (a.x - rt.x).toFixed(1) + ' L=' + (b.x - rt.x).toFixed(1); })()}`);
        for (let vi = 0; vi < views.length; vi++) {
          const cx = rt.x + (+(window.__CX || 0)), cz = rt.z - 6 + (+(window.__CZ || 0)), D = +(window.__D || 260), Y = +(window.__CY || 34);   // CX·CY·CZ = 카메라가 볼 곳 옮기기(손 가까이 찍기)
          const vw = views[vi][1];
          if (vw === 'front') cam.position.set(cx, Y, cz - D);
          else if (vw === 'side') cam.position.set(cx + D, Y, cz);
          else if (vw === 'back') cam.position.set(cx, Y, cz + D);
          else cam.position.set(cx + D * 0.6, Y + 30, cz - D * 0.8);
          cam.lookAt(cx, Y, cz); cam.updateMatrixWorld();
          R.render(sc, cam);
          g2.drawImage(R.domElement, 0, 0, W, H, ki * W, 30 + vi * H, W, H);
          g2.fillStyle = '#555'; g2.font = '13px sans-serif'; g2.fillText(`${k} · ${views[vi][0]}`, ki * W + 6, 30 + vi * H + 16);
        }
      }
      sheets.push(cv.toDataURL('image/png'));
    }
    Bw.debug(null); sc.remove(ball, floor, line); for (const o of hidden) o.visible = true; sc.background = bg; sc.fog = fog;
    R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false);
    return { sheets, info };
  }, styles, keys, W, H);
  const fs = require('fs');
  res.sheets.forEach((u, i) => fs.writeFileSync(out.replace('.png', `-${styles[i]}.png`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(res.info.join('\n'));
};
