# Figures for the Anatomy tutorial

Pictures the interface has no browser viewer for: FreeSurfer's surfaces, the atlases on them, thickness, and the
regional statistics of the four practice subjects. They run on files downloaded from the tutorial account's project
"My first brainlife project", in a Python environment of their own (not dependencies of this site):

    python3 -m venv venv && venv/bin/pip install nibabel scipy matplotlib pillow pandas
    venv/bin/python -I surfaces.py surfaces.png "<caption>" <freesurfer output dir> "white surface|lh|white|curv|lateral" ...
    venv/bin/python -I surfaces.py atlases.png "<caption>" <dir> "Desikan–Killiany|lh|inflated|aparc|lateral" "HCP-MMP|lh|inflated|<maTT surface/data>/left.gii|lateral" ...
    venv/bin/python -I regions.py <dir with one parc-stats folder per subject> stats.png group.png

Only surfaces are drawn (no volume slices, so no faces). Convert the PNGs to WebP into `public/tutorials/anatomy/`.
