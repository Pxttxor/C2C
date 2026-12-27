# แปลงภาพเรนเดอร์ PNG เป็น WebP ที่หน้าเว็บใช้: python tools/pack.py <โฟลเดอร์เรนเดอร์> demo/img
import glob, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
def load(f):  # ไล่จางเงาที่ขอบภาพ ไม่ให้เห็นรอยตัด
    a = np.array(Image.open(f).convert('RGBA')).astype(float); h, w = a.shape[:2]
    ramp = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .07), 0, 1)
    a[..., 3] *= np.minimum.outer(ramp(h), ramp(w)); return Image.fromarray(a.astype('uint8'))
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
def save(im, name, q): im.save(f'{out}/{name}.webp', quality=q, method=4, alpha_quality=100)
def still(f):
    k = os.path.basename(f)[1]; im = load(f); save(im, f'h{k}', 84); save(im.resize((640, 480), Image.LANCZOS), f's{k}', 80)
def turn(f):
    k, a = os.path.basename(f)[1:-4].split('_'); save(load(f), f't{k}_{a}', 72)
with ThreadPoolExecutor(4) as pool:
    list(pool.map(still, glob.glob(f'{src}/main/h*_0.png'))); list(pool.map(turn, glob.glob(f'{src}/turn/h*.png')))
if os.path.exists(f'{src}/town/town.png'): save(Image.open(f'{src}/town/town.png'), 'town', 82)
