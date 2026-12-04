// 헤어 상점 그림 만들기(2026-12-05, patch.py 32): 경기 화면의 내 볼러에 머리를 하나씩 씌워 얼굴을 가까이 찍어요 → out 폴더/<id>.png
const sleep = ms => new Promise(r => setTimeout(r, ms));
const IDS = ['std', 'twoblock', 'bob', 'long', 'straight', 'hime', 'part', 'regent', 'bun', 'pony', 'lowpony', 'wolf', 'wave', 'twin', 'braid', 'spike', 'mohawk', 'bowl', 'dumpling', 'topknot', 'afro', 'bald', 'thunder', 'pompadour', 'drill', 'alch'];
module.exports = async (p, out) => {
  const dir = require('path').dirname(out);
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(600);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(4000);
  for (const id of IDS) {
    await p.evaluate(id => window.__pcBowler.setLook({ hairId: 'hair:' + id }), id); await sleep(2500);
    const u = await p.evaluate(() => {
      const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer;
      const bm = sc.getObjectByName('bowlerModel'); let head = null; bm.traverse(o => { if (!head && o.isBone && o.name === 'Head') head = o; });
      let top = bm; while (top.parent && top.parent !== sc) top = top.parent;
      const hid = []; for (const c of sc.children) if (c !== top && !c.isLight && c.visible) { c.visible = false; hid.push(c); }
      const bg = sc.background, fog = sc.fog; sc.background = new T.Color('#2a1d40'); sc.fog = null;
      // 머리 부품 묶음(HG)의 앞(+z)·위(+y)를 따라 얼굴 정면에서 살짝 옆·위로 비켜 찍어요(볼러가 움직여도 같은 구도)
      const HG = head.children.find(o => !o.isBone && o.type === 'Group') || head, q = HG.getWorldQuaternion(new T.Quaternion());
      const hp = HG.getWorldPosition(new T.Vector3()), F = new T.Vector3(0, 0, 1).applyQuaternion(q), U = new T.Vector3(0, 1, 0).applyQuaternion(q), R = new T.Vector3().crossVectors(U, F).normalize();
      const c = new T.PerspectiveCamera(26, 1, 1, 2000), aim = hp.clone().addScaledVector(U, 1.2);
      c.position.copy(aim).addScaledVector(F, 30).addScaledVector(R, 9).addScaledVector(U, 3); c.up.copy(U); c.lookAt(aim);
      const sz = r.getSize(new T.Vector2()); r.setSize(256, 256, false); r.render(sc, c); const u = r.domElement.toDataURL('image/png');
      r.setSize(sz.x, sz.y, false); sc.background = bg; sc.fog = fog; for (const h of hid) h.visible = true; return u;
    });
    require('fs').writeFileSync(`${dir}/${id}.png`, Buffer.from(u.split(',')[1], 'base64'));
  }
  console.log('done', IDS.length);
};
