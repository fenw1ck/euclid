"""Write thumbvb.js: just the view box of each finished figure, taken from thumbs.js (8 Dec 2026).
The game does not load thumbs.js (215 KB); the proof engine needs only these 48 boxes, to cap how far a figure can be
zoomed out and panned. Run after tools/make-thumbs.py:  python3 tools/make-thumbvb.py
"""
import json
import re

s = open("thumbs.js", encoding="utf-8").read()
vb = {m.group(1): [round(float(x), 1) for x in m.group(2).split()]
      for m in re.finditer(r'"(\d+)":\{"vb":"([^"]+)"', s)}
head = ("/* the view box of each proposition's finished figure, from thumbs.js (made by tools/make-thumbvb.py, 8 Dec 2026).\n"
        "   The proof engine uses it to cap how far a figure can be zoomed out and panned, so a figure is never lost. */\n")
open("thumbvb.js", "w", encoding="utf-8").write(head + "window.THUMBVB=" + json.dumps(vb, separators=(",", ":")) + ";\n")
print(len(vb), "view boxes")
