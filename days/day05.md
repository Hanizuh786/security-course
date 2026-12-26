# Day 5 — Authentication and session attacks

> Track: Auth · Time: 3–4 hours · Builds: TOTP tool + login attacks on the lab apps

## In plain words

A login answers one question: are you really you? There are three kinds of proof: something you **know** (password), something you **have** (phone, security key), something you **are** (fingerprint). One proof can be stolen. Two different kinds are much harder to steal together.

The six-digit code in your phone looks like magic. It is a sum: secret plus current time. See it work, live:

:::sim totp

## Learn

Authentication is the front door, and most apps leave a window open. The attacks:

- **Brute force** — one account, many password guesses.
- **Password spraying** — one common password across many accounts, to stay under lockout thresholds. Hard to spot per-account.
- **Credential stuffing** — reusing username/password pairs from other breaches. Defeated only by unique passwords + MFA.
- **Session fixation / hijacking** — the attacker gets your session id (XSS, a fixed id, a sniffed cookie) and becomes you. Defences: regenerate the session id on login, `HttpOnly` + `Secure` + `SameSite` cookies, short lifetimes.
- **JWT abuse** — `alg:none`, weak HS256 secret, missing expiry check, no audience check.
- **MFA fatigue** — spamming push prompts until the user taps "approve". Real (Uber, 2022).

**MFA factors:** something you know (password), have (phone, security key), are (fingerprint). **TOTP** (the 6-digit app code) is a shared secret both sides hash with the current time. It stops password-only attacks but **not** real-time phishing — a fake login page can relay the code. **Passkeys / WebAuthn** are phishing-resistant because the credential is bound to the real domain.

> **Real case: Uber, 2022.** An attacker had a contractor's password, then sent repeated MFA push prompts until one was approved, and walked into internal systems. **Lesson:** "approve this login?" with no context trains users to tap yes. Use number-matching or passkeys.

## Lab 1 — how a TOTP code really works

```bash
cd security-course/labs
python3 m11_totp.py --test     # matches RFC 6238 published test vectors
python3 m11_totp.py            # shows a live code for a practice secret
```

```text
PASS 59 94287082
PASS 1111111109 07081804
```

Because both sides hold the same secret, a convincing fake login page can relay whatever code the user types — which is exactly why passkeys exist. Read the ~12 lines of code: that's the entire algorithm behind your authenticator app.

## Lab 2 — attack a login, then watch lockout

Use the payment lab's login and the web app from Day 6. First, see brute force in the breach data you'll investigate later:

```bash
grep bad_password data/vpn.csv | cut -d, -f3 | sort | uniq -c | sort -rn | head
grep 203.0.113.66 data/vpn.csv
```

One source, one guess each across ten accounts, in five minutes — a spray, with `mfa=none` on the one success. That single missing control (MFA on the VPN) is the whole breach you'll unravel on Days 18–19.

**On your own apps**, add these and justify each in your notebook: regenerate session id on login; set `HttpOnly; Secure; SameSite=Lax` cookies; rate-limit and lock after N failures with a delay; log auth events; verify JWT `exp`, `alg` and `aud`.

## Lab 3 (online)

PortSwigger Academy → **Authentication** labs: "Username enumeration via different responses" and "2FA simple bypass". They take 15 minutes each and teach timing and logic flaws you can't see from the happy path.

## Real case, step by step: same trick, two companies, two endings

1. **Summer 2022.** Employees at several technology companies got text messages: "Your schedule has changed, log in here." The link led to a perfect copy of their login page.
2. **At Twilio,** some employees typed in their password and their one-time code. The fake page passed both along at once. The attackers got in and reached some customers' data.
3. **At Cloudflare,** three employees also typed in their passwords. It did not help the attackers.
4. **Why?** Cloudflare staff log in with physical security keys. The key checks the real web address before it answers. On the fake address it had nothing to say.

Both companies published what happened, which is why we can learn from it.

**What to copy:** codes are much better than nothing. Passkeys and security keys are better than codes, because they do not depend on a tired person spotting a fake address.

## Code along: catch a password spray

Many guesses on one account is brute force. One guess on many accounts is a **spray**. The second one hides from a lockout rule, unless you count the other way round.

```python run want="SPRAY from 203.0.113.66"
log = [
    ("j.reed",  "203.0.113.66", "fail"),
    ("amira",   "10.0.0.12",    "fail"),
    ("amira",   "10.0.0.12",    "ok"),
    ("p.khan",  "203.0.113.66", "fail"),
    ("l.novak", "203.0.113.66", "fail"),
    ("a.osei",  "203.0.113.66", "fail"),
    ("m.ortiz", "203.0.113.66", "ok"),
]

accounts_by_ip = {}
for user, ip, result in log:
    if ip not in accounts_by_ip:
        accounts_by_ip[ip] = set()
    accounts_by_ip[ip].add(user)

for ip, users in accounts_by_ip.items():
    if len(users) >= 4:
        print("SPRAY from", ip, "tried", len(users), "accounts")
    else:
        print("normal:", ip, users)
```

**Line by line:** a `set` is a bag that keeps only one of each thing, so Amira's two attempts count as one person. The rule counts *people per sender*, not failures per person.

**Try it:** the attacker switches address after three accounts. Change the log and watch the rule miss it. What else could you group by?

## Resume line

> *Test authentication and session management for brute force, spraying, credential stuffing, MFA bypass and JWT flaws; remediate with passkeys/MFA, secure cookies and session regeneration.*

:::quiz
Q: 300 accounts each show a single failed login from one IP within ten minutes. What is it?
- Brute force
* Password spraying
- Credential stuffing
- Replay
> One or two common passwords across many accounts, staying under per-account lockout.
Q: A stored XSS steals `document.cookie`. Which single cookie flag would have stopped that theft?
* HttpOnly
- Secure
- SameSite
- Path
> HttpOnly hides the cookie from JavaScript. Secure and SameSite address other risks.
Q: Your JWT library doesn't verify `exp`. Impact?
- Tokens are encrypted
* Stolen or old tokens work forever
- Logins are slower
- Signatures are skipped
> Without expiry, a leaked token never dies.
Q: Which defeats real-time phishing of a login code?
- TOTP app codes
- SMS codes
* Passkeys / WebAuthn
- Longer passwords
> Passkeys are bound to the real origin, so a fake domain can't use them.
:::
