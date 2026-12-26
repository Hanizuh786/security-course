#!/usr/bin/env python3
"""Generate the evidence used in modules 5, 6, 12, 13 and 15.

All people, hosts and events are invented. Addresses come from ranges reserved
for documentation (RFC 5737), so they never point at a real system.

  python3 make_data.py            course evidence   -> data/
  python3 make_data.py capstone   capstone evidence -> capstone/
"""
import csv, random, sys
from datetime import datetime, timedelta
from pathlib import Path

HERE = Path(__file__).parent
USERS = ["a.khan", "b.lewis", "c.moreau", "d.silva", "e.tanaka", "f.novak",
         "g.adeyemi", "h.berg", "m.ortiz", "p.shah"]
SITES = ["mail.harbour.example", "ehr.harbour.example", "news.example",
         "maps.example", "updates.example", "docs.example"]
F = "%Y-%m-%dT%H:%M:%SZ"


def write(path, header, rows):
    rows.sort(key=lambda r: r[0])
    with open(path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows([[r[0].strftime(F), *r[1:]] for r in rows])


def normal_day(rng, day, vpn, proxy, ssh):
    for i, u in enumerate(USERS):
        start = day + timedelta(hours=8, minutes=rng.randint(0, 50))
        ip = f"192.0.2.{20 + i}"
        if rng.random() < .3:                       # an honest typo
            vpn.append((start - timedelta(seconds=40), u, ip, "GB", "bad_password", "none"))
        vpn.append((start, u, ip, "GB", "success", "push"))
        for _ in range(40):
            t = start + timedelta(seconds=rng.randint(60, 8 * 3600))
            proxy.append((t, f"ws-{i + 1:02}", u, rng.choice(SITES), rng.randint(800, 90_000)))
    for h in (9, 13, 17):
        ssh.append((day + timedelta(hours=h, minutes=rng.randint(0, 59)),
                    "srv-files", "Accepted publickey", "svc-backup", "10.20.0.5"))


def beacon(rng, proxy, start, end, every, jitter, host, user, dest):
    t = start
    while t < end:
        proxy.append((t, host, user, dest, rng.randint(410, 460)))
        t += timedelta(seconds=every + rng.randint(-jitter, jitter))


def save(out, vpn, proxy, ssh):
    out.mkdir(exist_ok=True)
    write(out / "vpn.csv", ["time", "user", "src_ip", "country", "result", "mfa"], vpn)
    write(out / "proxy.csv", ["time", "host", "user", "dest", "bytes_out"], proxy)
    ssh.sort(key=lambda r: r[0])
    with open(out / "auth.log", "w") as f:
        for t, host, what, user, ip in ssh:
            f.write(f"{t.strftime(F)} {host} sshd[{4000 + t.minute}]: {what} for {user} from {ip} port 50122 ssh2\n")
    print(f"wrote {len(vpn)} vpn, {len(proxy)} proxy, {len(ssh)} ssh events to {out}/")


def course():
    rng, vpn, proxy, ssh = random.Random(801), [], [], []
    d1, d2 = datetime(2026, 3, 9), datetime(2026, 3, 10)
    normal_day(rng, d1, vpn, proxy, ssh)
    normal_day(rng, d2, vpn, proxy, ssh)
    bad = "203.0.113.66"
    t = d2 + timedelta(hours=2, minutes=11)
    for u in USERS:                                  # one guess per account
        ok = u == "m.ortiz"
        vpn.append((t, u, bad, "NL", "success" if ok else "bad_password", "none"))
        t += timedelta(seconds=rng.randint(18, 34))
    # m.ortiz was also signed in from the office town 90 minutes earlier
    vpn.append((d2 + timedelta(minutes=41), "m.ortiz", "192.0.2.28", "GB", "success", "none"))
    t = d2 + timedelta(hours=2, minutes=31)
    for _ in range(24):
        ssh.append((t, "srv-files", "Failed password", "backup-admin", "10.20.8.44"))
        t += timedelta(seconds=rng.randint(2, 6))
    ssh.append((t, "srv-files", "Accepted password", "backup-admin", "10.20.8.44"))
    beacon(rng, proxy, d2 + timedelta(hours=2, minutes=40), d2 + timedelta(hours=6),
           300, 6, "srv-files", "backup-admin", "cdn-sync.example")
    for m in (0, 7, 15):
        proxy.append((d2 + timedelta(hours=4, minutes=10 + m), "srv-files", "backup-admin",
                      "drop.files-share.example", rng.randint(610_000_000, 690_000_000)))
    save(HERE / "data", vpn, proxy, ssh)


def capstone():
    rng, vpn, proxy, ssh = random.Random(1515), [], [], []
    d1, d2 = datetime(2026, 5, 18), datetime(2026, 5, 19)
    normal_day(rng, d1, vpn, proxy, ssh)
    normal_day(rng, d2, vpn, proxy, ssh)
    bad = "198.51.100.77"
    # the user visits a look-alike sign-in page
    proxy.append((d1 + timedelta(hours=15, minutes=22), "ws-04", "d.silva", "harbour-login.example", 1_912))
    t = d1 + timedelta(hours=22, minutes=3)
    for _ in range(14):
        vpn.append((t, "d.silva", bad, "BR", "mfa_denied", "push"))
        t += timedelta(seconds=rng.randint(35, 70))
    vpn.append((t, "d.silva", bad, "BR", "success", "push"))
    t = d1 + timedelta(hours=22, minutes=44)
    for _ in range(11):
        ssh.append((t, "srv-finance", "Failed password", "root", "10.20.8.71"))
        t += timedelta(seconds=rng.randint(2, 6))
    ssh.append((t, "srv-finance", "Accepted password", "ledger", "10.20.8.71"))
    beacon(rng, proxy, d1 + timedelta(hours=22, minutes=55), d2 + timedelta(hours=5),
           600, 25, "srv-finance", "ledger", "telemetry-eu.example")
    for m in (0, 4, 9, 13):
        proxy.append((d2 + timedelta(hours=1, minutes=30 + m), "srv-finance", "ledger",
                      "paste-vault.example", rng.randint(210_000_000, 260_000_000)))
    save(HERE / "capstone", vpn, proxy, ssh)


if __name__ == "__main__":
    capstone() if sys.argv[1:] == ["capstone"] else course()
