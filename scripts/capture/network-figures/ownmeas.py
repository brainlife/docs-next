# Functional network: degree, strength and clustering from Network Measurements' network.json.gz, and modules
# found with networkx's Louvain (Network Communities had no public compute), drawn on the matrix and as a graph.
# Usage: ownmeas.py <measurements network.json.gz> <parcellation label.json> <out dir>
import sys, json, gzip, numpy as np, networkx as nx, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
meas, labels, out = sys.argv[1:4]
g = json.load(gzip.open(meas))['graph']; n = len(g['nodes'])
md = [g['nodes'][str(i)]['metadata'] for i in range(n)]
names = {int(x['voxel_value']) - 1: (x['name'].split('.')[1].replace('_ROI', '') if x['name'].startswith(('lh.', 'rh.')) else x['name'].replace('Freesurfer Aseg / ', '')) for x in json.load(open(labels))}
deg = np.array([m['Degree'] for m in md]); st = np.array([m['Strength'] for m in md]); cc = np.array([m['ClusteringCoefficient'] for m in md])
plt.rcParams.update({'font.size': 10, 'axes.spines.top': False, 'axes.spines.right': False})
fig, axes = plt.subplots(1, 3, figsize=(11, 3.2))
for ax, v, t in zip(axes, [deg, st, cc], ['degree', 'strength (sum of r)', 'clustering coefficient']):
    ax.hist(v, bins=30, color='#3d6a92'); ax.set_xlabel(t); ax.set_ylabel('regions')
fig.tight_layout(); fig.savefig(f'{out}/measures.png', facecolor='white', dpi=110, bbox_inches='tight'); plt.close(fig)
top = np.argsort(-deg)[:6]; print('hubs', [(names[i], int(deg[i])) for i in top]); print('isolated', int((deg == 0).sum()), 'mean deg', deg.mean(), 'max', deg.max())
G = nx.Graph(); G.add_nodes_from(range(n))
for e in g['edges']: G.add_edge(int(e['source']), int(e['target']), weight=e['metadata']['weight'])
comms = sorted(nx.community.louvain_communities(G, weight='weight', seed=1), key=len, reverse=True)
Q = nx.community.modularity(G, comms, weight='weight'); print('modules', len(comms), [len(c) for c in comms[:10]], 'Q', round(Q, 2))
for c in comms[:8]: print(len(c), sorted(names[i] for i in c)[:14])
cid = {v: k for k, c in enumerate(comms) for v in c}
order = sorted(range(n), key=lambda v: (cid[v], v))
W = nx.to_numpy_array(G, nodelist=order, weight='weight')
big = [c for c in comms if len(c) > 2]
pal = plt.get_cmap('tab10')
fig, axes = plt.subplots(1, 2, figsize=(13, 6.2))
axes[0].imshow(W, cmap='magma_r', vmin=0, vmax=0.8, interpolation='nearest')
pos0 = 0
for k, c in enumerate(comms):
    if len(c) > 2: axes[0].add_patch(plt.Rectangle((pos0 - .5, pos0 - .5), len(c), len(c), fill=False, ec=pal(k % 10), lw=1.6))
    pos0 += len(c)
axes[0].set_title(f'Thresholded network, regions ordered by module (Q = {Q:.2f})', fontsize=11); axes[0].set_xticks([]); axes[0].set_yticks([])
H = G.subgraph(max(nx.connected_components(G), key=len))
pos = nx.spring_layout(H, weight='weight', seed=3, k=0.12, iterations=300)
nx.draw_networkx_edges(H, pos, ax=axes[1], alpha=0.08, width=0.5)
nx.draw_networkx_nodes(H, pos, ax=axes[1], node_size=[6 + 2.2 * deg[v] for v in H], node_color=[pal(cid[v] % 10) if len(comms[cid[v]]) > 2 else '#bbbbbb' for v in H], linewidths=0)

axes[1].set_title('The same network drawn, coloured by module, sized by degree', fontsize=11); axes[1].axis('off')
fig.tight_layout(); fig.savefig(f'{out}/modules.png', facecolor='white', dpi=110, bbox_inches='tight')
