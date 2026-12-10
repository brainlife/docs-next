# The readable view of a structural density matrix: strongest 3 % of edges coloured by module, and one hub.
# Usage: backbone.py <conmat dir with csv/correlation.csv and label.json> <out.png>
# A readable view of a structural network: strongest edges only, nodes coloured by module, one hub's connections.
import sys, json, numpy as np, networkx as nx, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
d, out = sys.argv[1], sys.argv[2]
m = np.loadtxt(f'{d}/csv/correlation.csv', delimiter=','); np.fill_diagonal(m, 0)
lab = json.load(open(f'{d}/label.json'))[1:]
def short(n):
    n = n['name'].replace('Freesurfer Aseg / ', '')
    return n.replace('.label', '').replace('_ROI', '').split('.')[-1]
names = [short(x) for x in lab][:m.shape[0]]
iu = np.triu_indices_from(m, 1); w = m[iu]
cut = np.quantile(w[w > 0], 0.97)  # strongest 3 % of existing edges
G = nx.Graph()
G.add_nodes_from(range(m.shape[0]))
for i, j in zip(*iu):
    if m[i, j] >= cut: G.add_edge(i, j, weight=m[i, j])
G = G.subgraph(max(nx.connected_components(G), key=len)).copy()
comms = nx.community.louvain_communities(G, weight='weight', seed=1)
cid = {n: k for k, c in enumerate(sorted(comms, key=len, reverse=True)) for n in c}
Q = nx.community.modularity(G, comms, weight='weight')
pos = nx.spring_layout(G, weight='weight', seed=4, k=0.08, iterations=200)
stren = m.sum(1)
hub = max(G, key=lambda n: (G.degree(n), stren[n]))
pal = plt.get_cmap('tab20')
fig, axes = plt.subplots(1, 2, figsize=(13, 6.4))
for ax in axes: ax.axis('off')
ax = axes[0]
nx.draw_networkx_edges(G, pos, ax=ax, alpha=0.18, width=0.6, edge_color='#555')
nx.draw_networkx_nodes(G, pos, ax=ax, node_size=[8 + 60 * stren[n] / stren.max() for n in G],
                       node_color=[pal(cid[n] % 20) for n in G], linewidths=0)
ax.set_title(f'Strongest 3 % of edges, coloured by module ({len(comms)} modules, Q = {Q:.2f})', fontsize=11)
ax = axes[1]
nb = set(G.neighbors(hub))
nx.draw_networkx_edges(G, pos, ax=ax, alpha=0.06, width=0.5, edge_color='#999')
nx.draw_networkx_nodes(G, pos, ax=ax, node_size=8, node_color='#cfd6de', linewidths=0)
nx.draw_networkx_edges(G, pos, ax=ax, edgelist=[(hub, n) for n in nb], width=1.2, edge_color='#e57536')
nx.draw_networkx_nodes(G, pos, ax=ax, nodelist=list(nb), node_size=22, node_color=[pal(cid[n] % 20) for n in nb], linewidths=0)
nx.draw_networkx_nodes(G, pos, ax=ax, nodelist=[hub], node_size=160, node_color='#e57536', edgecolors='#1d2230')
ax.annotate(names[hub], pos[hub], xytext=(8, 8), textcoords='offset points', fontsize=11, weight='bold')
mods = len({cid[n] for n in nb})
ax.set_title(f'One hub, {names[hub]}: {len(nb)} strong connections into {mods} modules', fontsize=11)
fig.tight_layout(); fig.savefig(out, facecolor='white', dpi=110, bbox_inches='tight')
mono = sum(1 for c in comms if max(sum(names[n].startswith(('L_','Left')) for n in c), sum(names[n].startswith(('R_','Right')) for n in c)) >= 0.8 * len(c)); print('one-hemisphere modules', mono, 'of', len(comms))
print('nodes', G.number_of_nodes(), 'edges', G.number_of_edges(), 'modules', len(comms), 'Q', round(Q, 2), 'hub', names[hub], len(nb), mods)
# what the modules contain: hemisphere share
for k, c in enumerate(sorted(comms, key=len, reverse=True)[:6]):
    lh = sum(1 for n in c if names[n].startswith('L_') or 'Left' in names[n]); print(k, len(c), 'left', lh, [names[n] for n in list(c)[:6]])
