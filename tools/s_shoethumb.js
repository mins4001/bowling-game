// 신발 썸네일 찍기(2026-12-10 대표님 「신발도 실제 착장 모습을 썸네일로」, patch.py 51)
// 꾸미기 창 미리보기(서 있는 자세, 발이 안 움직임)의 두 발을 앞쪽 비스듬히 찍어요(배경 투명) → out 폴더/shoe-<id>.png (SHOES 11종)
// 테스트 사본에 `window.__pv = PV;`(bowler.js function preview 첫 줄)·`window.__sh`(openCloset) 필요. AZ·EL·D·Y = 카메라 방위·높이각(도)·거리·조준 높이(인치)
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = async (p, out) => {
  const dir = require('path').dirname(out), fs = require('fs');
  const src = fs.readFileSync(require('path').join(__dirname, 'p50/shoes.js'), 'utf8'), SHOES = eval('(' + src.match(/const SHOES = (\{[\s\S]*?\n\});/)[1] + ')');
  await p.evaluate(() => document.querySelector('#startBtn').click()); await sleep(800);
  await p.evaluate(() => __sh.openCloset()); await sleep(4000);
  await p.evaluate(() => { window.__pv.on = false; }); await sleep(300);   // 미리보기 그리기를 멈추고(자세 그대로) 우리 카메라로 찍어요
  const opt = { az: +(process.env.AZ || 40), el: +(process.env.EL || 12), d: +(process.env.D || 30), y: +(process.env.Y || 3.5), w: +(process.env.W || 480) };
  const snap = () => p.evaluate(o => {
    const PV = window.__pv, T = window.__g.THREE, r = PV.r, sc = PV.sc;
    PV.piv.rotation.y = 0; sc.updateMatrixWorld(true);
    const b = {}; for (const n of ['L_Foot', 'R_Foot', 'L_ToeBase', 'R_ToeBase']) b[n] = PV.bones[n].getWorldPosition(new T.Vector3());
    const heel = b.L_Foot.clone().add(b.R_Foot).multiplyScalar(.5), toe = b.L_ToeBase.clone().add(b.R_ToeBase).multiplyScalar(.5);
    const F = toe.clone().sub(heel).setY(0).normalize(), R = new T.Vector3(-F.z, 0, F.x), aim = heel.clone().lerp(toe, .5); aim.y = b.L_Foot.y + o.y - 1;
    const a = o.az * Math.PI / 180, e = o.el * Math.PI / 180, dir = F.clone().multiplyScalar(Math.cos(a)).addScaledVector(R, Math.sin(a)).multiplyScalar(Math.cos(e)).setY(Math.sin(e));
    const c = new T.PerspectiveCamera(26, 1, 1, 4000); c.position.copy(aim).addScaledVector(dir, o.d); c.lookAt(aim);
    const sz = r.getSize(new T.Vector2()), pr = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(o.w, o.w, false); r.render(sc, c); const u = r.domElement.toDataURL('image/png');
    r.setPixelRatio(pr); r.setSize(sz.x, sz.y, false); return u;
  }, opt);
  const save = (n, u) => fs.writeFileSync(`${dir}/${n}.png`, Buffer.from(u.split(',')[1], 'base64'));
  const ids = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(SHOES);
  for (const id of ids) { const S = SHOES[id]; await p.evaluate(S => window.__pcBowler.setLook({ shoe: S.shoe, shoeA: S.acc, shoeS: S.sole, shoeX: S.band }), S); await sleep(300); save('shoe-' + id, await snap()); }
  console.log('done', ids.length, JSON.stringify(opt));
};
