"""Generate pixel-art creep sprites for the Last Hit Trainer.

Four variants are produced from two shared silhouettes:

    blue melee / red melee     -> armoured footman with sword and shield
    blue ranged / red ranged   -> hooded caster with a glowing staff

Every frame is a 64x64 RGBA sprite with the foot anchor at (32, 58).
Only fully transparent (alpha 0) and fully opaque (alpha 255) pixels are
written, so the sheets stay crisp when the canvas is scaled up.
"""

from __future__ import annotations

import math
import os

from PIL import Image

SIZE = 64
ANCHOR_X = 32
ANCHOR_Y = 58

TEAMS = ("blue", "red")
TYPES = ("melee", "ranged")
STATES = ("idle", "walk", "attack")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PALETTES = {
    "blue": {
        "OUT": (8, 11, 20, 255),
        "M0": (20, 34, 66, 255),
        "M1": (31, 58, 110, 255),
        "M2": (55, 98, 166, 255),
        "M3": (120, 166, 222, 255),
        "MH": (208, 232, 255, 255),
        "C0": (14, 24, 48, 255),
        "C1": (24, 44, 82, 255),
        "C2": (44, 76, 132, 255),
        "ACC": (82, 190, 255, 255),
        "GLOW": (150, 225, 255, 255),
        "GLOW2": (238, 252, 255, 255),
        "SKIN": (206, 166, 132, 255),
        "SKINS": (150, 110, 86, 255),
        "STEEL_DARK": (58, 74, 100, 255),
        "STEEL_MID": (150, 176, 210, 255),
        "STEEL_LIGHT": (228, 242, 255, 255),
        "WOOD": (92, 62, 42, 255),
        "WOOD_LIGHT": (136, 94, 60, 255),
        "FACE": (10, 14, 26, 255),
    },
    "red": {
        "OUT": (32, 9, 12, 255),
        "M0": (70, 18, 26, 255),
        "M1": (108, 30, 38, 255),
        "M2": (158, 50, 54, 255),
        "M3": (208, 96, 86, 255),
        "MH": (252, 214, 190, 255),
        "C0": (50, 12, 18, 255),
        "C1": (84, 22, 28, 255),
        "C2": (126, 36, 40, 255),
        "ACC": (255, 146, 64, 255),
        "GLOW": (255, 194, 112, 255),
        "GLOW2": (255, 246, 216, 255),
        "SKIN": (206, 166, 132, 255),
        "SKINS": (150, 110, 86, 255),
        "STEEL_DARK": (92, 52, 42, 255),
        "STEEL_MID": (198, 158, 128, 255),
        "STEEL_LIGHT": (255, 234, 206, 255),
        "WOOD": (96, 58, 38, 255),
        "WOOD_LIGHT": (142, 88, 54, 255),
        "FACE": (26, 8, 12, 255),
    },
}


# ---------------------------------------------------------------------------
# tiny pixel canvas helpers
# ---------------------------------------------------------------------------
def layer():
    return [[None] * SIZE for _ in range(SIZE)]


def px(g, x, y, color):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        g[y][x] = color


def rect(g, x0, y0, x1, y1, color):
    if x0 > x1:
        x0, x1 = x1, x0
    if y0 > y1:
        y0, y1 = y1, y0
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px(g, x, y, color)


def hline(g, x0, x1, y, color):
    if x0 > x1:
        x0, x1 = x1, x0
    for x in range(x0, x1 + 1):
        px(g, x, y, color)


def vline(g, x, y0, y1, color):
    if y0 > y1:
        y0, y1 = y1, y0
    for y in range(y0, y1 + 1):
        px(g, x, y, color)


def line(g, x0, y0, x1, y1, color):
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    dx = abs(x1 - x0)
    dy = -abs(y1 - y0)
    sx = 1 if x0 < x1 else -1
    sy = 1 if y0 < y1 else -1
    err = dx + dy
    while True:
        px(g, x0, y0, color)
        if x0 == x1 and y0 == y1:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def thick_line(g, x0, y0, x1, y1, color, radius=1):
    steps = max(abs(int(x1) - int(x0)), abs(int(y1) - int(y0)), 1)
    for i in range(steps + 1):
        t = i / steps
        cx = int(round(x0 + (x1 - x0) * t))
        cy = int(round(y0 + (y1 - y0) * t))
        rect(g, cx - radius, cy - radius, cx + radius, cy + radius, color)


def ellipse(g, cx, cy, rx, ry, color):
    if rx <= 0 or ry <= 0:
        return
    for y in range(cy - ry, cy + ry + 1):
        norm = (y - cy) / ry
        inside = 1.0 - norm * norm
        if inside < 0:
            continue
        span = int(rx * math.sqrt(inside))
        hline(g, cx - span, cx + span, y, color)


def fill_polygon(g, points, color):
    ys = [p[1] for p in points]
    for y in range(min(ys), max(ys) + 1):
        crossings = []
        for i in range(len(points)):
            x1, y1 = points[i]
            x2, y2 = points[(i + 1) % len(points)]
            if (y1 <= y < y2) or (y2 <= y < y1):
                t = (y - y1) / (y2 - y1)
                crossings.append(x1 + t * (x2 - x1))
        crossings.sort()
        for i in range(0, len(crossings) - 1, 2):
            xa = int(math.ceil(crossings[i]))
            xb = int(math.floor(crossings[i + 1]))
            hline(g, xa, xb, y, color)


def outline(g, color):
    out = [row[:] for row in g]
    for y in range(SIZE):
        for x in range(SIZE):
            if g[y][x] is not None:
                continue
            hit = False
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dx == 0 and dy == 0:
                        continue
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < SIZE and 0 <= ny < SIZE and g[ny][nx] is not None:
                        hit = True
                        break
                if hit:
                    break
            if hit:
                out[y][x] = color
    return out


def mirror(g):
    return [row[::-1] for row in g]


def to_image(g):
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    pixels = image.load()
    for y in range(SIZE):
        for x in range(SIZE):
            color = g[y][x]
            if color is not None:
                pixels[x, y] = color
    return image


# ---------------------------------------------------------------------------
# melee footman
# ---------------------------------------------------------------------------
def melee_leg(g, p, base_x, offset, near):
    dx, dy = offset
    x = base_x + dx
    top = 45 + dy
    cloth = p["M1"] if near else p["M0"]
    rect(g, x, top, x + 4, 51 + dy, cloth)
    vline(g, x, top + 1, 50 + dy, p["M2"] if near else p["M0"])
    rect(g, x, 51 + dy, x + 5, 54 + dy, p["M0"])
    rect(g, x - 1, 54 + dy, x + 6, 57 + dy, p["M0"] if not near else p["M1"])
    hline(g, x, x + 5, 54 + dy, p["M2"] if near else p["M1"])
    hline(g, x - 1, x + 6, 57 + dy, p["OUT"])


def melee_shield(g, p, dx, dy):
    x0, y0 = 13 + dx, 25 + dy
    x1, y1 = 25 + dx, 41 + dy
    rect(g, x0, y0, x1, y1, p["M0"])
    rect(g, x0 + 1, y0, x1 - 1, y1 - 3, p["M1"])
    rect(g, x0 + 3, y0 + 2, x1 - 2, y1 - 5, p["C1"])
    for i in range(4):
        rect(g, x0 + 2 + i, y1 - 2 + i, x1 - 2 - i, y1 - 2 + i, p["M0"])
    hline(g, x0 + 3, x1 - 2, y0 + 2, p["M3"])
    vline(g, x0 + 1, y0 + 2, y1 - 4, p["M3"])
    vline(g, x0 + 2, y0 + 3, y1 - 5, p["M2"])
    cx = (x0 + x1) // 2
    cy = y0 + 8
    vline(g, cx, cy - 3, cy + 3, p["ACC"])
    hline(g, cx - 3, cx + 3, cy, p["ACC"])
    px(g, cx, cy, p["GLOW2"])


def melee_blade(g, p, hand, tip):
    hx, hy = hand
    tx, ty = tip
    dx, dy = tx - hx, ty - hy
    length = math.hypot(dx, dy)
    if length < 2:
        return
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    gx, gy = hx + ux * 2.2, hy + uy * 2.2
    line(
        g,
        gx - nx * 3.5,
        gy - ny * 3.5,
        gx + nx * 3.5,
        gy + ny * 3.5,
        p["M3"],
    )
    line(g, hx - ux * 3, hy - uy * 3, hx, hy, p["WOOD"])
    px(g, int(round(hx - ux * 4)), int(round(hy - uy * 4)), p["M3"])
    for off, color in (
        (-1, p["STEEL_DARK"]),
        (0, p["STEEL_LIGHT"]),
        (1, p["STEEL_MID"]),
    ):
        line(
            g,
            gx + nx * off,
            gy + ny * off,
            tx + nx * off,
            ty + ny * off,
            color,
        )
    px(g, int(round(tx)), int(round(ty)), p["STEEL_LIGHT"])


def melee_sword_arm(g, p, hand, tip):
    hx, hy = hand
    thick_line(g, 38, 29, hx, hy, p["M1"], 1)
    thick_line(g, 38, 29, hx, hy, p["M2"], 0)
    rect(g, hx - 1, hy - 1, hx + 1, hy + 1, p["SKIN"])
    px(g, hx, hy + 1, p["SKINS"])
    melee_blade(g, p, hand, tip)


def melee_slash(g, p, hand):
    hx, hy = hand
    for i in range(9):
        angle = math.radians(-74 + i * 12)
        x = int(round(hx + math.cos(angle) * 14))
        y = int(round(hy + math.sin(angle) * 14))
        px(g, x, y, p["GLOW2"] if i % 2 else p["GLOW"])
    for i in range(5):
        angle = math.radians(-64 + i * 14)
        x = int(round(hx + math.cos(angle) * 17))
        y = int(round(hy + math.sin(angle) * 17))
        px(g, x, y, p["ACC"])


def melee_frame(p, pose):
    g = layer()

    melee_shield(g, p, pose.get("shield_dx", 0), pose.get("shield_dy", 0))
    melee_leg(g, p, 26, pose["back"], False)
    melee_leg(g, p, 33, pose["near"], True)

    # torso
    rect(g, 24, 23, 41, 33, p["M1"])
    rect(g, 23, 27, 42, 40, p["M2"])
    hline(g, 25, 40, 25, p["M3"])
    hline(g, 24, 41, 29, p["M0"])
    vline(g, 40, 27, 39, p["M3"])
    vline(g, 24, 28, 39, p["M0"])
    vline(g, 33, 30, 39, p["M0"])
    hline(g, 27, 38, 33, p["MH"])

    # belt and tassets
    rect(g, 23, 39, 42, 43, p["M0"])
    hline(g, 24, 41, 40, p["ACC"])
    rect(g, 22, 43, 43, 47, p["C0"])
    hline(g, 23, 42, 47, p["M1"])
    vline(g, 32, 43, 46, p["M1"])

    # pauldrons
    rect(g, 19, 24, 27, 30, p["M0"])
    rect(g, 20, 24, 26, 27, p["M2"])
    hline(g, 20, 26, 24, p["M3"])
    rect(g, 36, 23, 45, 30, p["M0"])
    rect(g, 37, 23, 44, 26, p["M2"])
    hline(g, 37, 44, 23, p["M3"])
    px(g, 43, 28, p["MH"])

    # neck and helmet
    rect(g, 30, 21, 36, 24, p["SKINS"])
    ellipse(g, 33, 16, 8, 8, p["M2"])
    rect(g, 26, 16, 40, 21, p["M1"])
    hline(g, 28, 38, 9, p["M3"])
    rect(g, 29, 18, 40, 21, p["M0"])
    rect(g, 33, 18, 40, 19, p["ACC"])
    rect(g, 31, 8, 35, 11, p["ACC"])
    hline(g, 31, 35, 8, p["GLOW2"])
    rect(g, 27, 21, 30, 23, p["M1"])

    melee_sword_arm(g, p, pose["hand"], pose["tip"])

    g = outline(g, p["OUT"])

    if pose.get("slash"):
        melee_slash(g, p, pose["hand"])

    return g


# ---------------------------------------------------------------------------
# ranged caster
# ---------------------------------------------------------------------------
def ranged_leg(g, p, base_x, offset, near):
    dx, dy = offset
    x = base_x + dx
    top = 50 + dy
    rect(g, x, top, x + 4, 55 + dy, p["C1"] if near else p["C0"])
    vline(g, x, top, 54 + dy, p["C2"] if near else p["C0"])
    rect(g, x - 1, 55 + dy, x + 5, 57 + dy, p["M0"])
    hline(g, x - 1, x + 5, 57 + dy, p["OUT"])


def ranged_robe(g, p):
    for y in range(32, 55):
        t = (y - 32) / 22.0
        half = 6 + int(10 * t)
        x0, x1 = 32 - half, 32 + half
        hline(g, x0, x1, y, p["C1"])
        hline(g, x0, x0 + 2, y, p["C0"])
        hline(g, x1 - 2, x1, y, p["C2"])
        if y % 5 == 0 and y < 52:
            vline(g, x0 + 4, y, min(y + 3, 53), p["C0"])
            vline(g, x1 - 4, y, min(y + 3, 53), p["C2"])
    hline(g, 17, 47, 54, p["M2"])
    hline(g, 18, 46, 55, p["M0"])
    hline(g, 18, 46, 53, p["M3"])


def ranged_torso(g, p):
    rect(g, 25, 23, 40, 33, p["C1"])
    rect(g, 26, 24, 39, 32, p["C0"])
    hline(g, 25, 40, 23, p["M2"])
    hline(g, 26, 39, 32, p["M0"])

    rect(g, 21, 21, 44, 27, p["C0"])
    rect(g, 22, 21, 43, 25, p["C2"])
    hline(g, 23, 42, 21, p["M3"])
    hline(g, 26, 39, 24, p["M2"])

    rect(g, 32, 27, 35, 30, p["ACC"])
    px(g, 33, 28, p["GLOW2"])


def ranged_hood(g, p):
    outer = [
        (33, 6), (38, 9), (42, 15), (42, 22), (38, 25),
        (28, 25), (24, 22), (24, 15), (28, 8),
    ]
    fill_polygon(g, outer, p["C0"])
    inner = [
        (33, 8), (37, 11), (39, 16), (39, 22), (35, 24),
        (31, 24), (28, 21), (28, 16), (30, 10),
    ]
    fill_polygon(g, inner, p["C1"])
    ellipse(g, 33, 18, 6, 7, p["M2"])
    ellipse(g, 33, 18, 5, 6, p["FACE"])
    px(g, 31, 17, p["GLOW"])
    px(g, 32, 17, p["GLOW2"])
    px(g, 36, 17, p["GLOW"])
    px(g, 37, 17, p["GLOW2"])
    hline(g, 29, 37, 25, p["M2"])


def ranged_free_arm(g, p):
    thick_line(g, 25, 27, 20, 37, p["C1"], 1)
    thick_line(g, 25, 27, 20, 37, p["C2"], 0)
    rect(g, 18, 37, 20, 40, p["SKIN"])
    px(g, 18, 39, p["SKINS"])


def ranged_staff(g, p, bottom, top):
    bx, by = bottom
    tx, ty = top
    thick_line(g, bx, by, tx, ty, p["WOOD"], 1)
    line(g, bx + 1, by, tx + 1, ty, p["WOOD_LIGHT"])
    rect(g, bx - 1, by - 1, bx + 1, by, p["M2"])

    grip_x = int(round(bx + (tx - bx) * 0.62))
    grip_y = int(round(by + (ty - by) * 0.62))
    rect(g, grip_x - 1, grip_y - 1, grip_x + 1, grip_y + 1, p["SKIN"])
    px(g, grip_x, grip_y + 1, p["SKINS"])

    bx2 = tx + (bx - tx) * 0.16
    by2 = ty + (by - ty) * 0.16
    rect(g, int(round(bx2)) - 1, int(round(by2)) - 1,
         int(round(bx2)) + 1, int(round(by2)), p["M2"])


def ranged_orb(g, p, center, size, burst):
    cx, cy = center
    if size <= 0:
        return
    ellipse(g, cx, cy, size + 1, size + 1, p["ACC"])
    ellipse(g, cx, cy, size, size, p["GLOW"])
    ellipse(g, cx, cy, max(1, size - 2), max(1, size - 2), p["GLOW2"])
    px(g, cx, cy - size - 2, p["GLOW2"])
    px(g, cx - size - 2, cy, p["GLOW"])
    px(g, cx + size + 2, cy, p["GLOW"])
    px(g, cx, cy + size + 2, p["GLOW"])

    if burst:
        for i in range(6):
            x = cx + size + 3 + i
            y = cy - i // 2
            px(g, x, y, p["GLOW2"] if i % 2 == 0 else p["GLOW"])
        for i in range(4):
            px(g, cx - size - 3 - i, cy - 2 + i, p["GLOW"])
        px(g, cx + size + 2, cy - 3, p["GLOW2"])
        px(g, cx + size + 4, cy + 2, p["GLOW2"])


def ranged_frame(p, pose):
    g = layer()

    ranged_leg(g, p, 28, pose["back"], False)
    ranged_leg(g, p, 35, pose["near"], True)
    ranged_robe(g, p)
    ranged_torso(g, p)
    ranged_hood(g, p)
    ranged_free_arm(g, p)
    ranged_staff(g, p, pose["bottom"], pose["top"])

    g = outline(g, p["OUT"])

    ranged_orb(g, p, pose["top"], pose["orb"], pose.get("burst", False))

    return g


# ---------------------------------------------------------------------------
# animation poses
# ---------------------------------------------------------------------------
MELEE_IDLE = {
    "near": (0, 0),
    "back": (0, 0),
    "hand": (42, 34),
    "tip": (55, 18),
    "shield_dx": 0,
    "shield_dy": 0,
}

MELEE_WALK = [
    {"near": (2, 0), "back": (-2, 0), "hand": (42, 34), "tip": (54, 19),
     "shield_dx": 0, "shield_dy": 0},
    {"near": (0, -1), "back": (0, 0), "hand": (42, 33), "tip": (55, 17),
     "shield_dx": 0, "shield_dy": 0},
    {"near": (-2, 0), "back": (2, 0), "hand": (42, 35), "tip": (54, 20),
     "shield_dx": 0, "shield_dy": 0},
    {"near": (0, 0), "back": (0, -1), "hand": (42, 33), "tip": (55, 17),
     "shield_dx": 0, "shield_dy": 0},
]

MELEE_ATTACK = [
    {"near": (-1, 0), "back": (1, 0), "hand": (42, 34), "tip": (54, 15),
     "shield_dx": 1, "shield_dy": 0, "slash": False},
    {"near": (-2, 0), "back": (1, 0), "hand": (40, 31), "tip": (45, 7),
     "shield_dx": 2, "shield_dy": -1, "slash": False},
    {"near": (2, 0), "back": (-1, 0), "hand": (46, 37), "tip": (58, 44),
     "shield_dx": -1, "shield_dy": 0, "slash": True},
]

RANGED_IDLE = {
    "near": (0, 0),
    "back": (0, 0),
    "top": (46, 11),
    "bottom": (43, 55),
    "orb": 3,
    "burst": False,
}

RANGED_WALK = [
    {"near": (2, 0), "back": (-2, 0), "top": (46, 11), "bottom": (43, 55),
     "orb": 3, "burst": False},
    {"near": (0, -1), "back": (0, 0), "top": (46, 10), "bottom": (43, 54),
     "orb": 3, "burst": False},
    {"near": (-2, 0), "back": (2, 0), "top": (46, 12), "bottom": (43, 56),
     "orb": 3, "burst": False},
    {"near": (0, 0), "back": (0, -1), "top": (46, 10), "bottom": (43, 54),
     "orb": 3, "burst": False},
]

RANGED_ATTACK = [
    {"near": (-1, 0), "back": (1, 0), "top": (46, 11), "bottom": (43, 55),
     "orb": 3, "burst": False},
    {"near": (-2, 0), "back": (1, 0), "top": (41, 12), "bottom": (50, 54),
     "orb": 5, "burst": False},
    {"near": (2, 0), "back": (-1, 0), "top": (56, 25), "bottom": (35, 51),
     "orb": 5, "burst": True},
]


# ---------------------------------------------------------------------------
# sheet assembly
# ---------------------------------------------------------------------------
def build_sheet(p, kind, state):
    builder = melee_frame if kind == "melee" else ranged_frame

    if state == "idle":
        right = [builder(p, MELEE_IDLE if kind == "melee" else RANGED_IDLE)]
    elif state == "walk":
        poses = MELEE_WALK if kind == "melee" else RANGED_WALK
        right = [builder(p, pose) for pose in poses]
    else:
        poses = MELEE_ATTACK if kind == "melee" else RANGED_ATTACK
        right = [builder(p, pose) for pose in poses]

    left = [mirror(frame) for frame in right]

    if state == "idle":
        sheet = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
        sheet.paste(to_image(left[0]), (0, 0))
        sheet.paste(to_image(right[0]), (64, 0))
        return sheet, left, right

    if state == "walk":
        sheet = Image.new("RGBA", (256, 128), (0, 0, 0, 0))
    else:
        sheet = Image.new("RGBA", (192, 128), (0, 0, 0, 0))

    for i in range(len(right)):
        sheet.paste(to_image(left[i]), (i * 64, 0))
        sheet.paste(to_image(right[i]), (i * 64, 64))
    return sheet, left, right


def ensure_dir(path):
    os.makedirs(path, exist_ok=True)


def main():
    generated = []
    frames_by_combo = {}

    for kind in TYPES:
        target_dir = os.path.join(ROOT, kind)
        ensure_dir(target_dir)

        for team in TEAMS:
            p = PALETTES[team]
            combo = f"{team}_{kind}"
            frames_by_combo[combo] = {}

            for state in STATES:
                sheet, left, right = build_sheet(p, kind, state)
                name = f"{team}_{kind}_{state}_lr.png"
                path = os.path.join(target_dir, name)
                sheet.save(path)
                generated.append((combo, state, len(left), len(right), path))
                frames_by_combo[combo][state] = (left, right)
                print("saved", os.path.relpath(path, ROOT),
                      sheet.size)

    contact = build_contact(frames_by_combo)
    contact_path = os.path.join(ROOT, "creeps_contact_sheet.png")
    contact.save(contact_path)
    print("saved", os.path.relpath(contact_path, ROOT), contact.size)
    print("frames generated:",
          sum(cols + rows for _, _, cols, rows, _ in generated))


def build_contact(frames_by_combo):
    scale = 2
    cell = SIZE * scale
    label_width = 250
    columns = 2 + 8 + 6
    header = 24
    row_gap = 10
    row_height = cell + 22

    width = label_width + columns * cell
    height = header + len(frames_by_combo) * row_height + row_gap
    bg = (16, 20, 23, 255)
    sheet = Image.new("RGBA", (width, height), bg)

    try:
        from PIL import ImageDraw, ImageFont
        font = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13
        )
        small = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 10
        )
    except Exception:
        from PIL import ImageDraw, ImageFont
        font = ImageFont.load_default()
        small = ImageFont.load_default()

    draw = ImageDraw.Draw(sheet)
    labels = [
        ("IDLE L", 0), ("IDLE R", 1),
        ("WALK L", 2), ("", 3), ("", 4), ("", 5),
        ("WALK R", 6), ("", 7), ("", 8), ("", 9),
        ("ATK L", 10), ("", 11), ("", 12),
        ("ATK R", 13), ("", 14), ("", 15),
    ]

    for label, start in labels:
        x = label_width + start * cell
        if label:
            draw.text((x + 4, 4), label, font=small,
                      fill=(150, 165, 180, 255))
        draw.line((x, header - 4, x, height), fill=(45, 55, 65, 255))

    for row, (combo, states) in enumerate(frames_by_combo.items()):
        y = header + row * row_height
        team, kind = combo.split("_")
        label = f"{team.title()} {kind.title()}"
        draw.text((8, y + cell // 2 - 10), label, font=font,
                  fill=(220, 232, 245, 255))
        draw.text((8, y + cell // 2 + 6), "64x64  anchor 32,58",
                  font=small, fill=(120, 135, 150, 255))
        draw.line((0, y - 4, width, y - 4), fill=(50, 60, 72, 255))

        idle_left, idle_right = states["idle"]
        walk_left, walk_right = states["walk"]
        attack_left, attack_right = states["attack"]
        frames = (
            [idle_left[0], idle_right[0]]
            + walk_left + walk_right
            + attack_left + attack_right
        )

        for col, frame in enumerate(frames):
            image = to_image(frame).resize((cell, cell), Image.NEAREST)
            sheet.alpha_composite(image, (label_width + col * cell, y))

    return sheet


if __name__ == "__main__":
    main()
