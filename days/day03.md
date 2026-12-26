# Day 3 — Scanning, enumeration and your first findings report

> Track: Recon · Time: 3 hours · Builds: on Day 2's target; produces a findings doc

## In plain words

A scanner is a smoke detector. It goes off for a fire, and also for toast. Your job is to walk into the kitchen and look.

Then comes the part that pays: putting findings in the right order. "How bad is the hole?" is only half the question. "Can anyone reach it?" is the other half.

:::sim risk

## Learn

Recon told you *what exists*. **Enumeration** squeezes detail out of each service: versions, users, shares, endpoints, misconfigurations. This is where most real findings come from — not from exotic exploits, but from patiently asking each service what it is.

**Vulnerability vs exploit vs risk.** A **vulnerability** is a weakness. An **exploit** is a way to use it. **Risk** is vulnerability × likelihood × impact. A critical bug on a box no one can reach is low risk; a medium bug on your public checkout is high risk. You'll formalise this on Day 15 and Day 18.

**CVE and CVSS.** A **CVE** is a public id for a specific flaw (e.g. CVE-2021-41773). **CVSS** scores its technical severity 0–10. CVSS is *not* your priority order — a 9.8 on an internal printer matters less than a 7.5 on your payment API. **EPSS** (probability it'll be exploited) and **CISA KEV** (known exploited in the wild) turn severity into real priority. You'll build that exact logic on Day 15.

### Reading a scanner honestly

Scanners produce three things: true positives, false positives (it's wrong), and false negatives (it missed one — the dangerous category). A professional validates before reporting. The output of a scan is a *hypothesis*, not a finding.

## Lab — enumerate, then write it up like a pro

With `m02_target.py` still running, enumerate each service deliberately. Talk to one by hand:

```bash
printf 'QUIT\r\n' | nc 127.0.0.1 2525   # read the SMTP banner
curl -si http://127.0.0.1:8081/         # re-read the web banner and comment
```

For each open port, record: service, claimed version, a known issue *if* the claim is true, and how you'd confirm it.

### The findings report (your first portfolio artifact)

Write a short Markdown file, `findings-day03.md`, with one table row per finding:

| Field | Example |
|---|---|
| Title | Web server reports Apache 2.4.49 (path-traversal CVE-2021-41773) |
| Severity | High — *pending confirmation* |
| Evidence | `curl -si http://127.0.0.1:8081/` header, 2026-… |
| Business impact | Possible read of files on the intranet host |
| Remediation | Upgrade Apache; suppress version header; delete the `/backup` comment |
| Retest | Repeat the request; confirm version and that `/backup` 404s |

Three findings minimum: the Apache version, the end-of-life PHP, and the leaked path in the HTML comment. This file is the template you reuse all course and finish as the Day 20 report.

**Why the format matters:** developers and managers act on *impact and remediation*, not on raw scanner output. Learning to translate is most of what makes a security engineer employable.

## Lab (optional, online)

On TryHackMe, do the **Nmap** room, then **Vulnversity** — a guided scan-to-foothold that mirrors today end to end, in a browser Kali box.

## Real case, step by step: Equifax had the warning

1. **7 March 2017.** A serious hole in Apache Struts, a building block for web apps, was announced together with its fix (CVE-2017-5638).
2. **9 March.** Equifax told its teams to install the fix within 48 hours. One public website was missed.
3. **The scan.** A scanner looked for the hole days later. It did not find that website. This is a **false negative**, the most dangerous kind of scanner error.
4. **Mid-May.** Attackers came in through that website and spent about eleven weeks inside.
5. **29 July.** A device that inspects network traffic had been blind because its certificate had expired. Once the certificate was renewed, suspicious traffic showed up at once.
6. **The result.** About 147 million people's data, and a settlement of at least 575 million dollars. (Sources: US House Oversight Committee report 2018; US Federal Trade Commission 2019.)

**What to copy:** "the scan was clean" is a claim that needs checking. Keep a list of everything you run, so you know what the scan should have seen.

## Code along: sort findings by real risk

```python run want="1. Checkout price tampering"
findings = [
    {"name": "Printer takeover",         "cvss": 9.8, "public": False},
    {"name": "Checkout price tampering", "cvss": 7.5, "public": True},
    {"name": "Old wiki library",         "cvss": 6.1, "public": False},
]

def risk(finding):
    exposure = 1.0 if finding["public"] else 0.3
    return finding["cvss"] * exposure

ordered = sorted(findings, key=risk, reverse=True)

for place, f in enumerate(ordered, start=1):
    print(f"{place}. {f['name']}  risk {risk(f):.1f}")
```

**Line by line:** `def` makes your own command, here `risk`. `sorted(..., key=risk)` asks that command for a number for each finding and puts the biggest first.

**Try it:** add a field `"attacked": True` to the wiki and multiply its risk by 1.6. Does the order change? Should it?

## Resume line

> *Enumerate services, validate scanner output to eliminate false positives, and document findings with evidence, business impact and remediation.*

:::quiz
Q: A scanner flags a critical CVE on an internal print server and a medium on the public payment API. Which do you fix first?
- The critical, always — CVSS decides
* The payment API medium — exposure and impact make it higher risk
- Neither until retested
- Both at the same priority
> Risk = severity × likelihood × impact. CVSS alone is not priority.
Q: Which scanner result is the most dangerous to you?
- True positive
- False positive
* False negative
- Informational
> A missed vulnerability gives false confidence. The others you can triage.
Q: What does a CVE id represent?
* A specific, publicly catalogued vulnerability
- The exploit code for a bug
- A severity score
- A vendor patch
> The severity score is CVSS; the CVE is just the identifier for the flaw.
Q: Your report lists a finding as "High — pending confirmation." Why include the hedge?
- To avoid blame
* The banner is a claim; you haven't yet verified exploitability
- Managers ignore confirmed findings
- It raises the CVSS score
> Honesty about certainty is what makes a report trustworthy and actionable.
:::
