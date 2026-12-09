# Mean NDI per Destrieux region (left hemisphere), sorted, primary sensory/motor areas marked.
# usage: regions.py MEAN.csv out.png "subtitle"
import sys, csv, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
src, out, subtitle = sys.argv[1:4]
PRIMARY = {'Pole_occipital', 'S_calcarine', 'G_precentral', 'G_postcentral', 'S_central', 'G_and_S_paracentral',
           'G_temp_sup-G_T_transv', 'S_temporal_transverse'}
rows = [r for r in csv.DictReader(open(src)) if r['structureID'].startswith('lh_')]
rows.sort(key=lambda r: float(r['ndi']))
names = [r['structureID'][3:] for r in rows]
vals = [float(r['ndi']) for r in rows]
colors = ['#3d6a92' if n in PRIMARY else '#b9c0c9' for n in names]
fig, ax = plt.subplots(figsize=(7.5, 13), facecolor='white')
ax.barh(range(len(vals)), vals, color=colors, height=0.72)
ax.set_yticks(range(len(vals)), names, fontsize=7.5, color='#1d2230')
ax.set_ylim(-0.7, len(vals) - 0.3)
ax.set_xlabel('mean NDI over the region\'s vertices', fontsize=10, color='#1d2230')
ax.tick_params(axis='x', labelsize=9, colors='#5a6273')
for s in ['top', 'right', 'left']: ax.spines[s].set_visible(False)
ax.spines['bottom'].set_color('#c9cfd6')
ax.grid(axis='x', color='#e6e9ee', linewidth=0.8); ax.set_axisbelow(True)
ax.legend(handles=[Patch(color='#3d6a92', label='primary motor, somatosensory, visual, auditory'),
                   Patch(color='#b9c0c9', label='other regions')], loc='upper left', bbox_to_anchor=(0, -0.035), ncol=2, fontsize=8.5, frameon=False)
ax.set_title(f'Mean NDI per Destrieux region, left hemisphere\n{subtitle}', fontsize=11, color='#1d2230', loc='left')
fig.savefig(out, dpi=100, bbox_inches='tight', facecolor='white')
