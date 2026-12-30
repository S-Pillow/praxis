"""Rebuilds anybody-black.typeface.json. Not needed to use the sample.

    pip install fonttools==4.69.1 brotli skia-pathops
    python convert.py ../../shared-type/anybody.woff2 anybody-black.typeface.json [width] [weight]

Takes one fixed width and weight from the variable font, joins overlapping strokes so solids have no
inner walls, and writes the outline format that the Three.js Font class reads.
"""
import json
import sys

from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import OverlapMode, instantiateVariableFont

source, target = sys.argv[1:3]
width, weight = (float(x) for x in (sys.argv[3:5] or (118, 900)))
font = TTFont(source)
instantiateVariableFont(font, {'wdth': width, 'wght': weight}, inplace=True, overlap=OverlapMode.REMOVE)
names, glyphs, cmap = font.getGlyphSet(), {}, font.getBestCmap()
n = lambda point: f'{round(point[0])} {round(point[1])}'
for code in range(32, 127):
    pen = DecomposingRecordingPen(names)
    names[cmap[code]].draw(ReverseContourPen(pen))  # Three.js wants outer outlines clockwise
    out = []
    for step, points in pen.value:
        if step == 'moveTo':
            out.append('m ' + n(points[0]))
        elif step == 'lineTo':
            out.append('l ' + n(points[0]))
        elif step == 'qCurveTo':
            assert points[-1] is not None, 'closed curve without an on-curve point'
            out += [f'q {n(end)} {n(control)}' for control, end in decomposeQuadraticSegment(points)]
    glyphs[chr(code)] = {'ha': round(names[cmap[code]].width), 'o': ' '.join(out)}
head, os2 = font['head'], font['OS/2']
json.dump({
    'familyName': 'Anybody', 'resolution': head.unitsPerEm, 'ascender': font['hhea'].ascent, 'descender': font['hhea'].descent,
    'capHeight': os2.sCapHeight, 'underlineThickness': 50, 'boundingBox': {'xMin': head.xMin, 'yMin': head.yMin, 'xMax': head.xMax, 'yMax': head.yMax},
    'license': 'SIL Open Font License 1.1, see ../../shared-type/LICENSE-ANYBODY.txt', 'instance': {'wdth': width, 'wght': weight}, 'glyphs': glyphs,
}, open(target, 'w', encoding='utf-8', newline='\n'), ensure_ascii=True, separators=(',', ':'))
