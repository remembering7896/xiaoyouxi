#!/usr/bin/env python3
"""把球员头像合并为少量 WebP 精灵图，满足上传包文件数限制。
输入：assets/players/head/*、assets/players/era/*
输出：assets/players/sprites/player-sheet-*.webp、photos/player-sprites.js
"""
from PIL import Image, ImageOps
import glob, json, os, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CELL_W, CELL_H = 160, 200
COLS, ROWS = 5, 5
PER_SHEET = COLS * ROWS
SHEET_W, SHEET_H = CELL_W * COLS, CELL_H * ROWS
OUT_DIR = os.path.join(ROOT, 'assets', 'players', 'sprites')
MAP_PATH = os.path.join(ROOT, 'photos', 'player-sprites.js')
os.makedirs(OUT_DIR, exist_ok=True)

files = []
for pattern in ('assets/players/head/*', 'assets/players/era/*'):
    files.extend(glob.glob(os.path.join(ROOT, pattern)))
files = sorted(set(files), key=lambda p: p.replace('\\', '/'))
if not files:
    raise SystemExit('no player photos found')

# 删除旧精灵图，避免残留
for old in glob.glob(os.path.join(OUT_DIR, 'player-sheet-*.webp')):
    os.remove(old)

mapping = {}
for sheet_index in range(math.ceil(len(files) / PER_SHEET)):
    chunk = files[sheet_index * PER_SHEET:(sheet_index + 1) * PER_SHEET]
    sheet = Image.new('RGBA', (SHEET_W, SHEET_H), (0, 0, 0, 0))
    for i, file_path in enumerate(chunk):
        try:
            im = Image.open(file_path)
            im = ImageOps.exif_transpose(im).convert('RGBA')
            # 4:5 裁切，保留人物面部区域；与原 object-fit: cover 语义一致
            im = ImageOps.fit(im, (CELL_W, CELL_H), method=Image.Resampling.LANCZOS, centering=(0.5, 0.42))
        except Exception as exc:
            print('skip', file_path, exc)
            continue
        x = (i % COLS) * CELL_W
        y = (i // COLS) * CELL_H
        sheet.paste(im, (x, y), im)
        rel = os.path.relpath(file_path, ROOT).replace('\\', '/')
        mapping[rel] = {
            's': 'assets/players/sprites/player-sheet-%02d.webp' % (sheet_index + 1),
            'x': x, 'y': y, 'cw': CELL_W, 'ch': CELL_H, 'sw': SHEET_W, 'sh': SHEET_H,
        }
    out = os.path.join(OUT_DIR, 'player-sheet-%02d.webp' % (sheet_index + 1))
    sheet.save(out, 'WEBP', quality=82, method=6)
    print('wrote', os.path.relpath(out, ROOT), len(chunk), 'cells', os.path.getsize(out), 'bytes')

os.makedirs(os.path.dirname(MAP_PATH), exist_ok=True)
with open(MAP_PATH, 'w', encoding='utf-8') as f:
    f.write('/* 球员头像精灵图索引：由 tools/build-player-sprites.py 生成。 */\n')
    f.write('window.PLAYER_PHOTO_SPRITES=')
    json.dump(mapping, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('mapped', len(mapping), 'photos ->', math.ceil(len(files) / PER_SHEET), 'sheets')
print('map bytes', os.path.getsize(MAP_PATH))
