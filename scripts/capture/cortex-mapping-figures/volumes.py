# Coronal + axial (well above the eyes) slices of diffusion maps, for the tutorial's "you should see" examples.
# usage: volumes.py out.png title "label:file:vmin:vmax" ...
import sys, numpy as np, nibabel as nib, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from nibabel.processing import resample_to_output
out, title, specs = sys.argv[1], sys.argv[2], sys.argv[3:]
Y_CORONAL, Z_AXIAL = -18, 32  # world mm: coronal through the central region, axial ~3 cm above the AC-PC plane
fig, axes = plt.subplots(len(specs), 2, figsize=(7.2, 3.3 * len(specs)), facecolor='white')
axes = np.atleast_2d(axes)
for r, spec in enumerate(specs):
    label, path, vmin, vmax = spec.split(':')
    img = resample_to_output(nib.load(path), voxel_sizes=1.0, order=1)  # world-aligned grid (RAS axes)
    img = nib.as_closest_canonical(img)
    d = img.get_fdata(); inv = np.linalg.inv(img.affine)
    j = int(round((inv @ [0, Y_CORONAL, 0, 1])[1])); k = int(round((inv @ [0, 0, Z_AXIAL, 1])[2]))
    cor = np.rot90(d[:, j, :]); ax_ = np.rot90(d[:, :, k])
    def crop(a):
        m = a > 0; rows = np.where(m.any(1))[0]; cols = np.where(m.any(0))[0]
        return a[max(rows[0]-4, 0):rows[-1]+5, max(cols[0]-4, 0):cols[-1]+5]
    for c, (sl, name) in enumerate([(crop(cor), 'coronal'), (crop(ax_), 'axial')]):
        ax = axes[r, c]; im = ax.imshow(sl, cmap='gray', vmin=float(vmin), vmax=float(vmax), interpolation='nearest')
        ax.set_axis_off(); ax.set_title(f'{label}, {name}', fontsize=11, color='#1d2230')
    cb = fig.colorbar(im, ax=axes[r, :].tolist(), fraction=0.03, pad=0.02); cb.ax.tick_params(labelsize=8, colors='#5a6273')
fig.suptitle(title, fontsize=12, color='#1d2230')
fig.savefig(out, dpi=110, bbox_inches='tight', facecolor='white')
