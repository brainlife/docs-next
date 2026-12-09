# Plots from the parc-stats tables of Compute Anatomical Statistics.
# usage: regions.py <dir with one folder per subject, each holding parc-stats/aparc.csv> one.png group.png
#   one.png:   test001's mean thickness in each Desikan-Killiany region, both hemispheres
#   group.png: every subject's mean thickness per region (left hemisphere), regions ordered by the group mean
import sys
from pathlib import Path
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

root, one, group = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
tables = [pd.read_csv(p) for p in sorted(root.glob('*/parc-stats/aparc.csv'))]
df = pd.concat(tables)
df['region'] = df['structureID'].str.replace(r'^(lh|rh)_', '', regex=True)
INK, MUTED = '#1d2230', '#5a6273'
COLOURS = ['#3d6a92', '#e57536', '#6b8a1e', '#8e5ea2']

first = df[df.subjectID == df.subjectID.min()]
order = first[first.hemisphere == 'lh'].sort_values('thickness')['region']
fig, ax = plt.subplots(figsize=(11, 4.2))
for hemi, colour, marker in (('lh', COLOURS[0], 'o'), ('rh', COLOURS[1], 's')):
    t = first[first.hemisphere == hemi].set_index('region').loc[order, 'thickness']
    ax.plot(range(len(t)), t.values, marker, color=colour, label={'lh': 'left', 'rh': 'right'}[hemi], ms=5)
ax.set_xticks(range(len(order)), order, rotation=70, ha='right', fontsize=8, color=INK)
ax.set_ylabel('mean thickness (mm)', color=INK)
ax.set_title(f'{first.subjectID.iloc[0]}: mean cortical thickness in each Desikan–Killiany region (aparc.csv)', fontsize=10, color=MUTED)
ax.legend(frameon=False, title='hemisphere')
ax.spines[['top', 'right']].set_visible(False)
ax.grid(axis='y', color='#e6e8ec')
fig.tight_layout()
fig.savefig(one, dpi=110, facecolor='white')

lh = df[df.hemisphere == 'lh']
order = lh.groupby('region')['thickness'].mean().sort_values().index
fig, ax = plt.subplots(figsize=(11, 4.4))
for colour, (subject, t) in zip(COLOURS, lh.groupby('subjectID')):
    t = t.set_index('region').loc[order, 'thickness']
    ax.plot(range(len(t)), t.values, 'o-', color=colour, label=subject, ms=4, lw=1, alpha=0.9)
ax.set_xticks(range(len(order)), order, rotation=70, ha='right', fontsize=8, color=INK)
ax.set_ylabel('mean thickness (mm)', color=INK)
ax.set_title(f'{lh.subjectID.nunique()} practice subjects, left hemisphere: the same regions are thin or thick in every subject', fontsize=10, color=MUTED)
ax.legend(frameon=False, ncol=4)
ax.spines[['top', 'right']].set_visible(False)
ax.grid(axis='y', color='#e6e8ec')
fig.tight_layout()
fig.savefig(group, dpi=110, facecolor='white')
