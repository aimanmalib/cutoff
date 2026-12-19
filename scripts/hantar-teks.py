#!/usr/bin/env python3
"""N7 (D111), JG3 (D120): tulis item `teks` Cutoff dalam hantar.json entri 2026-codegeist-2026 = SETIAP medan borang dari
docs/SUBMISSION.md Cutoff (termasuk medan wajib tanpa had: video, Start date, pautan pasang, App ID, kategori, galeri, kotak
kelayakan), supaya `entri.py helaian` menyenaraikan nilainya. Item Linkproof / Sunclaim dan kunci lain TIDAK disentuh (dikekalkan
seperti sedia ada, tertib sama, selepas item Cutoff); fail sementara dalam folder sama + os.replace. Jalankan semula bila tajuk `##`
SUBMISSION berubah; kemudian `python3 ~/hackathon/entri.py helaian 2026-codegeist-2026`."""
import json, os, tempfile
P = os.path.expanduser('~/hackathon/entri/2026-codegeist-2026/hantar.json')
FAIL = '~/cutoff/docs/SUBMISSION.md'
# semak_hantar menuntut had pada setiap item: medan tanpa had borang yang diterbitkan diberi had PENGAWAL (bukan had borang).
# Tertib = tertib borang (sama dengan ujian tests/submission.test.ts «has every field of the form, in order»).
CUTOFF = [
    {"bahagian": "## Project name", "had_aksara": 60},
    {"bahagian": "## Elevator pitch", "had_aksara": 200},
    {"bahagian": "## About the project", "had_patah": 1500, "min_patah": 500},
    {"bahagian": "## Built with", "had_aksara": 500},
    {"bahagian": "## Try it out", "had_aksara": 500},
    {"bahagian": "## Image gallery", "had_aksara": 1500},
    {"bahagian": "## Demo video", "had_aksara": 200},
    {"bahagian": "## Submitter", "had_aksara": 300},
    {"bahagian": "## Start date", "had_aksara": 200},
    {"bahagian": "## Installation link", "had_aksara": 2000},
    {"bahagian": "## Testing instructions", "had_patah": 600},
    {"bahagian": "## App ID", "had_aksara": 60},
    {"bahagian": "## Main technology requirement", "had_patah": 300},
    {"bahagian": "## Category", "had_aksara": 100},
    {"bahagian": "## Why this track", "had_patah": 200},
    {"bahagian": "## Bonus prize", "had_aksara": 500},
    {"bahagian": "## Bonus prize write-up", "had_patah": 500},
    {"bahagian": "## Forge experience", "had_patah": 300},
    {"bahagian": "## AI tools", "had_aksara": 500},
    {"bahagian": "## Survey", "had_aksara": 300},
    {"bahagian": "## Eligibility checkboxes", "had_aksara": 1000},
]


def gabung(lama):
    """Item Cutoff baharu dahulu, kemudian item projek lain tepat seperti sedia ada."""
    lain = [t for t in lama if t.get('fail') != FAIL]
    return [dict(fail=FAIL, **e) for e in CUTOFF] + lain, lain


if __name__ == '__main__':
    with open(P, encoding='utf-8') as fh:
        d = json.load(fh)
    lama = d.get('teks') or []
    d['teks'], lain = gabung(lama)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(P), prefix='.hantar-cutoff-jg3-', suffix='.json')
    with os.fdopen(fd, 'w', encoding='utf-8') as fh:
        json.dump(d, fh, ensure_ascii=False, indent=1); fh.write('\n')
    os.replace(tmp, P)
    print('teks', len(lama), '->', len(d['teks']), 'lain', len(lain))
