# A labelled grid of the images App's surface pictures. usage: surfaces.py out.png caption dir "label:file" ...
import sys
from PIL import Image, ImageDraw, ImageFont
out, caption, d, specs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
cols = min(3, len(specs)); rows = (len(specs) + cols - 1) // cols; S = 300; HEAD = 28; TOP = 34
try:
    font = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 17); small = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 15)
except OSError:
    font = small = ImageFont.load_default()
W = Image.new('RGB', (cols * S, TOP + rows * (S + HEAD)), 'white'); dr = ImageDraw.Draw(W)
dr.text((8, 8), caption, fill='#5a6273', font=small)
for i, spec in enumerate(specs):
    label, f = spec.split(':'); x = (i % cols) * S; y = TOP + (i // cols) * (S + HEAD)
    dr.text((x + 10, y + 5), label, fill='#1d2230', font=font)
    W.paste(Image.open(f'{d}/{f}'), (x, y + HEAD))
W.save(out)
