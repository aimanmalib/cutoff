#!/usr/bin/env python3
"""video/index.html caption clips → video/demo.srt (the same groups and times the render burns in).

Run after `pakej video bina`: python3 video/sari-kata.py
"""
import html
import os
import re

here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, "index.html"), encoding="utf-8").read()
caps = re.findall(r'class="clip cap" data-start="([\d.]+)" data-duration="([\d.]+)"[^>]*><span>(.*?)</span>', src)


def stamp(t):
    ms = int(round(t * 1000))
    return "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


rows = sorted((float(a), float(a) + float(d), html.unescape(t)) for a, d, t in caps)
with open(os.path.join(here, "demo.srt"), "w", encoding="utf-8") as f:
    for n, (a, b, t) in enumerate(rows, 1):
        f.write("%d\n%s --> %s\n%s\n\n" % (n, stamp(a), stamp(b), t))
print("demo.srt: %d captions" % len(rows))
