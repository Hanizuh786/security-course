# Day 19 — Incident response and forensics

> Track: Blue team · Time: 3–4 hours · Builds: a single attack timeline from three logs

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
