#!/usr/bin/env python3
"""Module 4: why fast unsalted hashes fail and slow salted ones hold up."""
import hashlib, os, time

WORDLIST = ["123456", "password", "qwerty", "letmein", "Summer2026!", "dragon", "harbour1"]
PEOPLE = {"amira": "Summer2026!", "ben": "harbour1", "chen": "Summer2026!", "dina": "vK9#tully-Marsh-42"}

print("1) Unsalted SHA-256. Equal passwords give equal hashes:")
leak = {u: hashlib.sha256(p.encode()).hexdigest() for u, p in PEOPLE.items()}
for u, h in leak.items():
    print(f"   {u:6} {h[:24]}...")
table = {hashlib.sha256(w.encode()).hexdigest(): w for w in WORDLIST}
print("   One small lookup table recovers:", {u: table[h] for u, h in leak.items() if h in table})

print("\n2) Salted scrypt. Equal passwords no longer match:")
for u, p in PEOPLE.items():
    salt = os.urandom(16)
    print(f"   {u:6} salt={salt.hex()[:12]}... hash={hashlib.scrypt(p.encode(), salt=salt, n=2**14, r=8, p=1).hex()[:24]}...")

print("\n3) Cost of one guess on this computer (one core):")
n = 200_000
t = time.perf_counter()
for _ in range(n):
    hashlib.sha256(b"guess").digest()
fast = n / (time.perf_counter() - t)
n = 20
t = time.perf_counter()
for _ in range(n):
    hashlib.scrypt(b"guess", salt=b"0" * 16, n=2**14, r=8, p=1)
slow = n / (time.perf_counter() - t)
print(f"   SHA-256: {fast:>12,.0f} guesses/second")
print(f"   scrypt : {slow:>12,.0f} guesses/second   ({fast / slow:,.0f} times slower for the attacker)")
