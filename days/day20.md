# Day 20 — Capstone: full assessment and the professional report

> Track: Capstone · Time: 4–6 hours · Builds: a complete pentest + IR report and your resume package

## In plain words

A finding nobody understands is a finding nobody fixes. Today you practise the skill that hiring managers notice first: saying what you found, how you know, why it matters and what to do, in plain words.

Start with one finding. Fill in the form and watch the Markdown take shape:

:::sim report

## The brief

A second breach has hit **Harbour Clinic** — this time the finance server. You will run the whole arc you've learned: investigate the intrusion, assess the vulnerable systems that allowed it, and deliver one professional report, the kind a real engagement produces. This is your headline portfolio piece.

## Part 1 — investigate the finance breach

Fresh evidence ships with the labs:

```bash
cd security-course/labs
python3 m12_detect.py capstone
python3 m13_timeline.py 2026-05-18T21:50 2026-05-19T02:00 capstone
```

Answer, from the evidence, and check yourself:

```bash
python3 capstone/check.py
```

It grades eight questions (which account, the look-alike phishing domain, the attacker IP, how many MFA prompts were refused before one was approved — the MFA-fatigue attack from Day 5 — which server, which local account, the C2 domain, the exfil domain). Answers are stored as hashes, so no peeking.

## Part 2 — assess the application

Re-run the attack-and-fix labs and fold the results into findings: SQLi, XSS, IDOR (Days 6–8), the payment flaws (Days 11–12), the exposed secrets and data protections (Days 13–14), and the AI feature review (Day 17). Each becomes a finding with evidence and a fix.

## Part 3 — write the report

Structure it exactly as a real pentest/IR report. Keep every finding to: title, severity (with your risk reasoning, not raw CVSS), evidence, business impact, remediation, retest. Use the template in `labs/capstone/` as your starting skeleton.

1. **Executive summary** — for non-technical leaders: what happened, business impact, top 3 actions. Half a page.
2. **Scope & methodology** — what you tested, how, the rules of engagement, the dates.
3. **The incident timeline** — the finance-server narrative (Part 1), stating what the evidence does and doesn't prove.
4. **Findings** — ranked by risk, each in the standard format.
5. **Root cause & themes** — e.g. "MFA was not enforced," "client-trusted values," "missing per-object authorization." Themes matter more than individual bugs.
6. **Remediation roadmap** — prioritised (now / weeks / later) using the Day 15 risk model.
7. **Appendix** — commands, payloads, raw evidence, retest results.

**The quality bar:** a developer reading your report can fix each issue from it alone; a manager reading only the executive summary knows what to spend on. Claim only what your evidence supports.

## Real case, step by step: the bug report that saved the internet's address book

1. **Early 2008.** The researcher Dan Kaminsky found a flaw in DNS, the system that turns names such as `bank.example` into addresses. Attackers could have sent people to fake sites on a huge scale.
2. **The choice.** He did not publish. He called the people who write the software.
3. **The secret meeting.** In March, 16 experts met at Microsoft and agreed that everyone would release a fix on the same day.
4. **8 July 2008.** Microsoft, Cisco, Sun and others shipped their fixes together. Kaminsky asked people to patch first, and promised the details for August.
5. **The leak.** Details slipped out two weeks early. By then, many systems were already protected.

**What to copy:** a report is a tool for getting something fixed. Tell the owner first, make it easy to repeat, agree on a date, and only then tell the world.

## Code along: turn findings into a report

```python run want="# Harbour Clinic|1. [High] Customer sets the price"
findings = [
    {"title": "Old web server version", "level": "Medium", "fix": "Upgrade Apache"},
    {"title": "Customer sets the price", "level": "High", "fix": "Use the server catalog"},
    {"title": "Missing security header", "level": "Low", "fix": "Add a CSP"},
]
order = {"High": 0, "Medium": 1, "Low": 2}
findings.sort(key=lambda f: order[f["level"]])

lines = ["# Harbour Clinic: security test", ""]
for number, f in enumerate(findings, start=1):
    lines.append(f"{number}. [{f['level']}] {f['title']}. Fix: {f['fix']}.")
high = sum(1 for f in findings if f["level"] == "High")
lines.append("")
lines.append(f"{high} of {len(findings)} findings need attention this week.")

print("\n".join(lines))
```

**Line by line:** `lambda` is a tiny function without a name, used here to say what to sort by. `"\n".join(lines)` glues the lines together with line breaks.

**Try it:** add an `"evidence"` field and print it under each finding. A finding without evidence is an opinion.

## Your resume package

You now have real artifacts. Suggested wording — each line is defensible because you *did* it:

- *Completed a 20-day advanced application-security program; delivered a full penetration-test and incident-response report against a simulated healthcare target.*
- *Discovered and remediated OWASP Top 10 web/API vulnerabilities (SQLi, XSS, IDOR/BOLA, SSRF, access control), verifying each fix by re-exploitation.*
- *Hardened a payment checkout against price tampering, coupon abuse, webhook forgery, double-charge races and refund abuse; reduced PCI DSS scope via tokenization.*
- *Implemented data-protection controls: tokenization, envelope encryption, KMS key rotation, and 3-2-1 tested backups; mapped GDPR data-subject workflows.*
- *Threat-modeled and security-reviewed LLM/RAG features against the OWASP LLM Top 10 (prompt injection, excessive agency, data poisoning) and designed guardrails.*
- *Built detection-as-code (SIEM rules mapped to MITRE ATT&CK) and led incident response (NIST 800-61) from detection to recovery.*

Put the sanitised report, the AI review, and your lab notebook in a portfolio repo. In interviews, walk through one finding end to end — attack, impact, fix, retest. That story is what gets you hired.

## Where to go next

Map this to a certification if you want the badge: CompTIA Security+ (SY0-801) for breadth, then an offensive cert (e.g. a practical web/pentest one) to match the hands-on skills you built here. Keep a weekly habit on PortSwigger and TryHackMe so the skills stay sharp.

## Host it online (GitHub Pages)

The whole course is static. To publish your copy:

```bash
cd security-course
git init -b main && git add . && git commit -m "Security course"
```

Create an empty repo on github.com (your account), then:

```bash
git remote add origin https://github.com/YOUR-USERNAME/security-course.git
git push -u origin main
```

In the repo: **Settings → Pages → Source: deploy from branch `main` / root**. Your course is then live at `https://YOUR-USERNAME.github.io/security-course/`. The `README.md` explains the layout. (Keep the deliberately vulnerable labs as source only — never deploy them as running services.)

:::quiz
Q: What belongs in the executive summary?
* What happened, business impact, and the top few actions — in plain language
- Every payload and command
- CVSS vectors for each finding
- The raw logs
> Leaders act on impact and priorities; detail lives in findings and the appendix.
Q: You can show 1.94 GB left the finance server but not the exact records. Your report should:
* State the transfer as fact and flag record-level contents as needing more evidence
- Claim all patient data was stolen
- Omit the transfer
- Say nothing was taken
> Credibility comes from asserting only what the evidence supports.
Q: Across the findings, the strongest "root cause theme" is most useful because:
* It drives systemic fixes (e.g. enforce MFA, server-side authorization) rather than whack-a-mole
- It's shorter to write
- Managers prefer it
- It raises severity
> Themes fix classes of bugs; individual findings fix instances.
Q: Before deploying the course to GitHub Pages, what must you NOT do?
* Run the deliberately vulnerable labs as live services
- Include the README
- Push the day files
- Enable Pages
> The vulnerable apps are for localhost learning only; never expose them.
:::
