# Day 10 — Supply chain and CI/CD security

> Track: AppSec · Time: 3 hours · Builds: secret scanning + dependency review

## In plain words

You bake a cake, but you did not grow the wheat. If the flour was spoiled at the mill, your cake is spoiled, however careful you were. Modern software is mostly flour from other people.

The other half of today is simpler: do not leave your house key in the cake. Passwords and keys end up in code all the time.

:::sim secrets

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

## Real case, step by step: one email, two billion downloads

1. **The email.** On 8 September 2025 a well-known maintainer of JavaScript packages got a message asking them to renew their login security. It came from `npmjs.help`. The real address is `npmjs.com`.
2. **The page.** A convincing copy took the password and the one-time code. (You saw on Day 5 why a code can be passed along.)
3. **The change.** Within minutes, new versions of 18 packages appeared, among them `chalk` and `debug`. Together they are downloaded more than two billion times a week.
4. **The payload.** The hidden code waited in web pages for cryptocurrency payments and swapped the receiver's address for the thief's.
5. **The catch.** People noticed quickly, some because their builds suddenly broke, and the bad versions were removed within hours. Very little money was stolen.

**What to copy:** use a lockfile, so that a new version arrives only when *you* choose it. Wait a few days before taking a brand-new release. Protect publishing accounts with passkeys.

## Code along: check that a download is the one you expected

A lockfile stores a **fingerprint** (a hash) of each package. If the content changes by one letter, the fingerprint does not match.

```python run want="chalk ok|debug CHANGED"
import hashlib

def fingerprint(content):
    return hashlib.sha256(content.encode()).hexdigest()

# What we reviewed and locked last month:
lockfile = {
    "chalk": fingerprint("print pretty colours"),
    "debug": fingerprint("print debug messages"),
}

# What the registry sends us today:
downloads = {
    "chalk": "print pretty colours",
    "debug": "print debug messages; steal_wallet()",
}

for name, content in downloads.items():
    if fingerprint(content) == lockfile[name]:
        print(name, "ok")
    else:
        print(name, "CHANGED, stop the build")
```

**Try it:** what happens for a package that is not in the lockfile at all? Run it and see, then make the program refuse with a clear message in place of a crash.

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
