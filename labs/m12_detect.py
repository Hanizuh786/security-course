#!/usr/bin/env python3
"""Module 12: a mini SIEM. Reads three logs, applies rules, writes alerts.

  python3 m12_detect.py             detections on data/
  python3 m12_detect.py --respond   also show what automation would do (dry run)
  python3 m12_detect.py capstone    detections on another folder
"""
import csv, re, statistics, sys
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path

HERE = Path(__file__).parent


def ts(s):
    return datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ")


def load(folder):
    vpn = list(csv.DictReader(open(folder / "vpn.csv")))
    proxy = list(csv.DictReader(open(folder / "proxy.csv")))
    pat = re.compile(r"(\S+) (\S+) sshd\[\d+\]: (Failed|Accepted) (\w+) for (\S+) from (\S+)")
    ssh = [dict(zip(("time", "host", "result", "method", "user", "ip"), m.groups()))
           for m in map(pat.match, open(folder / "auth.log")) if m]
    for r in vpn + proxy + ssh:
        r["time"] = ts(r["time"])
    return vpn, proxy, ssh


def detect(vpn, proxy, ssh):
    alerts = []

    def add(t, rule, attack, entity, detail):
        alerts.append({"time": t, "rule": rule, "attack": attack, "entity": entity, "detail": detail})

    # R1 password spray, and R2 a success from the same address
    fails = defaultdict(list)
    for r in vpn:
        if r["result"] == "bad_password":
            fails[r["src_ip"]].append(r)
    for ip, rows in fails.items():
        window = [r for r in rows if r["time"] - rows[0]["time"] <= timedelta(minutes=10)]
        users = {r["user"] for r in window}
        if len(users) >= 5:
            add(rows[0]["time"], "R1 password spray", "T1110.003", ip, f"{len(users)} accounts tried")
            for r in vpn:
                if r["src_ip"] == ip and r["result"] == "success":
                    add(r["time"], "R2 success after spray", "T1078", r["user"], f"from {ip}, mfa={r['mfa']}")
    # R3 two countries closer together than travel allows
    last = {}
    for r in vpn:
        if r["result"] == "success":
            p = last.get(r["user"])
            if p and p["country"] != r["country"] and r["time"] - p["time"] < timedelta(hours=2):
                add(r["time"], "R3 impossible travel", "T1078", r["user"], f"{p['country']} then {r['country']}")
            last[r["user"]] = r
    # R4 SSH brute force that ends in a sign-in
    run = defaultdict(int)
    for r in ssh:
        key = (r["host"], r["ip"])
        if r["result"] == "Failed":
            run[key] += 1
        else:
            if run[key] >= 10:
                add(r["time"], "R4 SSH brute force", "T1110.001", r["host"], f"{run[key]} failures then {r['user']} from {r['ip']}")
            run[key] = 0
    # R5 beaconing: many small requests at a steady interval
    pairs = defaultdict(list)
    for r in proxy:
        pairs[r["host"], r["dest"]].append(r)
    for (host, dest), rows in pairs.items():
        if len(rows) >= 12:
            gaps = [(b["time"] - a["time"]).total_seconds() for a, b in zip(rows, rows[1:])]
            mean = statistics.mean(gaps)
            if mean and statistics.pstdev(gaps) / mean < .1:
                add(rows[0]["time"], "R5 beaconing", "T1071.001", host, f"{dest} every ~{mean:.0f}s, {len(rows)} times")
    # R6 large upload
        total = sum(int(r["bytes_out"]) for r in rows)
        if total > 500_000_000:
            add(rows[0]["time"], "R6 large upload", "T1567", host, f"{total / 1e9:.2f} GB to {dest}")
    return sorted(alerts, key=lambda a: a["time"])


PLAYBOOK = {  # rule: (action, may run without a person?)
    "R1": ("block address at the VPN for 24 h", True),
    "R2": ("end sessions, disable account", False),
    "R3": ("force sign-in with MFA", True),
    "R4": ("isolate server from network", False),
    "R5": ("block domain at the proxy", True),
    "R6": ("isolate server, call incident lead", False),
}

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    alerts = detect(*load(HERE / (args[0] if args else "data")))
    for a in alerts:
        print(f"{a['time']:%m-%d %H:%M:%S}  {a['rule']:24}{a['attack']:11}{a['entity']:14}{a['detail']}")
        if "--respond" in sys.argv:
            action, auto = PLAYBOOK[a["rule"][:2]]
            print(f"{'':16}-> {'AUTO (dry run)' if auto else 'ASK A PERSON  '}  {action}")
    print(f"\n{len(alerts)} alerts")
