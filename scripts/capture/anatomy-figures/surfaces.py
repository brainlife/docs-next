# Renders FreeSurfer surfaces as a labelled grid (no faces: surfaces only).
# usage: surfaces.py out.png "<caption>" <subject dir> "label|hemi|surface|colour|view" ...
#   surface: pial, white, inflated   colour: curv, sulc (gyri light, sulci dark), thickness, aparc, aparc.a2009s, or a path to a GIFTI label file
#   view: lateral or medial
import sys
import numpy as np
import nibabel as nib
from nibabel.freesurfer import read_geometry, read_annot, read_morph_data
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection

out, caption, subj, specs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]


def colours(hemi, kind, n):
    if kind in ('curv', 'sulc', 'thickness'):
        v = read_morph_data(f'{subj}/surf/{hemi}.{kind}')
        if kind in ('curv', 'sulc'):
            return np.where(v[:, None] > 0, [[0.55] * 3], [[0.8] * 3]), None
        # thickness: averaged with each vertex's neighbours (10 passes) for display only, as FreeView's smoothing does
        faces = read_geometry(f'{subj}/surf/{hemi}.white')[1]
        import scipy.sparse as sp
        i = np.r_[faces[:, 0], faces[:, 1], faces[:, 2], faces[:, 1], faces[:, 2], faces[:, 0]]
        j = np.r_[faces[:, 1], faces[:, 2], faces[:, 0], faces[:, 0], faces[:, 1], faces[:, 2]]
        A = sp.coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n)).tocsr() + sp.identity(n)
        A = sp.diags(1 / np.asarray(A.sum(axis=1)).ravel()) @ A
        for _ in range(10):
            v = A @ v
        cmap = plt.get_cmap('YlOrRd')
        return cmap(np.clip((v - 1.0) / 3.0, 0, 1))[:, :3], ('thickness (mm)', cmap, 1.0, 4.0)
    if kind.endswith('.gii'):
        g = nib.load(kind)
        labels = np.asarray(g.darrays[0].data).astype(int)
        table = g.labeltable.get_labels_as_dict()
        rng = np.random.default_rng(7)
        lut = {k: rng.uniform(0.15, 0.95, 3) for k in table}
        base = np.full((n, 3), 0.75)
        for k, c in lut.items():
            if k != 0:
                base[labels == k] = c
        return base, None
    labels, ctab, _ = read_annot(f'{subj}/label/{hemi}.{kind}.annot')
    c = ctab[:, :3][labels] / 255.0
    c[labels < 0] = 0.75
    return c, None


def render(ax, hemi, surface, kind, view):
    xyz, faces = read_geometry(f'{subj}/surf/{hemi}.{surface}')
    col, bar = colours(hemi, kind, len(xyz))
    # look along x: the lateral side of the left hemisphere faces -x, its medial side +x
    sign = -1 if (hemi == 'lh') == (view == 'lateral') else 1
    # anterior to the left when looking at the left side of the head, to the right from the other side
    p = np.c_[xyz[:, 1] * sign, xyz[:, 2]]
    depth = xyz[:, 0] * sign
    tri = p[faces]
    n = np.cross(xyz[faces[:, 1]] - xyz[faces[:, 0]], xyz[faces[:, 2]] - xyz[faces[:, 0]])
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    light = np.clip(n @ np.array([sign * 0.8, 0.0, 0.6]) * 1.0, 0, 1)
    shade = 0.35 + 0.65 * light
    fc = col[faces].mean(axis=1) * shade[:, None]
    order = np.argsort(depth[faces].mean(axis=1))
    ax.add_collection(PolyCollection(tri[order], facecolors=fc[order], edgecolors='none', antialiased=False))
    ax.set_xlim(p[:, 0].min() - 2, p[:, 0].max() + 2)
    ax.set_ylim(p[:, 1].min() - 2, p[:, 1].max() + 2)
    ax.set_aspect('equal')
    ax.axis('off')
    return bar


cols = min(3, len(specs))
rows = (len(specs) + cols - 1) // cols
fig, axes = plt.subplots(rows, cols, figsize=(4.2 * cols, 3.3 * rows + 0.5), squeeze=False)
for ax in axes.flat:
    ax.axis('off')
bar = None
for ax, spec in zip(axes.flat, specs):
    label, hemi, surface, kind, view = spec.split('|')
    bar = render(ax, hemi, surface, kind, view) or bar
    ax.set_title(label, fontsize=12, color='#1d2230')
fig.suptitle(caption, fontsize=10, color='#5a6273', y=0.995)
if bar:
    name, cmap, lo, hi = bar
    sm = plt.cm.ScalarMappable(cmap=cmap, norm=plt.Normalize(lo, hi))
    cb = fig.colorbar(sm, ax=axes.ravel().tolist(), shrink=0.5, pad=0.02)
    cb.set_label(name)
fig.savefig(out, dpi=110, facecolor='white', bbox_inches='tight')
