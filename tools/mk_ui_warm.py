# 다은 팔레트 새 그림(2026-12-11, 대표님 「필터 입힌 것 같음, 같은 색상으로 새로 제작」) → game/assets/ui/*.webp · 앱 아이콘
#   팔레트 #FBA17E 살몬 · #F7D794 크림 · #FF9A00 주황 · #EE6200 진주황
#   실행: python3 tools/mk_ui_warm.py (numpy·PIL 필요)  원본 /home/osea/osea/images/p55c6e6/2026-12-11-matstrike-warm-<이름>.png
import os
import numpy as np
from PIL import Image, ImageFilter

SRC = '/home/osea/osea/images/p55c6e6/2026-12-11-matstrike-warm-{}.png'
GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game')
DST = os.path.join(GAME, 'assets', 'ui')
ICONS = 'rank pass pkg quick practice crazy online play tournament shop profile chat gear back coin shirt hair'.split()
PAD = 0.04


def webp(im, name, q=88):
    p = os.path.join(DST, name + '.webp'); im.save(p, 'WEBP', quality=q, method=6); print(name, im.size, os.path.getsize(p))


def square(im, size):   # 투명 여백을 잘라 가운데 정사각으로(여백 4%)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v >= 8 else 0).getbbox())
    side = round(max(im.size) * (1 + 2 * PAD))
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return sq.resize((size, size), Image.LANCZOS)


for n in ICONS: webp(square(Image.open(SRC.format(n)).convert('RGBA'), 192), n)
for n in ('cup-bronze', 'cup-silver', 'cup-trophy'): webp(square(Image.open(SRC.format(n)).convert('RGBA'), 384), n)
webp(Image.open(SRC.format('hero')).convert('RGBA'), 'hero')
webp(Image.open(SRC.format('home-bg')).convert('RGB'), 'home-bg', 84)
webp(Image.open(SRC.format('title')).convert('RGB'), 'title', 86)
lg = Image.open(SRC.format('logo')).convert('RGBA'); lg = lg.crop(lg.getchannel('A').point(lambda v: 255 if v >= 8 else 0).getbbox())
webp(lg.resize((720, round(lg.height * 720 / lg.width)), Image.LANCZOS), 'logo')

# 홈 빛(숨 쉬는 덧그림): 옛 그림은 보라 네온+핀이라 새 배경과 안 맞아요 → 새 배경 핀 데크 자리(가로 50%·세로 34%)에 크림빛 둥근 빛
W, H = 720, 1440
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
d = np.sqrt(((x - W * .5) / (W * .42)) ** 2 + ((y - H * .34) / (W * .3)) ** 2)
a = np.clip(1 - d, 0, 1) ** 2 * 150
glow = np.dstack([np.full((H, W), 255), np.full((H, W), 236), np.full((H, W), 190), a]).astype(np.uint8)
webp(Image.fromarray(glow, 'RGBA').filter(ImageFilter.GaussianBlur(6)), 'home-glow', 80)

# 앱 아이콘: 다은 그림은 둥근 모서리 바깥이 짙은 갈색 → 모서리 곡선(반지름 약 100px)이 빠지게 가장자리 36px를 잘라 꽉 찬 사각으로
#   일반(any)·애플 = 로고 큰 판(app-icon), 마스커블(둥글게 잘림) = 로고가 안전 영역 안에 있는 판(app-icon-v2)
def app(name, M=36):
    im = Image.open(SRC.format(name)).convert('RGB'); w, h = im.size
    return im.crop((M, M, w - M, h - M))
big, safe = app('app-icon'), app('app-icon-v2')
for f, im, s in (('icon-512.png', big, 512), ('icon-192.png', big, 192), ('apple-touch-icon.png', big, 180), ('icon-maskable-512.png', safe, 512)):
    im.resize((s, s), Image.LANCZOS).save(os.path.join(GAME, f), optimize=True); print(f)
