# Day 9 — SSRF, request forgery and the rest of the web top 10

> Track: Web & API exploitation · Time: 3 hours · Builds: PortSwigger SSRF + a self-review

## In plain words

You are not allowed into the staff kitchen. The waiter is. So you ask the waiter: "Could you bring me whatever is in the drawer marked *keys*?" A polite waiter who never asks questions will bring it.

**SSRF** makes a server into that waiter. You never touch the inside network. You only ask nicely.

:::sim ssrf

## Learn

Today rounds out the server-side risks a full-stack app exposes.

**SSRF (server-side request forgery)** — you trick the *server* into making a request for you. Because the server sits inside the network, it can reach things you can't: internal admin panels, databases, and in the cloud the **metadata service** `http://169.254.169.254/` that hands out credentials. SSRF turned a single parameter into the Capital One breach.

- Triggers: any feature that fetches a URL (webhooks, "import from URL", PDF/image from URL, link previews, SSO metadata).
- Fix: allowlist destinations, block private IP ranges and the metadata IP, resolve+validate the host, disable redirects, use IMDSv2 in AWS.

**Insecure deserialization** — feeding crafted serialized objects (Java, Python `pickle`, PHP) to get code execution. Fix: don't deserialize untrusted data; use JSON with a schema.

**XXE** — XML parsers that resolve external entities, leaking files or doing SSRF. Fix: disable external entities.

**Security misconfiguration (A02)** — default creds, directory listing, verbose errors, missing security headers, an open S3 bucket, debug mode in production.

**Mishandling exceptional conditions (A10, new in 2025)** — an error path that fails *open* (grants access on exception), leaks a stack trace, or crashes. As a developer this is your wheelhouse: fail closed, log, show a generic message.

> **Real case: Capital One, 2019.** An SSRF flaw in a web app let an attacker reach the cloud metadata endpoint, steal an over-privileged role's credentials, and read ~100 million records from storage. **Lesson:** SSRF + over-broad cloud permissions = database breach. You'll fix the permissions half on Day 15.

## Lab — SSRF hands-on (online) + self-review

PortSwigger → **SSRF** path: "Basic SSRF against the local server", then "against another back-end system", then one with a filter bypass. These give you the metadata-endpoint instinct that Day 15 builds on.

**Self-review (portfolio).** Take one of your own apps and grep for SSRF-prone sinks and risky patterns:

```bash
grep -rniE "requests\.get|urllib|fetch\(|axios\.|HttpClient|file_get_contents|pickle\.loads|yaml\.load\(" your-app/ | grep -v test | head -40
```

For each hit, write: does the URL/data come from the user? Is the destination allowlisted? Does it block private ranges? Add the findings to your running report.

## Real case, step by step: Capital One

1. **March 2019.** An attacker found a web application firewall, set up wrongly, that could be made to send requests on their behalf.
2. **The address.** They pointed it at `169.254.169.254`. In Amazon's cloud, that address answers only from the inside, and hands a machine its own temporary keys.
3. **The keys.** Those keys belonged to a role that was allowed to list and read far more storage than the firewall ever needed.
4. **The copy.** About 100 million people's data in the US and 6 million in Canada.
5. **17 July.** A stranger emailed Capital One: some of your data seems to be on GitHub. Two days later the company confirmed it, and the arrest followed on 29 July.
6. **The result.** An 80 million dollar penalty, and a 190 million dollar settlement with customers.

**What to copy:** two walls failed together. The server went where it was told, and its key opened too many doors. Fix both. Notice also that the alarm was an email from outside, so publish an address where strangers can report problems.

## Code along: a careful waiter

```python run want="refused: inside address|ok to fetch"
import ipaddress
from urllib.parse import urlparse

ALLOWED = {"images.example", "cdn.example"}

def check(link):
    parts = urlparse(link)
    if parts.scheme != "https":
        return "refused: https only"
    host = parts.hostname
    try:
        address = ipaddress.ip_address(host)
        return "refused: inside address" if not address.is_global else "refused: use a name, not a number"
    except ValueError:
        pass   # not a number, so it is a name
    if host not in ALLOWED:
        return "refused: not on the list"
    return "ok to fetch"

for link in ["https://images.example/cat.jpg",
             "https://169.254.169.254/latest/meta-data/",
             "http://images.example/cat.jpg",
             "https://images.example.evil.test/cat.jpg"]:
    print(link, "->", check(link))
```

**Line by line:** `try` means "attempt this, and if it goes wrong, do the `except` part". Here a name such as `images.example` is not an address, so the attempt fails and we carry on.

**Real life needs one more step:** a name on your list could point to an inside address. After looking the name up, check the address it gave you, and use that same address for the request.

## Resume line

> *Exploit SSRF (including cloud metadata access), insecure deserialization and XXE; remediate with destination allowlisting, safe parsers and fail-closed error handling.*

:::quiz
Q: An "import from URL" feature is pointed at `http://169.254.169.254/…` and returns cloud credentials. Name the attack.
* SSRF
- CSRF
- XXE
- Open redirect
> The server makes the request, reaching an internal address the attacker cannot.
Q: Which is the strongest SSRF defence?
- Block the string "localhost"
* Allowlist destinations and block private/metadata IP ranges (resolve + validate)
- Hide the feature
- Rate limit
> Blocklist strings are trivially bypassed (decimal IPs, DNS rebinding). Allowlisting the few valid destinations works.
Q: An endpoint `yaml.load(user_input)` on untrusted data risks what?
- XSS
* Code execution via insecure deserialization
- SQLi
- CSRF
> Unsafe YAML/pickle loaders can instantiate objects and run code. Use safe_load / JSON.
Q: On an exception, an authorization function returns `True`. What's the flaw class?
- Injection
- SSRF
* Mishandling exceptional conditions (fails open)
- Misconfiguration
> Error paths must fail closed — deny on exception, never grant.
:::
