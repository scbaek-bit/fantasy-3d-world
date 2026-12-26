#!/usr/bin/env python3
"""2.5D 모션 코믹 시범 1호 — 마젠타(#FF00FF) 시트 → 투명 RGBA 컷팅 (프린지 0px).

raw/*.png (마젠타 단색 배경) -> rig-proto/*.png (RGBA, 배경 제거·디스필)
- 배경: 테두리에 붙은 마젠타 성분만 flood-fill (label) 로 제거
- 테두리 2px 밴드: 알파 = 1 - magenta-ness/255 로 부드럽게, RGB 는 안쪽 코어 색으로 디컨태미네이션
- blink 프레임: open 대비 마스크 상호상관으로 (dx,dy) 정렬 후, 차이가 눈 영역에만 국한되면
  open 위에 눈 영역만 패치 → 몸통 1px도 안 흔들림
"""
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'raw')
OUT = HERE


def magenta_ness(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return np.clip(np.minimum(r, b) - g, 0, 255)


def bg_condition(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return (r >= 200) & (b >= 200) & (g <= 140) & ((r - g) >= 80) & ((b - g) >= 80)


def cutout(rgb):
    """rgb: float32 HxWx3 (0..255) -> rgba float32 HxWx4, stats dict"""
    h, w, _ = rgb.shape
    cond = bg_condition(rgb)
    lab, n = ndimage.label(cond)
    # border-touching components
    border_labels = set(np.unique(np.concatenate([lab[0, :], lab[-1, :], lab[:, 0], lab[:, -1]])))
    border_labels.discard(0)
    bg = np.isin(lab, list(border_labels))
    # any remaining large magenta blobs fully enclosed (e.g. gap between arm & body) — treat as bg too if pure magenta
    inner_magenta = cond & (~bg)
    if inner_magenta.any():
        ilab, inn = ndimage.label(inner_magenta)
        sizes = ndimage.sum(inner_magenta, ilab, range(1, inn + 1))
        for i, s in enumerate(sizes, start=1):
            if s >= 6:  # pure magenta pocket -> background
                bg |= (ilab == i)

    fg = ~bg
    m = magenta_ness(rgb)
    # edge band: fg pixels within 4px of bg (generation gives a soft 2~4px magenta halo)
    band = ndimage.binary_dilation(bg, iterations=4) & fg
    core = fg & (~band)

    alpha = np.ones((h, w), dtype=np.float32)
    alpha[bg] = 0.0
    # soft alpha for the halo band: a = 1 - magenta-ness/255
    a_edge = np.clip(1.0 - m / 255.0, 0.0, 1.0)
    soft = band & (m > 14)
    alpha[soft] = a_edge[soft]

    # decontaminate: unmix magenta from partial pixels; tiny alpha -> nearest opaque colour
    out_rgb = rgb.copy()
    opaque_src = (fg & (~soft))
    if opaque_src.any():
        dist, (iy, ix) = ndimage.distance_transform_edt(~opaque_src, return_indices=True)
        nearest = rgb[iy, ix]
        partial = soft & (alpha < 0.999)
        a3 = np.maximum(alpha, 1e-3)[..., None]
        unmix = np.clip((rgb - (1.0 - alpha)[..., None] * np.array([255.0, 0.0, 255.0], dtype=np.float32)) / a3, 0, 255)
        out_rgb[partial] = unmix[partial]
        low = partial & (alpha < 0.5)
        out_rgb[low] = nearest[low]
        # opaque halo pixels with a slight magenta cast -> despill (lift green to min(R,B))
        cast = band & (~soft) & (m > 0)
        g = np.maximum(out_rgb[..., 1], np.minimum(out_rgb[..., 0], out_rgb[..., 2]))
        out_rgb[..., 1] = np.where(cast, g, out_rgb[..., 1])
        # fully transparent px -> copy nearest opaque colour (straight alpha stays clean)
        out_rgb[bg] = nearest[bg]

    # residual slivers: 1px-wide gaps between hair strands where magenta mixed in -> take nearest clean colour
    m2 = magenta_ness(out_rgb) * (alpha > 0)
    resid = (alpha > 0) & (m2 > 28)
    if resid.any():
        clean = (alpha > 0) & (~resid) & (m2 <= 18)
        if clean.any():
            _, (jy, jx) = ndimage.distance_transform_edt(~clean, return_indices=True)
            out_rgb[resid] = out_rgb[jy[resid], jx[resid]]

    rgba = np.zeros((h, w, 4), dtype=np.float32)
    rgba[..., :3] = out_rgb
    rgba[..., 3] = alpha * 255.0

    stats = {
        'size': [w, h],
        'bg_px': int(bg.sum()),
        'fg_px': int(fg.sum()),
        'core_px': int(core.sum()),
        'band_px': int(band.sum()),
        'soft_px': int(((alpha > 0) & (alpha < 1)).sum()),
    }
    return rgba, stats


def load_rgb(path):
    return np.asarray(Image.open(path).convert('RGB'), dtype=np.float32)


def save_rgba(arr, path):
    Image.fromarray(np.clip(arr + 0.5, 0, 255).astype(np.uint8), 'RGBA').save(path, optimize=True)


def shift_rgba(arr, dy, dx):
    out = np.zeros_like(arr)
    h, w = arr.shape[:2]
    ys0, ys1 = max(0, dy), min(h, h + dy)
    xs0, xs1 = max(0, dx), min(w, w + dx)
    yd0, yd1 = max(0, -dy), min(h, h - dy)
    xd0, xd1 = max(0, -dx), min(w, w - dx)
    out[ys0:ys1, xs0:xs1] = arr[yd0:yd1, xd0:xd1]
    return out


def best_shift(ref_mask, mov_mask, maxs=16):
    a = ref_mask.astype(np.float32)
    b = mov_mask.astype(np.float32)
    corr = signal.fftconvolve(a, b[::-1, ::-1], mode='same')
    cy, cx = a.shape[0] // 2, a.shape[1] // 2
    win = corr[cy - maxs:cy + maxs + 1, cx - maxs:cx + maxs + 1]
    iy, ix = np.unravel_index(np.argmax(win), win.shape)
    dy = iy - maxs
    dx = ix - maxs
    # fftconvolve 'same' with reversed kernel: peak offset (dy,dx) means mov shifted by (-dy,-dx)? verify by IoU
    best = None
    for ddy in range(dy - 1, dy + 2):
        for ddx in range(dx - 1, dx + 2):
            sh = shift_rgba(mov_mask[..., None], ddy, ddx)[..., 0] > 0.5
            iou = (sh & ref_mask).sum() / max(1, (sh | ref_mask).sum())
            if best is None or iou > best[0]:
                best = (iou, ddy, ddx)
    return best


def align_and_patch(name):
    """open/blink 정렬 → 눈 영역만 패치한 blink 생성. 반환: info dict"""
    op_raw = load_rgb(os.path.join(RAW, f'{name}-front-open.png'))
    bl_raw = load_rgb(os.path.join(RAW, f'{name}-front-blink.png'))
    op_rgba, _ = cutout(op_raw)
    bl_rgba, _ = cutout(bl_raw)
    op_m = op_rgba[..., 3] > 128
    bl_m0 = bl_rgba[..., 3] > 128
    iou0 = (op_m & bl_m0).sum() / max(1, (op_m | bl_m0).sum())
    iou, dy, dx = best_shift(op_m, bl_m0)
    bl_rgba = shift_rgba(bl_rgba, dy, dx)
    bl_raw_s = shift_rgba(bl_raw, dy, dx) if False else None

    # diff between aligned blink and open (only where both opaque or visible)
    vis = (op_rgba[..., 3] > 32) | (bl_rgba[..., 3] > 32)
    diff = np.abs(op_rgba[..., :3] - bl_rgba[..., :3]).max(axis=-1)
    diff_m = (diff > 30) & vis
    dl, dn = ndimage.label(ndimage.binary_dilation(diff_m, iterations=2))
    clusters = []
    for i in range(1, dn + 1):
        px = int((diff_m & (dl == i)).sum())
        if px < 15:
            continue
        ys, xs = np.where(dl == i)
        clusters.append({'bbox': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())], 'px': px, 'label': i})
    clusters.sort(key=lambda c: -c['px'])
    h, w = op_rgba.shape[:2]
    total_fg = int(vis.sum())
    diff_frac = float(diff_m.sum()) / max(1, total_fg)

    # 눈 영역(가장 큰 diff 클러스터의 20% 이상)만 open 위에 패치 -> 몸통은 open 과 1px도 다르지 않음
    patched = False
    if clusters:
        top = clusters[0]['px']
        eye_labels = [c['label'] for c in clusters if c['px'] >= top * 0.2]
        eye_mask = np.isin(dl, eye_labels) & diff_m
        ys, xs = np.where(eye_mask)
        if diff_m.sum() / max(1, total_fg) < 0.12 and ys.max() < h * 0.62:
            patch_mask = ndimage.binary_dilation(eye_mask, iterations=8)
            fm = ndimage.gaussian_filter(patch_mask.astype(np.float32), sigma=3.0)
            fm = np.clip(fm * 1.5, 0, 1)
            fm[op_rgba[..., 3] <= 0] = 0
            fm = fm[..., None]
            out = op_rgba.copy()
            out[..., :3] = op_rgba[..., :3] * (1 - fm) + bl_rgba[..., :3] * fm
            # 알파는 open 그대로 (패치 내부는 불투명)
            bl_rgba = out
            patched = True

    save_rgba(bl_rgba, os.path.join(OUT, f'{name}-front-blink.png'))
    save_rgba(op_rgba, os.path.join(OUT, f'{name}-front-open.png'))
    # 패치 후 open vs blink 실제 차이 px
    d2 = (np.abs(op_rgba[..., :3] - bl_rgba[..., :3]).max(-1) > 8) & (op_rgba[..., 3] > 0)
    changed = int(d2.sum())
    return {'name': name, 'iou_before': round(float(iou0), 4), 'iou_after': round(float(iou), 4),
            'shift': [int(dy), int(dx)], 'diff_frac': round(diff_frac, 4),
            'clusters': [{k: v for k, v in c.items() if k != 'label'} for c in clusters[:8]],
            'patched_eye_only': patched, 'changed_px_vs_open': changed,
            'changed_bbox': [int(np.where(d2)[1].min()), int(np.where(d2)[0].min()),
                             int(np.where(d2)[1].max()), int(np.where(d2)[0].max())] if changed else None}


def main():
    report = {}
    # blink pairs
    report['hero_blink'] = align_and_patch('hero')
    report['cat_blink'] = align_and_patch('cat')

    singles = ['hero-side-run', 'hero-back', 'hero-cape-layer',
               'cat-side-run', 'cat-back', 'cat-tail']
    for s in singles:
        raw = load_rgb(os.path.join(RAW, s + '.png'))
        rgba, st = cutout(raw)
        save_rgba(rgba, os.path.join(OUT, s + '.png'))
        report[s] = st
        print(s, st)

    # ---- verify every final file ----
    verify = {}
    for f in sorted(os.listdir(OUT)):
        if not f.endswith('.png') or f == 'rig-proto-qa.png':
            continue
        im = Image.open(os.path.join(OUT, f))
        if im.mode != 'RGBA':
            continue
        a = np.asarray(im, dtype=np.float32)
        rgb, al = a[..., :3], a[..., 3]
        vis = al > 0
        m = magenta_ness(rgb)
        # magenta-looking visible pixels: strong magenta
        strong = vis & (rgb[..., 0] > 190) & (rgb[..., 2] > 190) & (rgb[..., 1] < 110)
        semi = (al > 0) & (al < 250)
        # composite on white & count pink halo pixels
        comp_w = rgb * (al[..., None] / 255) + 255 * (1 - al[..., None] / 255)
        halo_w = (comp_w[..., 0] > 200) & (comp_w[..., 2] > 200) & (comp_w[..., 1] < 150) & (al > 0)
        ys, xs = np.where(al > 20)
        bbox = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None
        verify[f] = {'size': list(im.size), 'visible_px': int(vis.sum()), 'semi_px': int(semi.sum()),
                     'strong_magenta_px': int(strong.sum()), 'halo_on_white_px': int(halo_w.sum()),
                     'max_magenta_ness_visible': float(m[vis].max()) if vis.any() else 0,
                     'bbox': bbox}
    report['verify'] = verify
    with open(os.path.join(HERE, 'cutout-report.json'), 'w') as fp:
        json.dump(report, fp, ensure_ascii=False, indent=1)
    print(json.dumps(report, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
