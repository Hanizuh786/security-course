# Day 18 — Detection, logging and monitoring

> Track: Blue team · Time: 3–4 hours · Builds: a mini-SIEM over the breach logs

## In plain words

A shop detective does not stare at every customer. They know a few **patterns**: someone trying every door handle, someone who comes back every five minutes, someone leaving with a very full bag at 4 a.m.

A detection rule is one of those patterns, written down so that a computer can watch for it all night. Try it as it happens:

:::sim siem

## Learn

You've spent 17 days learning to attack and fix. Now you learn to **see** an attack in progress — the skill that turns "we got breached and found out from the news" into "we caught it in an hour." This is also how you prove your fixes work.

**Telemetry** — the logs worth having: authentication, web/proxy, DNS, endpoint (process starts), cloud audit (CloudTrail), and application logs. **A09 in the OWASP Top 10:2025 is logging & alerting failures** — not logging the right events, or logging them and never alerting, is itself a top risk.

**SIEM** — a system that centralises logs and runs detection rules. **Detection-as-code** — rules in version control, tested like software.

**MITRE ATT&CK** — the shared vocabulary of attacker techniques (e.g. T1110.003 = password spraying, T1071 = C2 over web, T1567 = exfil to a web service). Mapping detections to ATT&CK shows your coverage and gaps.

**Signatures to internalise** (you met them as attacks; now as traces):
- many accounts, one password, one source → **spray**
- two countries an hour apart → **impossible travel**
- tiny request every N seconds, all night → **beaconing** to C2
- large upload at 4am → **exfiltration**
- a gap in the logs → someone turned logging off

**Alert quality:** every rule trades false positives against false negatives. Tune to the environment; an alert nobody trusts is noise.

## Lab — run a mini-SIEM over the clinic breach

The labs ship a tiny but real detection engine and two days of invented logs (built on Day 0).

```bash
cd security-course/labs
python3 m12_detect.py --respond
```

```text
02:11  R1 password spray       T1110.003  203.0.113.66  9 accounts tried
       -> AUTO (dry run)  block address at the VPN for 24h
02:14  R2 success after spray  T1078      m.ortiz       from 203.0.113.66, mfa=none
       -> ASK A PERSON    end sessions, disable account
02:14  R3 impossible travel    T1078      m.ortiz       GB then NL
02:32  R4 SSH brute force      T1110.001  srv-files     24 failures then backup-admin
02:40  R5 beaconing            T1071.001  srv-files     cdn-sync.example every ~300s
04:10  R6 large upload         T1567      srv-files     1.94 GB to drop.files-share.example
```

Six detections, each mapped to ATT&CK, each with a response — and a crucial design point marked in the output: **automatable, low-risk actions run on their own; high-impact actions (disable account, isolate server) ask a human.** Open `m12_detect.py`, read how each rule works (spray = many users/one source in a window; beaconing = low jitter between requests), and add a 7th rule of your own (e.g. a new-country first-seen login). Then correlate with threat intel:

```bash
python3 m05_intel.py
```

Note the lesson: the domain with the *most* hits is a false alarm (software updates); the one to wake someone for is high-confidence, recent, and from a *server*.

## Real case, step by step: 75 cents

1. **August 1986.** Clifford Stoll, an astronomer looking after computers at Lawrence Berkeley Laboratory, was asked to explain a 75 cent difference in the accounts.
2. **The clue.** Somebody had used nine seconds of computer time without paying. The account belonged to nobody he knew.
3. **The logging.** In place of locking the intruder out, he connected printers to the incoming lines and recorded every key they pressed.
4. **The pattern.** They searched military computers for words such as "nuclear" and "SDI".
5. **The bait.** He invented a set of dull but tempting documents, so that the intruder would stay connected long enough for the call to be traced. Today we call this a **honeypot**.
6. **The result.** The trail led to Hanover, Germany, to a hacker who was selling what he found to the KGB. Stoll told the story in *The Cuckoo's Egg* (1989).

**What to copy:** small things that do not add up are worth an hour. Keep good logs *before* you need them, and store them where an intruder cannot edit them.

## Code along: spot the machine that calls home

People click at random moments. Malware often calls its owner like a clock.

```python run want="srv-files ALERT|laptop-7 looks human"
traffic = {
    "srv-files": [0, 300, 601, 900, 1199, 1501, 1800],   # seconds
    "laptop-7":  [0, 12, 340, 355, 1290, 1300, 1750],
}

for machine, times in traffic.items():
    gaps = []
    for i in range(1, len(times)):
        gaps.append(times[i] - times[i - 1])
    average = sum(gaps) / len(gaps)
    wobble = max(gaps) - min(gaps)
    if wobble < average * 0.1:
        print(machine, "ALERT: calls every", round(average), "seconds, wobble only", wobble)
    else:
        print(machine, "looks human, gaps:", gaps)
```

**Line by line:** `range(1, len(times))` counts 1, 2, 3 and so on up to the end of the list. `times[i] - times[i - 1]` is the time between one visit and the one before.

**Try it:** careful attackers add random delays. Change the `srv-files` times by up to 40 seconds each. Does the rule still fire? What does raising 0.1 to 0.3 cost you?

## Resume line

> *Build detection-as-code: author SIEM rules mapped to MITRE ATT&CK (spraying, impossible travel, C2 beaconing, exfiltration), tune for false positives, and gate high-impact response actions behind human approval.*

:::quiz
Q: A server sends 440 bytes to one domain every ~300s, all night. First hypothesis?
- Exfiltration
- DDoS
* C2 beaconing
- Backup job
> Small, regular, periodic = "any orders?" check-ins. Exfil shows large volumes.
Q: Six hours of logs are missing from one host. How do you treat it?
* As a possible sign of attack (anti-forensics)
- Normal rotation
- A disk fault to note later
- Proof of an insider
> Clearing/stopping logs is a known technique; it's a signal, not proof.
Q: Which OWASP 2025 category covers "we logged it but never alerted"?
* A09 Logging & alerting failures
- A01 Broken access control
- A02 Misconfiguration
- A05 Injection
> Detection you don't act on is a top-ten risk in its own right.
Q: Why gate "disable account" behind a human but auto-run "block this IP for 24h"?
- Humans are faster
* High-impact actions risk business damage/false positives; low-impact reversible ones are safe to automate
- Automation is unreliable
- Compliance forbids automation
> Match automation to blast radius and reversibility.
:::
