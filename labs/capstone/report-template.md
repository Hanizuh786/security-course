# Security Assessment & Incident Report — Harbour Clinic

**Author:** <your name>  ·  **Date:** <date>  ·  **Classification:** Confidential

> Sample engagement against a *simulated* target built for training. All hosts, people and
> addresses are invented; addresses use documentation-only ranges (RFC 5737). No real system
> was tested. Replace this note with your real scope and authorisation before using as a model.

---

## 1. Executive summary
_Half a page, plain language. What happened, the business impact, and the top 3 actions._

- **What happened:** …
- **Business impact:** …
- **Top actions:** 1) Enforce MFA on remote access. 2) … 3) …

## 2. Scope & methodology
- **In scope:** finance server breach investigation; clinic web portal; payment checkout.
- **Rules of engagement:** authorised dates, contacts, data handling.
- **Method:** reconnaissance → scanning/enumeration → exploitation (attack-and-fix) → log-based IR.

## 3. Incident timeline (finance server)
_From `m13_timeline.py … capstone`. State what the evidence proves and what it does not._

| Time (UTC) | Source | Event |
|---|---|---|
| … | vpn | … |

**Proven:** …  **Not proven without further evidence:** …

## 4. Findings (ranked by risk)

### F-01 — <title>
- **Severity:** <Critical/High/…> — _reasoning (exposure × likelihood × impact), not raw CVSS_
- **Evidence:** command, response, timestamp
- **Business impact:** …
- **Remediation:** …
- **Retest:** result after fix

_(repeat per finding: SQLi, XSS, IDOR/BOLA, price tampering, coupon abuse, webhook forgery,
double-charge, refund abuse, exposed secrets, AI feature risks …)_

## 5. Root cause & themes
- Theme A: missing MFA on remote access.
- Theme B: client-trusted values (price/amount).
- Theme C: missing per-object authorization.

## 6. Remediation roadmap
| Priority | Action | Finding(s) |
|---|---|---|
| Now (48h) | … | … |
| Weeks | … | … |
| Later | … | … |

## 7. Appendix
Commands, payloads, raw evidence, full retest log.
