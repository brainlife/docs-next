# The correlation matrix (Time series to network) and the thresholded one (Network Preprocess), from their
# network.json.gz.  Usage: ownnet.py <full network.json.gz> <thresholded network.json.gz> <out dir>
import sys, json, gzip, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
full, thr, out = sys.argv[1:4]
def load(p):
    g = json.load(gzip.open(p))['graph']; n = len(g['nodes']); m = np.zeros((n, n))
    for e in g['edges']:
        i, j, w = int(e['source']), int(e['target']), e['metadata'].get('weight', 1)
        m[i, j] = m[j, i] = w
    return m
F = load(full); T = load(thr)
iu = np.triu_indices_from(F, 1)
print('pairs', len(iu[0]), 'positive frac', (F[iu] > 0).mean(), 'mean r', F[iu].mean(), 'kept', (T[iu] != 0).sum(), 'min kept r', T[iu][T[iu] > 0].min())
plt.rcParams.update({'font.size': 10})
for M, name, title in [(F, 'matrix', 'test002: correlation between every pair of regions'), (T, 'matrix-thresholded', 'After Network Preprocess: strongest 10 % of positive r')]:
    fig, ax = plt.subplots(figsize=(6.6, 5.6))
    im = ax.imshow(M, cmap='RdBu_r', vmin=-0.8, vmax=0.8, interpolation='nearest')
    for b in (180, 360): ax.axhline(b - .5, color='k', lw=.5); ax.axvline(b - .5, color='k', lw=.5)
    ax.set_xticks([90, 270, 367]); ax.set_xticklabels(['left cortex', 'right cortex', 'sub'])
    ax.set_yticks([90, 270, 367]); ax.set_yticklabels(['left cortex', 'right cortex', 'sub'], rotation=90, va='center')
    ax.set_title(title, fontsize=11); fig.colorbar(im, ax=ax, label='Pearson r', shrink=0.85)
    fig.savefig(f'{out}/{name}.png', facecolor='white', dpi=110, bbox_inches='tight'); plt.close(fig)
# homotopic pairs
h = np.array([F[i, i + 180] for i in range(180)]); print('homotopic mean r', h.mean(), 'other cross-hemi', F[:180, 180:360].mean())
