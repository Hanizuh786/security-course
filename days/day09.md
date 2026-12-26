# Day 9 — SSRF, request forgery and the rest of the web top 10

> Track: Web & API exploitation · Time: 3 hours · Builds: PortSwigger SSRF + a self-review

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
