#!/usr/bin/env python3
"""N7 (D111): tulis kunci `teks` hantar.json entri 2026-codegeist-2026 = semua medan borang Cutoff + Linkproof dari docs/SUBMISSION.md
setiap repo. Kunci lain dan item teks projek lain tidak disentuh; fail sementara dalam folder sama + os.replace. Jalankan semula
bila tajuk `##` SUBMISSION berubah; kemudian `python3 ~/hackathon/entri.py helaian 2026-codegeist-2026`."""
import json, os, tempfile
P = os.path.expanduser('~/hackathon/entri/2026-codegeist-2026/hantar.json')
def medan(repo, extra):
    f = '~/%s/docs/SUBMISSION.md' % repo
    return [dict(fail=f, **e) for e in extra]
umum = lambda ai, about: [
    {"bahagian": "## Project name", "had_aksara": 60},
    {"bahagian": "## Elevator pitch", "had_aksara": 200},
    about,
    {"bahagian": "## Built with", "had_aksara": 500},
    {"bahagian": "## Testing instructions", "had_patah": 600},
    {"bahagian": "## Why this track", "had_patah": 200},
    {"bahagian": "## Forge experience", "had_patah": 300},
    {"bahagian": ai, "had_aksara": 500},
]
cut = umum("## AI tools", {"bahagian": "## About the project", "had_patah": 1500, "min_patah": 500})
cut.insert(6, {"bahagian": "## Bonus prize write-up", "had_patah": 500})
lp = umum("## Which AI tools have you leveraged while working on this project?",
          {"antara": ["## About the project", "## Built with"], "had_patah": 1500, "min_patah": 500})
lp.insert(6, {"bahagian": "## Bonus prize", "had_patah": 500})
baru = medan('cutoff', cut) + medan('linkproof', lp)
with open(P, encoding='utf-8') as fh:
    d = json.load(fh)
lama = d.get('teks') or []
# simpan item teks milik projek lain (bukan cutoff/linkproof SUBMISSION) jika ada
lain = [t for t in lama if not any(r in t.get('fail', '') for r in ('~/cutoff/docs/SUBMISSION.md', '~/linkproof/docs/SUBMISSION.md'))]
d['teks'] = baru + lain
fd, tmp = tempfile.mkstemp(dir=os.path.dirname(P), prefix='.hantar-cutoff-n7-', suffix='.json')
with os.fdopen(fd, 'w', encoding='utf-8') as fh:
    json.dump(d, fh, ensure_ascii=False, indent=1); fh.write('\n')
os.replace(tmp, P)
print('teks', len(lama), '->', len(d['teks']), 'lain', len(lain))
