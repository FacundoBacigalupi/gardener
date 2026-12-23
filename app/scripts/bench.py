"""Measures the plant classifier on your own photos and compares preprocessing variants.

Usage (from app/):
    python scripts/bench.py [photos_folder] [--save results.csv]

Layout of the photos folder (default: bench/photos), one subfolder per species:
    bench/photos/Crassula ovata/IMG_0001.jpg
    bench/photos/Spathiphyllum wallisii/IMG_0002.jpg
A folder whose name is not in src/data/plantLabels.json counts as "out of catalog": it is not
scored for accuracy, but its confidences are reported (how sure the model is when it cannot be right).

Photos should be framed as a user would frame them in the app (the app crops a square first).
Needs: numpy, Pillow, ai-edge-litert (pip install ai-edge-litert).

The variants must stay in step with `app/src/lib/classifier.ts`.
"""
import csv
import json
import sys
from pathlib import Path

import numpy as np
from ai_edge_litert.interpreter import Interpreter
from PIL import Image, ImageOps

APP = Path(__file__).resolve().parent.parent
LOAD, SIZE = 366, 320  # same as the app: center square -> 366 px -> 320 crop
M = LOAD - SIZE
IMAGES = {'.jpg', '.jpeg', '.png', '.webp'}
HIGH, LOW = 0.9, 0.5  # confidence levels: keep in step with src/lib/confidence.ts


def center_square(img):
    side = min(img.size)
    x, y = (img.width - side) // 2, (img.height - side) // 2
    return img.crop((x, y, x + side, y + side))


def crop(img, x, y):
    return img.crop((x, y, x + SIZE, y + SIZE))


def views(photo):
    """Name -> list of 320x320 images derived from one photo."""
    sq = center_square(photo)
    big = sq.resize((LOAD, LOAD), Image.BILINEAR)
    c = M // 2
    center = crop(big, c, c)
    corners = [crop(big, 0, 0), crop(big, M, 0), crop(big, 0, M), crop(big, M, M)]
    full = sq.resize((SIZE, SIZE), Image.BILINEAR)  # the whole square, nothing cut off
    flip = ImageOps.mirror
    return {
        'center (now)': [center],
        'center+flip': [center, flip(center)],
        'full': [full],
        'full+center': [full, center],
        'full+center+flip': [full, center, flip(full), flip(center)],
        '5 crops': [center] + corners,
        '5 crops+full': [full, center] + corners,
        '5 crops+full+flip': [full, center] + corners + [flip(v) for v in [full, center] + corners],
    }


def load_model():
    it = Interpreter(model_path=str(APP / 'assets/models/iris9.tflite'))
    it.allocate_tensors()
    return it


def probs(it, imgs):
    """Probabilities of every image, shape (n, 1569)."""
    inp, out = it.get_input_details()[0], it.get_output_details()[0]
    rows = []
    for im in imgs:
        x = np.asarray(im.convert('RGB'), dtype=np.float32)[None]
        it.set_tensor(inp['index'], x)
        it.invoke()
        rows.append(it.get_tensor(out['index'])[0].copy())
    return np.array(rows)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    save = sys.argv[sys.argv.index('--save') + 1] if '--save' in sys.argv else None
    if save:
        args = [a for a in args if a != save]
    folder = Path(args[0]) if args else APP / 'bench/photos'
    labels = json.load(open(APP / 'src/data/plantLabels.json', encoding='utf-8'))
    index = {n: i for i, n in enumerate(labels)}

    files = sorted((d.name, f) for d in folder.iterdir() if d.is_dir() for f in d.iterdir() if f.suffix.lower() in IMAGES)
    if not files:
        sys.exit(f'No photos found in {folder} (expected one subfolder per species).')

    it = load_model()
    variants = None
    records = []  # (species is in the catalog, right, score, genus right) for the first variant
    stats = {}  # variant -> {'top1', 'top3', 'n', 'conf_ok', 'conf_bad', 'unk_conf'}
    rows = []
    for species, f in files:
        photo = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
        vs = views(photo)
        variants = variants or list(vs)
        for name, imgs in vs.items():
            p = probs(it, imgs).mean(axis=0)
            top = np.argsort(p)[::-1][:3]
            s = stats.setdefault(name, dict(top1=0, top3=0, n=0, ok=[], bad=[], unk=[]))
            if species in index:
                s['n'] += 1
                s['top1'] += top[0] == index[species]
                s['top3'] += index[species] in top
                (s['ok'] if top[0] == index[species] else s['bad']).append(float(p[top[0]]))
            else:
                s['unk'].append(float(p[top[0]]))
            if name == variants[0]:
                gp = {}
                for i, v in enumerate(p):
                    gp[labels[i].split()[0]] = gp.get(labels[i].split()[0], 0) + float(v)
                records.append((species in index, labels[top[0]] == species, float(p[top[0]]), max(gp, key=gp.get) == species.split()[0]))
            rows.append([species, f.name, name, labels[top[0]], f'{p[top[0]]:.3f}', labels[top[1]], labels[top[2]]])

    n_known = stats[variants[0]]['n']
    print(f'{len(files)} photos, {n_known} of species in the catalog, {len(files) - n_known} out of catalog\n')
    w = max(len(v) for v in variants)
    print(f'{"variant":<{w}}  top-1   top-3   conf if right / if wrong   conf out of catalog')
    for v in variants:
        s = stats[v]
        mean = lambda xs: f'{np.mean(xs):.2f}' if xs else '  - '
        if s['n']:
            print(f'{v:<{w}}  {s["top1"] / s["n"]:5.1%}  {s["top3"] / s["n"]:5.1%}   {mean(s["ok"])} / {mean(s["bad"])}                   {mean(s["unk"])}')
        else:
            print(f'{v:<{w}}  (no photo of a catalog species)   {mean(s["unk"])}')
    # What each confidence level means, measured with the first variant (the one the app uses).
    print('\nConfidence levels (first variant): photos by level and what they were')
    print('level                    photos  right  wrong species  out of catalog')
    for name, lo, hi in [('high (>= %.1f)' % HIGH, HIGH, 2), ('medium (%.1f - %.1f)' % (LOW, HIGH), LOW, HIGH), ('low (< %.1f)' % LOW, -1, LOW)]:
        grp = [r for r in records if lo <= r[2] < hi]
        print(f'{name:<24} {len(grp):6}  {sum(r[0] and r[1] for r in grp):5}  {sum(r[0] and not r[1] for r in grp):13}  {sum(not r[0] for r in grp):14}')
    wrong = [r for r in records if r[0] and not r[1]]
    print(f'Wrong species with the right genus: {sum(r[3] for r in wrong)} of {len(wrong)} (what a genus fallback could recover)')
    if n_known < 30:
        print(f'\nOnly {n_known} scored photos: differences of a few points are noise.')

    if save:
        with open(save, 'w', newline='', encoding='utf-8') as fh:
            w = csv.writer(fh)
            w.writerow(['species', 'file', 'variant', 'top1', 'score', 'top2', 'top3'])
            w.writerows(rows)
        print(f'Details in {save}')


if __name__ == '__main__':
    main()
