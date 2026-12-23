#!/usr/bin/env python3
"""Build all game-ready assets for 晨露谷 / Sunnyside Valley from the supplied Sunnyside packs
and the CC0 Kenney audio packs. Run from the project root: python3 tools/build_assets.py"""
from PIL import Image, ImageDraw, ImageFilter
import os, glob, shutil, random, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '_assets_src', 'Sunnyside_World_ASSET_PACK_V2.1', 'Sunnyside_World_Assets')
HDL = os.path.join(ROOT, '_audio_src', 'packs')
OUT = os.path.join(ROOT, 'assets')

def ensure(*parts):
    p = os.path.join(OUT, *parts); os.makedirs(p, exist_ok=True); return p

def copy(src, *dst):
    p = os.path.join(OUT, *dst); os.makedirs(os.path.dirname(p), exist_ok=True); shutil.copyfile(src, p); return p

# ---------------------------------------------------------------- characters
CHARS = {
    'player': {'hair': 'longhair', 'actions': ['idle', 'walk', 'run', 'dig', 'watering', 'axe', 'mining', 'reeling', 'caught', 'doing']},
    'mei':    {'hair': 'curlyhair', 'actions': ['idle', 'walk']},
    'mu':     {'hair': 'mophair', 'actions': ['idle', 'walk']},
    'man':    {'hair': 'shorthair', 'actions': ['idle', 'walk']},
}
ACTION_FOLDER = {'idle': 'IDLE', 'walk': 'WALKING', 'run': 'RUN', 'dig': 'DIG', 'watering': 'WATERING',
                 'axe': 'AXE', 'mining': 'MINING', 'reeling': 'REELING', 'caught': 'CAUGHT', 'doing': 'DOING'}
ACTION_VERB = {'idle': 'idle', 'walk': 'walk', 'run': 'run', 'dig': 'dig', 'watering': 'watering', 'axe': 'axe',
               'mining': 'mining', 'reeling': 'reeling', 'caught': 'caught', 'doing': 'doing'}

def build_characters():
    outdir = ensure('characters')
    for cid, cfg in CHARS.items():
        for act in cfg['actions']:
            folder = os.path.join(SRC, 'Characters', 'Human', ACTION_FOLDER[act])
            verb = ACTION_VERB[act]
            base = glob.glob(os.path.join(folder, f'base_{verb}_strip*.png'))
            hair = glob.glob(os.path.join(folder, f"{cfg['hair']}_{verb}_strip*.png"))
            tools = glob.glob(os.path.join(folder, f'tools_{verb}_strip*.png'))
            if not base or not hair:
                print('  missing char layers', cid, act, base, hair); continue
            b = Image.open(base[0]).convert('RGBA')
            h = Image.open(hair[0]).convert('RGBA')
            comp = Image.new('RGBA', b.size, (0, 0, 0, 0)); comp.alpha_composite(b); comp.alpha_composite(h)
            if tools:
                comp.alpha_composite(Image.open(tools[0]).convert('RGBA'))
            comp.save(os.path.join(outdir, f'{cid}_{act}.png'))

# ---------------------------------------------------------------- crops / items / animals / trees / ui
CROPS = ['parsnip', 'radish', 'carrot', 'wheat', 'kale', 'beetroot', 'potato', 'cabbage', 'cauliflower', 'sunflower', 'pumpkin']

def build_crops():
    for c in CROPS:
        for i in range(6):
            src = os.path.join(SRC, 'Elements', 'Crops', f'{c}_{i:02d}.png')
            if os.path.exists(src): copy(src, 'crops', f'{c}_{i:02d}.png')
    for name in ['seeds_generic', 'wood', 'rock', 'fish', 'egg', 'milk', 'crate_base', 'crate_top', 'soil_00', 'soil_01', 'soil_03', 'soil_04']:
        copy(os.path.join(SRC, 'Elements', 'Crops', f'{name}.png'), 'items', f'{name}.png')

def build_animals_trees():
    for f in glob.glob(os.path.join(SRC, 'Elements', 'Animals', '*.png')):
        copy(f, 'animals', os.path.basename(f))
    for f in glob.glob(os.path.join(SRC, 'Elements', 'Plants', '*.png')):
        copy(f, 'trees', os.path.basename(f))

def build_props():
    """World obstacles: boulders cut from the supplied tileset plus small generated weed & stump sprites."""
    ts = Image.open(os.path.join(SRC, 'Tileset', 'spr_tileset_sunnysideworld_16px.png')).convert('RGBA')
    out = ensure('trees')
    ts.crop((852, 344, 888, 376)).save(os.path.join(out, 'boulder.png'))
    ts.crop((852, 374, 888, 400)).save(os.path.join(out, 'boulder_ore.png'))
    # weed (transparent 18x16)
    im = Image.new('RGBA', (18, 16), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for x0, dx, top in [(3, -2, 4), (6, 0, 1), (9, 1, 3), (12, 3, 5), (5, -3, 7), (11, 3, 8)]:
        d.line([(x0, 15), (x0 + dx, top)], fill=(41, 114, 57), width=2)
        d.line([(x0, 15), (x0 + dx, top)], fill=(73, 158, 72), width=1)
    for x0, y0 in [(5, 7), (11, 4), (14, 8)]:
        d.rectangle([x0, y0, x0 + 2, y0 + 3], fill=(85, 174, 80)); d.point((x0, y0), fill=(136, 214, 106))
    d.rectangle([2, 14, 15, 15], fill=(46, 122, 57))
    im.save(os.path.join(out, 'weed.png'))
    # stump (transparent 22x18)
    im = Image.new('RGBA', (22, 18), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([2, 9, 20, 17], fill=(58, 41, 30))
    d.rectangle([3, 6, 19, 12], fill=(112, 70, 42)); d.rectangle([4, 7, 9, 13], fill=(140, 90, 52))
    d.ellipse([3, 2, 19, 11], fill=(72, 46, 32)); d.ellipse([4, 3, 18, 10], fill=(206, 154, 98))
    d.arc([7, 4, 15, 9], 0, 320, fill=(154, 104, 64)); d.ellipse([9, 5, 13, 8], outline=(154, 104, 64))
    d.rectangle([18, 10, 21, 13], fill=(112, 70, 42))
    im.save(os.path.join(out, 'stump.png'))

def build_ui():
    for name in ['axe', 'pickaxe', 'shovel', 'water', 'rod', 'hammer', 'basket', 'plant', 'sandtimer',
                 'happiness_01', 'happiness_02', 'happiness_03', 'happiness_04', 'greenbar_00', 'greenbar_01',
                 'greenbar_02', 'greenbar_03', 'greenbar_04', 'greenbar_05', 'greenbar_06', 'bluebar_00',
                 'bluebar_01', 'bluebar_02', 'bluebar_03', 'bluebar_04', 'bluebar_05', 'bluebar_06',
                 'redbar_00', 'redbar_01', 'redbar_02', 'redbar_03', 'redbar_04', 'redbar_05', 'redbar_06',
                 'confirm', 'cancel', 'search', 'expression_love']:
        src = os.path.join(SRC, 'UI', f'{name}.png')
        if os.path.exists(src): copy(src, 'ui', f'{name}.png')

# ---------------------------------------------------------------- audio
AUDIO = {
    # source relative to _audio_src/packs/
    'select': 'interface-sounds/Audio/click_001.ogg',
    'open': 'interface-sounds/Audio/open_001.ogg',
    'close': 'interface-sounds/Audio/close_001.ogg',
    'confirm': 'interface-sounds/Audio/confirmation_002.ogg',
    'error': 'interface-sounds/Audio/error_003.ogg',
    'drop1': 'interface-sounds/Audio/drop_001.ogg',
    'drop2': 'interface-sounds/Audio/drop_002.ogg',
    'drop3': 'interface-sounds/Audio/drop_003.ogg',
    'drop4': 'interface-sounds/Audio/drop_004.ogg',
    'coin': 'rpg-audio/Audio/handleCoins.ogg',
    'coin2': 'rpg-audio/Audio/handleCoins2.ogg',
    'chop': 'rpg-audio/Audio/chop.ogg',
    'door': 'rpg-audio/Audio/doorOpen_2.ogg',
    'creak': 'rpg-audio/Audio/creak1.ogg',
    'pluck': 'interface-sounds/Audio/pluck_001.ogg',
    'question': 'interface-sounds/Audio/question_002.ogg',
    'j_harvest': 'music-jingles/Audio/Pizzicato jingles/jingles_PIZZI04.ogg',
    'j_catch': 'music-jingles/Audio/Pizzicato jingles/jingles_PIZZI07.ogg',
    'j_dialog': 'music-jingles/Audio/Pizzicato jingles/jingles_PIZZI10.ogg',
    'j_quest': 'music-jingles/Audio/Pizzicato jingles/jingles_PIZZI12.ogg',
    'j_day': 'music-jingles/Audio/Steel jingles/jingles_STEEL07.ogg',
    'j_sleep': 'music-jingles/Audio/Pizzicato jingles/jingles_PIZZI16.ogg',
    'j_fail': 'music-jingles/Audio/Pizzicato jingles/jingles_PIZZI00.ogg',
    'step0': 'impact-sounds/Audio/footstep_grass_000.ogg',
    'step1': 'impact-sounds/Audio/footstep_grass_001.ogg',
    'step2': 'impact-sounds/Audio/footstep_grass_002.ogg',
    'step3': 'impact-sounds/Audio/footstep_grass_003.ogg',
    'step4': 'impact-sounds/Audio/footstep_grass_004.ogg',
    'mine0': 'impact-sounds/Audio/impactMining_000.ogg',
    'mine1': 'impact-sounds/Audio/impactMining_001.ogg',
    'mine2': 'impact-sounds/Audio/impactMining_002.ogg',
    'wood0': 'impact-sounds/Audio/impactWood_medium_000.ogg',
    'wood1': 'impact-sounds/Audio/impactWood_medium_001.ogg',
    'wood2': 'impact-sounds/Audio/impactWood_medium_002.ogg',
    'soft0': 'impact-sounds/Audio/impactSoft_medium_000.ogg',
    'soft1': 'impact-sounds/Audio/impactSoft_medium_001.ogg',
    'soft2': 'impact-sounds/Audio/impactSoft_medium_002.ogg',
}

def build_audio():
    outdir = ensure('audio')
    for name, rel in AUDIO.items():
        src = os.path.join(HDL, rel)
        if os.path.exists(src): shutil.copyfile(src, os.path.join(outdir, f'{name}.ogg'))
        else: print('  missing audio', rel)

# ---------------------------------------------------------------- buildings cropped from the promo scene
def feather(im, left=10, top=10, right=10, bottom=4):
    im = im.convert('RGBA'); w, h = im.size
    a = im.getchannel('A'); ap = a.load()
    for y in range(h):
        for x in range(w):
            f = 1.0
            if x < left: f = min(f, x / left)
            if x > w - 1 - right: f = min(f, (w - 1 - x) / right)
            if y < top: f = min(f, y / top)
            if y > h - 1 - bottom: f = min(f, (h - 1 - y) / bottom)
            f = max(0.0, min(1.0, f)); f = f * f * (3 - 2 * f)
            ap[x, y] = int(ap[x, y] * f)
    im.putalpha(a); return im

def polygon_alpha(im, pts, ref, blur=1.0):
    """Multiply the image alpha by a blurred polygon silhouette (points given in the source-crop space ref=(w,h))."""
    im = im.convert('RGBA'); w, h = im.size
    spts = [(x * w / ref[0], y * h / ref[1]) for x, y in pts]
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).polygon(spts, fill=255)
    if blur: m = m.filter(ImageFilter.GaussianBlur(blur))
    a = im.getchannel('A'); a = Image.composite(a, Image.new('L', (w, h), 0), m)
    # multiply original alpha by mask
    orig = im.getchannel('A'); out_a = Image.new('L', (w, h)); out_a.putdata([int(x * y / 255) for x, y in zip(orig.getdata(), m.getdata())])
    im.putalpha(out_a); return im

def draw_farmhouse_door(im):
    d = ImageDraw.Draw(im)
    x, y = 68, 61
    # stone step
    d.rectangle([x - 4, y + 27, x + 32, y + 31], fill=(147, 143, 138), outline=(92, 80, 70))
    d.rectangle([x - 1, y + 27, x + 29, y + 29], fill=(197, 190, 177))
    # door frame / arch
    d.rectangle([x, y, x + 28, y + 27], fill=(78, 46, 30))
    d.rectangle([x + 2, y + 2, x + 26, y + 27], fill=(184, 115, 62))
    d.pieslice([x + 1, y - 8, x + 27, y + 10], 180, 360, fill=(78, 46, 30))
    d.pieslice([x + 3, y - 6, x + 25, y + 8], 180, 360, fill=(184, 115, 62))
    # planks
    for px in (x + 10, x + 18):
        d.line([(px, y + 2), (px, y + 26)], fill=(139, 82, 43))
    # glass window
    d.rectangle([x + 7, y + 7, x + 21, y + 17], fill=(56, 42, 34))
    d.rectangle([x + 8, y + 8, x + 20, y + 16], fill=(107, 211, 239))
    d.line([(x + 14, y + 8), (x + 14, y + 16)], fill=(56, 42, 34))
    d.line([(x + 8, y + 12), (x + 20, y + 12)], fill=(56, 42, 34))
    d.line([(x + 9, y + 9), (x + 12, y + 9)], fill=(224, 250, 255))
    # knob
    d.rectangle([x + 22, y + 21, x + 24, y + 23], fill=(255, 216, 92))
    # wall lantern
    d.rectangle([x - 9, y + 8, x - 4, y + 15], fill=(60, 42, 33))
    d.rectangle([x - 8, y + 9, x - 5, y + 14], fill=(255, 218, 98))
    return im

BUILDING_POS = {'farmhouse': (80, 64), 'bluehouse': (514, 62), 'store': (686, 52)}

def build_buildings():
    ex = Image.open(os.path.join(SRC, 'Sunnyside_World_ExampleScene.png')).convert('RGBA')
    out = ensure('buildings')
    # Farmhouse (orange roof cottage). The lawn margin feathers into the grass lawn.
    farm = ex.crop((2822, 1608, 3180, 1838)).resize((158, 102), Image.LANCZOS)
    farm = feather(farm, 12, 7, 12, 4)
    farm = draw_farmhouse_door(farm)
    farm.save(os.path.join(out, 'farmhouse.png'))
    # General store (green shingle roof building) — masked to the silhouette so no lawn rectangle remains
    sc = (2100, 1698, 2316, 1968)  # 216 x 270
    store = ex.crop(sc).resize((98, 122), Image.LANCZOS)
    store = polygon_alpha(store, [(96, 2), (146, 12), (190, 38), (193, 62), (194, 216), (215, 224), (215, 250), (204, 261), (156, 268), (8, 268), (0, 252), (0, 44), (46, 22)], ref=(216, 270), blur=1.1)
    store.save(os.path.join(out, 'store.png'))
    # Guest house with the blue shingle roof and rooftop duck
    bc = (2034, 1206, 2378, 1588)  # 344 x 382
    blue = ex.crop(bc).resize((116, 129), Image.LANCZOS)
    blue = polygon_alpha(blue, [(172, 40), (192, 54), (212, 64), (334, 100), (342, 124), (344, 258), (340, 344), (312, 350), (286, 356), (56, 356), (30, 346), (4, 336), (0, 282), (4, 124), (58, 94), (130, 66), (152, 54)], ref=(344, 382), blur=1.2)
    blue.save(os.path.join(out, 'bluehouse.png'))

# ---------------------------------------------------------------- pixel helpers for the world background
def P(x, y): return (int(x), int(y))
GRASS = (99, 199, 77)
GRASS_L = (118, 212, 92)
GRASS_D = (86, 183, 70)
GRASS_DD = (70, 160, 65)

def smoothline(draw, pts, fill, width):
    draw.line(pts, fill=fill, width=width, joint='curve')
    r = width // 2
    for x, y in pts:
        draw.ellipse([x - r, y - r, x + r, y + r], fill=fill)

def blob_points(cx, cy, rx, ry, k=1.0, wobble=0.07, seed=0, n=80):
    pts = []
    for i in range(n):
        th = 2 * math.pi * i / n
        r1 = 1 + wobble * math.sin(3 * th + 0.8 + seed) + 0.045 * math.cos(5 * th + 1.7 + seed)
        pts.append((cx + rx * k * r1 * math.cos(th), cy + ry * k * r1 * math.sin(th)))
    return pts

def add_detail_flowers(bg, mask, rng, count=150):
    """Scatter flowers, tufts and pebbles onto unoccupied grass."""
    d = ImageDraw.Draw(bg)
    mpx = mask.load(); W, H = bg.size
    placed = 0; tries = 0
    while placed < count and tries < count * 40:
        tries += 1
        x = rng.randint(16, W - 18); y = rng.randint(28, H - 14)
        if any(mpx[x + dx, y + dy] > 0 for dx in (-5, 0, 5) for dy in (-4, 0, 4)): continue
        if abs((x + y) % 1) >= 1: continue
        kind = rng.random()
        if kind < 0.42:  # grass tuft
            c = rng.choice([GRASS_D, GRASS_DD, (60, 146, 58)])
            d.line([(x, y), (x - 2, y - 3)], fill=c); d.line([(x + 1, y), (x + 1, y - 4)], fill=c); d.line([(x + 2, y), (x + 4, y - 3)], fill=c)
            if rng.random() < 0.5: d.point((x - 1, y + 2), fill=GRASS_L); d.point((x + 3, y + 3), fill=GRASS_L)
        elif kind < 0.82:  # flowers
            petal = rng.choice([(255, 248, 230), (255, 225, 98), (255, 150, 178), (190, 160, 255), (255, 180, 110)])
            cx = x; cy = y
            d.point([(cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)], fill=petal)
            d.point((cx, cy), fill=(250, 178, 52))
            if rng.random() < 0.35:
                for i, j in [(-3, 1), (3, 1), (0, 3)]:
                    d.point((cx + i, cy + j), fill=(255, 246, 224)); d.point((cx + i, cy + j + 1), fill=(250, 196, 64))
            # stem/leaf
            if rng.random() < 0.6: d.point((cx, cy + 2), fill=(57, 140, 60)); d.point((cx + 1, cy + 2), fill=(57, 140, 60))
        elif kind < 0.92:  # small stone / pebble
            c = rng.choice([(168, 174, 186), (197, 199, 204), (129, 138, 155)])
            d.rectangle([x, y, x + 2, y + 1], fill=c); d.point((x + 1, y - 1), fill=(230, 233, 238))
        else:  # tiny bush leaves
            c = rng.choice([GRASS_D, (58, 150, 62)])
            d.rectangle([x - 2, y - 1, x + 2, y + 1], fill=c); d.rectangle([x - 1, y - 2, x + 1, y], fill=GRASS_L)
        placed += 1

def make_bg():
    W, H = 960, 640
    rng = random.Random(77123)
    bg = Image.new('RGBA', (W, H), GRASS)
    zone = Image.new('L', (W, H), 0)  # 0 = grass, 255 = taken
    zd = ImageDraw.Draw(zone)
    bd = ImageDraw.Draw(bg)

    # --- soft grass colour variation (subtle)
    patch = Image.new('RGBA', (W, H), (0, 0, 0, 0)); pd = ImageDraw.Draw(patch)
    for _ in range(70):
        x, y = rng.randint(0, W), rng.randint(0, H); rx, ry = rng.randint(20, 70), rng.randint(12, 40)
        col = rng.choice([(120, 215, 92, 26), (80, 178, 68, 26), (110, 208, 86, 24)])
        pd.ellipse([x - rx, y - ry, x + rx, y + ry], fill=col)
    patch = patch.filter(ImageFilter.GaussianBlur(8)); bg.alpha_composite(patch); bd = ImageDraw.Draw(bg)

    # scattered two-pixel grass texture
    for _ in range(2400):
        x = rng.randrange(0, W, 2); y = rng.randrange(0, H, 2)
        c = rng.choice([GRASS_L, GRASS_L, GRASS_D, GRASS_D, (108, 204, 84)])
        bd.point((x, y), fill=c); bd.point((x + 1, y), fill=c)

    # ---- plaza
    def poly_round(rect, r, col, outline=None, width=1):
        bd.rounded_rectangle(rect, radius=r, fill=col, outline=outline, width=width)

    poly_round([498, 50, 900, 254], 22, (180, 134, 88)); zd.rounded_rectangle([498, 50, 900, 254], radius=22, fill=255)
    poly_round([501, 53, 897, 251], 20, (223, 181, 128))
    # cobble texture
    for _ in range(420):
        x = rng.randint(506, 888); y = rng.randint(58, 246)
        if not (zone.getpixel((x, y))): continue
        c = rng.choice([(232, 193, 143), (211, 167, 114), (229, 188, 137), (204, 160, 110)])
        bd.rounded_rectangle([x, y, x + rng.choice([3, 5, 7]), y + rng.choice([2, 3])], radius=1, fill=c)

    # ---- grassy lawns the town buildings sit on (rounded, so building sprites blend naturally)
    def lawn(rect, radius=22, seed=1):
        # Soft grass island: keep the already-textured grass, add a few extra tufts and a faint edge.
        lr = random.Random(seed)
        zd.rounded_rectangle(rect, radius=radius, fill=255)
        bd.rounded_rectangle(rect, radius=radius, outline=(84, 179, 68), width=1)
        for _ in range(int((rect[2] - rect[0]) * (rect[3] - rect[1]) / 45)):
            x = lr.randint(rect[0] + 2, rect[2] - 3); y = lr.randint(rect[1] + 2, rect[3] - 3)
            c = lr.choice([GRASS_L, GRASS_D, (108, 204, 84), (74, 168, 65)])
            bd.point((x, y), fill=c); bd.point((x + 1, y), fill=c)
    lawn([500, 48, 648, 198], 26, 3)     # blue guest house lawn
    lawn([672, 42, 804, 192], 24, 7)     # general store lawn
    # tiny flower tufts inside lawns, away from the footprints
    for fx, fy in [(508, 184), (632, 104), (642, 186), (678, 180), (797, 100), (694, 58), (512, 82)]:
        bd.line([(fx, fy + 2), (fx, fy - 2)], fill=(48, 128, 58))
        bd.point([(fx - 1, fy - 3), (fx + 1, fy - 3), (fx, fy - 4)], fill=(255, 248, 228)); bd.point((fx, fy - 3), fill=(250, 178, 52))

    # ---- paths
    def draw_path(pts, width, texture=(216, 165, 104)):
        tmp = Image.new('L', (W, H), 0); td = ImageDraw.Draw(tmp)
        smoothline(td, pts, 255, width + 6)
        outline = Image.new('RGBA', (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(outline)
        od.bitmap((0, 0), tmp, fill=(160, 112, 72, 255))
        bg.alpha_composite(outline)
        zone.paste(255, (0, 0), tmp)
        tmp2 = Image.new('L', (W, H), 0); td2 = ImageDraw.Draw(tmp2)
        smoothline(td2, pts, 255, width)
        fillim = Image.new('RGBA', (W, H), texture + (255,)); bg.paste(fillim, (0, 0), tmp2)
        # noise inside the path
        tpx = tmp2.load()
        for _ in range(int(width * 7)):
            # pick random point near a segment
            seg = rng.randrange(len(pts) - 1); a, b = pts[seg], pts[seg + 1]
            t = rng.random(); x = int(a[0] + (b[0] - a[0]) * t + rng.randint(-width // 2, width // 2)); y = int(a[1] + (b[1] - a[1]) * t + rng.randint(-width // 2, width // 2))
            if 0 <= x < W - 3 and 0 <= y < H - 2 and tpx[x, y] > 0:
                c = rng.choice([(200, 148, 92), (228, 180, 120), (196, 145, 92), (233, 190, 134)])
                bd.rectangle([x, y, x + 2, y + 1], fill=c)
                if rng.random() < 0.14: bd.point((x, y), fill=(244, 216, 168))
        # faint footfall dots
        for _ in range(int(width // 3)):
            seg = rng.randrange(len(pts) - 1); a, b = pts[seg], pts[seg + 1]
            t = rng.random(); x = int(a[0] + (b[0] - a[0]) * t); y = int(a[1] + (b[1] - a[1]) * t + rng.randint(-width // 3, width // 3))
            if 0 <= x < W - 3 and 0 <= y < H - 2 and tpx[x, y] > 0:
                bd.rectangle([x, y, x + 1, y], fill=(188, 137, 86))

    main_street = [(160, 176), (160, 197), (174, 208), (250, 210), (330, 210), (420, 210), (474, 211), (508, 214), (580, 215), (660, 215), (760, 215), (880, 218)]
    draw_path(main_street, 24)
    draw_path([(300, 208), (300, 238)], 18)
    draw_path([(192, 300), (150, 300), (110, 300), (106, 342), (112, 372), (114, 388)], 17)
    draw_path([(550, 214), (546, 246), (560, 280), (580, 320), (596, 338)], 18)
    draw_path([(756, 250), (744, 262), (722, 270)], 16)
    draw_path([(664, 212), (664, 170), (664, 120), (664, 84)], 14)
    draw_path([(164, 205), (120, 206), (95, 216), (72, 228)], 14)
    draw_path([(270, 180), (274, 200), (282, 208)], 13)
    draw_path([(874, 218), (902, 228), (914, 250), (908, 278)], 12)

    # ---- farm field base
    bd = ImageDraw.Draw(bg)
    bd.rounded_rectangle([184, 230, 436, 376], radius=13, fill=(164, 116, 76))
    zd.rounded_rectangle([184, 230, 436, 376], radius=13, fill=255)
    bd.rounded_rectangle([187, 233, 433, 373], radius=11, fill=(206, 158, 98))
    for yy in range(246, 372, 16):
        bd.line([(191, yy), (429, yy)], fill=(191, 141, 88), width=1)
        for xx in range(196 + (yy // 16 % 2) * 8, 430, 22):
            bd.rectangle([xx, yy + 3, xx + 2, yy + 4], fill=(224, 180, 118))
    # little corner posts
    for cx, cy in [(187, 233), (433, 233), (187, 373), (433, 373)]:
        bd.rectangle([cx - 3, cy - 3, cx + 3, cy + 3], fill=(140, 92, 55)); bd.rectangle([cx - 2, cy - 3, cx + 2, cy - 1], fill=(220, 166, 100))

    # ---- animal pen ground
    bd.rounded_rectangle([44, 384, 180, 492], radius=10, fill=(146, 198, 94))
    zd.rounded_rectangle([44, 384, 180, 492], radius=10, fill=255)
    for _ in range(90):
        x = rng.randint(50, 174); y = rng.randint(392, 486)
        c = rng.choice([(164, 212, 106), (126, 184, 84), (112, 170, 76)])
        bd.point((x, y), fill=c); bd.point((x + 1, y), fill=c)

    # ---- pond
    cx, cy, rx, ry = 710, 336, 88, 58
    def blob(k, wob=0.07): return blob_points(cx, cy, rx, ry, k, wob, 0.0)
    bd.polygon(blob(1.22), fill=(226, 208, 142))                 # sand bank
    bd.polygon(blob(1.16), fill=(240, 224, 154))
    # zone mark for water + bank
    bank = Image.new('L', (W, H), 0); ImageDraw.Draw(bank).polygon(blob(1.22), fill=255); zone.paste(255, (0, 0), bank)
    bd.polygon(blob(1.05), fill=(235, 250, 248))                 # foam
    bd.polygon(blob(1.0), fill=(104, 213, 235))                  # shallow
    bd.polygon(blob(0.88), fill=(52, 171, 230))                  # mid
    bd.polygon(blob(0.72), fill=(28, 130, 209))                  # deep
    bd.polygon(blob(0.5), fill=(22, 112, 190))
    # sparkle / waves
    for _ in range(34):
        a = rng.uniform(0, math.tau); rr = rng.uniform(0.15, 0.9)
        x = int(cx + rx * rr * math.cos(a)); y = int(cy + ry * rr * math.sin(a))
        if rng.random() < 0.45:
            bd.line([(x - 3, y), (x + 3, y)], fill=(156, 231, 247), width=1); bd.point((x, y - 1), fill=(210, 246, 252))
        else:
            bd.point((x, y), fill=(222, 248, 255)); bd.point((x + 1, y - 1), fill=(190, 238, 250))
    # lily pads
    for lx, ly in [(754, 302), (784, 354), (666, 368), (748, 388), (692, 300)]:
        bd.ellipse([lx - 6, ly - 3, lx + 6, ly + 3], fill=(63, 165, 78), outline=(41, 122, 58))
        bd.pieslice([lx - 6, ly - 3, lx + 6, ly + 3], 30, 80, fill=(46, 170, 210))
        bd.point((lx - 2, ly - 1), fill=(117, 211, 114))
        if (lx + ly) % 3 == 0:
            bd.rectangle([lx - 1, ly - 4, lx + 1, ly - 2], fill=(255, 170, 190)); bd.point((lx, ly - 3), fill=(255, 236, 120))
    # reeds on the north-east bank
    for angle in [(-0.25, 1.12), (0.1, 1.12), (0.6, 1.1), (1.15, 1.12), (2.5, 1.12)]:
        th = angle[0]; x = int(cx + rx * angle[1] * math.cos(th)); y = int(cy + ry * angle[1] * math.sin(th))
        for k in range(3):
            bd.line([(x + k * 2, y + 4), (x + k * 2 - 1 + (k % 2), y - 7 - k)], fill=(44, 125, 62), width=1)
            bd.rectangle([x + k * 2 - 1 + (k % 2), y - 10 - k, x + k * 2 + (k % 2), y - 7 - k], fill=(126, 82, 48))
    # dock (west edge → into pond)
    bd.rectangle([582, 325, 654, 353], fill=(102, 65, 42))       # shadow/base
    bd.rectangle([582, 323, 654, 349], fill=(196, 143, 91))
    for x in range(582, 654, 10):
        bd.rectangle([x, 323, x + 8, 349], fill=(209, 157, 102)); bd.line([(x + 9, 324), (x + 9, 349)], fill=(142, 94, 58))
        bd.line([(x + 1, 326), (x + 7, 326)], fill=(232, 184, 126))
    for x in (586, 646):
        bd.rectangle([x - 2, 320, x + 2, 351], fill=(116, 74, 46)); bd.rectangle([x - 2, 320, x + 2, 323], fill=(228, 180, 120))
    bd.rectangle([582, 349, 654, 352], fill=(88, 57, 38))

    # ---- fences around the pen (baked)
    WOOD = (171, 112, 67); WOOD_D = (105, 68, 44); WOOD_L = (225, 173, 111)
    def fence_h(x0, x1, y):
        bd.rectangle([x0, y - 1, x1, y + 9], fill=WOOD_D)
        bd.rectangle([x0, y, x1, y + 7], fill=WOOD)
        bd.rectangle([x0, y + 1, x1, y + 2], fill=WOOD_L)
        for x in range(x0 + 2, x1, 13):
            bd.rectangle([x - 2, y - 4, x + 2, y + 10], fill=WOOD_D)
            bd.rectangle([x - 1, y - 3, x + 1, y + 9], fill=(204, 148, 92))
            bd.rectangle([x - 1, y - 3, x + 1, y - 2], fill=WOOD_L)
    def fence_v(x, y0, y1):
        bd.rectangle([x - 1, y0, x + 9, y1], fill=WOOD_D)
        bd.rectangle([x, y0, x + 7, y1], fill=WOOD)
        for y in range(y0 + 2, y1, 13):
            bd.rectangle([x - 4, y - 2, x + 10, y + 2], fill=WOOD_D)
            bd.rectangle([x - 3, y - 1, x + 9, y + 1], fill=(204, 148, 92))
            bd.rectangle([x - 3, y - 1, x + 2, y], fill=WOOD_L)
    fence_h(44, 104, 386); fence_h(124, 180, 386)
    fence_h(44, 180, 486)
    fence_v(44, 386, 492); fence_v(172, 386, 492)

    # ---- coop inside the pen
    cx0, cy0 = 56, 394
    bd.rectangle([cx0 - 3, cy0 + 12, cx0 + 48, cy0 + 43], fill=(77, 48, 33))               # shadow/outline
    bd.rectangle([cx0, cy0 + 13, cx0 + 45, cy0 + 41], fill=(187, 126, 78))                  # wall
    bd.rectangle([cx0, cy0 + 13, cx0 + 45, cy0 + 15], fill=(112, 72, 47))
    for xx in range(cx0 + 3, cx0 + 45, 7): bd.line([(xx, cy0 + 16), (xx, cy0 + 40)], fill=(151, 96, 57))
    bd.polygon([(cx0 - 4, cy0 + 15), (cx0 + 22, cy0 - 1), (cx0 + 49, cy0 + 15)], fill=(94, 49, 36))
    bd.polygon([(cx0 - 1, cy0 + 13), (cx0 + 22, cy0), (cx0 + 46, cy0 + 13)], fill=(214, 92, 74))
    for xx in range(cx0 + 5, cx0 + 44, 8): bd.line([(xx, cy0 + 2 + abs(xx - 22) // 4), (xx, cy0 + 12)], fill=(170, 66, 58))
    bd.line([(cx0 - 1, cy0 + 13), (cx0 + 46, cy0 + 13)], fill=(238, 190, 134), width=2)
    # dark doorway with straw
    bd.rounded_rectangle([cx0 + 15, cy0 + 23, cx0 + 30, cy0 + 41], radius=5, fill=(76, 46, 32))
    bd.rectangle([cx0 + 17, cy0 + 38, cx0 + 28, cy0 + 41], fill=(239, 196, 87))
    bd.point((cx0 + 19, cy0 + 36), fill=(255, 222, 120)); bd.point((cx0 + 25, cy0 + 37), fill=(255, 222, 120))
    # window + tiny heart sign
    bd.rectangle([cx0 + 5, cy0 + 22, cx0 + 11, cy0 + 28], fill=(66, 44, 34)); bd.rectangle([cx0 + 6, cy0 + 23, cx0 + 10, cy0 + 27], fill=(255, 218, 110))
    bd.rectangle([cx0 + 35, cy0 + 22, cx0 + 41, cy0 + 28], fill=(66, 44, 34)); bd.rectangle([cx0 + 36, cy0 + 23, cx0 + 40, cy0 + 27], fill=(126, 215, 235))
    # little ramp
    bd.rectangle([cx0 + 14, cy0 + 41, cx0 + 31, cy0 + 45], fill=(213, 162, 105)); bd.line([(cx0 + 15, cy0 + 40), (cx0 + 30, cy0 + 40)], fill=(238, 193, 135))

    # ---- shipping bin (near the farmhouse)
    sx, sy = 262, 150
    bd.ellipse([sx - 2, sy + 24, sx + 28, sy + 31], fill=(63, 116, 57))
    bd.rectangle([sx, sy, sx + 26, sy + 26], fill=(84, 52, 34))
    bd.rectangle([sx + 2, sy + 3, sx + 24, sy + 24], fill=(188, 124, 71))
    for yy in (sy + 9, sy + 15, sy + 21): bd.line([(sx + 3, yy), (sx + 23, yy)], fill=(148, 92, 52))
    bd.rectangle([sx - 1, sy - 2, sx + 27, sy + 5], fill=(71, 44, 30))
    bd.rectangle([sx + 1, sy - 1, sx + 25, sy + 3], fill=(212, 154, 94))
    bd.rectangle([sx + 11, sy + 11, sx + 15, sy + 15], fill=(255, 211, 92)); bd.point((sx + 13, sy + 12), fill=(134, 87, 44))
    # hay bale next to bin
    bd.rounded_rectangle([sx - 17, sy + 13, sx - 3, sy + 26], radius=2, fill=(245, 203, 92)); bd.rectangle([sx - 15, sy + 18, sx - 5, sy + 19], fill=(196, 145, 60))

    # ---- mailbox (west of the farmhouse path)
    mx, my = 68, 150
    bd.rectangle([mx, my + 8, mx + 3, my + 24], fill=(106, 68, 43)); bd.rectangle([mx + 1, my + 8, mx + 2, my + 23], fill=(191, 133, 82))
    bd.rounded_rectangle([mx - 4, my, mx + 9, my + 10], radius=2, fill=(73, 44, 32))
    bd.rounded_rectangle([mx - 3, my + 1, mx + 8, my + 8], radius=2, fill=(213, 90, 72))
    bd.rectangle([mx - 2, my + 3, mx + 7, my + 4], fill=(246, 150, 113)); bd.rectangle([mx + 7, my + 2, mx + 9, my + 8], fill=(255, 219, 95))

    # ---- scarecrow at the top-right corner of the field
    scx, scy = 442, 248
    bd.ellipse([scx - 7, scy + 19, scx + 7, scy + 24], fill=(63, 116, 57))
    bd.rectangle([scx - 1, scy + 4, scx + 1, scy + 23], fill=(128, 84, 50))
    bd.rectangle([scx - 10, scy + 8, scx + 10, scy + 11], fill=(128, 84, 50))
    bd.rectangle([scx - 7, scy + 8, scx + 7, scy + 17], fill=(239, 197, 87)); bd.rectangle([scx - 7, scy + 15, scx + 7, scy + 17], fill=(214, 160, 66))
    bd.rectangle([scx - 9, scy + 8, scx - 7, scy + 12], fill=(246, 207, 97)); bd.rectangle([scx + 7, scy + 8, scx + 9, scy + 12], fill=(246, 207, 97))
    bd.ellipse([scx - 5, scy - 2, scx + 5, scy + 8], fill=(248, 210, 164))
    bd.rectangle([scx - 3, scy + 2, scx - 2, scy + 3], fill=(57, 43, 36)); bd.rectangle([scx + 2, scy + 2, scx + 3, scy + 3], fill=(57, 43, 36))
    bd.rectangle([scx - 1, scy + 5, scx + 1, scy + 6], fill=(185, 97, 65))
    bd.polygon([(scx - 9, scy - 1), (scx, scy - 10), (scx + 9, scy - 1)], fill=(74, 52, 39))
    bd.polygon([(scx - 7, scy - 1), (scx, scy - 8), (scx + 7, scy - 1)], fill=(224, 166, 78))

    # ---- town props: market stall, well, notice board, lamps
    def crate(x, y, w=13, h=12):
        bd.rectangle([x, y, x + w, y + h], fill=(88, 55, 36)); bd.rectangle([x + 1, y + 1, x + w - 1, y + h - 1], fill=(206, 156, 99))
        bd.line([(x + 2, y + 2), (x + w - 2, y + h - 2)], fill=(161, 109, 64)); bd.line([(x + w - 2, y + 2), (x + 2, y + h - 2)], fill=(161, 109, 64))
        bd.rectangle([x, y, x + w, y + 2], fill=(236, 190, 130))

    # market stall
    stx, sty = 832, 94
    bd.rectangle([stx - 2, sty + 6, stx + 60, sty + 52], fill=(95, 62, 42))  # base shadow
    bd.rectangle([stx + 2, sty + 16, stx + 6, sty + 48], fill=(122, 79, 48)); bd.rectangle([stx + 54, sty + 16, stx + 58, sty + 48], fill=(122, 79, 48))
    bd.rectangle([stx, sty + 38, stx + 60, sty + 50], fill=(83, 50, 33))
    bd.rectangle([stx + 2, sty + 40, stx + 58, sty + 48], fill=(205, 150, 93))
    for xx in range(stx + 5, stx + 56, 12):
        bd.line([(xx, sty + 41), (xx, sty + 47)], fill=(157, 104, 62))
    # awning stripes
    for i in range(6):
        col = (218, 82, 70) if i % 2 == 0 else (255, 246, 226)
        bd.polygon([(stx + i * 10, sty + 2), (stx + (i + 1) * 10, sty + 2), (stx + (i + 1) * 10 + 2, sty + 17), (stx + i * 10 + 2, sty + 17)], fill=col)
    bd.polygon([(stx - 2, sty + 1), (stx + 62, sty + 1), (stx + 62, sty + 5), (stx - 2, sty + 5)], fill=(121, 64, 48))
    bd.line([(stx + 1, sty + 1), (stx + 59, sty + 1)], fill=(246, 208, 154))
    for i in range(7):
        bd.ellipse([stx + i * 9 - 1, sty + 14, stx + i * 9 + 6, sty + 19], fill=(218, 82, 70) if i % 2 == 0 else (255, 246, 226))
    # produce on counter
    for i, col in enumerate([(242, 132, 56), (232, 76, 82), (109, 189, 76), (255, 205, 82), (169, 102, 208)]):
        bd.ellipse([stx + 7 + i * 10, sty + 32, stx + 14 + i * 10, sty + 39], fill=col); bd.point((stx + 9 + i * 10, sty + 33), fill=(255, 246, 200))
        bd.rectangle([stx + 8 + i * 10, sty + 40, stx + 13 + i * 10, sty + 43], fill=(226, 176, 114))
    crate(stx - 14, sty + 40); crate(stx - 16, sty + 28, 11, 11); crate(stx + 62, sty + 40, 12, 11)

    # well
    wx, wy = 858, 180
    bd.ellipse([wx - 17, wy - 13, wx + 17, wy + 17], fill=(76, 86, 104))
    bd.ellipse([wx - 15, wy - 12, wx + 15, wy + 14], fill=(160, 170, 184))
    bd.ellipse([wx - 12, wy - 10, wx + 12, wy + 10], fill=(211, 216, 224))
    bd.ellipse([wx - 8, wy - 6, wx + 8, wy + 7], fill=(37, 66, 100))
    bd.ellipse([wx - 5, wy - 4, wx + 5, wy + 4], fill=(65, 138, 195)); bd.rectangle([wx - 4, wy - 3, wx - 1, wy - 2], fill=(153, 218, 240))
    # posts + little roof
    bd.rectangle([wx - 12, wy - 23, wx - 9, wy + 2], fill=(112, 72, 47)); bd.rectangle([wx + 9, wy - 23, wx + 12, wy + 2], fill=(112, 72, 47))
    bd.polygon([(wx - 17, wy - 21), (wx, wy - 33), (wx + 17, wy - 21)], fill=(96, 52, 38)); bd.polygon([(wx - 14, wy - 22), (wx, wy - 31), (wx + 14, wy - 22)], fill=(214, 92, 74))
    bd.line([(wx - 14, wy - 22), (wx + 14, wy - 22)], fill=(244, 190, 132), width=2)
    bd.rectangle([wx - 5, wy - 17, wx + 5, wy - 9], fill=(195, 143, 90)); bd.rectangle([wx - 4, wy - 16, wx + 4, wy - 10], fill=(224, 175, 112)); bd.line([(wx, wy - 16), (wx, wy - 8)], fill=(126, 82, 51))

    # notice board
    nx, ny = 642, 170
    bd.rectangle([nx - 1, ny + 8, nx + 1, ny + 26], fill=(102, 66, 44)); bd.rectangle([nx + 13, ny + 8, nx + 15, ny + 26], fill=(102, 66, 44))
    bd.rectangle([nx - 4, ny, nx + 18, ny + 15], fill=(86, 54, 36)); bd.rectangle([nx - 2, ny + 2, nx + 16, ny + 13], fill=(202, 150, 94))
    bd.rectangle([nx - 1, ny + 3, nx + 5, ny + 8], fill=(250, 240, 210)); bd.point((nx, ny + 4), fill=(222, 84, 72))
    bd.rectangle([nx + 7, ny + 3, nx + 14, ny + 11], fill=(248, 234, 198)); bd.line([(nx + 8, ny + 5), (nx + 13, ny + 5)], fill=(177, 129, 82)); bd.line([(nx + 8, ny + 7), (nx + 12, ny + 7)], fill=(177, 129, 82))
    bd.polygon([(nx - 6, ny + 1), (nx + 9, ny - 5), (nx + 21, ny + 1)], fill=(113, 66, 44)); bd.polygon([(nx - 3, ny + 1), (nx + 9, ny - 3), (nx + 18, ny + 1)], fill=(226, 170, 105))

    # planters near plaza corners (non-blocking decoration at edges)

    def planter(x, y):
        bd.rounded_rectangle([x, y, x + 34, y + 9], radius=2, fill=(121, 78, 50)); bd.rectangle([x + 2, y + 1, x + 32, y + 5], fill=(179, 124, 80))
        for i in range(5):
            fx = x + 4 + i * 6; fy = y - 2
            bd.line([(fx, y + 2), (fx, fy - 3)], fill=(52, 133, 61))
            col = [(255, 249, 235), (255, 222, 100), (255, 148, 175), (255, 249, 235), (255, 190, 110)][i]
            bd.point([(fx - 1, fy - 4), (fx + 1, fy - 4), (fx, fy - 5), (fx, fy - 3)], fill=col); bd.point((fx, fy - 4), fill=(250, 176, 54))
    planter(508, 236); planter(590, 66); planter(790, 228); planter(858, 206)

    # lamps
    LAMPS = [(244, 188), (320, 228), (448, 226), (508, 230), (640, 228), (812, 228), (890, 226), (572, 360), (730, 274), (96, 374), (92, 198)]
    for lx, ly in LAMPS:
        bd.ellipse([lx - 5, ly - 2, lx + 5, ly + 3], fill=(84, 130, 72))
        bd.rectangle([lx - 1, ly - 21, lx + 1, ly], fill=(92, 70, 55)); bd.rectangle([lx, ly - 21, lx + 1, ly - 1], fill=(146, 112, 84))
        bd.rectangle([lx - 4, ly - 28, lx + 4, ly - 19], fill=(66, 50, 44)); bd.rectangle([lx - 3, ly - 27, lx + 3, ly - 21], fill=(255, 221, 114)); bd.rectangle([lx - 2, ly - 26, lx - 1, ly - 24], fill=(255, 247, 200))
        bd.polygon([(lx - 5, ly - 27), (lx, ly - 32), (lx + 5, ly - 27)], fill=(71, 55, 48))

    # ---- top forest backdrop for the town area (behind buildings)
    tree_round = Image.open(os.path.join(SRC, 'Elements', 'Plants', 'spr_deco_tree_01_strip4.png')).convert('RGBA')
    tree_pine = Image.open(os.path.join(SRC, 'Elements', 'Plants', 'spr_deco_tree_02_strip4.png')).convert('RGBA')
    tr0 = tree_round.crop((0, 0, 32, 34)); tp0 = tree_pine.crop((0, 0, 28, 43))
    for x in range(492, 926, 26):
        yy = 40 + (x // 26 % 3) * 2
        t = tr0 if (x // 26) % 3 else tp0
        bg.alpha_composite(t, (x, yy - 32))
    for x in range(0, 500, 30):
        if x < 160 and False: continue
    # forest floor dark strip under border tree rows (left, right, bottom)
    for (x0, y0, x1, y1) in [(0, 0, 20, 640), (940, 0, 960, 640), (0, 624, 960, 640), (0, 0, 500, 12)]:
        bd.rectangle([x0, y0, x1, y1], fill=(58, 140, 62))

    # ---- trees baked behind the farmhouse area (far top-left corner)
    for x in range(6, 92, 28):
        bg.alpha_composite(tr0 if (x // 28) % 2 else tp0, (x, 40 - 34))

    # ---- mark building footprints so scattered flowers stay out from under them
    zd.rounded_rectangle([82, 66, 236, 160], radius=8, fill=255)
    zd.rounded_rectangle([518, 66, 628, 186], radius=8, fill=255)
    zd.rounded_rectangle([688, 56, 786, 176], radius=8, fill=255)

    # ---- scatter grass details on remaining open grass
    add_detail_flowers(bg, zone, rng, 240)

    # ---- bake the town / farm buildings onto the ground (for seamless edges and soft shadows)
    bd = ImageDraw.Draw(bg)
    # soft ground shadow under each building
    for name, (bx, by) in BUILDING_POS.items():
        if name == 'farmhouse': sr = [bx + 16, by + 76, bx + 142, by + 100]
        elif name == 'bluehouse': sr = [bx + 10, by + 108, bx + 106, by + 127]
        else: sr = [bx + 10, by + 108, bx + 92, by + 126]
        sh = Image.new('RGBA', bg.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
        sd.ellipse(sr, fill=(30, 72, 46, 78)); sh = sh.filter(ImageFilter.GaussianBlur(3)); bg.alpha_composite(sh); bd = ImageDraw.Draw(bg)

    def bush(x, y, w=18, h=12, berry=None):
        # pixel-art leafy bush centered at x, bottom at y
        bd.ellipse([x - w // 2 - 1, y - h + 1, x + w // 2 + 1, y + 3], fill=(42, 109, 59))
        bd.ellipse([x - w // 2, y - h, x + w // 2, y + 1], fill=(61, 144, 68))
        bd.ellipse([x - w // 2 + 2, y - h - 1, x + w // 2 - 3, y - 3], fill=(84, 173, 80))
        bd.ellipse([x - w // 2 + 4, y - h, x + 1, y - 6], fill=(108, 196, 88))
        bd.ellipse([x + 2, y - h + 3, x + w // 2 - 2, y - 2], fill=(71, 160, 75))
        for _ in range(max(1, w // 5)):
            lx = rng.randint(x - w // 2 + 2, x + w // 2 - 2); ly = rng.randint(y - h + 1, y - 2)
            bd.point((lx, ly), fill=(131, 211, 102))
        if berry:
            for dx, dy in [(-4, -5), (2, -2), (5, -7)]:
                bd.rectangle([x + dx - 1, y + dy - 1, x + dx + 1, y + dy + 1], fill=berry); bd.point((x + dx - 1, y + dy - 1), fill=(255, 230, 210))

    for name, (bx, by) in BUILDING_POS.items():
        im = Image.open(os.path.join(ensure('buildings'), name + '.png')).convert('RGBA')
        bg.alpha_composite(im, (bx, by))
    # bushes hugging the building bases to hide the remaining lawn seams
    for bx, by, bw, bh, berry in [
        (84, 157, 18, 12, None), (80, 146, 14, 10, (244, 108, 92)), (236, 152, 18, 12, None), (231, 136, 13, 10, None),
        (510, 186, 16, 11, None), (640, 190, 18, 12, (255, 224, 100)), (644, 166, 14, 10, None), (510, 152, 13, 10, (255, 150, 178)),
        (678, 186, 16, 11, None), (800, 180, 18, 12, None), (802, 122, 13, 10, (244, 108, 92)), (682, 108, 12, 9, None),
    ]:
        bush(bx, by, bw, bh, berry)
    bd = ImageDraw.Draw(bg)

    # foreground bushes around the pond bank and field edges
    for bx, by, bw, bh, berry in [(614, 392, 16, 10, None), (816, 300, 16, 11, (255, 150, 178)), (842, 412, 18, 12, None), (604, 408, 14, 10, None), (458, 382, 16, 10, None), (180, 372, 14, 9, None)]:
        bush(bx, by, bw, bh, berry)

    out = os.path.join(ensure('world'), 'ground.png')
    bg.convert('RGB').save(out)
    return bg, LAMPS

# ---------------------------------------------------------------- main
if __name__ == '__main__':
    print('characters...'); build_characters()
    print('crops...'); build_crops()
    print('animals & trees...'); build_animals_trees()
    print('props...'); build_props()
    print('ui...'); build_ui()
    print('audio...'); build_audio()
    print('buildings...'); build_buildings()
    print('world background...'); make_bg()
    print('done')
