# A parcellation (parc.nii.gz of a neuro/parcellation/volume) as three axial slices 20, 40 and 58 mm above the
# AC-PC plane, one random colour per region.  Usage: parcfig.py <parc.nii.gz> <out.png>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # nii.py, also under python -I
import nii, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap
a, A = nii.load(sys.argv[1]); out = sys.argv[2]
rng = np.random.default_rng(3)
cols = rng.uniform(0.15, 0.95, (375, 3)); cols[0] = 1
cmap = ListedColormap(cols)
zs = [20, 40, 58]
sls = [np.rot90(a[:, :, int(round((z - A[2, 3]) / A[2, 2]))])[:, ::-1] for z in zs]
u = np.any(np.stack(sls) > 0, 0); r = np.where(u.any(1))[0]; c = np.where(u.any(0))[0]
fig, axes = plt.subplots(1, 3, figsize=(11, 4.4), dpi=110)
for ax, z, sl in zip(axes, zs, sls):
    ax.imshow(sl[r[0]-3:r[-1]+4, c[0]-3:c[-1]+4], cmap=cmap, vmin=0, vmax=374, interpolation='nearest')
    ax.set_title(f'{z} mm above the AC-PC plane', fontsize=11); ax.axis('off')
fig.tight_layout(); fig.savefig(out, facecolor='white')
