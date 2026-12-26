# Day 0 — Start here

> Track: Orientation · Time: 1 hour · Outcome: a working lab and a notebook

## In plain words

Hacking is mostly paying attention. You look at how something works, ask "what if I do it the wrong way round?", and write down what happens. This course gives you safe places to do that.

There are two ways in:

- **You already write code.** Go day by day from here.
- **You have never written code.** Open **Programming from zero** in the menu first. Thirteen short lessons, all in your browser, nothing to install. Then come back. Every day also ends with a small **Code along** you can run on the page.

Four people appear in every video: **Sam** tests systems with permission, **Amira** builds the shop, **Dr Chen** depends on the clinic's records, and **Mallory** is the attacker. (Security textbooks have used the name Mallory for a malicious attacker for decades.)

:::sim permission

If you are a full-stack developer, you have a real head start: you already understand requests, responses, databases, sessions, tokens and deploys. Security is mostly learning to look at those same things as an attacker does, and then fixing them as a better engineer. This course takes you from no security knowledge to someone who can attack and defend a modern app, with a portfolio to show for it.

## How the 20 days are shaped

| Days | You become able to | 
|---|---|
| 1–5 | Think in threats; do recon, scanning, crypto and auth attacks |
| 6–10 | Break and fix web and API apps: injection, XSS, access control, SSRF, supply chain |
| 11–12 | Attack and harden a **payment checkout** |
| 13–14 | Steal and then protect **data** |
| 15 | Secure **cloud and infrastructure** |
| 16–17 | Attack and defend **AI / LLM apps** |
| 18–20 | Detect, respond, and write a professional **penetration-test report** |

Each day starts with a **video**, a **plain-words** summary and a **live simulator**. Then come four parts: **Learn** (plain-language theory, every term explained), **Lab** (hands-on, on your own machine or a legal practice site), **Quiz** (scenario questions), and a **Resume line** — the exact wording you can defend in an interview once you have done the work.

## Rules that keep you legal

Everything here is offensive knowledge used defensively. The line between an ethical hacker and a criminal is **permission**, in writing.

1. Attack only what you own or are explicitly authorised in writing to test. The labs in this course give you that permission for *their own* machines, and nothing else.
2. The deliberately broken apps listen on `127.0.0.1` (your computer only). Never expose them to a network or the internet.
3. On practice platforms (PortSwigger, TryHackMe, Gandalf) you may attack only their targets, under their rules.
4. If you ever find a real flaw by accident, stop, copy nothing, and report it.

Unauthorised access is a crime in most countries even if nothing breaks. Treat that as the first thing you learned.

## Set up (30 minutes)

The labs run on macOS, Linux, or Windows with WSL. Check what you have:

```bash
python3 --version
openssl version
nmap --version
```

If `nmap` is missing: `brew install nmap` on macOS, `sudo apt install nmap` on Linux or WSL. The lab scripts use only Python's standard library — no pip, no API keys, no AI tokens, nothing to pay for.

Create the evidence files used from Day 18 on:

```bash
cd security-course/labs
python3 make_data.py
```

### Three ways to run the labs

- **Course files (main path).** The Python labs in `security-course/labs`. Everything on Days 1–20 runs here.
- **Online practice (no install).** [PortSwigger Web Security Academy](https://portswigger.net/web-security) (free, the best web-attack training), [TryHackMe](https://tryhackme.com) (browser Kali, 1 free hour/day), [Gandalf](https://gandalf.lakera.ai) (prompt injection), [flaws.cloud](http://flaws.cloud) (cloud). Free tiers change, so check each site's pricing before paying.
- **Full VM lab (optional, for Day 15 network work).** A virtual machine program, a host-only network, and Kali plus a target VM, each with a `clean` snapshot. Check free disk space and the program's requirements for your computer first.

## Real case, step by step: two testers in a cell

1. **The job.** In 2019 the Iowa court administration paid a security firm to test its courthouses, including getting into buildings at night.
2. **The night.** On 11 September two testers opened a door of the Dallas County courthouse in Adel. They set off the alarm and waited for the police, as planned.
3. **The gap.** They showed their authorisation letter. The county sheriff said the building belonged to the county, not the state, and that nobody had asked the county.
4. **The result.** Both were arrested and charged. The charges were dropped in January 2020, months later.

**What to copy:** find out who really owns each system, get *that* person's signature, and carry a phone number that someone will answer at 1 a.m.

## Code along: your first program

Press **Run**. Then change the name and run it again.

```python run want="Nice to meet you"
name = "Amira"
days = 20

print("Hello,", name)
print("Nice to meet you. We have", days, "days together.")
```

Now press **Watch it run**. The highlighted line is the one the computer is about to do, and the boxes show what it remembers.

## Keep a lab notebook from today

For every lab write five lines: **goal, what I ran, what I saw, what it means, what I'd tell a manager.** This is the single habit that separates people who "did a course" from people who get hired. It also becomes the raw material for your Day 20 report and your portfolio.

## Hosting this course

The course is a static site. The videos, simulators and code boxes all run in the browser, with no server, account or key. Day 20 has the `git` commands to publish your own copy with GitHub Pages.
