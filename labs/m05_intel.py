#!/usr/bin/env python3
"""Module 5: match a threat feed against your own proxy and VPN logs."""
import csv
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).parent
feed = list(csv.DictReader(open(HERE / "m05_feed.csv")))
seen = defaultdict(list)
for name, field in (("proxy.csv", "dest"), ("vpn.csv", "src_ip")):
    for row in csv.DictReader(open(HERE / "data" / name)):
        seen[row[field]].append((row["time"], row.get("host") or row["user"], name))

for ioc in feed:
    hits = sorted(seen.get(ioc["indicator"], []))
    print(f"{ioc['indicator']:28} confidence={ioc['confidence']:>3} hits={len(hits)}")
    if hits:
        print(f"    first {hits[0][0]}  last {hits[-1][0]}  on {sorted({h[1] for h in hits})}  in {hits[0][2]}")
        print(f"    context: {ioc['context']}")
