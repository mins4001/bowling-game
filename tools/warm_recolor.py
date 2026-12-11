# 그림 색을 대표님 팔레트(2026-12-11 「보라 느낌이 아닌 레퍼런스 이미지 느낌으로」)로 바꿔요
#   팔레트 #FBA17E(살몬) · #F7D794(크림) · #FF9A00(주황) · #EE6200(진주황)
#   파랑·보라·분홍 색상(hue 185~350°)만 주황 쪽으로 돌리고, 빨강·주황·노랑·초록·흰색·검정은 그대로
#   쓰기: python3 warm_recolor.py 입력 출력 [품질]
import sys
import numpy as np
from PIL import Image

# 원래 색상 → 바꿀 색상(도). 하늘색은 크림·주황 쪽, 파랑은 주황, 보라는 진주황, 분홍은 살몬빛 주황
SRC = [185, 215, 250, 290, 325, 350]
DST = [36, 33, 27, 22, 17, 12]
# 분홍 쪽은 채도를 덜어 살몬(#FBA17E)처럼
SAT = [1, 1, 1, .95, .62, .7]


def warm(rgb):
    a = rgb.astype(np.float32) / 255
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.zeros_like(mx)
    m = d > 1e-6
    i = m & (mx == r); h[i] = ((g - b)[i] / d[i]) % 6
    i = m & (mx == g) & ~(mx == r); h[i] = (b - r)[i] / d[i] + 2
    i = m & (mx == b) & ~(mx == r) & ~(mx == g); h[i] = (r - g)[i] / d[i] + 4
    h = h * 60
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    v = mx
    # 바꾸는 정도: 160~185°에서 0→1, 350~358°에서 1→0 (경계가 튀지 않게)
    w = np.clip((h - 160) / 25, 0, 1) * np.clip((358 - h) / 8, 0, 1)
    t = np.interp(h, SRC, DST)
    nh = np.where(w > 0, (h + w * (((t - h + 180) % 360) - 180)) % 360, h)
    # 어두운 남보라 바탕 → 따뜻한 짙은 갈색(채도 조금 낮춤)
    ns = np.where(w > 0, s * (1 - w + w * np.interp(h, SRC, SAT)) * (1 - 0.18 * w * (v < 0.35)), s)
    # HSV → RGB
    c = v * ns
    hp = nh / 60
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(c)
    k = np.floor(hp).astype(int) % 6
    R = np.choose(k, [c, x, z, z, x, c]); G = np.choose(k, [x, c, c, x, z, z]); B = np.choose(k, [z, z, x, c, c, x])
    o = np.stack([R, G, B], -1) + (v - c)[..., None]
    return np.clip(o * 255 + .5, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    q = int(sys.argv[3]) if len(sys.argv) > 3 else 88
    im = Image.open(src)
    alpha = im.getchannel('A') if 'A' in im.getbands() else None
    out = Image.fromarray(warm(np.asarray(im.convert('RGB'))))
    if alpha is not None:
        out.putalpha(alpha)
    kw = {'quality': q, 'method': 6} if dst.endswith('.webp') else {}
    out.save(dst, **kw)
    print(dst, out.size)
