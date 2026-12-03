set -e
cd /home/osea/osea/projects/p55c6e6/tools
python3 -I patch.py /tmp/pc_orig_r3/index.html ../game/index.html bowler.js
cp ../game/index.html ../game/bowler.glb ../game/p3d-parts.js /tmp/pc_t4/
cd /tmp/pc_t4 && python3 - <<'PY'
s=open('index.html',encoding='utf-8').read()
old='boot();\n\n/* ================= 확대'
s=s.replace(old,"window.__g = { get renderer(){return renderer}, get scene(){return scene}, THREE }; window.__setSpec = d => { specAim = d; };\n"+old)
open('index.html','w',encoding='utf-8').write(s)
PY
