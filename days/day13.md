# Day 13 — Data security I: how data gets stolen

> Track: Data · Time: 3 hours · Builds: secret/PAN scanning + envelope encryption

## In plain words

Most stolen data is not taken in a clever break-in. It is found lying around: a copy nobody deleted, a folder shared with "anyone with the link", an app that sends more than it shows.

So the first question is never "how do we encrypt it?". It is "why do we still have it?".

:::sim envelope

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

## Real case, step by step: one link, 38 terabytes

1. **The good intention.** Microsoft's AI researchers shared training data publicly on GitHub, with a link to a storage account.
2. **The mistake.** The link was meant to open one folder. It opened the *whole* account. It also allowed changes, not only reading.
3. **What was inside.** 38 terabytes, including backups of two employees' computers, with passwords, private keys and over 30,000 internal chat messages.
4. **How long.** The link dates from 2020. When its end date came closer, it was extended to 2051.
5. **June 2023.** The security company Wiz found it during a routine search for exposed storage and reported it. Microsoft switched it off two days later and said that no customer data was exposed.

**What to copy:** share the smallest thing, read-only, for days and not decades. And look for your own open links before somebody else does.

## Code along: send only what the screen needs

```python run want="{'name': 'D. Silva', 'next_visit': 'Monday 09:30'}|leaked fields: 3"
patient = {
    "name": "D. Silva",
    "next_visit": "Monday 09:30",
    "date_of_birth": "1984-02-11",
    "insurance_no": "QQ 12 34 56 C",
    "password_hash": "scrypt$9f2c...",
}

SHOWN = ["name", "next_visit"]

def reply_for_screen(record):
    return {field: record[field] for field in SHOWN}

print(reply_for_screen(patient))
print("leaked fields:", len(patient) - len(SHOWN), "if we had sent everything")
```

**Line by line:** the part in curly brackets builds a new dictionary from a list of **allowed** fields. Listing what may go out is safer than listing what may not: when somebody adds a new secret field next year, it stays inside by default.

**Try it:** add a `"diagnosis"` field to the patient. Check that it does not appear in the reply.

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
