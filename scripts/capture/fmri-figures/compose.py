# Face-safe crops of the PNGs made by reportlets.mjs (needs Pillow).
# Crops fMRIPrep reportlet renders (rows: axial z, sagittal x, coronal y; 7 columns) to face-safe panels:
# coronal columns 1-4 (back to just in front of the ventricles) and axial columns 4-7 (above the eyes); no sagittal row.
#   compose.py out.png label1=render1.png [label2=render2.png ...]
import sys
from PIL import Image, ImageDraw, ImageFont
W, H = 1108, 470
COL = W / 7
ROW = H / 3
def strip(path):
    im = Image.open(path).convert('RGB').resize((W, H))
    cor = im.crop((0, int(2 * ROW) + 4, int(4 * COL), H))
    ax = im.crop((int(3 * COL), 0, W, int(ROW) + 8))
    h = max(cor.height, ax.height)
    out = Image.new('RGB', (cor.width + ax.width + 8, h), 'black')
    out.paste(cor, (0, 0)); out.paste(ax, (cor.width + 8, 0))
    return out
pairs = [a.split('=', 1) for a in sys.argv[2:]]
strips = [(label, strip(path)) for label, path in pairs]
try:
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 18)
except Exception:
    font = ImageFont.load_default()
pad = 30 if any(l for l, _ in strips) else 0
w = strips[0][1].width
total = Image.new('RGB', (w, sum(s.height + pad for _, s in strips)), 'black')
y = 0
d = ImageDraw.Draw(total)
for label, s in strips:
    if pad:
        d.text((8, y + 6), label, fill='white', font=font)
    total.paste(s, (0, y + pad)); y += s.height + pad
total.save(sys.argv[1])
