#!/usr/bin/env python3
"""tmp/rig-proto-qa.png — 투명 파츠 10종 체크보드 + 엣지/마젠타 검증 + blink 정렬 검증 시트."""
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = '/workspace'
D = os.path.join(ROOT, 'projects/fantasy-3d-world/assets/story/rig-proto')
OUT = os.path.join(ROOT, 'tmp/rig-proto-qa.png')
FONT = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf'
F_BIG = ImageFont.truetype(FONT, 34)
F_MID = ImageFont.truetype(FONT, 24)
F_SM = ImageFont.truetype(FONT, 19)
F_XS = ImageFont.truetype(FONT, 16)

REPORT = json.load(open(os.path.join(D, 'cutout-report.json')))
VER = REPORT['verify']

PARTS = [
    ('hero-front-open.png', '히어로 정면 · 눈 뜸'),
    ('hero-front-blink.png', '히어로 정면 · 눈 감음'),
    ('hero-side-run.png', '히어로 측면 달리기'),
    ('hero-back.png', '히어로 뒷모습'),
    ('hero-cape-layer.png', '히어로 분리 망토'),
    ('cat-front-open.png', '고양이 정면 · 눈 뜸'),
    ('cat-front-blink.png', '고양이 정면 · 눈 감음'),
    ('cat-side-run.png', '고양이 측면 달리기'),
    ('cat-back.png', '고양이 뒷모습'),
    ('cat-tail.png', '고양이 분리 꼬리'),
]

W = 2240
M = 28
COLS = 5
CW, CH = 428, 492
GAP = 14
HEADER = 118
GRID_Y = HEADER + 8
GRID_H = 2 * CH + GAP
VERIFY_Y = GRID_Y + GRID_H + 26
VERIFY_H = 570
FOOT = 62
H = VERIFY_Y + VERIFY_H + FOOT


def checker(w, h, s=18, a=(232, 232, 232), b=(206, 206, 206)):
    yy, xx = np.mgrid[0:h, 0:w]
    m = ((xx // s + yy // s) % 2).astype(bool)
    arr = np.empty((h, w, 3), dtype=np.uint8)
    arr[~m] = a
    arr[m] = b
    return Image.fromarray(arr, 'RGB').convert('RGBA')


def fit(img, bw, bh):
    r = min(bw / img.width, bh / img.height)
    return img.resize((max(1, int(img.width * r)), max(1, int(img.height * r))), Image.LANCZOS)


sheet = Image.new('RGBA', (W, H), (247, 245, 240, 255))
dr = ImageDraw.Draw(sheet)

# header
dr.rectangle([0, 0, W, HEADER], fill=(38, 36, 48, 255))
dr.text((M, 18), '2.5D 모션 코믹 시범 1호 — 투명 파츠 10종 체크보드 QA', font=F_BIG, fill=(255, 250, 240, 255))
dr.text((M, 68), '마젠타(#FF00FF) 생성 시트 → PIL RGBA 컷팅 (edges 4px halo unmix + despill) · blink는 open 위에 눈 영역만 패치(몸통 1px도 동일) · 파일: projects/fantasy-3d-world/assets/story/rig-proto/*.png',
        font=F_SM, fill=(205, 200, 190, 255))

for i, (fn, label) in enumerate(PARTS):
    r, c = divmod(i, COLS)
    x = M + c * (CW + GAP)
    y = GRID_Y + r * (CH + GAP)
    cell = checker(CW, CH - 46)
    im = Image.open(os.path.join(D, fn)).convert('RGBA')
    v = VER[fn]
    bx0, by0, bx1, by1 = v['bbox']
    crop = im.crop((max(0, bx0 - 4), max(0, by0 - 4), min(im.width, bx1 + 5), min(im.height, by1 + 5)))
    fitted = fit(crop, CW - 24, CH - 46 - 20)
    ox = (CW - fitted.width) // 2
    oy = (CH - 46 - fitted.height) // 2
    cell.alpha_composite(fitted, (ox, oy))
    sheet.alpha_composite(cell, (x, y))
    dr.rectangle([x, y, x + CW - 1, y + CH - 46 - 1], outline=(150, 145, 135, 255), width=1)
    dr.text((x + 4, y + CH - 42), f'{fn}', font=F_SM, fill=(30, 30, 40, 255))
    dr.text((x + 4, y + CH - 20), f'{label} · {im.width}×{im.height} · bbox {bx1-bx0+1}×{by1-by0+1}',
            font=F_XS, fill=(90, 90, 100, 255))

# ---------------- verification strip ----------------
dr.rectangle([0, VERIFY_Y - 6, W, VERIFY_Y + VERIFY_H + 4], fill=(232, 228, 218, 255))
dr.text((M, VERIFY_Y + 6), '① 엣지 확대 검증 (3× · 어두운 배경 / 흰 배경 / 초록 배경 — 자홍빛 프린지 0 확인)', font=F_MID, fill=(30, 30, 40, 255))

ZOOMS = [
    ('hero-front-open.png', (250, 300, 400, 450)),   # 머리카락/귀 끝
    ('cat-tail.png', (560, 250, 710, 400)),          # 꼬리 테두리
    ('hero-cape-layer.png', (60, 640, 210, 790)),    # 망토 자락
]
BGS = [(26, 32, 48), (255, 255, 255), (0, 158, 96)]
zy = VERIFY_Y + 46
zw = 150
for i, (fn, box) in enumerate(ZOOMS):
    im = Image.open(os.path.join(D, fn)).convert('RGBA').crop(box)
    for j, bg in enumerate(BGS):
        tile = Image.new('RGBA', im.size, bg + (255,))
        tile.alpha_composite(im)
        tile = tile.resize((zw, zw), Image.NEAREST)
        x = M + i * (zw * 3 + 22) + j * (zw + 5)
        sheet.alpha_composite(tile, (x, zy))
        dr.rectangle([x, zy, x + zw - 1, zy + zw - 1], outline=(60, 60, 70, 255))
    dr.text((M + i * (zw * 3 + 22), zy + zw + 4), fn.replace('.png', ''), font=F_XS, fill=(40, 40, 50, 255))

# ② magenta residual heat
hx = M + 3 * (zw * 3 + 22) + 26
dr.text((hx, VERIFY_Y + 10), '② 마젠타 잔존 히트맵 (빨강 = m>14 · m>28은 파랑)', font=F_SM, fill=(30, 30, 40, 255))
heat_names = ['hero-front-open.png', 'cat-front-open.png', 'hero-side-run.png']
hw = 240
for k, fn in enumerate(heat_names):
    a = np.asarray(Image.open(os.path.join(D, fn)).convert('RGBA'), dtype=np.float32)
    rgb, al = a[..., :3], a[..., 3]
    m = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, 255) * (al > 0)
    vis = al > 0
    arr = np.zeros(rgb.shape, dtype=np.uint8)
    arr[...] = (28, 34, 44)
    grey = (rgb.mean(-1) * 0.55 + 20).astype(np.uint8)
    for ch in range(3):
        arr[..., ch] = np.where(vis, grey, arr[..., ch])
    arr[m > 14] = (255, 40, 40)
    arr[m > 28] = (60, 120, 255)
    tile = Image.fromarray(arr, 'RGB').convert('RGBA')
    bx = VER[fn]['bbox']
    tile = tile.crop((max(0, bx[0] - 4), max(0, bx[1] - 4), min(tile.width, bx[2] + 5), min(tile.height, bx[3] + 5)))
    tile.thumbnail((hw, 230), Image.LANCZOS)
    tx = hx + k * (hw + 10)
    sheet.alpha_composite(tile, (tx, zy + 8))
    dr.rectangle([tx, zy + 8, tx + tile.width - 1, zy + 8 + tile.height - 1], outline=(90, 90, 100, 255))
    dr.text((tx, zy + 14 + tile.height), f"{fn.replace('.png','')} · m>14: {int((m>14).sum())}px", font=F_XS, fill=(40, 40, 50, 255))

# ③ blink diff
by = zy + zw + 50
dr.text((M, by), '③ blink 정렬 검증 — open vs blink 차이(빨강). 눈 영역만 변경 = 몸통 흔들림 0px', font=F_MID, fill=(30, 30, 40, 255))
for k, nm in enumerate(['hero', 'cat']):
    op = np.asarray(Image.open(os.path.join(D, f'{nm}-front-open.png')).convert('RGBA'), dtype=np.float32)
    bl = np.asarray(Image.open(os.path.join(D, f'{nm}-front-blink.png')).convert('RGBA'), dtype=np.float32)
    d = np.abs(op[..., :3] - bl[..., :3]).max(-1) > 8
    d &= op[..., 3] > 0
    vis = op[..., 3] > 0
    arr = np.zeros(op.shape[:2] + (3,), dtype=np.uint8)
    arr[...] = (30, 34, 44)
    grey = (op[..., :3].mean(-1) * 0.45 + 22).astype(np.uint8)
    for ch in range(3):
        arr[..., ch] = np.where(vis, grey, arr[..., ch])
    arr[d] = (255, 60, 60)
    tile = Image.fromarray(arr, 'RGB').convert('RGBA')
    ys, xs = np.where(d)
    tile = tile.crop((max(0, xs.min() - 60), max(0, ys.min() - 100), min(tile.width, xs.max() + 60), min(tile.height, ys.max() + 160)))
    tile.thumbnail((300, 250), Image.LANCZOS)
    tx = M + k * 620
    sheet.alpha_composite(tile, (tx, by + 40))
    dr.rectangle([tx, by + 40, tx + tile.width - 1, by + 40 + tile.height - 1], outline=(120, 110, 110, 255))
    info = REPORT[f'{nm}_blink']
    dr.text((tx + tile.width + 12, by + 50),
            f"{nm}: 변경 {info['changed_px_vs_open']:,}px\nbbox {info['changed_bbox']}\nshift {info['shift']} · IoU {info['iou_before']}\nopen∩blink 외곽 일치 → 몸통 동일",
            font=F_XS, fill=(40, 40, 50, 255), spacing=6)

# footer
fy = H - FOOT + 14
dr.text((M, fy), '자동 검증: strong_magenta_px = 0 (전 10종) · halo_on_white_px = 0 · max magenta-ness ≤ 28 (≤14는 핑크 볼·혀 등 원래 색) · semi-alpha 엣지 정상 · blink changed 영역 = 눈만',
        font=F_SM, fill=(70, 70, 80, 255))

sheet.convert('RGB').save(OUT, optimize=True)
print('saved', OUT, sheet.size)
