# Structural network: count and density matrices (SCMRT conmats), measures from Network Measurements, the
# strongest-3 % view with modules and one hub, and the density matrix ordered by modules (networkx Louvain).
# Usage: owns.py <dir with count/, density/ (conmat datasets) and meas/ (measurements network)> <out dir>
import sys, json, gzip, numpy as np, networkx as nx, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
D, out = sys.argv[1], sys.argv[2]
C = np.loadtxt(f'{D}/count/csv/correlation.csv', delimiter=','); S = np.loadtxt(f'{D}/density/csv/correlation.csv', delimiter=',')
lab = json.load(open(f'{D}/density/label.json'))
names = [x['name'].split('.')[1].replace('_ROI', '') if x['name'].startswith(('lh.', 'rh.')) else x['name'].replace('Freesurfer Aseg / ', '') for x in lab]
n = C.shape[0]; iu = np.triu_indices(n, 1)
tot = C[iu].sum(); inter = C[:180, 180:360].sum()
homo = np.mean([C[i, i + 180] > 0 for i in range(180)])
print('streamlines assigned', tot, 'connected pairs', (C[iu] > 0).mean(), 'interhemispheric share', inter / tot, 'homotopic pairs connected', homo)
print('count range', C[iu][C[iu] > 0].min(), np.percentile(C[iu][C[iu] > 0], 50), C.max())
plt.rcParams.update({'font.size': 10})
fig, axes = plt.subplots(1, 2, figsize=(12.5, 5.4))
for ax, M, t, lbl in [(axes[0], C, 'count: streamlines per pair', 'log10 streamlines'), (axes[1], S, 'density: count / volume of the two regions', 'log10 density')]:
    v = M[M > 0]; im = ax.imshow(np.log10(np.where(M > 0, M, np.nan)), cmap='viridis', vmin=np.log10(v.min()), vmax=np.log10(v.max()), interpolation='nearest')
    ax.set_facecolor('#20123a')
    for b in (180, 360): ax.axhline(b - .5, color='w', lw=.5); ax.axvline(b - .5, color='w', lw=.5)
    ax.set_xticks([90, 270, 367]); ax.set_xticklabels(['left cortex', 'right cortex', 'sub'])
    ax.set_yticks([90, 270, 367]); ax.set_yticklabels(['left cortex', 'right cortex', 'sub'], rotation=90, va='center')
    ax.set_title(t, fontsize=11); fig.colorbar(im, ax=ax, label=lbl, shrink=0.85)
fig.tight_layout(); fig.savefig(f'{out}/matrices.png', facecolor='white', dpi=110, bbox_inches='tight'); plt.close(fig)
# measures from the App's output
g = json.load(gzip.open(f'{D}/meas/network.json.gz'))['graph']; md = [g['nodes'][str(i)]['metadata'] for i in range(n)]
print('meta', g.get('metadata'))
deg = np.array([m['Degree'] for m in md]); st = np.array([m['Strength'] for m in md]); cc = np.array([m['ClusteringCoefficient'] for m in md])
plt.rcParams.update({'axes.spines.top': False, 'axes.spines.right': False})
fig, axes = plt.subplots(1, 3, figsize=(11, 3.2))
for ax, v, t in zip(axes, [deg, st, cc], ['degree (regions connected)', 'strength (sum of densities)', 'clustering coefficient']):
    ax.hist(v, bins=30, color='#3d6a92'); ax.set_xlabel(t); ax.set_ylabel('regions')
fig.tight_layout(); fig.savefig(f'{out}/measures.png', facecolor='white', dpi=110, bbox_inches='tight'); plt.close(fig)
for arr, nm in [(deg, 'degree'), (st, 'strength')]:
    top = np.argsort(-arr)[:6]; print('top', nm, [(names[i], round(float(arr[i]), 2)) for i in top])
print('mean degree', deg.mean(), 'min', deg.min(), 'max', deg.max(), 'mean clustering', cc.mean())
# readable view and modules, strongest 3 % of edges
w = S[iu]; cut = np.quantile(w[w > 0], 0.97)
G = nx.Graph()
for i, j in zip(*iu):
    if S[i, j] >= cut: G.add_edge(i, j, weight=S[i, j])
G = G.subgraph(max(nx.connected_components(G), key=len)).copy()
comms = sorted(nx.community.louvain_communities(G, weight='weight', seed=1), key=len, reverse=True)
cid = {v: k for k, c in enumerate(comms) for v in c}; Q = nx.community.modularity(G, comms, weight='weight')
side = lambda v: 'L' if names[v].startswith(('L_', 'Left')) else 'R'
mono = sum(1 for c in comms if max(sum(side(v) == 'L' for v in c), sum(side(v) == 'R' for v in c)) >= 0.8 * len(c))
hub = max(G, key=lambda v: (G.degree(v), st[v])); nb = set(G.neighbors(hub))
print('3%: nodes', G.number_of_nodes(), 'edges', G.number_of_edges(), 'modules', len(comms), 'Q', round(Q, 2), 'one-hemisphere', mono, 'hub', names[hub], len(nb), len({cid[v] for v in nb}))
for c in comms[:6]: print(len(c), sorted(names[v] for v in c)[:12])
pos = nx.spring_layout(G, weight='weight', seed=4, k=0.08, iterations=200); pal = plt.get_cmap('tab20')
fig, axes = plt.subplots(1, 2, figsize=(13, 6.4))
for ax in axes: ax.axis('off')
nx.draw_networkx_edges(G, pos, ax=axes[0], alpha=0.18, width=0.6, edge_color='#555')
nx.draw_networkx_nodes(G, pos, ax=axes[0], node_size=[8 + 60 * st[v] / st.max() for v in G], node_color=[pal(cid[v] % 20) for v in G], linewidths=0)
axes[0].set_title(f'Strongest 3 % of edges, coloured by module ({len(comms)} modules, Q = {Q:.2f})', fontsize=11)
nx.draw_networkx_edges(G, pos, ax=axes[1], alpha=0.06, width=0.5, edge_color='#999')
nx.draw_networkx_nodes(G, pos, ax=axes[1], node_size=8, node_color='#cfd6de', linewidths=0)
nx.draw_networkx_edges(G, pos, ax=axes[1], edgelist=[(hub, v) for v in nb], width=1.2, edge_color='#e57536')
nx.draw_networkx_nodes(G, pos, ax=axes[1], nodelist=list(nb), node_size=22, node_color=[pal(cid[v] % 20) for v in nb], linewidths=0)
nx.draw_networkx_nodes(G, pos, ax=axes[1], nodelist=[hub], node_size=160, node_color='#e57536', edgecolors='#1d2230')
axes[1].annotate(names[hub], pos[hub], xytext=(8, 8), textcoords='offset points', fontsize=11, weight='bold')
axes[1].set_title(f'One hub, {names[hub]}: {len(nb)} strong connections into {len({cid[v] for v in nb})} modules', fontsize=11)
fig.tight_layout(); fig.savefig(f'{out}/backbone.png', facecolor='white', dpi=110, bbox_inches='tight'); plt.close(fig)
# modules on the full density network (as Network Communities would, all edges)
H = nx.Graph()
for i, j in zip(*iu):
    if S[i, j] > 0: H.add_edge(i, j, weight=S[i, j])
mc = sorted(nx.community.louvain_communities(H, weight='weight', seed=1), key=len, reverse=True)
mq = nx.community.modularity(H, mc, weight='weight'); hid = {v: k for k, c in enumerate(mc) for v in c}
print('full: modules', len(mc), [len(c) for c in mc], 'Q', round(mq, 2), 'one-hemisphere', sum(1 for c in mc if max(sum(side(v) == 'L' for v in c), sum(side(v) == 'R' for v in c)) >= 0.8 * len(c)))
order = sorted(range(n), key=lambda v: (hid.get(v, 99), v))
W = S[np.ix_(order, order)]
fig, ax = plt.subplots(figsize=(6.4, 5.8))
ax.imshow(np.log10(np.where(W > 0, W, np.nan)), cmap='viridis', interpolation='nearest'); ax.set_facecolor('#20123a')
p0 = 0
for k, c in enumerate(mc):
    ax.add_patch(plt.Rectangle((p0 - .5, p0 - .5), len(c), len(c), fill=False, ec='#ff9f43', lw=1.6)); p0 += len(c)
ax.set_xticks([]); ax.set_yticks([]); ax.set_title(f'Density matrix ordered by module ({len(mc)} modules, Q = {mq:.2f})', fontsize=11)
fig.tight_layout(); fig.savefig(f'{out}/modules.png', facecolor='white', dpi=110, bbox_inches='tight')
for c in mc: print(len(c), 'L', sum(side(v) == 'L' for v in c), sorted(names[v] for v in c)[:10])
