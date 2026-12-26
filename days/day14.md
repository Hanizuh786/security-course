# Day 14 — Data security II: protect, tokenize, comply

> Track: Data · Time: 3–4 hours · Builds: tokenization/masking + tested encrypted backup

## Learn

Yesterday you saw how data leaks. Today you make a leak worthless.

**Tokenization vs masking vs encryption** — know when to use which:
- **Encryption** — reversible with a key. For data you must get back in full (card to charge later, document contents).
- **Tokenization** — replace the value with a random token; the real value lives in a separate, locked **vault**. For card numbers: your app DB stores `tok_…` and `last4`, never the PAN. A leak of the app DB reveals no cards. This is the backbone of PCI scope reduction (Day 12).
- **Masking** — show only part (`**** 4242`) in UIs and logs. Not a storage control — a display control.
- **Hashing** — one-way, for comparison only (passwords, dedup).

**Key management** is where encryption lives or dies: separate keys from data, use a KMS/HSM, rotate on a schedule and after any suspected exposure, and control who can call "decrypt" (and log every call). Envelope encryption (Day 13) makes rotation cheap.

**Access control for data:** least privilege, row-level security, just-in-time access, and separation so one compromised service can't read everything.

**Backups that actually save you:** the **3-2-1** rule (3 copies, 2 media, 1 offsite), **encrypted**, **immutable/offline** (so ransomware can't encrypt your backups too), and — the step everyone skips — **tested restores**. An untested backup is a hope, not a control.

**Privacy / GDPR, the developer's slice:** lawful basis, data minimisation, purpose limitation, storage limitation (retention), data-subject rights (access, deletion/erasure, portability), breach notification (often 72 hours), and privacy by design. These turn into real tickets: a "delete my account" endpoint that truly erases, an export endpoint, a retention job.

## Lab 1 — tokenize and mask card data

```bash
cd security-course/labs
python3 data_lab.py protect
```

```text
stored for display    token (what the app DB keeps)
************4242      tok_0f50f1ea58189574a27d0cd3
************4444      tok_9084d2f905cef264ec98c56b
```

The app database now holds only tokens and last-4; reversing a token requires the vault. Read the code: masking is for display, tokenization is for storage, and the two together mean a DB leak exposes no card.

## Lab 2 — an encrypted backup you can actually restore

```bash
mkdir -p /tmp/dr && cd /tmp/dr && mkdir records
for i in 1 2 3; do echo "patient $i" > records/$i.txt; done
(cd records && shasum -a 256 *.txt) > before.sha256
openssl rand -hex 32 > backup.key
tar czf - records | openssl enc -aes-256-cbc -pbkdf2 -salt -pass file:backup.key -out records.tgz.enc
rm -r records
openssl enc -d -aes-256-cbc -pbkdf2 -pass file:backup.key -in records.tgz.enc | tar xzf -
(cd records && shasum -a 256 -c ../before.sha256)   # OK OK OK = verified restore
```

Three `OK` lines prove the restore is byte-identical. Note that the backup is useless without the key — so the key's storage and rotation is now part of your DR plan.

## Resume line

> *Protect sensitive data with tokenization, field masking, envelope encryption and KMS-based key rotation; implement 3-2-1 immutable, tested backups and GDPR data-subject workflows (erasure, export, retention).*

:::quiz
Q: Your app must store cards to charge later but must minimise PCI scope. Best approach?
* Tokenize via the provider; store only token + last4, PAN in a scoped vault
- AES-encrypt the PAN in the app DB
- Mask the PAN to last4 and store the rest
- Hash the PAN
> Tokenization keeps the PAN out of your systems entirely; a DB leak reveals nothing.
Q: Ransomware encrypts your servers AND your connected backups. Which property would have saved you?
- Bigger backups
* Immutable/offline backups (can't be altered or encrypted by the attacker)
- Faster backups
- Encrypted backups
> Encryption doesn't stop re-encryption. Immutability/offline copies do.
Q: Masking (`**** 4242`) is primarily a control for data in which state?
- At rest
- In transit
* In use / display (UIs and logs)
- In backups
> Masking limits what's shown; it isn't a storage protection.
Q: A user invokes GDPR "right to erasure." What must your deletion actually cover?
- Only the main table row
* The data across systems, backups policy and logs, per your retention rules
- Just hide the account
- Nothing if they're inactive
> Erasure is a cross-system obligation, handled through documented retention/deletion processes.
:::
