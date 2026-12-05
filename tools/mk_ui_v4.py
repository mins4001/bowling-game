# 다은 새 스타일 아이콘(2026-12-05, -v4) → game/assets/ui/*.webp (192px 정사각, 여백 정리)
# 실행: python3 tools/mk_ui_v4.py (numpy·PIL 필요)  (원본 /home/osea/osea/images/p55c6e6/2026-12-05-pc-<이름>-v4.png)
import os
import numpy as np
from PIL import Image

SRC = '/home/osea/osea/images/p55c6e6/2026-12-05-pc-{}-v4.png'
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'assets', 'ui')
NAMES = 'rank pass pkg quick practice crazy online play tournament shop profile chat gear back coin shirt hair'.split()
SIZE, PAD = 192, 0.04

for n in NAMES:
    im = Image.open(SRC.format(n)).convert('RGBA')
    a = np.array(im)
    if n == 'coin':  # 코인만 뒤에 옅은 안개가 깔려 있음 → 흐린 부분 지움
        a[a[:, :, 3] < 60, 3] = 0
        im = Image.fromarray(a)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v >= 8 else 0).getbbox())
    side = round(max(im.size) * (1 + 2 * PAD))
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    sq.resize((SIZE, SIZE), Image.LANCZOS).save(os.path.join(DST, n + '.webp'), 'WEBP', quality=88, method=6)
    print(n, os.path.getsize(os.path.join(DST, n + '.webp')))
