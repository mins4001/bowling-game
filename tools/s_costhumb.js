// 꾸미기·상점 그림 다시 찍기(2026-12-05 대표님 「헤어 배경 흰색, 유니폼도 실제 입은 그래픽」, patch.py 36)
// 경기 화면의 내 볼러를 흰 배경에서 찍어요: 헤어 26종은 얼굴, 유니폼 13색은 상반신~반바지 → out 폴더/hair-<id>.png, uni-<id>.png
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HAIR = ['std', 'twoblock', 'bob', 'long', 'straight', 'hime', 'part', 'regent', 'bun', 'pony', 'lowpony', 'wolf', 'wave', 'twin', 'braid', 'spike', 'mohawk', 'bowl', 'dumpling', 'topknot', 'afro', 'bald', 'thunder', 'pompadour', 'drill', 'alch'];
module.exports = async (p, out) => {
  const dir = require('path').dirname(out), fs = require('fs');
  const src = fs.readFileSync(require('path').join(__dirname, '../game/index.html'), 'utf8'), UNI = eval('(' + src.match(/const UNI = (\{[\s\S]*?\n\});/)[1] + ')');
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(500);
  await p.evaluate(() => window.__pc.openSetup('game')); await sleep(600);
  await p.evaluate(() => document.querySelector('#suGo').click()); await sleep(4000);
  // kind: 'hair' = 얼굴 가까이, 'uni' = 가슴 가운데를 보고 멀리서
  const snap = kind => p.evaluate(kind => {
    const G = window.__g, T = G.THREE, sc = G.scene, r = G.renderer;
    const bm = sc.getObjectByName('bowlerModel'); let head = null; bm.traverse(o => { if (!head && o.isBone && o.name === 'Head') head = o; });
    let top = bm; while (top.parent && top.parent !== sc) top = top.parent;
    const hid = []; for (const c of sc.children) if (c !== top && !c.isLight && c.visible) { c.visible = false; hid.push(c); }
    const bg = sc.background, fog = sc.fog; sc.background = new T.Color('#ffffff'); sc.fog = null;
    const HG = head.children.find(o => !o.isBone && o.type === 'Group') || head, q = HG.getWorldQuaternion(new T.Quaternion());
    const hp = HG.getWorldPosition(new T.Vector3()), F = new T.Vector3(0, 0, 1).applyQuaternion(q), U = new T.Vector3(0, 1, 0).applyQuaternion(q), R = new T.Vector3().crossVectors(U, F).normalize();
    const c = new T.PerspectiveCamera(26, 1, 1, 4000);
    if (kind === 'hair') { const aim = hp.clone().addScaledVector(U, 1.2); c.position.copy(aim).addScaledVector(F, 30).addScaledVector(R, 9).addScaledVector(U, 3); c.up.copy(U); c.lookAt(aim); }
    else {
      // 몸통은 세계 위쪽(볼러가 숙여도 셔츠가 바로 서 보이게), 얼굴이 향한 쪽에서 찍어요
      const box = new T.Box3().setFromObject(bm), H = box.max.y - box.min.y, Fw = new T.Vector3(F.x, 0, F.z).normalize(), Rw = new T.Vector3(-Fw.z, 0, Fw.x);
      const aim = new T.Vector3(hp.x, box.min.y + H * 0.6, hp.z);
      c.position.copy(aim).addScaledVector(Fw, H * 0.95).addScaledVector(Rw, H * 0.16).addScaledVector(new T.Vector3(0, 1, 0), H * 0.05); c.lookAt(aim);
    }
    const sz = r.getSize(new T.Vector2()), pr = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(256, 256, false); r.render(sc, c); const u = r.domElement.toDataURL('image/png');
    r.setPixelRatio(pr); r.setSize(sz.x, sz.y, false); sc.background = bg; sc.fog = fog; for (const h of hid) h.visible = true; return u;
  }, kind);
  const save = (n, u) => fs.writeFileSync(`${dir}/${n}.png`, Buffer.from(u.split(',')[1], 'base64'));
  if (process.env.ONLY !== 'uni') for (const id of HAIR) { await p.evaluate(id => window.__pcBowler.setLook({ hairId: 'hair:' + id }), id); await sleep(2500); save('hair-' + id, await snap('hair')); }
  await p.evaluate(() => window.__pcBowler.setLook({ hairId: 'hair:std' })); await sleep(2000);
  for (const [id, U] of Object.entries(UNI)) { await p.evaluate(U => window.__pcBowler.setLook({ shirt: U.shirt, sleeve: U.sleeve, trim: U.trim, shorts: U.shorts }), U); await sleep(1200); save('uni-' + id, await snap('uni')); }
  console.log('done', HAIR.length, Object.keys(UNI).length);
};
