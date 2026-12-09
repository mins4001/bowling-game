set -e
cd /home/osea/osea/projects/p55c6e6/tools
python3 -I patch.py /tmp/pc_orig_r3/index.html ../game/index.html bowler.js
cp ../game/index.html ../game/bowler.glb ../game/p3d-parts.js /tmp/pc_t4/
cd /tmp/pc_t4 && python3 - <<'PY'
s=open('index.html',encoding='utf-8').read()
old='boot();\n\n/* ================= 확대'
s=s.replace(old,"window.__g = { get renderer(){return renderer}, get scene(){return scene}, get camera(){return camera}, THREE }; window.__setSpec = d => { specAim = d; }; window.__ts = (x, y, h) => toScreen(x, y, h); window.__hp = () => handPos(); window.__bag = ids => { for (const b of ids) if (!meta.owned.includes(b)) meta.owned.push(b); meta.bag = ids.slice(); return rackBag(); }; window.__goHome = () => { document.querySelectorAll('#rank,#pass,#chat,#settings').forEach(e => e.hidden = true); openMenu(); }; window.__ln = { makeLanes, laneOil, laneNow, oilWear, PATTERNS, LANE_KIND, finishSweep, thumbJudge, perfectWin, setStyle(v){ settings.style = v; }, get session(){return session}, set oil(v){ session.oil = v; } }; window.__uh = () => updateHud(); window.__pp = PP; window.__aim = () => ballX + aimOff; window.__go = () => gameOver(); window.__cz = { throwBall, BALLS }; window.__ss = () => session; window.__md = () => mode; window.__bt = (...a) => bumpTask(...a); window.__fs = (...a) => finishSweep(...a); window.__ph = { PHYS, BALLS, PATTERNS, rollEndCheck, pinsAfter, isSplit, get RAP(){return RAP} }; window.__lt = () => lastThrow && { rpm: lastThrow.rpm, axis: lastThrow.axis, kmh: lastThrow.kmh, perfect: lastThrow.perfect };\n"+old)
open('index.html','w',encoding='utf-8').write(s)
PY
