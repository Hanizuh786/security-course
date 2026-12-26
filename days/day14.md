# Day 14 — Data security II: protect, tokenize, comply

> Track: Data · Time: 3–4 hours · Builds: tokenization/masking + tested encrypted backup

## In plain words

A cloakroom takes your coat and gives you a ticket. If somebody steals the ticket stubs, they have paper, not coats. **Tokenization** does that with card numbers.

And backups are a fire drill. Having a plan on the wall is not the same as having walked down the stairs.

:::sim tokens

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

## Real case, step by step: five backup methods, none of them working

1. **31 January 2017, late evening.** GitLab, which stores code for thousands of teams, was slow. An engineer had been working on the database for hours.
2. **The slip.** They wanted to empty the *spare* database server. The window they typed in belonged to the *live* one. They noticed within a second or two. About 300 gigabytes had already shrunk to 4.5.
3. **The backups.** Automatic dumps had been failing silently because of a version mismatch, and the warning emails were being rejected. Other methods were not switched on, or did not cover the database.
4. **The rescue.** By luck, someone had made a copy by hand about six hours earlier, for a test.
5. **The honesty.** GitLab streamed the repair live on video and published a full account without blaming the engineer. About six hours of new data was lost, including some 5,000 projects.

**What to copy:** make live and spare systems look different on screen. Get an alarm when a backup does **not** arrive. Restore one every month and time it.

## Code along: tokenise, then prove a restore

```python run want="shop keeps|restore verified: True"
import hashlib, secrets

vault = {}                                  # separate, locked, watched

def tokenise(card):
    token = "tok_" + secrets.token_hex(8)
    vault[token] = card
    return {"token": token, "last4": card[-4:]}

row = tokenise("4242424242424242")          # a published test number
print("shop keeps:", row)

# Backups: a fingerprint proves that the copy is identical.
def fingerprint(data):
    return hashlib.sha256(repr(sorted(data.items())).encode()).hexdigest()

records = {"1": "patient 1", "2": "patient 2"}
before = fingerprint(records)
backup = dict(records)                      # make the copy
records.clear()                             # disaster
records = dict(backup)                      # restore
print("restore verified:", fingerprint(records) == before)
```

**Line by line:** `card[-4:]` takes the last four characters. `secrets.token_hex` makes random text that cannot be guessed. The token is **not** a scrambled card number, so there is nothing to unscramble.

**Try it:** damage one record in the backup before restoring. Does the last line notice?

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
