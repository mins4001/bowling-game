# 다은 새 스타일 아이콘(2026-12-05, -v4) → game/assets/ui/*.webp (192px 정사각, 여백 정리)
# 실행: python3 tools/mk_ui_v4.py (numpy·PIL 필요)  (원본 /home/osea/osea/images/p55c6e6/2026-12-05-pc-<이름>-v4.png)
import os
import numpy as np
from PIL import Image

SRC = '/home/osea/osea/images/p55c6e6/2026-12-05-pc-{}-v4.png'
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'assets', 'ui')
NAMES = 'rank pass pkg quick practice crazy online play tournament shop profile chat gear back coin shirt hair'.split()
SIZE, PAD = 192, 0.04
# 가로 펴기(2026-12-05 대표님 「에셋 찌그러짐 현상 고쳐」): 다은 v4 그림이 옆으로 눌린 채 그려져 있었음(코인 가로/세로 0.63, 볼링공 0.81~0.85, 톱니 0.78)
#   → 둥근 물체(코인·공·톱니·과녁)가 둥글게 되도록 그림마다 가로만 늘려요. 값은 원본에서 둥근 부분 가로/세로를 재서 정함
STRETCH = {'coin': 1.55, 'gear': 1.25, 'play': 1.18, 'crazy': 1.22, 'practice': 1.2, 'profile': 1.25, 'online': 1.12,
           'tournament': 1.1, 'rank': 1.08, 'shirt': 1.12, 'pass': 1.05, 'shop': 1.08, 'back': 1.1}

for n in NAMES:
    im = Image.open(SRC.format(n)).convert('RGBA')
    a = np.array(im)
    if n == 'coin':  # 코인만 뒤에 옅은 안개가 깔려 있음 → 흐린 부분 지움
        a[a[:, :, 3] < 60, 3] = 0
        im = Image.fromarray(a)
    if STRETCH.get(n, 1) != 1: im = im.resize((round(im.width * STRETCH[n]), im.height), Image.LANCZOS)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v >= 8 else 0).getbbox())
    side = round(max(im.size) * (1 + 2 * PAD))
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    sq.resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(DST, n + '.webp'), 'WEBP', quality=88, method=6)
    print(n, os.path.getsize(os.path.join(DST, n + '.webp')))
