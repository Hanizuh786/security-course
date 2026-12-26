# Day 7 — Cross-site scripting and the client side

> Track: Web exploitation · Time: 3 hours · Builds: XSS on the portal + CSP

## In plain words

A web page is a set of instructions for the browser. If a visitor can slip their own instructions into your page, the next visitor's browser will follow them, because it trusts your site.

A notice board is a good picture. If anyone may pin up a note, somebody will pin up "Please leave your keys at the desk", in the same handwriting as the owner.

:::sim xss

## Learn

**XSS** is injection into the *browser*: the app reflects or stores attacker-controlled text that the victim's browser then runs as JavaScript, inside the victim's session.

| Type | Where the payload lives | Example |
|---|---|---|
| **Reflected** | in the request (a link you send someone) | `?q=<script>…</script>` |
| **Stored** | in the database, served to every viewer | a malicious "comment" |
| **DOM-based** | never leaves the browser; unsafe JS sink | `innerHTML = location.hash` |

What an attacker does with it: steal session cookies (unless `HttpOnly`), make requests as the victim, keylog a login form, pivot into admin. XSS is how many account takeovers actually start.

**Fixes, layered:**
1. **Output encoding** for the context (HTML, attribute, JS, URL). Frameworks (React, Vue) auto-escape — until you reach for `dangerouslySetInnerHTML` / `v-html`.
2. **Content Security Policy (CSP)** — a header that says which scripts may run, so an injected inline `<script>` is blocked even if one slips through.
3. **`HttpOnly` cookies** — so stolen script can't read the session.
4. Sanitise rich HTML with a vetted library (DOMPurify), never a regex.

Related client-side issues: **CSRF** (a hostile page makes the victim's browser send an authenticated request — fix with anti-CSRF tokens + `SameSite`), **clickjacking** (fix with `frame-ancestors`).

> **Real case: British Airways, 2018.** Attackers injected ~22 lines of skimming JavaScript into the payment page; it harvested ~380,000 customers' card details as they typed. **Lesson:** a script running on your checkout page runs with your users' trust. This is why Day 12 locks down what can execute on a payment page.

## Lab — reflect, then block

```bash
cd security-course/labs
python3 m03_shop.py
```

In the search box enter:

```text
<script>alert(document.domain)</script>
```

It runs. That means any JavaScript runs — including code that reads a non-`HttpOnly` cookie and sends it to the attacker. Now the fix:

```bash
python3 m03_shop.py --fixed
```

Repeat the payload: it comes back as inert, escaped text (`&lt;script&gt;`), and the response now carries a `Content-Security-Policy` header. Open `m03_shop.py` and compare the `FLAW 2` line (`return term`) with the fixed `html.escape(term)`, and note the added CSP and `HttpOnly` on the cookie. Record payload, effect and the three-layer fix.

## Lab (online)

PortSwigger → **XSS** path: "Reflected XSS into HTML context", "Stored XSS", and one **DOM-based** lab. Then the **CSRF** "no defenses" lab to feel how `SameSite` and tokens shut it down.

## Real case, step by step: the British Airways skimmer

1. **22 June 2018.** Attackers logged in to the BA network with the credentials of a supplier's employee. The account had no second login step.
2. **Inside.** They found a file with an administrator's password in plain text, and moved on from there.
3. **21 August.** They changed one JavaScript file on the BA website. About 22 lines waited for the customer to press the payment button, copied the form, and sent it away.
4. **The disguise.** The data went to `baways.com`, a name that looks right if you are not looking closely.
5. **5 September.** A security researcher, not BA, noticed and told the company. BA stopped it within 90 minutes.
6. **The result.** More than 400,000 people affected and a £20 million fine. (Source: UK Information Commissioner's Office, October 2020.)

**What to copy:** three separate walls would each have helped. A second login step for suppliers, no passwords in files, and a rule on the payment page about which scripts may run and where they may send data.

## Code along: make dangerous text harmless

```python run want="&lt;script&gt;|<b>Amira</b>"
import html

def show_review(author, text):
    return f"<p><b>{html.escape(author)}</b>: {html.escape(text)}</p>"

print(show_review("Amira", "Great thermometer!"))
print(show_review("Mallory", "<script>steal()</script>"))
```

**Line by line:** `html.escape` swaps `<` for `&lt;` and `>` for `&gt;`. The browser *displays* those as `<` and `>`, and does not treat them as instructions. Notice that our own `<b>` still works, because we escaped only what visitors typed.

**Try it:** remove one `html.escape`. Which of the two fields would you attack, and why do people forget the author name?

## Resume line

> *Discover and exploit reflected, stored and DOM-based XSS and CSRF; remediate with context-aware output encoding, CSP, HttpOnly cookies and anti-CSRF tokens.*

:::quiz
Q: A comment saved in the DB runs in every viewer's browser. Which XSS type?
- Reflected
* Stored
- DOM-based
- Blind
> Persisted and served to everyone — stored XSS, the highest impact.
Q: Which header stops an injected inline `<script>` from running even if encoding is missed?
- HttpOnly
* Content-Security-Policy
- Secure
- X-Frame-Options
> CSP controls which scripts are allowed to execute.
Q: React auto-escapes output. When do you reintroduce XSS?
- Using useState
* Using dangerouslySetInnerHTML with untrusted data
- Using props
- Using keys
> That API bypasses escaping — the one place XSS creeps back in.
Q: Card skimming JS was injected into a checkout page. Which control most directly limits this?
- Longer passwords
* A strict CSP restricting script sources on the payment page
- Rate limiting
- HSTS
> CSP can forbid unexpected inline/3rd-party scripts from executing.
:::
