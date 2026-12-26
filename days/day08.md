# Day 8 — Broken access control and API (BOLA/IDOR)

> Track: Web & API exploitation · Time: 3–4 hours · Builds: IDOR on the portal and the checkout

## In plain words

A hotel gives you a key card. The front door checks that you are a **guest**. Your room door checks that it is **your room**. Many apps only have the front door. Once you are in, every room opens.

That is why this bug is so common: everything works perfectly for honest people, so no ordinary test ever fails.

:::sim idor

## Learn

**Broken access control is #1 on the OWASP Top 10:2025** — and it's the bug full-stack developers ship most, because the happy path works perfectly. The app checks *who you are* (authentication) but not *whether you may* touch *this* record (authorisation).

- **IDOR / BOLA** (Broken Object Level Authorization) — change `id=101` to `id=100` and read someone else's object. On APIs this is **the** top risk (OWASP API Security Top 10 #1).
- **BFLA** (Broken Function Level Authorization) — call an admin endpoint as a normal user because the UI just hid the button.
- **Mass assignment** — send `{"role":"admin"}` to an endpoint that blindly binds JSON to a model.
- **Path traversal** — `../../etc/passwd`.
- **Missing checks on "indirect" actions** — export, print, download, bulk endpoints that skip the per-record check.

The fix is always the same shape: **check authorization on the server, on every request, against the authenticated user, for the specific object and action.** Never trust the client to enforce it. Never rely on an id being "unguessable" — that's not access control.

> **Real case: Optus, 2022.** An API endpoint exposing customer records was reportedly reachable without proper authentication, and records were enumerable by incrementing an id. ~9.8 million customers' data exposed. **Lesson:** an unauthenticated, enumerable API is a database with a REST interface.

## Lab 1 — IDOR in the clinic portal

```bash
cd security-course/labs
python3 m03_shop.py
```

Log in as `amira` / `lab-pass-1`. Open her invoice `http://127.0.0.1:8090/invoice?id=101`. Now change it to `id=100`:

```text
/invoice?id=100   ->  "Payroll export, 48,200.00"
```

You read an object that isn't yours. The server verified your session, never your ownership. Fix build:

```bash
python3 m03_shop.py --fixed
```

Now `id=100` returns 404. Compare the `FLAW 3` branch with the fixed `row[0] != me[0]` ownership check.

## Lab 2 — BOLA on the payment API (preview of Day 11)

```bash
python3 pay_shop.py
```

```bash
J=/tmp/jar; curl -s -c $J localhost:8095/login -d '{"user":"amira"}' >/dev/null
OID=$(curl -s -b $J localhost:8095/checkout -d '{"sku":"A1","qty":1}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["order"])')
# attacker logs in as someone else and reads amira's order:
curl -s -c /tmp/jar2 localhost:8095/login -d '{"user":"mallory"}' >/dev/null
curl -s -b /tmp/jar2 localhost:8095/order/$OID
```

Mallory reads Amira's order. Run `pay_shop.py --fixed` and the same request returns `403 not your order`. This is the single most common real-world API bug — and now you can prove and fix it.

## Lab (online)

PortSwigger → **Access control** path: "User ID controlled by request parameter", "User role controlled by request parameter" (BFLA), and a **mass assignment** lab. Then try the API-focused labs if you want BOLA repetition.

## Real case, step by step: 885 million documents and one digit

1. **The service.** First American, a large US title insurance company, sent customers links to their house-sale documents. Each link ended in a number.
2. **The flaw.** The page never asked who you were. Change the last digit and you saw the next document: bank account numbers, tax records, driving licences.
3. **The scale.** Numbers started at 000000075 and passed 885 million, going back to 2003.
4. **The report.** A property developer noticed and says the company did not respond. In May 2019 the journalist Brian Krebs published the story, and the page was taken offline the same day.
5. **The painful detail.** The company's own testers had found the problem months earlier. It was put in the wrong priority class and left. (Source: New York State Department of Financial Services, 2020.)

**What to copy:** test as *two* users. Log in as Amira, copy the address of her page, and open it as Mallory. This takes one minute per page and finds the most common serious bug on the web.

## Code along: the missing question

```python run want="mallory asks for 101: 404|amira asks for 101: 200"
invoices = {
    100: {"owner": "admin", "text": "Payroll export, 48,200.00"},
    101: {"owner": "amira", "text": "Thermometer, 15.00"},
}

def get_invoice(user, number):
    if user is None:
        return "401 please log in"
    invoice = invoices.get(number)
    if invoice is None or invoice["owner"] != user:
        return "404 not found"
    return "200 " + invoice["text"]

for user, number in [("amira", 101), ("mallory", 101), ("amira", 100), (None, 101)]:
    print(user, "asks for", str(number) + ":", get_invoice(user, number))
```

**Line by line:** `!=` means "is not equal to". The check gives the same answer for "does not exist" and "is not yours", so Mallory cannot even learn which numbers are real.

**Try it:** doctors may read their patients' invoices. Add a `"doctor"` field and allow that person too, without opening the door to everyone.

## Resume line

> *Exploit IDOR/BOLA, BFLA and mass-assignment flaws in web and REST APIs; remediate with server-side, per-object authorization checks (OWASP API Security Top 10).*

:::quiz
Q: A logged-in user edits a URL id and sees another user's data. Which flaw?
* Broken access control (IDOR/BOLA)
- Authentication failure
- Injection
- Misconfiguration
> Login worked; the missing step is the per-object authorization check.
Q: The real fix for IDOR is:
- Use UUIDs so ids can't be guessed
* Check on the server that the object belongs to the authenticated user
- Hide the id in a header
- Encrypt the URL
> Unguessable ids are obscurity, not access control.
Q: Sending `{"isAdmin":true}` to a profile-update endpoint makes you admin. Name it.
* Mass assignment
- BOLA
- Path traversal
- CSRF
> The endpoint bound untrusted JSON fields straight onto the model.
Q: The admin button is hidden in the UI but the endpoint still works for normal users. Which flaw?
- IDOR
* BFLA (broken function level authorization)
- Mass assignment
- SSRF
> Function-level authorization must be enforced server-side, not by hiding UI.
:::
