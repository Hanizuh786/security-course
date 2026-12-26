#!/usr/bin/env python3
"""Check your capstone findings. Answers are stored as hashes, so no spoilers here."""
import hashlib

QUESTIONS = [
    ("Which user account was taken over?", "9d803e45f23b20dd"),
    ("Which look-alike domain did that user visit?", "1fa8244ee4a5bfbd"),
    ("Which address did the attacker sign in from?", "762febc70612842f"),
    ("How many MFA prompts were refused before one was approved? (number)", "b7d5305608ee21a6"),
    ("Which server was entered next?", "781ef8f60576e62d"),
    ("Which local account was used on that server?", "8c452615a1f269ec"),
    ("Which domain received the beacons?", "fd6686177534dd58"),
    ("Which domain received the stolen data?", "43350414f361a4fd"),
]
score = 0
for q, want in QUESTIONS:
    try:
        ans = input(q + " ").strip().lower()
    except EOFError:
        break
    ok = hashlib.sha256(("harbour:" + ans).encode()).hexdigest()[:16] == want
    score += ok
    print("   correct" if ok else "   not yet, look again")
print(f"\n{score}/{len(QUESTIONS)}")
