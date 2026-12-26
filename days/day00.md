# Day 0 — Start here

> Track: Orientation · Time: 1 hour · Outcome: a working lab and a notebook

You are a full-stack developer. That is a real head start: you already understand requests, responses, databases, sessions, tokens and deploys. Security is mostly learning to look at those same things as an attacker does, and then fixing them as a better engineer. This course takes you from no security knowledge to someone who can attack and defend a modern app, with a portfolio to show for it.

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

Each day has four parts: **Learn** (plain-language theory, every term explained), **Lab** (hands-on, on your own machine or a legal practice site), **Quiz** (scenario questions), and a **Resume line** — the exact wording you can defend in an interview once you have done the work.

## Rules that keep you legal

Everything here is offensive knowledge used defensively. The line between an ethical hacker and a criminal is **permission**, in writing.

1. Attack only what you own or are explicitly authorised in writing to test. The labs in this course give you that permission for *their own* machines, and nothing else.
2. The deliberately broken apps listen on `127.0.0.1` (your computer only). Never expose them to a network or the internet.
3. On practice platforms (PortSwigger, TryHackMe, Gandalf) you may attack only their targets, under their rules.
4. If you ever find a real flaw by accident, stop, copy nothing, and report it.

Unauthorised access is a crime in most countries even if nothing breaks. Treat that as the first thing you learned.

## Set up (30 minutes)

Your Mac already has what the core labs need. Check:

```bash
python3 --version
openssl version
nmap --version
```

If `nmap` is missing: `brew install nmap`. The lab scripts use only Python's standard library — no pip, no API keys, no AI tokens, nothing to pay for.

Create the evidence files used from Day 18 on:

```bash
cd security-course/labs
python3 make_data.py
```

### Three ways to run the labs

- **Course files (main path).** The Python labs in `security-course/labs`. Everything on Days 1–20 runs here.
- **Online practice (no install).** [PortSwigger Web Security Academy](https://portswigger.net/web-security) (free, the best web-attack training), [TryHackMe](https://tryhackme.com) (browser Kali, 1 free hour/day), [Gandalf](https://gandalf.lakera.ai) (prompt injection), [flaws.cloud](http://flaws.cloud) (cloud). Free tiers change, so check each site's pricing before paying.
- **Full VM lab (optional, for Day 15 network work).** VMware Fusion (free; your Mac is Intel, so Fusion not Workstation), a host-only network, Kali + a target VM, each with a `clean` snapshot. You have ~19 GB free, so keep VMs on an external SSD and never run more than two at once.

## Keep a lab notebook from today

For every lab write five lines: **goal, what I ran, what I saw, what it means, what I'd tell a manager.** This is the single habit that separates people who "did a course" from people who get hired. It also becomes the raw material for your Day 20 report and your portfolio.

## Hosting this course

The course is a static site. It runs as a private page on your claude.ai account, and the same files can be pushed to a GitHub repository and served free with GitHub Pages. Day 20 includes the exact `git` commands; pushing uses your own GitHub account, so you run that step.
