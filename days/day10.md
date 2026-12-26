# Day 10 — Supply chain and CI/CD security

> Track: AppSec · Time: 3 hours · Builds: secret scanning + dependency review

## Learn

**Software supply chain failures are A03 in the OWASP Top 10:2025 — brand new and straight to #3.** The reason: you write maybe 10% of the code you ship. The rest is dependencies, base images, build tools and CI plugins. Attackers noticed.

The links in your chain, each an attack point:
- **Dependencies** — a malicious or hijacked npm/PyPI package (typosquatting, account takeover, a maintainer going rogue).
- **Transitive dependencies** — the libraries your libraries pull in.
- **Build system / CI** — a poisoned GitHub Action, a leaked `CI` token, a compromised runner.
- **Artifacts & distribution** — an unsigned release, a tampered container image.
- **Secrets in the pipeline** — keys in `.env`, in CI logs, in Git history.

**Defences:**
- **Pin and lock** versions (`package-lock.json`, hashes). Review what you add.
- **SCA** (software composition analysis) — scan dependencies for known CVEs (`npm audit`, `pip-audit`, Dependabot, Trivy).
- **SBOM** — a software bill of materials listing everything you ship, so when the next Log4Shell lands you know in minutes if you're affected.
- **Secret scanning** — block commits that contain keys (gitleaks, trufflehog, GitHub push protection).
- **Sign artifacts** (Sigstore/cosign) and verify them before deploy.
- **Least privilege in CI** — short-lived, scoped tokens.

> **Real cases.** *SolarWinds, 2020* — attackers hid a backdoor in a **signed** update; 18,000 orgs installed it. A signature proves *who built it*, not that the build was clean. *Log4Shell, 2021* — one logging library's flaw (CVE-2021-44228) put millions of apps at risk overnight; orgs with an SBOM found their exposure fastest. *XZ Utils, 2024* — a two-year social-engineering campaign nearly backdoored SSH across Linux.

## Lab 1 — scan for leaked secrets

The data-security lab includes a realistic leaked dump. Scan it:

```bash
cd security-course/labs
python3 data_lab.py scan
```

```text
  Stripe secret key     sk_live_...
  AWS access key id     AKIA...
  GitHub token          ghp_...
  Password in config    DB_PASSWORD=...
7 secrets exposed. Every one must be rotated, not just deleted.
```

The key lesson: a secret that reached a dump, a log, or Git history is **burned** — deleting the line is not enough, you must **rotate** it. Now scan your *own* Git history:

```bash
git log -p | grep -iE "api[_-]?key|secret|password|token|AKIA|sk_live" | head
```

If anything turns up, rotate it today and move it to a secrets manager / environment variable.

## Lab 2 — dependency review

On a real project of yours:

```bash
npm audit --omit=dev        # or: pip-audit
```

Pick the highest finding and write a one-paragraph triage: is the vulnerable function actually reachable in your code? What's the fix version? That reachability judgement is what turns a scary list into an action plan.

## Resume line

> *Secure the software supply chain and CI/CD: dependency scanning (SCA), SBOM generation, secret scanning with rotation, and signed, least-privilege build pipelines.*

:::quiz
Q: A dependency's maintainer account is hijacked and ships malware in a patch release. Which OWASP 2025 category?
- Injection
* Software supply chain failures (A03)
- Misconfiguration
- Cryptographic failures
> The compromise reaches you through a component you trust.
Q: You find a live API key in Git history from 6 months ago. What's required?
- Delete the commit
- Add it to .gitignore
* Rotate (revoke + reissue) the key, then purge history
- Nothing, it's old
> Assume it was copied. Deleting the line doesn't un-leak it; rotation does.
Q: What does an SBOM give you when the next Log4Shell drops?
- Faster builds
* An instant inventory of whether and where you use the affected component
- Encryption of dependencies
- A signed release
> You can answer "are we affected?" in minutes instead of days.
Q: A signed vendor update contained a backdoor (SolarWinds). What does the signature actually prove?
- The code is safe
* Who built/published it, and that it wasn't altered after signing
- It passed security testing
- It has no CVEs
> Integrity and origin — not cleanliness of the source.
:::
