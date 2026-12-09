# Figures for the fMRI tutorial from fMRIPrep outputs (needs Python with nibabel, numpy, matplotlib; not a site dependency).
# Renders the "you should see" figures from fMRIPrep's outputs:
#   render.py bold <bold.nii> <mask.nii.gz> <out.png>         mean BOLD, coronal + axial (brain only); gunzip the BOLD first
#   render.py motion <regressors.tsv> <out.png> [TR in s]       translations, rotations and FD over the run
import sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

INK, MUTED, GRID, SURFACE = '#0b0b0b', '#52514e', '#e4e3df', '#fcfcfb'
SERIES = ['#2a78d6', '#eb6834', '#1baf7a']  # validated categorical slots 1-3
TR = 2.2


def bold(bold_path, mask_path, out):
    import nibabel as nib
    img = nib.load(bold_path)
    mask = nib.load(mask_path).get_fdata() > 0
    data = img.dataobj
    mean = np.zeros(img.shape[:3])
    for t in range(img.shape[3]):  # one volume at a time: the run doesn't fit in memory as floats
        mean += np.asarray(data[..., t], dtype=np.float32)
    mean /= img.shape[3]
    mean[~mask] = 0
    inv = np.linalg.inv(img.affine)
    # world coordinates in the T1's (AC-PC) space: coronal through the thalamus, axial well above the eyes
    j = int(round((inv @ [0, -18, 0, 1])[1]))
    k = int(round((inv @ [0, 0, 18, 1])[2]))
    cor = np.rot90(mean[:, j, :])
    ax = np.rot90(mean[:, :, k])
    vmax = np.percentile(mean[mask], 99)
    fig, axes = plt.subplots(1, 2, figsize=(8, 4), facecolor='black')
    for a, sl, title in [(axes[0], cor, 'coronal'), (axes[1], ax, 'axial')]:
        a.imshow(sl, cmap='gray', vmin=0, vmax=vmax, interpolation='nearest', aspect='equal')
        a.set_title(title, color='white', fontsize=11)
        a.axis('off')
    plt.tight_layout()
    fig.savefig(out, dpi=110, facecolor='black')


def motion(tsv, out, tr=TR):
    tr = float(tr)
    rows = [line.rstrip('\n').split('\t') for line in open(tsv)]
    head, body = rows[0], rows[1:]
    col = lambda name: np.array([float(r[head.index(name)]) if r[head.index(name)] != 'n/a' else np.nan for r in body])
    minutes = np.arange(len(body)) * tr / 60
    fig, axes = plt.subplots(3, 1, figsize=(9, 6.6), sharex=True, facecolor=SURFACE)
    panels = [
        ('Translation (mm)', [('x', col('trans_x')), ('y', col('trans_y')), ('z', col('trans_z'))]),
        ('Rotation (degrees)', [('x', np.degrees(col('rot_x'))), ('y', np.degrees(col('rot_y'))), ('z', np.degrees(col('rot_z')))]),
        ('Framewise displacement (mm)', [('FD', col('framewise_displacement'))]),
    ]
    for a, (title, series) in zip(axes, panels):
        a.set_facecolor(SURFACE)
        for i, (label, y) in enumerate(series):
            a.plot(minutes, y, color=SERIES[i], linewidth=1.2, label=label)
        a.set_title(title, loc='left', fontsize=11, color=INK)
        a.grid(axis='y', color=GRID, linewidth=0.8)
        for side in ('top', 'right'):
            a.spines[side].set_visible(False)
        for side in ('left', 'bottom'):
            a.spines[side].set_color(GRID)
        a.tick_params(colors=MUTED, labelsize=9)
        if len(series) > 1:
            a.legend(loc='lower right', bbox_to_anchor=(1.0, 0.98), ncol=3, frameon=False, fontsize=9, labelcolor=INK)
    axes[2].axhline(0.2, color=MUTED, linewidth=0.8, linestyle='--')
    axes[2].text(0, axes[2].get_ylim()[1], '-- 0.2 mm', va='top', ha='left', fontsize=9, color=MUTED)
    axes[2].set_xlabel('Time (minutes)', color=MUTED, fontsize=10)
    fd = col('framewise_displacement')
    print(f'FD mean {np.nanmean(fd):.3f} median {np.nanmedian(fd):.3f} >0.2: {np.nansum(fd > 0.2)} >0.5: {np.nansum(fd > 0.5)} of {len(fd)}; max {np.nanmax(fd):.2f}')
    plt.tight_layout()
    fig.savefig(out, dpi=110, facecolor=SURFACE)


if __name__ == '__main__':
    if sys.argv[1] == 'bold':
        bold(*sys.argv[2:5])
    else:
        motion(*sys.argv[2:5])
