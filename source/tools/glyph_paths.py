"""Export glyph outlines (SVG path data, y-down, font units) as JSON for line-draw animations."""
import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
font = TTFont(sys.argv[1]); chars = sys.argv[2]; out = {}
gs = font.getGlyphSet(); cmap = font.getBestCmap()
for ch in chars:
    g = cmap[ord(ch)]; pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
    bp = BoundsPen(gs); gs[g].draw(bp)
    out[ch] = {'d': pen.getCommands(), 'adv': gs[g].width, 'bounds': bp.bounds}
out['_upm'] = font['head'].unitsPerEm
json.dump(out, open(sys.argv[3], 'w'))
print({k: (v['bounds'] if isinstance(v, dict) else v) for k, v in out.items()})
