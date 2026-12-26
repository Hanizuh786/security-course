#!/usr/bin/env python3
"""Module 13: one timeline from three logs, for a chosen window.

  python3 m13_timeline.py 2026-03-10T00:30 2026-03-10T06:00
  python3 m13_timeline.py START END capstone
"""
import sys
from datetime import datetime
from pathlib import Path
from m12_detect import load

if len(sys.argv) < 3:
    sys.exit(__doc__)
start, end = (datetime.fromisoformat(a) for a in sys.argv[1:3])
vpn, proxy, ssh = load(Path(__file__).parent / (sys.argv[3] if len(sys.argv) > 3 else "data"))
events = [(r["time"], "vpn", f"{r['user']} {r['result']} from {r['src_ip']} {r['country']} mfa={r['mfa']}") for r in vpn]
events += [(r["time"], "proxy", f"{r['host']} -> {r['dest']} {int(r['bytes_out']):,} bytes") for r in proxy]
events += [(r["time"], "ssh", f"{r['host']} {r['result']} {r['user']} from {r['ip']}") for r in ssh]
events = sorted(e for e in events if start <= e[0] <= end)

prev, repeats = None, 0
for t, src, text in events:
    key = (src, text if src != "proxy" else text.rsplit(" ", 2)[0])
    if key == prev:
        repeats += 1
        continue
    if repeats:
        print(f"{'':21}... repeated {repeats} more times")
    print(f"{t:%Y-%m-%d %H:%M:%S}  {src:6} {text}")
    prev, repeats = key, 0
if repeats:
    print(f"{'':21}... repeated {repeats} more times")
