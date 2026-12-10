# Figures for the Network Neuroscience tutorials

The interface has no viewer for connectivity matrices or networks (`neuro/conmat`, `generic/network`, `generic/timeseries`
open only in the File Viewer), so the "You should see" pictures of both network tutorials are drawn from the Apps' own
output files. The scripts run on datasets downloaded from the tutorial account's project "Network neuroscience
tutorial" (or, for the examples, from public projects), in a Python environment of their own. numpy, matplotlib and
networkx are **not** dependencies of this site:

    python3 -m venv venv && venv/bin/pip install numpy matplotlib networkx pillow

Download a dataset with `GET https://brainlife.io/api/warehouse/dataset/download/<id>` (a tar) and unpack it in its own
folder. Then:

| Figure (`public/tutorials/...`) | Made by |
|---|---|
| `network-structural/parcellation.webp`, `network-functional/parcellation.webp` | `parcfig.py <parc.nii.gz> out.png` on the MaTT `parcellation/volume` (hcp-mmp-b) of test001 / test002 |
| `network-structural/matrices.webp`, `measures.webp`, `network-backbone.webp`, `modules.webp` | `owns.py <dir> <out>`: `<dir>/count`, `<dir>/density` (SCMRT conmats) and `<dir>/meas` (Network Measurements on the Step 4 network) |
| `network-functional/timeseries.webp` | `ownts.py <timeseries dir> <parcellation label.json> out.png` |
| `network-functional/matrix.webp`, `matrix-thresholded.webp` | `ownnet.py <Time series to network>/network.json.gz <Network Preprocess>/network.json.gz <out>` |
| `network-functional/measures.webp`, `modules.webp` | `ownmeas.py <Network Measurements>/network.json.gz <parcellation label.json> <out>` |
| `network-functional/compare.webp`, `network-drawing.webp` (both pages) and the earlier examples | `exfigs.py` on the public examples (Diffusion MRI `5eb22db192fca981e4751385`; Networks: Depression vs healthy participants `60b96dac0ad40d1258ca81eb`); the drawings are Network Visualization's own `report.pdf`, rendered with `qlmanage -t -s 1400` |

Run them with `venv/bin/python -I <script> ...`. Modules are found with networkx's Louvain (seed 1, modularity,
resolution 1) because Network Communities had no public compute when the pages were written (amaretti-next#32);
replace them with the App's `Community` attribute once it runs. Only matrices, plots and graph drawings are made, plus
axial label slices of the parcellation (no anatomy, so no faces). Convert the PNGs to WebP (Pillow, quality 82) into
`public/tutorials/network-structural/` and `public/tutorials/network-functional/`.
