# 앱 아이콘(2026-12-11): 팔레트로 바꾼 첫 화면 그림(공이 핀을 치는 부분) + 맞스트라이크 로고
#   쓰기: python3 mk_icon.py title.webp logo.webp 출력폴더
import sys
from PIL import Image, ImageDraw
title, logo, out = sys.argv[1], sys.argv[2], sys.argv[3]
T = Image.open(title).convert('RGB'); L = Image.open(logo).convert('RGBA')
def make(size, logo_w, logo_y, crop_c=(560, 1130), crop_s=880):
    cx, cy = crop_c
    bg = T.crop((cx - crop_s // 2, cy - crop_s // 2, cx + crop_s // 2, cy + crop_s // 2)).resize((size, size), Image.LANCZOS)
    # 위쪽을 살짝 어둡게 해 로고가 또렷하게
    sh = Image.new('L', (1, 256)); sh.putdata([int(150 * max(0, 1 - y / 150)) for y in range(256)])
    bg.paste((32, 18, 8), (0, 0), sh.resize((size, size)))
    lw = int(size * logo_w); lh = int(L.height * lw / L.width)
    bg.paste(L.resize((lw, lh), Image.LANCZOS), ((size - lw) // 2, int(size * logo_y)), L.resize((lw, lh), Image.LANCZOS))
    return bg
make(512, .94, .04).save(f'{out}/icon-512.png')
make(192, .94, .04).save(f'{out}/icon-192.png')
make(180, .94, .04).save(f'{out}/apple-touch-icon.png')
make(512, .74, .14).save(f'{out}/icon-maskable-512.png')   # 안전 영역(가운데 80%) 안에 로고
print('ok')
