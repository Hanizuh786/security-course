#!/usr/bin/env python3
"""Module 8: test firewall rules before you deploy them (first match wins).

  python3 m08_acl.py m08_rules_bad.csv
  python3 m08_acl.py m08_rules_good.csv
"""
import csv, sys
from ipaddress import ip_address, ip_network
from pathlib import Path

HERE = Path(__file__).parent
# (what we want, source, destination, port, expected)
TESTS = [
    ("Staff open the records app",         "10.20.10.15", "10.20.30.10", 443, "permit"),
    ("Guest Wi-Fi reaches records app",    "10.20.50.7",  "10.20.30.10", 443, "deny"),
    ("Records app reaches its database",   "10.20.30.10", "10.20.40.10", 5432, "permit"),
    ("Staff laptop straight to database",  "10.20.10.15", "10.20.40.10", 5432, "deny"),
    ("X-ray machine browses the internet", "10.20.60.4",  "198.51.100.8", 443, "deny"),
    ("X-ray machine sends images to app",  "10.20.60.4",  "10.20.30.10", 11112, "permit"),
    ("Admin jump host manages servers",    "10.20.99.5",  "10.20.40.10", 22, "permit"),
    ("Staff laptop uses SSH to servers",   "10.20.10.15", "10.20.40.10", 22, "deny"),
]


def decide(rules, src, dst, port):
    for n, r in enumerate(rules, 1):
        if (ip_address(src) in ip_network(r["src"]) and ip_address(dst) in ip_network(r["dst"])
                and r["port"] in ("any", str(port))):
            return r["action"], f"rule {n}"
    return "deny", "implicit deny"


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    path = Path(sys.argv[1])
    rules = list(csv.DictReader(open(path if path.exists() else HERE / path)))
    failed = 0
    for what, src, dst, port, want in TESTS:
        got, why = decide(rules, src, dst, port)
        failed += got != want
        print(f"{'PASS' if got == want else 'FAIL'}  {what:36} want={want:6} got={got:6} ({why})")
    print(f"\n{len(TESTS) - failed}/{len(TESTS)} passed")
    sys.exit(bool(failed))
