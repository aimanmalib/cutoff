#!/usr/bin/env python3
"""N11: dry run of the house public-repo gate for this repo, on a throwaway clone.

Read only. Clones the repo into a temporary folder (removed on exit), points the clone's
origin at the real GitHub remote, runs the gate's per-repo checks (`hantar.awam_semak.semak_repo`
in ~/hackathon) on the clone, then runs the legacy check on the real folder (the legacy tool
identifies the work by its registered path, so a clone path is unknown to it).
Nothing here changes repo visibility.

Usage: python3 scripts/simulasi-awam.py [--out docs/bukti/n11/simulasi.txt]
Exit 0 = every check passes (visibility PRIVATE counts as a pass: the gate opens it later).
"""
import argparse
import datetime
import json
import os
import subprocess
import sys
import tempfile

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HACKATHON = os.path.expanduser("~/hackathon")
ENTRY = "2026-codegeist-2026"


def run(argv, cwd=None, timeout=900):
    p = subprocess.run(argv, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    return p.returncode, (p.stdout + p.stderr).strip()


def gate_checks(clone):
    code = (
        "import json,sys\n"
        "from hantar import awam, awam_semak\n"
        "cfg = awam.muat_config()\n"
        "h = awam_semak._json('entri/%s/hantar.json')\n"
        "print(json.dumps(awam_semak.semak_repo(sys.argv[1], cfg, hantar=h)))\n" % ENTRY
    )
    rc, out = run([sys.executable, "-c", code, clone], cwd=HACKATHON)
    if rc != 0:
        raise SystemExit("gate checks did not run: " + out[-400:])
    return json.loads(out.splitlines()[-1])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    a = ap.parse_args()
    rc, origin = run(["git", "-C", REPO, "remote", "get-url", "origin"])
    if rc != 0:
        raise SystemExit("no origin remote")
    lines = []
    with tempfile.TemporaryDirectory(prefix="cutoff-awam-") as d:
        clone = os.path.join(d, "cutoff")
        rc, out = run(["git", "clone", "-q", REPO, clone])
        if rc != 0:
            raise SystemExit("clone failed: " + out)
        run(["git", "-C", clone, "remote", "set-url", "origin", origin])
        _, head = run(["git", "-C", clone, "rev-parse", "--short", "HEAD"])
        _, tracked = run(["git", "-C", clone, "ls-files", "CLAUDE.md", "NEXT.md"])
        items = gate_checks(clone)
    ok = all(i.get("lulus") for i in items) and not tracked
    # legasi on a clone path fails with "not a registered work"; the real folder is what the gate scans.
    legacy = [i for i in items if i.get("nama", "").startswith("legasi")]
    if legacy and not legacy[-1].get("lulus"):
        lrc, lout = run([os.path.expanduser("~/legasi/bin/legasi"), "semak", "--repo-awam", REPO], timeout=600)
        items = [i for i in items if not i.get("nama", "").startswith("legasi")]
        items.append({"nama": "legasi (real folder)", "lulus": lrc == 0, "rc": lrc, "ringkas": lout.splitlines()[-1] if lout else ""})
        ok = all(i.get("lulus") for i in items) and not tracked
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines.append("public-gate dry run · %s · HEAD %s · clone removed after the run" % (now, head))
    lines.append("internal notes tracked (CLAUDE.md/NEXT.md): %s" % (tracked or "none"))
    for i in items:
        if i.get("nama") == "asal":
            i = dict(i, ringkas="origin %s (on the clone)" % i.get("repo"))
        lines.append("%s %-22s %s" % ("PASS" if i.get("lulus") else "FAIL", i.get("nama"), i.get("ringkas", "")))
    lines.append("RESULT: %s" % ("all checks pass; visibility stays PRIVATE until hantar.awam opens it" if ok else "FAIL"))
    text = "\n".join(lines) + "\n"
    print(text, end="")
    if a.out:
        os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(text)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
