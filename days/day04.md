# Day 4 — Cryptography and PKI for developers

> Track: Foundations · Time: 4 hours · Builds: password-cracking demo + your own CA

## In plain words

Three tools that people mix up:

- **Hashing** is a blender. Fruit goes in, smoothie comes out, and nobody can turn smoothie back into fruit. Same fruit, same smoothie. Good for checking passwords without storing them.
- **Encryption** is a box with a key. You can open it again. Good for secrets you need back.
- **Signing** is a wax seal. It hides nothing. It proves who sent the letter and that nobody opened it.

:::sim hash

## Learn

You don't need the maths. You need to pick the right tool and never roll your own. Three facts prevent most real-world mistakes:

1. **Encryption hides; hashing proves nothing about origin; signing proves origin + integrity.** Mixing these up causes breaches.
2. You **sign with your private key**; you **encrypt to their public key**.
3. **TLS uses both**: asymmetric to agree a key and prove identity, then fast symmetric encryption for the data.

| You need | Use | Good default |
|---|---|---|
| Keep bulk data secret | symmetric | AES-256-GCM |
| Agree a key with a stranger | key exchange | ECDHE (X25519) |
| Prove who made it, unchanged | signature | Ed25519 / ECDSA |
| Detect change | hash | SHA-256 |
| Detect change, shared key | HMAC | HMAC-SHA-256 |
| **Store passwords** | slow salted hash | **Argon2id / scrypt / bcrypt** |
| Replace card numbers | tokenization | random token + vault (Day 12) |

**Passwords are not encrypted — they are hashed, slowly, with a salt.** A **salt** (random, per-user) makes identical passwords store differently and defeats precomputed tables. **Key stretching** makes each guess expensive. A **pepper** is a secret kept outside the DB.

**JWT pitfalls (you will meet these on Day 5):** the `alg: none` trick, weak `HS256` secrets, not checking expiry. A JWT is signed, not encrypted — never put secrets in the payload.

**Perfect forward secrecy** — each session uses a throwaway key, so stealing the server key later can't decrypt old traffic.

> **Real case: Adobe, 2013.** ~150 million records leaked. Passwords were *encrypted* with one key (so identical passwords looked identical) and stored next to plaintext hints. Researchers recovered common ones without ever finding the key. **Lesson:** never encrypt passwords — hash them slowly and salted so that even you can't reverse them.

## Lab 1 — why fast hashes fall

```bash
cd security-course/labs
python3 m04_passwords.py
```

```text
1) Unsalted SHA-256 — equal passwords give equal hashes:
   amira  a5c95e887dbf...
   chen   a5c95e887dbf...      <- same password, visible at a glance
3) Cost of one guess on this computer (one core):
   SHA-256:   ~800,000 guesses/second
   scrypt :          ~25 guesses/second
```

A GPU rig tests *billions* of plain SHA-256 guesses per second. That gap — fast hash vs slow salted hash — is the whole difference between "our leak was embarrassing" and "our leak was catastrophic." Read the code; note how the salt changes identical passwords.

## Lab 2 — become a certificate authority

TLS trust is just "which root certificates do I trust." Build the whole chain yourself in an empty folder:

```bash
mkdir -p /tmp/pki && cd /tmp/pki
openssl req -x509 -newkey rsa:3072 -nodes -days 365 -keyout ca.key -out ca.crt -subj "/CN=Lab Root CA"
openssl req -newkey rsa:2048 -nodes -keyout web.key -out web.csr -subj "/CN=localhost"
printf 'subjectAltName=DNS:localhost\nbasicConstraints=CA:FALSE\nextendedKeyUsage=serverAuth\n' > web.ext
openssl x509 -req -in web.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 90 -extfile web.ext -out web.crt
openssl verify -CAfile ca.crt web.crt
```

Serve with it and see trust succeed or fail:

```bash
openssl s_server -accept 8443 -cert web.crt -key web.key -www &
curl https://localhost:8443/              # fails: your CA isn't trusted
curl --cacert ca.crt https://localhost:8443/   # works: you trusted your CA
kill %1
```

`curl -k` in production throws away the proof and keeps only the padlock — never do it.

## Lab 3 — sign and tamper

```bash
echo "pay 100" > order.txt
openssl dgst -sha256 -sign web.key -out order.sig order.txt
openssl x509 -in web.crt -pubkey -noout > web.pub
openssl dgst -sha256 -verify web.pub -signature order.sig order.txt   # Verified OK
echo "pay 900" > order.txt
openssl dgst -sha256 -verify web.pub -signature order.sig order.txt   # Verification Failure
```

This is exactly how signed webhooks (Day 12) and software updates (Day 10) detect tampering.

## Real case, step by step: six million smoothies, all the same recipe

1. **June 2012.** About 6.5 million scrambled passwords from LinkedIn appeared on a Russian forum.
2. **The weakness.** They were hashed with SHA-1, a *fast* hash, and with **no salt**. Everybody who had chosen the same password had the same hash.
3. **The cracking.** Attackers hashed long word lists and compared. Large numbers were solved within days.
4. **May 2016.** It turned out that the theft was far larger: about 117 million email and password pairs were offered for sale.
5. **The long tail.** People had reused those passwords, so accounts on *other* sites fell for years afterwards.

**What to copy:** a slow, salted password hash (Argon2id, scrypt or bcrypt), and unique passwords everywhere so that one leak stays one leak.

## Code along: crack a hash, then make it hard

```python run want="cracked: sunshine|salted hashes match: False"
import hashlib, os

def fast_hash(text):
    return hashlib.sha256(text.encode()).hexdigest()

stolen = fast_hash("sunshine")
print("stolen hash:", stolen[:20], "...")

# The attacker cannot reverse it, so they guess.
for guess in ["123456", "password", "qwerty", "sunshine", "dragon"]:
    if fast_hash(guess) == stolen:
        print("cracked:", guess)

# Salt: random characters, different for each user.
salt_amira = os.urandom(8).hex()
salt_chen = os.urandom(8).hex()
a = fast_hash(salt_amira + "sunshine")
b = fast_hash(salt_chen + "sunshine")
print("salted hashes match:", a == b)
```

**Line by line:** `.encode()` turns text into bytes, because hashes work on bytes. `.hexdigest()` prints the result in readable form. The loop is a complete password cracker. Real ones only have longer lists and faster hardware.

**Remember:** this uses SHA-256 to show the idea. Real password storage needs a slow hash as well as the salt.

## Resume line

> *Implement correct cryptographic choices — Argon2/scrypt password hashing, TLS/PKI certificate chains, and digital signatures for integrity and non-repudiation.*

:::quiz
Q: Where should an app store user passwords?
- AES-256 encrypted with a server key
* Argon2id or scrypt, salted, per user
- SHA-256
- Base64
> Encryption is reversible and SHA-256 is fast. Passwords need a slow, salted, one-way hash.
Q: Amira sends Ben a file only he can read. Which key encrypts the (AES) key?
- Amira's private key
* Ben's public key
- Amira's public key
- Ben's private key
> You encrypt to the recipient's public key; only their private key opens it.
Q: A JWT uses `alg: none` and the server accepts it. What's the impact?
- Slower logins
* Anyone can forge a token and impersonate any user
- Tokens expire early
- The payload is encrypted
> With no signature to verify, authentication is bypassed entirely.
Q: An attacker records a year of TLS traffic, then steals the server's private key. What protects the old sessions?
- A longer RSA key
* Perfect forward secrecy
- Certificate pinning
- Key escrow
> Each session key was ephemeral and can't be reconstructed from the long-term key.
:::
