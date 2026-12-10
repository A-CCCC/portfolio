#!/usr/bin/env python3
"""A bubble's picture of a black model, lit from behind.

    python3 scripts/make-lit-bubble.py car-key-holder sunglasses-holder

The home page's bubbles are dark glass on the dark themes, and a model that is
itself black (a printed part in black filament) all but vanished in one: the
bubble read as empty. This writes <slug>-lit-small.webp beside the thumbnail's
small size — the same picture with a soft pale glow behind the model, taken
from its own outline — for the bubbles to use where the project is marked
`darkModel` (src/data/projects.js). Run it again after make-thumbnail.py
remakes the thumbnail.
"""
import sys
from PIL import Image, ImageFilter

GLOW = (236, 240, 246)   # a cool white
STRENGTH = 0.6           # its brightest, behind the model's edge
SPREAD = 0.035           # how far it reaches past the outline, a share of the picture
SOFT = 0.03              # and how softly it fades


def main(slug):
    src = f'public/thumbnails/{slug}-small.webp'
    im = Image.open(src).convert('RGBA')
    size = im.size[0]
    a = im.getchannel('A')
    # the outline grown a little, then softened into a glow
    grow = max(3, round(size * SPREAD)) | 1
    halo = a.filter(ImageFilter.MaxFilter(grow)).filter(ImageFilter.GaussianBlur(size * SOFT))
    halo = halo.point(lambda v: round(v * STRENGTH))
    lit = Image.new('RGBA', im.size, GLOW + (0,))
    lit.putalpha(halo)
    lit.alpha_composite(im)
    out = f'public/thumbnails/{slug}-lit-small.webp'
    lit.save(out, 'WEBP', quality=90, method=6)
    print(f'  -> {out}')


if __name__ == '__main__':
    for slug in sys.argv[1:]:
        main(slug)
