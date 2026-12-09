# public/tutorials/prf/measured-maps.webp: measured pRF maps of CHN ds004698 sub-01 (left hemisphere, log-bar, session 1; CC0) on the inflated surface,
# medial-posterior view, with V1-V3 borders from the dataset's own ROIs and a legend for each map.
# Not a capture: a figure from a published open dataset (CC0), made once. To remake it, in a Python environment with
# nibabel, matplotlib and numpy (not repo dependencies), download from s3://openneuro.org/ds004698/derivatives/prf-estimation/sub-01/
# into DIR: anat/*hemi-L_inflated.surf.gii and *hemi-L_curvature.curv, prfs/sub-01_ses-01_task-logbar_hemi-L_space-fsnative_prf/
# *_{angle,eccen,vexpl}.mgz, and rois/*hemi-L_space-fsnative_{V1,V2,V3}.label saved as L_V1.label, L_V2.label, L_V3.label; then
#   python prf-measured-maps.py DIR out.png 25 0     (camera azimuth 25 deg, elevation 0: medial-posterior view)
# and convert out.png to WebP.
import sys, numpy as np, nibabel as nib, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
from matplotlib.colors import Normalize
D, out = sys.argv[1], sys.argv[2]
az, el = float(sys.argv[3]), float(sys.argv[4])
pre = f'{D}/sub-01_ses-01_task-logbar_hemi-L_space-fsnative_'
g = nib.load(f'{D}/sub-01_ses-01_acq-MEMPRvNav_rec-RMS_hemi-L_inflated.surf.gii')
v = g.darrays[0].data.astype(float); tri = g.darrays[1].data
curv = nib.freesurfer.read_morph_data(f'{D}/sub-01_ses-01_acq-MEMPRvNav_rec-RMS_hemi-L_curvature.curv')
m = {k: np.asarray(nib.load(pre + k + '.mgz').dataobj).ravel() for k in ['angle', 'eccen', 'vexpl']}
lab = np.zeros(len(v), int)
for i, r in enumerate(['V1', 'V2', 'V3'], 1):
    idx = np.loadtxt(f'{D}/L_{r}.label', skiprows=2, usecols=0).astype(int)
    lab[idx] = np.where(lab[idx] == 0, i, lab[idx])
a, e = np.radians(az), np.radians(el)
view = np.array([np.cos(e) * np.cos(a), -np.cos(e) * np.sin(a), np.sin(e)])
up = np.array([0, 0, 1.0]); right = np.cross(up, view); right /= np.linalg.norm(right); up2 = np.cross(view, right)
c = v - v.mean(0)
X, Y, Z = c @ right, c @ up2, c @ view
facing = np.cross(c[tri[:, 1]] - c[tri[:, 0]], c[tri[:, 2]] - c[tri[:, 0]]) @ view
keep = facing > 0
if keep.sum() < len(tri) * 0.3: keep = ~keep
T = tri[keep][np.argsort(Z[tri[keep]].mean(1))]
border = (lab[T].max(1) != lab[T].min(1))
base = np.where(curv > 0, 0.50, 0.75)
ok = (m['vexpl'] > 0.15) & (m['eccen'] < 12)
def facecol(kind):
    rgb = np.repeat(base[:, None], 3, 1)
    if kind == 'angle':
        col = plt.get_cmap('jet_r')(np.clip(np.abs(m['angle']) / 180, 0, 1))[:, :3]; sel = ok
    elif kind == 'eccen':
        col = plt.get_cmap('turbo')(np.clip(m['eccen'] / 10, 0, 1))[:, :3]; sel = ok
    else:
        col = plt.get_cmap('magma')(0.2 + 0.8 * np.clip(m['vexpl'] / 0.7, 0, 1))[:, :3]; sel = m['vexpl'] > 0.05
    rgb[sel] = col[sel]
    f = rgb[T].mean(1)
    f[border] = 0.05
    return f
P = np.stack([X, Y], 1)[T]
occ = c[:, 1] < np.quantile(c[:, 1], 0.42)
xl = (X[occ].min() - 2, X[occ].max() + 2); yl = (Y[occ].min() - 2, Y[occ].max() + 2)
fig = plt.figure(figsize=(13.5, 5.6), dpi=100)
titles = {'angle': 'Polar angle', 'eccen': 'Eccentricity', 'vexpl': 'Variance explained'}
for i, k in enumerate(['angle', 'eccen', 'vexpl']):
    ax = fig.add_axes([0.005 + i * 0.333, 0.17, 0.32, 0.74])
    ax.add_collection(PolyCollection(P, facecolors=facecol(k), edgecolors='none', antialiased=False))
    ax.set_xlim(*xl); ax.set_ylim(*yl); ax.set_aspect('equal'); ax.axis('off')
    ax.set_title(titles[k], fontsize=17)
    if k == 'angle':
        lg = fig.add_axes([0.13 + 0, 0.01, 0.075, 0.15], projection='polar')
        th = np.linspace(-np.pi / 2, np.pi / 2, 181); rr = np.linspace(0, 1, 2)
        TH, RR = np.meshgrid(th, rr)
        lg.pcolormesh(TH, RR, (np.pi / 2 - TH) / np.pi, cmap='jet_r', vmin=0, vmax=1, shading='auto')
        lg.set_thetamin(-90); lg.set_thetamax(90); lg.set_xticks([]); lg.set_yticks([]); lg.spines['polar'].set_visible(False)
        fig.text(0.215, 0.13, 'upper', fontsize=11); fig.text(0.215, 0.02, 'lower', fontsize=11)
        fig.text(0.035, 0.075, 'right visual\nfield', fontsize=11)
    else:
        cax = fig.add_axes([0.06 + i * 0.333, 0.08, 0.2, 0.035])
        if k == 'eccen':
            cb = fig.colorbar(plt.cm.ScalarMappable(Normalize(0, 10), 'turbo'), cax=cax, orientation='horizontal')
            cb.set_label('degrees from the centre of gaze', fontsize=11)
        else:
            cb = fig.colorbar(plt.cm.ScalarMappable(Normalize(0, 0.7), plt.matplotlib.colors.ListedColormap(plt.get_cmap('magma')(np.linspace(0.2, 1, 256)))), cax=cax, orientation='horizontal')
            cb.set_label('fraction of the BOLD signal the model explains', fontsize=11)
fig.savefig(out)
