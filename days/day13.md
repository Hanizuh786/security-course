# Day 13 — Data security I: how data gets stolen

> Track: Data · Time: 3 hours · Builds: secret/PAN scanning + envelope encryption

## Learn

Payments are one target; the broader prize is **data** — cards, customer PII, patient records, credentials. Today you learn the ways data actually leaves an organisation, so tomorrow you can block them.

**The common exfiltration paths:**
- **Exposed datastores** — a database or Elasticsearch/Mongo open to the internet with no auth; a public S3 bucket.
- **Leaky APIs** — the Day 8 IDOR/BOLA, or an endpoint returning more fields than the UI shows (overexposure). The API returns `ssn` and `password_hash` even though the page shows a name.
- **Stolen backups** — an unencrypted DB dump on a laptop, in a bucket, or in CI artifacts.
- **Secrets in code / logs / history** — keys that unlock everything else (Day 10).
- **Over-collection and over-retention** — you can't lose data you never stored or already deleted.

**Data states** (defend each):
- **At rest** — on disk → encryption + key management (today, Lab 2).
- **In transit** — on the wire → TLS everywhere (Day 4).
- **In use** — in memory → hardest; minimise, mask in UI/logs.

**Classification** drives everything: public, internal, confidential, restricted (PII/PHI/PCI). You can't protect what you haven't labelled.

> **Real case: exposed databases.** Year after year, unauthenticated, internet-facing databases and misconfigured buckets leak hundreds of millions of records (reported for companies across retail, health and tech). No exploit needed — just a search engine for open services. **Lesson:** the cheapest breach is the one where you simply left the door open.

## Lab 1 — find what's exposed

```bash
cd security-course/labs
python3 data_lab.py scan
```

It flags Stripe/AWS/GitHub keys, a DB password, and valid-Luhn card numbers in a leaked dump — and reminds you that detection means **rotate**, not just delete. Then scan something of your own for over-exposed API responses: open your app's network tab and list any field returned to the client that the UI never displays. Each is a leak waiting for an attacker who reads JSON.

## Lab 2 — encrypt at rest properly (envelope encryption)

```bash
python3 data_lab.py envelope
```

```text
Envelope encryption: a per-record data key (DEK), wrapped by a master key (KEK).
  stored:   ciphertext = ...
  stored:   wrapped DEK = ...
  NOT stored: the KEK (it stays in the KMS)
  decrypt:  unwrap DEK with KEK, then decrypt record -> Patient: D. Silva ...
```

The pattern every cloud KMS uses: a **data key** encrypts the record; a **master key** (held in a KMS/HSM, never on your server) encrypts the data key. Rotating the master key re-wraps small keys, not the whole dataset. You now understand "encrypted at rest" as more than a checkbox.

## Resume line

> *Identify data-exfiltration paths (exposed datastores, overexposed APIs, unencrypted backups, leaked secrets) and classify data by sensitivity across its at-rest, in-transit and in-use states.*

:::quiz
Q: An API returns `password_hash` and `ssn` in JSON though the UI shows neither. What is this?
* Excessive data exposure (a leaky API)
- SSRF
- CSRF
- Misconfiguration only
> The client receives far more than it needs; attackers read the raw response.
Q: In envelope encryption, what is NOT stored alongside the data?
- The ciphertext
- The wrapped data key
* The master key (KEK)
- The record id
> The KEK stays in the KMS/HSM; only the wrapped DEK and ciphertext are stored.
Q: You find card numbers in an old backup on a laptop. First priority?
- Delete the file
* Treat as a data-breach incident: contain, assess scope, follow notification duties
- Encrypt the laptop
- Ignore if old
> Assume exposure; the response process (Day 19) applies, not just cleanup.
Q: Which single practice most reduces breach impact before any attacker shows up?
- Longer passwords
* Collect and retain less data (minimisation)
- More dashboards
- Bigger logs
> You can't lose what you never stored or already deleted.
:::
