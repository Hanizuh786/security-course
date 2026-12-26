# Day 19 — Incident response and forensics

> Track: Blue team · Time: 3–4 hours · Builds: a single attack timeline from three logs

## In plain words

A breach feels like a kitchen fire. The people who do well are not braver. They know where the blanket is, who calls the fire brigade, and that you do not throw water on burning oil.

The computer version of water on oil is pulling the plug or wiping the machine. It feels decisive and destroys the evidence.

:::sim order

## Learn

An alert fired (Day 18). Now what? Incident response is a disciplined process so that under pressure you don't destroy evidence, tip off the attacker, or forget a legal duty.

**The lifecycle (NIST 800-61):**
1. **Preparation** — plans, contacts, access, backups, logging. Done *before*.
2. **Detection & analysis** — confirm it's real, scope it, build a timeline.
3. **Containment** — stop the bleeding without destroying evidence. Short-term (isolate the host) then long-term.
4. **Eradication** — remove the foothold: kill persistence, close the entry, rotate every exposed credential.
5. **Recovery** — restore from known-good backups (Day 14), monitor for return.
6. **Lessons learned** — a blameless post-mortem that produces concrete fixes.

**Evidence handling:** preserve before you touch. **Order of volatility** — capture the most fleeting first (memory, network state) before disk. Keep a **chain of custody**. Work on copies. Don't power off a box if memory matters.

**Key questions every IR answers:** How did they get in (initial access)? How far did they go (scope)? What did they take (impact)? Are they still here (persistence)? How do we stop it recurring?

**Duties:** many regimes require breach notification within tight windows (e.g. GDPR 72 hours). Legal/comms are part of the team, not an afterthought.

> **Real case: Maersk / NotPetya, 2017.** Wiper malware destroyed ~49,000 laptops and most servers in hours. They recovered because one domain controller in Ghana had been offline (a power cut) and survived as a clean copy — near-luck, not design. **Lesson:** tested, isolated backups and a rehearsed plan are the difference between days and months of downtime.

## Lab — reconstruct the breach into one timeline

You investigated pieces on Day 18. Now build the single narrative an IR report needs:

```bash
cd security-course/labs
python3 m13_timeline.py 2026-03-10T00:30 2026-03-10T06:00
```

It merges VPN, SSH and proxy logs into one ordered story: spray → VPN login (no MFA) → SSH brute force on the file server → beaconing to C2 → 1.94 GB uploaded out. Write the incident up with the six lifecycle phases, answering the five key questions. Then state, explicitly, **what the logs do and do not prove** — e.g. you can show 1.94 GB left the server, but not its exact contents without the server's own file logs. That discipline (claim only what the evidence supports) is what separates a credible report from speculation.

**Containment & eradication plan (write it):** isolate `srv-files`; disable `m.ortiz` and `backup-admin`; block the C2 and exfil domains; rotate all credentials on the host; force MFA on the VPN (the missing control that started it all); restore from the last clean backup; hunt for the same pattern elsewhere.

## Real case, step by step: the company that answered on camera

1. **19 March 2019, around midnight.** Ransomware called LockerGoga hit Norsk Hydro, a Norwegian aluminium maker with 35,000 employees in 40 countries.
2. **The first hour.** Staff cut the network between sites. Paper signs on the doors told people not to switch on their computers.
3. **The decision.** They would not pay. They had backups, and they trusted them.
4. **The work-around.** Plants ran by hand, with printed orders. Retired workers came back to help with the old ways.
5. **The openness.** They held a press conference on the first day and gave regular updates after that.
6. **The bill.** Around 70 million dollars over the first months. Trust in the company held up, and its response is still taught as a good example.

**What to copy:** know in advance who may decide to disconnect, how you will work on paper, and what you will tell customers in the first hours, including "we do not know yet".

## Code along: build the timeline

Every system keeps its own diary. Merge them, sort by time, and the story appears.

```python run want="02:14|04:10|first sign to data loss: 119 minutes"
vpn   = [("02:11", "vpn", "many failed logins from one address"),
         ("02:14", "vpn", "m.ortiz logged in, no second step")]
ssh   = [("02:32", "server", "24 failed guesses, then backup-admin got in")]
proxy = [("04:10", "proxy", "1.94 GB uploaded to an unknown site"),
         ("02:40", "proxy", "server starts calling home every 5 minutes")]

timeline = sorted(vpn + ssh + proxy)

for time, source, event in timeline:
    print(time, source.ljust(7), event)

def minutes(clock):
    hours, mins = clock.split(":")
    return int(hours) * 60 + int(mins)

print("first sign to data loss:", minutes("04:10") - minutes("02:11"), "minutes")
```

**Line by line:** `+` joins lists. `sorted` puts the rows in order by their first item, the time. `int` turns the text "02" into the number 2, so that we can calculate.

**The number at the end matters:** an alarm at 02:11 would have left almost two hours to act.

**Try it:** the proxy's clock runs 5 minutes fast. Correct its times before merging. Does the story change?

## Resume line

> *Lead incident response end to end (NIST 800-61): reconstruct attack timelines from multi-source logs, scope initial access to exfiltration, contain and eradicate, and recover from tested backups — asserting only evidence-backed conclusions.*

:::quiz
Q: A server may be actively compromised and memory holds the only trace of the malware. What first?
- Power it off
- Reimage it
* Capture volatile data (memory, connections) before touching disk
- Delete suspicious files
> Order of volatility: preserve the most fleeting evidence first; powering off destroys it.
Q: Which comes before eradication?
* Containment
- Recovery
- Lessons learned
- Preparation
> Stop the bleeding (and preserve evidence) before removing the foothold.
Q: Logs show 1.94 GB left the server to an external host. What can you assert?
- Exactly which patient records were stolen
* That a large transfer occurred to that host; contents need further evidence
- That it was m.ortiz personally
- Nothing
> State what the evidence supports; flag what needs more (file-level logs) to prove.
Q: Maersk recovered from NotPetya largely because:
- Strong antivirus
* An isolated/offline copy of a domain controller survived
- Fast patching
- Network segmentation
> A clean, disconnected backup existed (by luck) — the case for designing them in.
:::
