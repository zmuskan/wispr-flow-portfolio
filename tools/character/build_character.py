"""Build the hero character asset from the reference render.

    pip install pillow numpy opencv-python-headless
    python tools/character/build_character.py REFERENCE.png frontend/public/assets/character

Input:  the 1367x1151 reference (young woman at a laptop, transparent background).
Output: zaiba-desk.webp   the isolated, mirrored character with alpha (static fallback too)
        zaiba-maps.png    R = how much a pixel follows the head, G = depth, B = eye openings
        cat-books.webp    the sleeping cat on its three books, used in the toolkit scene

The site's shader (src/components/character) reads the maps to turn the head,
move the irises, blink, breathe and light the figure. Nothing here is generated
by a model: it is cut, cleaned, mirrored and mapped from the reference.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

src, out = sys.argv[1], Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
im = np.array(Image.open(src).convert("RGBA")).astype(np.float32)
H, W = im.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def poly(points, feather=1.2):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.array(points, np.int32)], 255, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), feather).astype(np.float32) / 255


def save(rgba, box, size, path):
    x0, y0, x1, y1 = box
    a = rgba[y0:y1, x0:x1].copy()
    # Premultiply before resizing so transparent pixels never bleed into the hair.
    al = a[..., 3:] / 255
    pm = np.dstack([a[..., :3] * al, a[..., 3:]])
    pm = cv2.resize(pm, size, interpolation=cv2.INTER_AREA)
    al = np.clip(pm[..., 3:] / 255, 1e-4, 1)
    rgb = np.where(pm[..., 3:] > 0.5, pm[..., :3] / al, 0)
    res = np.dstack([rgb, pm[..., 3:]]).clip(0, 255).astype(np.uint8)
    Image.fromarray(res).save(path, quality=88, method=6)


# ---- 1. cat and books --------------------------------------------------------
cat = im.copy()
cat[..., 3] *= poly([(0, 780), (290, 780), (290, 934), (326, 940), (324, 1018), (335, 1022), (334, 1066), (0, 1068)])
save(cat, (0, 790, 342, 1074), (513, 426), out / "cat-books.webp")

# ---- 2. isolate the figure, laptop, mug and a slab of desk --------------------
keep = poly([
    (400, 150), (1000, 150), (1000, 520), (1104, 640), (1106, 737), (1200, 733), (1207, 742),
    (1122, 1040), (1152, 1050), (1168, 1062), (1170, 1076), (1158, 1090), (1130, 1098), (340, 1098), (312, 1094), (299, 1082), (300, 1070), (314, 1060), (338, 1054),
    (337, 962), (331, 944), (322, 928), (314, 912), (310, 890), (308, 860), (400, 640),
])
im[..., 3] *= keep

# ---- 3. pre-flip lettering in place so it still reads after mirroring ---------
def flip_patch(x0, y0, x1, y1, feather=5):
    p = im[y0:y1, x0:x1, :3].copy()
    f = p[:, ::-1]
    m = np.zeros(p.shape[:2], np.float32)
    m[feather:-feather, feather:-feather] = 1
    m = cv2.GaussianBlur(m, (0, 0), feather / 2)[..., None]
    # match the lighting gradient of the original patch
    low = lambda a: cv2.GaussianBlur(a, (0, 0), 24)
    f = f - low(f) + low(p)
    im[y0:y1, x0:x1, :3] = p * (1 - m) + f * m


flip_patch(376, 926, 466, 1022)

# "Build Better" sticker: lift it, heal the lid, put it back pre-flipped.
quad = np.array([(686, 965), (764, 962), (752, 1022), (672, 1028)], np.int32)
m = np.zeros((H, W), np.uint8)
cv2.fillConvexPoly(m, quad, 255, cv2.LINE_AA)
hole = cv2.dilate(m, np.ones((9, 9), np.uint8))
healed = cv2.inpaint(im[..., :3].clip(0, 255).astype(np.uint8), (hole > 0).astype(np.uint8), 7, cv2.INPAINT_TELEA)
sticker, sm = im[..., :3].copy(), m.astype(np.float32) / 255
cx = 718
def mirror_about(a):
    M = np.float32([[-1, 0, 2 * cx], [0, 1, 0]])
    return cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_LINEAR)
sticker, sm = mirror_about(sticker), mirror_about(sm)[..., None]
im[..., :3] = healed * (1 - sm) + sticker * sm

# ---- 4. maps, painted as soft analytic volumes --------------------------------
def blob(cx, cy, rx, ry, p=1.0, rot=0.0):
    c, s = np.cos(np.radians(rot)), np.sin(np.radians(rot))
    dx, dy = xx - cx, yy - cy
    u, v = (dx * c + dy * s) / rx, (-dx * s + dy * c) / ry
    return np.clip(1 - (u * u + v * v), 0, 1) ** p


smooth = lambda t: t * t * (3 - 2 * t)
# The head moves; the influence fades out through the neck, the hand and the loose hair.
head = np.clip((625 - yy) / 210, 0, 1)
head = smooth(head) * smooth(np.clip((xx - 400) / 110, 0, 1))
fist = smooth(np.clip(blob(850, 490, 95, 105, 0.7), 0, 1))
head = head * (1 - 0.35 * fist)

depth = np.full((H, W), 0.30, np.float32)
depth = np.maximum(depth, 0.30 + 0.30 * blob(690, 380, 200, 230, 0.5))                 # hair volume
depth = np.maximum(depth, 0.36 + 0.40 * blob(752, 392, 118, 165, 0.5, -12))            # face
depth += 0.10 * blob(775, 388, 34, 62, 0.8, -14)                                        # nose
depth = np.maximum(depth, 0.42 + 0.30 * blob(850, 500, 90, 110, 0.5))                  # hand
depth = np.maximum(depth, 0.25 + 0.35 * blob(720, 800, 430, 320, 0.5))                 # torso
lid = poly([(680, 757), (1205, 735), (1122, 1044), (600, 1050)], 6)
depth = depth * (1 - lid) + 0.86 * lid
mug = poly([(335, 895), (485, 895), (485, 1062), (335, 1062)], 5)
depth = depth * (1 - mug) + 0.95 * mug
depth = cv2.GaussianBlur(depth, (0, 0), 9)

# eye openings (almond), feathered so the iris slides under the lids
eyes = np.zeros((H, W), np.float32)
# traced on a 6x mirrored zoom of the region that starts at (W - 830, 320)
for zoomed in (
    [(119, 165), (130, 122), (165, 97), (205, 93), (245, 115), (285, 152), (315, 192), (330, 230), (300, 230), (230, 220), (180, 214), (140, 199)],
    [(607, 300), (622, 262), (660, 229), (700, 222), (750, 240), (800, 280), (850, 334), (872, 364), (820, 370), (740, 360), (690, 368), (640, 345)],
):
    pts = [(W - 1 - (W - 830 + zx / 6), 320 + zy / 6) for zx, zy in zoomed]
    big = np.zeros((H * 4, W * 4), np.uint8)
    cv2.fillPoly(big, [np.array([(x * 4, y * 4) for x, y in pts], np.int32)], 255)
    m = cv2.resize(cv2.GaussianBlur(big, (0, 0), 2.4), (W, H), interpolation=cv2.INTER_AREA)
    eyes = np.maximum(eyes, m.astype(np.float32) / 255)

# the same eyes without an iris, so the shader can slide the iris anywhere in the opening
healed_eyes = im[..., :3].copy()
for (ix, iy, r), sclera in (((714, 369, 12.5), (698, 375)), ((798.3, 346, 11), (785, 352))):
    white = im[sclera[1] - 1:sclera[1] + 2, sclera[0] - 1:sclera[0] + 2, :3].mean((0, 1))
    d = np.hypot(xx - ix, yy - iy)
    m = np.clip((r + 1.5 - d) / 3, 0, 1)[..., None]
    shade = (0.66 + 0.36 * np.clip((yy - (iy - 9)) / 14, 0, 1))[..., None]
    healed_eyes = healed_eyes * (1 - m) + (white * shade).clip(0, 255) * m
maps = np.dstack([head, depth.clip(0, 1), eyes])

# ---- 5. mirror, crop, export ---------------------------------------------------
x0, y0, x1, y1 = 290, 170, 1220, 1102
im, maps = im[:, ::-1], maps[:, ::-1]
box = (W - x1, y0, W - x0, y1)
save(im, box, (930, 932), out / "zaiba-desk.webp")
b = box
mp = cv2.resize(maps[b[1]:b[3], b[0]:b[2]].copy(), (930, 932), interpolation=cv2.INTER_AREA)
# premultiplied alpha is not wanted here, so the maps stay an opaque RGB PNG
Image.fromarray((mp * 255).clip(0, 255).astype(np.uint8)).save(out / "zaiba-maps.png", optimize=True)
ex0, ey0, ex1, ey1 = W - 830, 320, W - 670, 400
patch = healed_eyes[:, ::-1][ey0:ey1, ex0:ex1].clip(0, 255).astype(np.uint8)
Image.fromarray(patch).save(out / "zaiba-eyes.webp", lossless=True)
print("eye patch (uv):", (ex0 - box[0]) / 930, (ey0 - y0) / 932, (ex1 - box[0]) / 930, (ey1 - y0) / 932)
print("iris (uv):", [((x1 - ex) / 930, (ey - y0) / 932) for ex, ey in ((714, 369), (798.3, 346))])
print("eye centres (uv):", [((x1 - ex) / (x1 - x0), (ey - y0) / (y1 - y0)) for ex, ey in ((707, 372), (793, 347))])
