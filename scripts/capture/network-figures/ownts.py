# Four regions' denoised time series (first 10 minutes) from fMRI Timeseries Extraction's output, and their
# correlations.  Usage: ownts.py <timeseries dir> <parcellation label.json> <out.png>
import sys, json, gzip, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
ts_dir, labels, out = sys.argv[1:4]
ts = np.loadtxt(gzip.open(f'{ts_dir}/timeseries.tsv.gz'), delimiter='\t', skiprows=1)
names = {int(x['voxel_value']): x['name'].split('.')[1].replace('_ROI', '') if x['name'].startswith(('lh.', 'rh.')) else x['name'].replace('Freesurfer Aseg / ', '') for x in json.load(open(labels))}
pick = [k for k, n in names.items() if n in ('L_V1', 'R_V1', 'L_4', 'L_7m')]
pick.sort(key=lambda k: ['L_V1', 'R_V1', 'L_4', 'L_7m'].index(names[k]))
tr = 2.2; t = np.arange(ts.shape[0]) * tr; keep = t <= 600
plt.rcParams.update({'font.size': 10, 'axes.spines.top': False, 'axes.spines.right': False})
fig, axes = plt.subplots(len(pick), 1, figsize=(10, 5.2), sharex=True)
desc = {'L_V1': 'left V1 (visual)', 'R_V1': 'right V1 (visual)', 'L_4': 'left area 4 (motor)', 'L_7m': 'left 7m (default mode)'}
for ax, k in zip(axes, pick):
    ax.plot(t[keep], ts[keep, k - 1], color='#3d6a92', lw=1); ax.set_ylabel(desc[names[k]], rotation=0, ha='right', va='center'); ax.set_yticks([])
axes[-1].set_xlabel('time (s), first 10 of 30 minutes')
fig.tight_layout(); fig.savefig(out, facecolor='white', dpi=110, bbox_inches='tight')
r = np.corrcoef(ts[:, [k - 1 for k in pick]].T); print(np.round(r, 2))
