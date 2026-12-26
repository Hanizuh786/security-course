#!/usr/bin/env python3
"""Data-security lab: find exposed secrets, then protect data properly.

  python3 data_lab.py scan        find secrets and card data in a leaked dump
  python3 data_lab.py protect     mask + tokenize card data, keep a safe vault
  python3 data_lab.py envelope    show envelope encryption (DEK wrapped by KEK)

Everything is invented. Card numbers are the brands' published TEST numbers, and
the "keys" are fake. The point is to recognise exposure and apply the fix.
"""
import base64, hashlib, hmac, os, re, secrets, sys

# A fake "database export" of the kind that turns up in a public bucket.
LEAK = """\
-- harbour_clinic dump 2026-03-01
INSERT INTO config VALUES ('STRIPE_KEY','sk_live_51Hxx9Qff7Example0REAL0looking0KEY');
INSERT INTO config VALUES ('DB_PASSWORD','S3cr3t-Prod-Pw!');
INSERT INTO users VALUES (2,'amira','amira@harbour.example','$2b$12$abcd...hash');
INSERT INTO cards VALUES (2,'4242 4242 4242 4242','03/30','Amira K');
INSERT INTO cards VALUES (3,'5555 5555 5555 4444','11/29','Ben L');
# AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
# AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
note: backup token ghp_16CharsOrMoreExampleTokenValue1234567890
"""

PATTERNS = {
    "Stripe secret key": r"sk_live_[A-Za-z0-9]{10,}",
    "AWS access key id": r"AKIA[0-9A-Z]{16}",
    "AWS secret key": r"(?i)aws_secret_access_key=\S+",
    "GitHub token": r"ghp_[A-Za-z0-9]{36}",
    "Password in config": r"(?i)(db_password|password)['\",=\s]+\S+",
    "Card number (PAN)": r"\b(?:\d[ -]*?){13,16}\b",
}


def luhn_ok(pan):
    d = [int(c) for c in re.sub(r"\D", "", pan)][::-1]
    return sum(x if i % 2 == 0 else x * 2 - 9 * (x * 2 > 9) for i, x in enumerate(d)) % 10 == 0


def scan():
    print("Scanning a leaked database dump for secrets...\n")
    findings = 0
    for name, pat in PATTERNS.items():
        for m in re.findall(pat, LEAK):
            val = m if isinstance(m, str) else m[0]
            line = next(l for l in LEAK.splitlines() if val.split("=")[-1][:8] in l or val[:8] in l)
            extra = ""
            if name.startswith("Card"):
                if not luhn_ok(val):
                    continue
                extra = " [valid card syntax, Luhn ok]"
            findings += 1
            print(f"  {name:22}{extra}\n      {line.strip()[:72]}")
    print(f"\n{findings} secrets exposed. Every one must be rotated, not just deleted from the file.")
    print("A secret that reached a dump, a log or Git history is burned: assume someone copied it.")


def protect():
    print("Protecting card data so the app never stores a full number.\n")
    pans = ["4242 4242 4242 4242", "5555 5555 5555 4444"]
    # A real system keeps the vault in an HSM or a PCI-scoped service. Here: a local map.
    vault, pepper = {}, b"pretend-this-lives-in-an-HSM"
    print(f"{'stored for display':22}{'token (what the app DB keeps)':46}")
    for pan in pans:
        digits = re.sub(r"\D", "", pan)
        masked = "*" * (len(digits) - 4) + digits[-4:]
        token = "tok_" + hmac.new(pepper, digits.encode(), hashlib.sha256).hexdigest()[:24]
        vault[token] = pan  # only the vault can reverse it
        print(f"{masked:22}{token:46}")
    print("\nThe app database now holds tokens and last-4 only. A leak of it reveals no card.")
    print("Reversing a token needs the vault, which is scoped, logged and access-controlled.")
    print("This is how you shrink PCI DSS scope: most systems never see a real PAN.")


def envelope():
    print("Envelope encryption: a per-record data key (DEK), wrapped by a master key (KEK).\n")
    record = b"Patient: D. Silva  Diagnosis: ...  (sensitive)"
    kek = hashlib.sha256(b"master-key-in-a-KMS").digest()        # pretend KMS holds this
    dek = secrets.token_bytes(32)                                 # fresh per record

    def xor(data, key):  # stand-in cipher so the lab needs no extra library
        stream = b"".join(hashlib.sha256(key + i.to_bytes(4, "big")).digest()
                          for i in range((len(data) // 32) + 1))
        return bytes(a ^ b for a, b in zip(data, stream))

    ciphertext = xor(record, dek)
    wrapped_dek = xor(dek, kek)                                   # DEK never stored in clear
    print("  stored:   ciphertext =", base64.b64encode(ciphertext).decode()[:40], "...")
    print("  stored:   wrapped DEK =", base64.b64encode(wrapped_dek).decode()[:40], "...")
    print("  NOT stored: the KEK (it stays in the KMS)\n")
    dek2 = xor(wrapped_dek, kek)
    plain = xor(ciphertext, dek2)
    print("  decrypt:  unwrap DEK with KEK, then decrypt record ->", plain.decode())
    print("\n  Rotating the KEK re-wraps the small DEKs, not the whole dataset.")
    print("  (The XOR here is only to avoid a dependency. Real systems use AES-256-GCM.)")


if __name__ == "__main__":
    cmd = (sys.argv[1:] or ["scan"])[0]
    {"scan": scan, "protect": protect, "envelope": envelope}.get(cmd, lambda: print(__doc__))()
