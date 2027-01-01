"""Sculpts the glass brain and cuts it into seven slabs.

The folds are grown, not modelled: a Swift-Hohenberg pattern is evolved on the
surface of a smooth cerebrum, which settles into the same kind of labyrinth real
gyri do. The pattern is then carved into a volume, so every slab is a closed
solid whose cut faces show the folds in cross-section.

    pip install numpy scipy scikit-image trimesh
    python tools/build_brain.py out.glb

Vertex colour R = fold depth (1 = bottom of a sulcus), G = 1 on a cut face.
"""
import sys
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as spl
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import trimesh

OUT = sys.argv[1] if len(sys.argv) > 1 else "brain.raw.glb"
RES = 0.0145
rng = np.random.default_rng(11)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def ell(p, c, r):
    q = (p - np.array(c)) / np.array(r)
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm(q / np.array(r), axis=-1) + 1e-9
    return k0 * (k0 - 1) / k1


# x = left/right, y = up, z = front(+)/back(-)
def cerebrum(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    d = ell(q, (0.33, 0.16, 0.05), (0.50, 0.60, 0.92))
    d = smin(d, ell(q, (0.30, 0.10, 0.52), (0.38, 0.44, 0.52)), 0.14)     # frontal
    d = smin(d, ell(q, (0.30, 0.06, -0.58), (0.38, 0.42, 0.46)), 0.14)    # occipital
    temporal = ell(q, (0.52, -0.25, 0.16), (0.24, 0.22, 0.56))
    d = smin(d, temporal, 0.035)                                           # Sylvian groove
    # longitudinal fissure, deep above, closing toward the base
    fissure = 0.022 + 0.05 * np.clip(q[..., 1] - 0.35, 0, 1) - q[..., 0]
    gate = np.clip((q[..., 1] + 0.02) * 6, 0, 1)
    d = np.where(gate > 0, smax(d, fissure * gate - (1 - gate) * 0.2, 0.03), d)
    # flatten the underside
    d = smax(d, -(q[..., 1] + 0.44), 0.08)
    return d


def cerebellum(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return ell(q, (0.24, -0.47, -0.60), (0.36, 0.25, 0.34))


def stem(p):
    t = np.clip((-0.25 - p[..., 1]) / 0.85, 0, 1)
    cz = -0.20 - 0.22 * t
    r = 0.165 - 0.065 * t + 0.045 * np.exp(-((t - 0.28) / 0.13) ** 2)
    d = np.hypot(p[..., 0], p[..., 2] - cz) - r
    return np.maximum(d, np.maximum(p[..., 1] + 0.15, -(p[..., 1] + 1.08)))


def grid(res, lo, hi):
    ax = [np.arange(l, h, res) for l, h in zip(lo, hi)]
    return ax, np.stack(np.meshgrid(*ax, indexing="ij"), -1)


LO, HI = (-0.98, -1.14, -1.22), (0.98, 0.90, 1.20)

# 1. smooth cerebrum surface
ax, P = grid(0.026, LO, HI)
v, f, _, _ = marching_cubes(cerebrum(P), 0, spacing=(0.026,) * 3)
v += np.array(LO)
print("seed surface", len(v))

# 2. grow the folds on it
e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
e = np.vstack([e, e[:, ::-1]])
w = 1.0 / (np.linalg.norm(v[e[:, 0]] - v[e[:, 1]], axis=1) ** 2 + 1e-5)
W = sp.csr_matrix((w, (e[:, 0], e[:, 1])), shape=(len(v),) * 2)
deg = np.asarray(W.sum(1)).ravel()
nb = np.asarray((W > 0).sum(1)).ravel()
L = sp.diags(4.0 / nb) @ (sp.diags(deg) - W)          # ~ -laplacian
LAM = 0.172                                           # fold spacing
k2 = (2 * np.pi / LAM) ** 2
I = sp.identity(len(v))
M = (I - L / k2)
u = rng.normal(0, 0.6, len(v))
dt, r = 0.9, 0.55
A = spl.splu((I * (1 - dt * r) + dt * (M @ M)).tocsc())
for _ in range(46):
    u = np.clip(A.solve(u + dt * (0.28 * u ** 2 - u ** 3)), -1.3, 1.3)
u = u / np.percentile(np.abs(u), 92)
print("folds", u.min(), u.max())
tree = cKDTree(v)

# 3. carve into the volume
ax, P = grid(RES, LO, HI)
base = cerebrum(P)
band = np.abs(base) < 0.34
fold = np.zeros_like(base)
d, idx = tree.query(P[band], k=4)
ww = 1 / (d + 0.01)
fold[band] = (u[idx] * ww).sum(1) / ww.sum(1)
sulcus = np.clip((0.02 - fold) / 0.80, 0, 1)
sulcus = sulcus * sulcus * (3 - 2 * sulcus)
fade = np.clip(1 + base / 0.30, 0, 1)
carve = 0.095 * sulcus * np.where(base > 0, 1, fade) - 0.014 * np.clip(fold, 0, 1.2)
cer = base + carve

q = P
fol = cerebellum(q)
leaf = np.sin((q[..., 1] + 0.10 * np.abs(q[..., 0]) + 0.16 * (q[..., 2] + 0.6) ** 2) * 2 * np.pi / 0.062)
fol_c = np.clip(0.5 - leaf, 0, 1)
fol = fol + 0.020 * fol_c
fol = np.maximum(fol, 0.018 - np.abs(q[..., 0]) * 1.0)
body = np.minimum(np.minimum(cer, fol), stem(q))
depth = np.where(cer <= np.minimum(fol, stem(q)), sulcus, np.where(fol < stem(q), fol_c * 0.7, 0.15))

# hollow core: ventricles catch the light in the middle slabs
qq = P.copy(); qq[..., 0] = np.abs(qq[..., 0])
ven = ell(qq, (0.11, 0.10, -0.02), (0.07, 0.11, 0.40))
body = np.maximum(body, -ven)
depth = np.where(np.abs(ven) < RES * 1.6, 0.9, depth)

# 4. slabs, top to bottom
CUTS = [0.90, 0.47, 0.27, 0.08, -0.11, -0.31, -0.54, -1.14]
scene = trimesh.Scene()
total = 0
from scipy.ndimage import map_coordinates
for i in range(7):
    top, bot = CUTS[i], CUTS[i + 1]
    pad = 2 * RES
    j0 = max(0, int((bot - LO[1] - pad) / RES)); j1 = min(len(ax[1]), int((top - LO[1] + pad) / RES) + 2)
    y = P[:, j0:j1, :, 1]
    slab = np.maximum(body[:, j0:j1], np.maximum(y - top + 0.004, bot + 0.004 - y))
    slab = np.pad(slab, 1, constant_values=1)
    vv, ff, _, _ = marching_cubes(slab, 0, spacing=(RES,) * 3)
    vv += np.array([LO[0], LO[1] + j0 * RES, LO[2]]) - RES
    cut = (np.abs(vv[:, 1] - top) < RES * 0.7) | (np.abs(vv[:, 1] - bot) < RES * 0.7)
    c = map_coordinates(depth, ((vv - np.array(LO)) / RES).T, order=1, mode="nearest")
    rim = map_coordinates(body, ((vv - np.array(LO)) / RES).T, order=1, mode="nearest")
    g = np.where(cut, np.clip(1 + rim / 0.05, 0.15, 1), 0)    # outline glows, heart stays clear
    col = np.stack([c * 255, g * 255, np.full(len(vv), i * 30), np.full(len(vv), 255)], -1).astype(np.uint8)
    m = trimesh.Trimesh(vv, ff[:, ::-1], vertex_colors=col, process=False)
    if m.volume < 0:
        m.invert()
    m.vertex_normals
    scene.add_geometry(m, geom_name=f"layer{i}", node_name=f"layer{i}")
    total += len(ff)
    print(i, len(vv), len(ff))
print("triangles", total)
scene.export(OUT, include_normals=True)
