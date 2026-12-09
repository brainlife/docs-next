# Figures for the Cortex Tissue Mapping tutorial

Brain images the interface has no browser viewer for (tensor and NODDI volumes), the per-region plot, and the grid
of the surface pictures made by *Generate images of data mapped to cortical surface*. They run on files downloaded
from the tutorial account's projects, in a Python environment of their own (nibabel, scipy, matplotlib, pillow;
not dependencies of this site):

    python3 -m venv venv && venv/bin/pip install nibabel scipy matplotlib pillow
    venv/bin/python -I volumes.py tensor.png "<caption>" "FA:fa.nii.gz:0:0.8" "MD (mm²/s):md.nii.gz:0:0.0025"
    venv/bin/python -I volumes.py noddi.png "<caption>" "NDI:ndi.nii.gz:0:1" "ODI:odi.nii.gz:0:1" "ISOVF:isovf.nii.gz:0:1"
    venv/bin/python -I regions.py aparc_MEAN.csv ndi-regions.png "<caption>"
    venv/bin/python -I surfaces.py surface.png "<caption>" <images dir> "NDI, lateral:cortexmap_lh_lh.ndi.func.gii_lat.jpg" ...

Volume slices are coronal and axial only, the axial about 3 cm above the AC–PC plane (no faces). Convert the PNGs
to WebP into `public/tutorials/cortex-mapping/`.
