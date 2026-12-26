#!/usr/bin/env python3
"""Module 10: order fixes by risk, not by CVSS alone.

The deadlines are a teaching policy for the invented Harbour Clinic. Real
organisations write their own. Findings and EPSS values are invented too.
"""
import csv
from pathlib import Path

rows = list(csv.DictReader(open(Path(__file__).parent / "m10_vulns.csv")))


def tier(r):
    kev, net = r["known_exploited"] == "yes", r["internet_facing"] == "yes"
    epss, cvss, value = float(r["epss"]), float(r["cvss"]), int(r["asset_value"])
    if kev and net:
        return 1, "48 hours", "exploited now and reachable"
    if kev or (net and epss >= .1) or (value >= 4 and cvss >= 7):
        return 2, "14 days", "likely, or hurts a key system"
    if cvss >= 7:
        return 3, "30 days", "severe but less exposed"
    return 4, "90 days", "routine"


print("By CVSS alone:", " > ".join(r["id"] for r in sorted(rows, key=lambda r: -float(r["cvss"]))), "\n")
print("By risk:")
for r in sorted(rows, key=lambda r: (tier(r)[0], -float(r["epss"]))):
    _, due, why = tier(r)
    print(f"  {r['id']}  fix within {due:9} {r['finding']:46} CVSS {r['cvss']:>4}  {why}")
