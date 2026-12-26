# Day 2 — Reconnaissance: mapping the attack surface

> Track: Recon · Time: 3–4 hours · Builds: practice-target port scan

## In plain words

A computer on a network is like a building with 65,535 numbered doors. Each running service waits behind one: websites usually at 80 and 443, databases at doors such as 3306. **Reconnaissance** is walking round the building, trying handles and reading the signs, before doing anything else.

Defenders should do it first. You cannot protect a door you forgot was there.

:::sim ports

## Learn

An attack starts long before the first exploit. **Reconnaissance** is building a map of everything the target exposes. As a developer, the shock of this day is realising how much your own stack leaks for free.

**Passive recon** — the target can't tell you're looking. Public DNS, certificate transparency logs, job ads, GitHub repos, old Stack Overflow questions, `/.git/` left on a server, exposed `.env` files, API docs, error pages.

**Active recon** — you send packets: ping sweeps, port scans, hitting endpoints. This touches the target and can be logged.

### The attack surface of a typical full-stack app

| Surface | What leaks | How an attacker finds it |
|---|---|---|
| DNS | subdomains (`staging.`, `api.`, `vpn.`) | brute force, [crt.sh](https://crt.sh) |
| TLS certs | internal hostnames | certificate transparency logs |
| HTTP headers | server, framework, versions | `curl -I` |
| JS bundles | API routes, keys, feature flags | read the source map |
| Git/CI | secrets in history, build config | exposed `.git`, public repos |
| Error pages | stack traces, SQL, paths | trigger a 500 |
| APIs | every object id and field | the app's own network tab |

**Open / closed / filtered.** A port scan classifies each port: **open** (something accepted the connection), **closed** (actively refused), **filtered** (no reply — a firewall silently dropped it). Knowing the difference tells you whether a firewall is present.

> **Real case: job adverts as recon.** A posting that wants "FortiGate and Veeam experience" tells an attacker the firewall and backup product to study, before they send a single packet. Your careers page is part of your attack surface.

## Lab — scan the practice target

The target listens on `127.0.0.1` only. Start it in one terminal:

```bash
cd security-course/labs
python3 m02_target.py
```

In a second terminal, find its ports. `-sT` does ordinary TCP connects and needs no root:

```bash
nmap -sT -p 1-10000 127.0.0.1
```

You'll see the target's five ports **and anything else your Mac is running**. That second part is a genuine finding about your own machine. Identify each listener:

```bash
sudo lsof -nP -iTCP -sTCP:LISTEN
```

`127.0.0.1` means local only; `*` means other devices on your network can reach it. Any `*` you can't explain is a to-do.

Now fingerprint versions and grab a page by hand:

```bash
nmap -sV -p 2121,2222,2525,3307,8081 127.0.0.1
curl -si http://127.0.0.1:8081/
```

```text
Server: Apache/2.4.49 (Unix)
X-Powered-By: PHP/7.4.3
<title>Harbour Clinic intranet</title><!-- TODO remove /backup before go-live -->
```

Three findings in one response: a web-server version with a famous path-traversal CVE (2021-41773), an end-of-life PHP version, and a developer comment leaking a hidden path.

**Critical habit:** a banner is a *claim*, not proof. These services are stubs printing old version strings, and real servers can carry back-ported fixes under an old number. Write *"reports Apache 2.4.49 — confirm."*

## Lab — recon your own stack

On a repo you own, run these and note what leaks:

```bash
curl -sI https://your-own-site.example | grep -iE 'server|x-powered|x-'
```

Then open your deployed app, open the browser Network tab, and list every API route and object id it reveals. That list is exactly what an attacker builds — and it's your target list for Day 8.

## Real case, step by step: the jogging map that showed secret bases

1. **A friendly feature.** In November 2017 the fitness app Strava published a world map of its users' runs and rides. No names, just glowing lines.
2. **A curious student.** In January 2018 a student in Australia noticed bright little loops in places that should have been dark, such as deserts in Syria and Afghanistan.
3. **The meaning.** Soldiers were jogging around their bases with fitness trackers on. The map drew the outline of the bases.
4. **The response.** Strava pointed people to its privacy settings, and the US military reviewed its rules for such devices.

**What to copy:** harmless pieces of information add up. When you publish something, ask what a patient stranger could work out by combining it with everything else.

## Code along: read what a server says about itself

You do not need a tool to do recon. You need to read carefully, and a program reads faster than you do.

```python run want="old web server|end-of-life PHP|hidden path"
reply = '''HTTP/1.1 200 OK
Server: Apache/2.4.49 (Unix)
X-Powered-By: PHP/7.4.3

<title>Harbour Clinic intranet</title><!-- TODO remove /backup before go-live -->'''

clues = {
    "Apache/2.4.49": "old web server, look up CVE-2021-41773",
    "PHP/7.4": "end-of-life PHP, no more security fixes",
    "<!--": "a developer comment, read it for a hidden path",
}

for text, meaning in clues.items():
    if text in reply:
        print("FOUND", text, "->", meaning)
```

**Line by line:** `clues` is a *dictionary*: each thing to look for on the left, what it means on the right. The loop takes one pair at a time.

**Try it:** add a clue for `intranet`, and explain why that word on a public page is worth reporting.

## Resume line

> *Perform passive and active reconnaissance (DNS, certificate transparency, service fingerprinting with Nmap) to enumerate an application's attack surface.*

:::quiz
Q: Nmap reports port 8443 as `filtered`. Best interpretation?
- The service crashed
- The port refused the connection
* A firewall is silently dropping the probes
- The service is patched
> A refusal shows as `closed`. `filtered` means no useful reply came back.
Q: Which is passive reconnaissance?
* Reading certificate transparency logs for subdomains
- A TCP connect scan
- Grabbing an FTP banner
- Triggering a 500 to read the stack trace
> The other three send traffic to the target.
Q: A version banner says a vulnerable release; the admin says the fix was back-ported. What do you write?
- Mark it exploited
- Close it as safe
* Report it as "needs confirmation" and verify the package version
- Exploit it to be sure
> Both can be true. Evidence settles it; don't assume either way.
Q: Your JS bundle ships with source maps in production. Why does a recon analyst love this?
- It slows the site
* It reveals internal API routes and logic
- It breaks caching
- It exposes the TLS key
> Source maps hand over readable code, including routes and sometimes keys.
:::
