"""Generate the eight 64x64 ability icons used by the Last Hit Trainer HUD.

The icons are original pixel art: a cold dark-fantasy background, a beveled
metal frame and a bright, readable ability symbol. Only hard pixels are used
and every pixel is fully opaque.
"""

from __future__ import annotations

import math
import os

from PIL import Image, ImageDraw, ImageFont

SIZE = 64
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

INK = (7, 9, 13, 255)
METAL_D = (28, 32, 40, 255)
METAL_M = (66, 74, 88, 255)
METAL_L = (142, 155, 176, 255)
GOLD_D = (94, 68, 30, 255)
GOLD_M = (176, 132, 54, 255)
GOLD_L = (244, 210, 118, 255)
WHITE = (246, 250, 255, 255)


def layer():
    return [[INK for _ in range(SIZE)] for _ in range(SIZE)]


def px(g, x, y, c):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        g[y][x] = c


def rect(g, x0, y0, x1, y1, c):
    if x0 > x1:
        x0, x1 = x1, x0
    if y0 > y1:
        y0, y1 = y1, y0
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(g, x, y, c)


def hline(g, x0, x1, y, c):
    rect(g, x0, y, x1, y, c)


def vline(g, x, y0, y1, c):
    rect(g, x, y0, x, y1, c)


def line(g, x0, y0, x1, y1, c):
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    dx = abs(x1 - x0)
    dy = -abs(y1 - y0)
    sx = 1 if x0 < x1 else -1
    sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        px(g, x0, y0, c)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def thick_line(g, x0, y0, x1, y1, c, r=1):
    steps = max(abs(int(x1) - int(x0)), abs(int(y1) - int(y0)), 1)
    for i in range(steps + 1):
        t = i / steps
        cx = int(round(x0 + (x1 - x0) * t))
        cy = int(round(y0 + (y1 - y0) * t))
        rect(g, cx - r, cy - r, cx + r, cy + r, c)


def ellipse(g, cx, cy, rx, ry, c):
    for y in range(cy - ry, cy + ry + 1):
        norm = (y - cy) / max(1, ry)
        inside = 1.0 - norm * norm
        if inside < 0:
            continue
        span = int(rx * math.sqrt(inside))
        hline(g, cx - span, cx + span, y, c)


def ring(g, cx, cy, rx, ry, c):
    outer = []
    for y in range(cy - ry - 1, cy + ry + 2):
        for x in range(cx - rx - 1, cx + rx + 2):
            nx = (x - cx) / max(1, rx)
            ny = (y - cy) / max(1, ry)
            d = nx * nx + ny * ny
            if 0.72 <= d <= 1.35:
                outer.append((x, y))
    for x, y in outer:
        px(g, x, y, c)


def fill_polygon(g, points, c):
    ys = [p[1] for p in points]
    for y in range(min(ys), max(ys) + 1):
        xs = []
        for i in range(len(points)):
            x1, y1 = points[i]
            x2, y2 = points[(i + 1) % len(points)]
            if (y1 <= y < y2) or (y2 <= y < y1):
                t = (y - y1) / (y2 - y1)
                xs.append(x1 + t * (x2 - x1))
        xs.sort()
        for i in range(0, len(xs) - 1, 2):
            hline(g, int(math.ceil(xs[i])), int(math.floor(xs[i + 1])), y, c)


def jagged_poly(cx, cy, radius, spikes, inner, color, rotation=0.0):
    points = []
    count = spikes * 2
    for i in range(count):
        angle = rotation + i * math.pi * 2 / count
        r = radius if i % 2 == 0 else inner
        points.append((
            int(round(cx + math.cos(angle) * r)),
            int(round(cy + math.sin(angle) * r)),
        ))
    return points


def frame(g, accent):
    # background vignette
    for y in range(64):
        for x in range(64):
            dx = (x - 32) / 32
            dy = (y - 32) / 32
            d = min(1.0, math.sqrt(dx * dx + dy * dy))
            if d < 0.35:
                g[y][x] = accent
            elif d < 0.72:
                g[y][x] = tuple(int(a * 0.55 + b * 0.45) for a, b in zip(accent, INK))
            else:
                g[y][x] = INK

    # metal frame
    rect(g, 0, 0, 63, 63, INK)
    rect(g, 1, 1, 62, 62, GOLD_D)
    rect(g, 2, 2, 61, 61, GOLD_M)
    rect(g, 3, 3, 60, 60, GOLD_L)
    rect(g, 4, 4, 59, 59, METAL_D)
    rect(g, 5, 5, 58, 58, METAL_M)
    rect(g, 6, 6, 57, 57, METAL_D)

    # bevel highlights
    hline(g, 3, 60, 3, GOLD_L)
    vline(g, 3, 3, 60, GOLD_L)
    hline(g, 4, 59, 59, METAL_M)
    vline(g, 60, 4, 59, METAL_M)
    hline(g, 7, 56, 7, METAL_L)
    hline(g, 7, 56, 56, METAL_D)

    # rivets
    for x, y in ((6, 6), (57, 6), (6, 57), (57, 57)):
        rect(g, x - 1, y - 1, x + 1, y + 1, GOLD_L)
        px(g, x, y, GOLD_D)


def icon_mana_break():
    g = layer()
    frame(g, (28, 16, 48, 255))
    # glowing blade
    thick_line(g, 16, 50, 47, 17, (52, 54, 72, 255), 2)
    thick_line(g, 16, 50, 47, 17, (150, 166, 196, 255), 1)
    line(g, 17, 49, 47, 18, (232, 242, 255, 255))
    # guard and hilt
    thick_line(g, 13, 41, 24, 50, GOLD_L, 1)
    thick_line(g, 14, 52, 20, 57, GOLD_M, 1)
    # purple mana cracks
    crack = [(21, 42), (26, 40), (24, 35), (31, 33), (30, 27), (37, 25), (36, 20)]
    for i in range(len(crack) - 1):
        line(g, *crack[i], *crack[i + 1], (156, 88, 255, 255))
        line(g, crack[i][0] + 1, crack[i][1], crack[i + 1][0] + 1, crack[i + 1][1], (222, 176, 255, 255))
    for x, y in ((42, 24), (46, 34), (34, 43), (26, 20), (49, 15)):
        px(g, x, y, (204, 150, 255, 255))
        px(g, x + 1, y, (126, 68, 220, 255))
    # mana motes
    for x, y, c in (
        (45, 47, (178, 116, 255, 255)),
        (52, 44, (104, 58, 200, 255)),
        (40, 54, (140, 82, 255, 255)),
    ):
        px(g, x, y, c)
    return g


def icon_blink():
    g = layer()
    frame(g, (10, 28, 44, 255))
    # portal rings
    ring(g, 32, 32, 21, 24, (58, 138, 255, 255))
    ring(g, 32, 32, 17, 20, (128, 214, 255, 255))
    ring(g, 32, 32, 12, 15, (62, 122, 230, 255))
    ellipse(g, 32, 32, 7, 9, (18, 26, 40, 255))
    ellipse(g, 32, 32, 4, 6, (186, 238, 255, 255))
    # motion streaks
    for i in range(4):
        x = 12 + i * 4
        line(g, x, 48 - i * 2, x + 9, 39 - i * 2, (94, 182, 255, 255))
    # arrow
    thick_line(g, 18, 45, 45, 20, (214, 246, 255, 255), 1)
    fill_polygon(g, [(43, 13), (53, 19), (42, 25)], (234, 250, 255, 255))
    # sparkles
    for x, y in ((49, 37), (46, 44), (16, 22), (22, 17)):
        px(g, x, y, (158, 228, 255, 255))
        px(g, x + 1, y, (68, 132, 220, 255))
    return g


def icon_counterspell():
    g = layer()
    frame(g, (10, 36, 42, 255))
    shield = [(32, 10), (49, 17), (47, 38), (32, 55), (17, 38), (15, 17)]
    fill_polygon(g, shield, (22, 64, 78, 255))
    inner = [(32, 14), (45, 20), (43, 37), (32, 49), (21, 37), (19, 20)]
    fill_polygon(g, inner, (32, 150, 170, 255))
    # rim
    for i in range(len(shield)):
        line(g, *shield[i], *shield[(i + 1) % len(shield)], (172, 244, 255, 255))
    # rune
    fill_polygon(g, [(32, 19), (41, 30), (32, 43), (23, 30)], (14, 42, 58, 255))
    fill_polygon(g, [(32, 23), (37, 30), (32, 38), (27, 30)], (184, 250, 255, 255))
    px(g, 32, 30, WHITE)
    # energy arcs
    for x, y in ((13, 27), (51, 28), (18, 48), (46, 48)):
        px(g, x, y, (122, 232, 255, 255))
        px(g, x, y + 1, (48, 160, 200, 255))
    return g


def icon_mana_void():
    g = layer()
    frame(g, (34, 12, 54, 255))
    # jagged void ring
    outer = jagged_poly(32, 32, 24, 10, 17, (126, 54, 220, 255), 0.15)
    fill_polygon(g, outer, (96, 34, 176, 255))
    inner = jagged_poly(32, 32, 18, 10, 12, (20, 8, 34, 255), 0.15)
    fill_polygon(g, inner, (20, 8, 34, 255))
    ellipse(g, 32, 32, 12, 12, (58, 22, 104, 255))
    ellipse(g, 32, 32, 8, 8, (120, 62, 210, 255))
    ellipse(g, 32, 32, 4, 4, (232, 196, 255, 255))
    px(g, 32, 32, WHITE)
    # tendrils
    for i in range(6):
        angle = i * math.pi * 2 / 6 + 0.3
        x = int(round(32 + math.cos(angle) * 25))
        y = int(round(32 + math.sin(angle) * 25))
        line(g, 32, 32, x, y, (104, 46, 190, 255))
        px(g, x, y, (208, 156, 255, 255))
    for x, y in ((17, 16), (47, 18), (15, 45), (49, 46)):
        px(g, x, y, (176, 110, 255, 255))
    return g


def icon_reflection():
    g = layer()
    frame(g, (42, 12, 40, 255))
    # mirror frame
    ring(g, 32, 31, 22, 24, (186, 146, 88, 255))
    ring(g, 32, 31, 19, 21, (92, 54, 64, 255))
    ellipse(g, 32, 31, 17, 19, (34, 12, 34, 255))
    ellipse(g, 32, 31, 15, 17, (60, 18, 50, 255))
    # demon face
    fill_polygon(g, [(24, 17), (29, 25), (25, 34), (32, 42), (39, 34), (35, 25), (40, 17), (33, 22)], (118, 30, 48, 255))
    fill_polygon(g, [(26, 25), (32, 23), (38, 25), (35, 36), (32, 40), (29, 36)], (176, 52, 72, 255))
    # horns
    fill_polygon(g, [(24, 16), (17, 9), (22, 22)], (204, 122, 150, 255))
    fill_polygon(g, [(40, 16), (47, 9), (42, 22)], (204, 122, 150, 255))
    # eyes
    rect(g, 27, 27, 30, 28, (255, 196, 92, 255))
    rect(g, 34, 27, 37, 28, (255, 196, 92, 255))
    px(g, 28, 27, WHITE)
    px(g, 35, 27, WHITE)
    # reflection ripple
    ring(g, 32, 43, 12, 5, (202, 82, 166, 255))
    for x, y in ((14, 31), (50, 31), (32, 14), (32, 51)):
        px(g, x, y, (255, 140, 148, 255))
    return g


def icon_conjure_image():
    g = layer()
    frame(g, (30, 14, 46, 255))
    # trailing copy
    copy = (78, 48, 120, 255)
    fill_polygon(g, [(15, 50), (12, 28), (20, 15), (30, 21), (31, 38), (26, 52)], copy)
    fill_polygon(g, [(12, 29), (4, 22), (9, 37), (13, 38)], copy)
    fill_polygon(g, [(31, 25), (39, 18), (35, 34), (30, 38)], copy)
    # main silhouettes
    body = (128, 86, 200, 255)
    fill_polygon(g, [(38, 55), (34, 29), (41, 14), (50, 20), (52, 39), (47, 56)], body)
    fill_polygon(g, [(34, 29), (24, 20), (29, 40), (35, 42)], body)
    fill_polygon(g, [(50, 27), (59, 18), (55, 40), (49, 42)], body)
    # head and core
    fill_polygon(g, [(41, 9), (49, 11), (50, 20), (45, 24), (39, 20)], (196, 148, 244, 255))
    rect(g, 41, 16, 44, 17, (255, 226, 255, 255))
    rect(g, 46, 16, 49, 17, (255, 226, 255, 255))
    rect(g, 43, 33, 47, 39, (226, 168, 255, 255))
    # ghost motes
    for x, y in ((18, 13), (58, 36), (55, 50), (25, 54)):
        px(g, x, y, (170, 122, 232, 255))
    return g


def icon_metamorphosis():
    g = layer()
    frame(g, (48, 16, 18, 255))
    # wings
    left = [(30, 26), (7, 11), (13, 29), (5, 43), (24, 38), (29, 46)]
    right = [(34, 26), (57, 11), (51, 29), (59, 43), (40, 38), (35, 46)]
    fill_polygon(g, left, (154, 38, 38, 255))
    fill_polygon(g, right, (154, 38, 38, 255))
    for i, (x, y) in enumerate(((13, 19), (9, 31), (17, 38), (51, 19), (55, 31), (47, 38))):
        px(g, x, y, (255, 142, 76, 255))
    # wing bones
    for pts in (
        [(30, 26), (10, 13), (7, 17)],
        [(30, 30), (11, 27), (6, 34)],
        [(30, 35), (14, 41), (19, 44)],
        [(34, 26), (54, 13), (57, 17)],
        [(34, 30), (53, 27), (58, 34)],
        [(34, 35), (50, 41), (45, 44)],
    ):
        line(g, *pts[0], *pts[1], (255, 176, 112, 255))
    # body
    fill_polygon(g, [(26, 48), (27, 25), (32, 18), (37, 25), (38, 48), (32, 55)], (70, 16, 24, 255))
    fill_polygon(g, [(29, 43), (30, 27), (32, 23), (34, 27), (35, 43), (32, 50)], (206, 60, 52, 255))
    # horns and eyes
    fill_polygon(g, [(27, 22), (21, 10), (30, 18)], (255, 132, 82, 255))
    fill_polygon(g, [(37, 22), (43, 10), (34, 18)], (255, 132, 82, 255))
    rect(g, 28, 26, 31, 27, (255, 236, 170, 255))
    rect(g, 33, 26, 36, 27, (255, 236, 170, 255))
    # energy
    for x, y in ((32, 8), (6, 20), (58, 20), (4, 48), (60, 48), (32, 58)):
        px(g, x, y, (255, 194, 96, 255))
    return g


def icon_sunder():
    g = layer()
    frame(g, (46, 10, 24, 255))
    # left orb
    ellipse(g, 17, 27, 12, 12, (96, 16, 30, 255))
    ellipse(g, 17, 27, 9, 9, (186, 40, 52, 255))
    ellipse(g, 17, 27, 5, 5, (255, 138, 112, 255))
    ellipse(g, 15, 25, 2, 2, WHITE)
    # right cracked orb
    ellipse(g, 47, 37, 12, 12, (58, 12, 24, 255))
    ellipse(g, 47, 37, 9, 9, (120, 30, 44, 255))
    fill_polygon(g, [(43, 29), (48, 37), (44, 45), (50, 44), (52, 36), (48, 30)], (255, 112, 88, 255))
    # link
    for pts in (
        [(27, 29), (35, 24), (40, 33), (46, 29)],
        [(28, 33), (36, 37), (41, 31), (47, 35)],
    ):
        for i in range(len(pts) - 1):
            line(g, *pts[i], *pts[i + 1], (255, 78, 70, 255))
            line(g, pts[i][0], pts[i][1] + 1, pts[i + 1][0], pts[i + 1][1] + 1, (255, 168, 112, 255))
    # swap arrows
    line(g, 24, 48, 40, 48, (255, 210, 140, 255))
    fill_polygon(g, [(40, 45), (48, 48), (40, 51)], (255, 226, 160, 255))
    for x, y in ((10, 14), (23, 14), (54, 20), (41, 54)):
        px(g, x, y, (255, 146, 120, 255))
    return g


ICONS = {
    "anti_mage_mana_break.png": icon_mana_break,
    "anti_mage_blink.png": icon_blink,
    "anti_mage_counterspell.png": icon_counterspell,
    "anti_mage_mana_void.png": icon_mana_void,
    "terrorblade_reflection.png": icon_reflection,
    "terrorblade_conjure_image.png": icon_conjure_image,
    "terrorblade_metamorphosis.png": icon_metamorphosis,
    "terrorblade_sunder.png": icon_sunder,
}


def to_image(g):
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    pixels = image.load()
    for y in range(SIZE):
        for x in range(SIZE):
            pixels[x, y] = g[y][x]
    return image


def make_contact(images):
    scale = 2
    cell = SIZE * scale
    pad = 14
    label_h = 18
    cols = 4
    rows = 2
    width = pad + cols * (cell + pad)
    height = pad + rows * (cell + label_h + pad)
    sheet = Image.new("RGBA", (width, height), (14, 18, 24, 255))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 11
        )
    except Exception:
        font = ImageFont.load_default()
    labels = list(ICONS.keys())
    for i, (name, image) in enumerate(zip(labels, images)):
        row = i // cols
        col = i % cols
        x = pad + col * (cell + pad)
        y = pad + row * (cell + label_h + pad)
        sheet.alpha_composite(image.resize((cell, cell), Image.NEAREST), (x, y))
        draw.text((x, y + cell + 4), name.replace(".png", ""), font=font,
                  fill=(180, 196, 216, 255))
    return sheet


def main():
    os.makedirs(ROOT, exist_ok=True)
    images = []
    for name, builder in ICONS.items():
        image = to_image(builder())
        path = os.path.join(ROOT, name)
        image.save(path)
        images.append(image)
        print("saved", os.path.relpath(path, ROOT), image.size)
    contact = make_contact(images)
    contact_path = os.path.join(ROOT, "abilities_contact_sheet.png")
    contact.save(contact_path)
    print("saved", os.path.relpath(contact_path, ROOT), contact.size)


if __name__ == "__main__":
    main()
