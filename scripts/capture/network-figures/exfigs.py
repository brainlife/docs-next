# The public-project examples (Diffusion MRI, subject 41; Networks: Depression vs healthy participants,
# subject 01): matrices, measures, time series, modules and the structural/functional comparison.
# Usage: exfigs.py <dir of the downloaded example datasets, by dataset id> <out dir>
# Example figures from public brainlife projects, for the network tutorials (until our own runs exist).
import sys, json, gzip, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
EX = sys.argv[1]; OUT = sys.argv[2]
plt.rcParams.update({'font.size': 10, 'axes.spines.top': False, 'axes.spines.right': False})

def save(fig, name):
    fig.savefig(f'{OUT}/{name}.png', facecolor='white', dpi=110, bbox_inches='tight'); plt.close(fig)

def net(path, only_parc=True):
    g = json.load(gzip.open(path))['graph']
    keys = [k for k, n in g['nodes'].items() if (n['metadata'].get('in_parc', 1) or not only_parc)]
    idx = {k: i for i, k in enumerate(keys)}
    m = np.zeros((len(keys), len(keys)))
    for e in g['edges']:
        s, t = idx.get(str(e['source'])), idx.get(str(e['target']))
        if s is None or t is None: continue
        w = e.get('metadata', {}).get('weight', 1.0)
        if e.get('metadata', {}).get('layer') == 'negative': w = -w
        m[s, t] = m[t, s] = w
    meta = [g['nodes'][k]['metadata'] for k in keys]
    return m, meta, g.get('metadata', {})

# ---- structural: "Diffusion MRI" project, subject 41 (Glasser hcp-mmp-b density matrix, Network Matrices App)
sc = np.loadtxt(f'{EX}/5eb50b459166376dacc454dc/csv/correlation.csv', delimiter=',')
fc41 = np.loadtxt(f'{EX}/5eb52de2916637d38dc48281/csv/correlation.csv', delimiter=',')
np.fill_diagonal(sc, 0); np.fill_diagonal(fc41, 0)
fig, ax = plt.subplots(figsize=(6.2, 5.2))
im = ax.imshow(np.log10(sc + 1e-4), cmap='viridis', vmin=-4, interpolation='nearest')
ax.set_title('Structural density matrix (log10), 376 regions'); ax.set_xlabel('region'); ax.set_ylabel('region')
fig.colorbar(im, ax=ax, label='log10 density'); save(fig, 's-matrix')

deg = (sc > 0).sum(1); stren = sc.sum(1)
b = (sc > 0).astype(float); k = b.sum(1); tri = np.diag(b @ b @ b) / 2
clu = np.divide(tri, k * (k - 1) / 2, out=np.zeros_like(k), where=k > 1)
fig, axes = plt.subplots(1, 3, figsize=(11, 3.2))
for ax, v, t in zip(axes, [deg, stren, clu], ['degree (regions connected)', 'strength (sum of densities)', 'clustering coefficient']):
    ax.hist(v, bins=30, color='#3d6a92'); ax.set_xlabel(t); ax.set_ylabel('regions')
fig.tight_layout(); save(fig, 's-measures')
print('SC density', (sc > 0).sum() / (sc.shape[0] * (sc.shape[0] - 1)), 'mean degree', deg.mean(), 'mean clustering', clu.mean())

# compare: same person (subject 41), structural vs functional
fig, axes = plt.subplots(1, 2, figsize=(11, 4.6))
im0 = axes[0].imshow(np.log10(sc + 1e-4), cmap='viridis', vmin=-4, interpolation='nearest'); axes[0].set_title('Structural: streamline density (log10)')
im1 = axes[1].imshow(fc41, cmap='RdBu_r', vmin=-0.8, vmax=0.8, interpolation='nearest'); axes[1].set_title('Functional: correlation r')
for ax in axes: ax.set_xticks([]); ax.set_yticks([])
fig.colorbar(im0, ax=axes[0], shrink=0.8); fig.colorbar(im1, ax=axes[1], shrink=0.8)
iu = np.triu_indices_from(sc, 1); mask = sc[iu] > 0
r = np.corrcoef(np.log10(sc[iu][mask]), fc41[iu][mask])[0, 1]
print('SC-FC r over connected pairs', r, 'FC positive frac', (fc41[iu] > 0).mean())
fig.tight_layout(); save(fig, 'compare')

# ---- functional: "Networks: Depression vs healthy participants", subject 01 (FreeSurfer aparc+aseg nodes)
ts = np.loadtxt(gzip.open(f'{EX}/60baedb6205cf8ac07b0ea8d/timeseries.tsv.gz'), delimiter='\t', skiprows=1)
cols = json.load(open(f'{EX}/60baedb6205cf8ac07b0ea8d/timeseries.json'))
inp = [i for i, c in enumerate(cols) if c['in_parc']]
tr = 2.5; t = np.arange(ts.shape[0]) * tr
pick = inp[:1] + inp[34:35] + inp[10:11] + inp[50:51]
fig, axes = plt.subplots(len(pick), 1, figsize=(10, 5), sharex=True)
for ax, i in zip(axes, pick):
    ax.plot(t, ts[:, i], color='#3d6a92', lw=1); ax.set_ylabel(f'region {cols[i]["label_index"]}', rotation=0, ha='right', va='center')
    ax.set_yticks([])
axes[-1].set_xlabel('time (s)'); fig.tight_layout(); save(fig, 'f-timeseries')
print('ts', ts.shape, 'regions in parc', len(inp))

m, meta, _ = net(f'{EX}/60baf049205cf8f367b10f9f/network.json.gz')
fig, ax = plt.subplots(figsize=(6.2, 5.2))
im = ax.imshow(m, cmap='RdBu_r', vmin=-0.8, vmax=0.8, interpolation='nearest'); ax.set_title(f'Correlation matrix, {m.shape[0]} regions')
fig.colorbar(im, ax=ax, label='Pearson r'); save(fig, 'f-matrix')
print('FC frac positive', (m[np.triu_indices_from(m, 1)] > 0).mean())

mt, meta_t, _ = net(f'{EX}/60baf11d205cf83ce2b11aec/network.json.gz')
fig, ax = plt.subplots(figsize=(6.2, 5.2))
im = ax.imshow(mt, cmap='RdBu_r', vmin=-0.8, vmax=0.8, interpolation='nearest'); ax.set_title('After Network Preprocess: strongest 5 % of edges')
fig.colorbar(im, ax=ax, label='weight'); save(fig, 'f-matrix-thresholded')

mm, meta_m, gmeta = net(f'{EX}/60bcacad205cf81f2dc24e74/network.json.gz')
comm = np.array([x.get('Community', -1) for x in meta_m]); order = np.argsort(comm, kind='stable')
fig, axes = plt.subplots(1, 2, figsize=(11, 4.8))
axes[0].imshow(np.abs(m[np.ix_(order, order)]), cmap='magma_r', vmin=0, vmax=0.8, interpolation='nearest')
axes[0].set_title('|r|, regions ordered by module')
edges = np.r_[0, np.cumsum(np.bincount(np.unique(comm, return_inverse=True)[1]))]
for e0, e1 in zip(edges[:-1], edges[1:]):
    axes[0].add_patch(plt.Rectangle((e0 - .5, e0 - .5), e1 - e0, e1 - e0, fill=False, ec='#2a9d8f', lw=1.5))
deg = np.array([x.get('Degree', 0) for x in meta_m]); pc = np.array([x.get('ParticipationCoeff', 0) for x in meta_m])
axes[1].scatter(deg, pc, c=comm, cmap='tab10', s=25); axes[1].set_xlabel('degree'); axes[1].set_ylabel('participation coefficient')
axes[1].set_title(f'Modularity Q = {gmeta.get("Modularity", 0):.2f}')
fig.tight_layout(); save(fig, 'f-modules')
print('modules', len(set(comm)), 'Q', gmeta.get('Modularity'))

fig, ax = plt.subplots(figsize=(6.2, 5.2))
im = ax.imshow(fc41, cmap='RdBu_r', vmin=-0.8, vmax=0.8, interpolation='nearest')
ax.set_title('Correlation matrix, 376 regions (HCP-MMP)'); ax.set_xlabel('region'); ax.set_ylabel('region')
fig.colorbar(im, ax=ax, label='Pearson r'); save(fig, 'f-matrix41')
