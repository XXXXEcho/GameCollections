"""给画面的“乱”打分，数字越小越安静。用法：python clutter.py a.png b.png ...
鲜艳：高饱和像素占比；碎：明显边缘占比；抢眼块：又鲜艳又和周围反差大的区域个数；色相：占地超过 2% 的颜色种类。"""
import sys, numpy as np
from PIL import Image, ImageFilter
def comps(m):
    h, w = m.shape; lab = np.zeros((h, w), int); n = 0; sizes = []
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; c = 0
        while st:
            a, b = st.pop(); c += 1
            for p, q in ((a+1, b), (a-1, b), (a, b+1), (a, b-1)):
                if 0 <= p < h and 0 <= q < w and m[p, q] and not lab[p, q]: lab[p, q] = n; st.append((p, q))
        sizes.append(c)
    return sizes
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGB'); k = 640 / max(im.size); im = im.resize((round(im.width*k), round(im.height*k)), Image.LANCZOS)
    hsv = np.asarray(im.convert('HSV')).astype(float); s, v, hue = hsv[..., 1]/255, hsv[..., 2]/255, hsv[..., 0]*360/255; vivid = (s > .55) & (v > .45)
    g = np.asarray(im.convert('L')).astype(float); gy, gx = np.gradient(g); edge = np.hypot(gx, gy) > 18
    far = np.asarray(im.filter(ImageFilter.GaussianBlur(18))).astype(float); diff = np.abs(np.asarray(im).astype(float) - far).sum(2) > 130
    blobs = [c for c in comps(vivid & diff) if c > im.width*im.height*.00025]; hist = np.histogram(hue[(s > .3) & (v > .3)], 12, (0, 360))[0] / hue.size
    print(f"{f.replace(chr(92), '/').split('/')[-1]:34s} 鲜艳 {vivid.mean()*100:5.1f}%  碎 {edge.mean()*100:5.1f}%  抢眼块 {len(blobs):3d}  色相 {(hist > .02).sum():2d}")
