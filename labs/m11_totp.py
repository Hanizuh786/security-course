#!/usr/bin/env python3
"""Module 11: how authenticator-app codes work (RFC 6238), in a few lines.

  python3 m11_totp.py          show the current code for a practice secret
  python3 m11_totp.py --test   check against the RFC's published test values
"""
import base64, hashlib, hmac, struct, sys, time


def totp(secret, at=None, step=30, digits=6):
    counter = int((time.time() if at is None else at) // step)
    mac = hmac.new(secret, struct.pack(">Q", counter), hashlib.sha1).digest()
    pos = mac[-1] & 15
    return str((struct.unpack(">I", mac[pos:pos + 4])[0] & 0x7FFFFFFF) % 10**digits).zfill(digits)


if __name__ == "__main__":
    if "--test" in sys.argv:
        for at, want in ((59, "94287082"), (1111111109, "07081804"), (2000000000, "69279037")):
            got = totp(b"12345678901234567890", at, digits=8)
            print("PASS" if got == want else "FAIL", at, got)
    else:
        secret = b"practice-only-secret"
        print("Add this to an authenticator app:", base64.b32encode(secret).decode())
        print("Code now:", totp(secret), f"(changes in {30 - int(time.time()) % 30} s)")
        print("Both sides hold the same secret, so a fake sign-in page can still relay the code.")
