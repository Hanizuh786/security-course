# Day 15 — Cloud and infrastructure security

> Track: Infrastructure · Time: 3–4 hours · Builds: firewall ACL tests + risk-based vuln prioritisation

## Learn

Your app runs on infrastructure, and most "cloud breaches" are **misconfigurations**, not kernel exploits. The shared-responsibility model: the provider secures the cloud; **you** secure what you put in it — identity, network, data, config.

**IAM is the new perimeter.** The biggest cloud risks:
- **Over-privileged roles** — the Capital One pattern (Day 9): SSRF + a role allowed to read everything = breach. Grant least privilege; avoid wildcards (`*`) in policies.
- **The metadata endpoint** — `169.254.169.254`. Require IMDSv2; block app SSRF to it.
- **Public storage** — buckets open to the world. Default to private; detect drift.
- **Long-lived keys** — prefer short-lived, role-based credentials.

**Network segmentation.** Flat networks let one foothold reach everything. Segment by trust zone; default-deny; a jump host for admin; first-match-wins ACLs (order matters — a broad early `allow` silently defeats later `deny`s). This is also how you keep payment and patient systems isolated (Days 12–14) and OT/IoT away from the office (recon on Day 2).

**Hardening & IaC.** Baselines (CIS Benchmarks), minimal images, no default creds, patching. Scan Infrastructure-as-Code (Terraform) before deploy — a public bucket caught in a pull request costs nothing; caught in production it's a headline.

**Risk-based vulnerability management.** You can't patch everything now. Order by real risk: **exploited-in-the-wild (KEV) + internet-facing** first, then likely (**EPSS**) or high-value, then the rest. CVSS is an input, not the order.

> **Real case: Capital One, 2019 (the other half).** The breach needed two things: an SSRF *and* a role permitted to read 100M records. Either control — blocking metadata SSRF or scoping the role — would have stopped it. Defence in depth means an attacker must beat several controls, not one.

## Lab 1 — firewall rules as testable code

```bash
cd security-course/labs
python3 m08_acl.py m08_rules_bad.csv
python3 m08_acl.py m08_rules_good.csv
```

The "bad" rules fail several intent tests because a broad early rule (`allow any → 10.20.40.0/24`) overrides later denies — first match wins. The "good" set puts the deny first and scopes each allow. Open both CSVs and the script; this is exactly how a security-group review works.

## Lab 2 — prioritise like a real team

```bash
python3 m10_prioritise.py
```

```text
By CVSS alone: F1 > F3 > F6 > F4 ...
By risk:
  F1  fix within 48 hours   VPN RCE               exploited now and reachable
  F4  fix within 48 hours   MFT auth bypass       exploited now and reachable
  F3  fix within 30 days    print-server RCE      severe but less exposed
```

Note how a 9.8 internal printer drops below an 8.1 internet-facing, actively-exploited bug. Read `m10_prioritise.py` and change the policy thresholds to match an org you know.

## Lab (online, optional)

[flaws.cloud](http://flaws.cloud) — a free, legal, guided AWS misconfiguration walkthrough (public buckets, metadata, over-broad policies). The best hands-on cloud lab that costs nothing.

## Resume line

> *Harden cloud infrastructure: least-privilege IAM, metadata/SSRF protection, private storage, network segmentation with reviewed ACLs, IaC scanning, and KEV/EPSS risk-based vulnerability prioritisation.*

:::quiz
Q: An SSRF reaches the metadata endpoint and steals a role that can read all storage. Which extra control would independently have stopped the breach?
* Scoping the role to least privilege
- A longer TLS key
- Rate limiting the API
- Rotating the TLS cert
> Either blocking metadata SSRF or least-privilege on the role stops it — defence in depth.
Q: A firewall ruleset has `allow any→subnet` before `deny guest→subnet`. What happens?
* The broad allow wins (first match); the deny never applies
- The deny wins
- Both apply
- It errors
> Order matters: first match wins. Specific denies must precede broad allows.
Q: Two findings: CVSS 9.8 on an internal printer, CVSS 8.1 internet-facing and in CISA KEV. Patch order?
- Printer first (higher CVSS)
* The 8.1 first — exploited in the wild and exposed
- Together
- Neither until next cycle
> Real risk = exploitability × exposure × impact, not CVSS alone.
Q: What's the single biggest category of cloud breaches?
- Zero-day kernel exploits
* Misconfiguration (public storage, over-broad IAM)
- DDoS
- Physical theft
> Most cloud incidents are things left open or over-permissioned, not novel exploits.
:::
