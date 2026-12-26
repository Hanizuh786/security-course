# Day 1 — How to think about security

> Track: Foundations · Time: 3 hours · Builds: change-control lab (git)

## In plain words

Think of your home. A **lock** keeps strangers out (confidentiality). A **seal** on a jar tells you if somebody opened it (integrity). A **spare key** gets you in when you lose yours (availability). Every security measure you will ever meet does one of those three jobs.

When you look at a new feature, do not ask "is it secure?". Nobody can answer that. Ask "who could misuse this, and what would they get?".

:::sim cia

## Learn

Security is not a product you add. It is a property you argue for. The argument has a shape, and once you see it you can apply it to any system you build.

**CIA — what you protect.** Ask three questions of any data or system:
- **Confidentiality** — who must *not* see this? (patient records, card numbers, keys)
- **Integrity** — what if it were quietly *changed*? (a payment amount, a blood-test result, an audit log)
- **Availability** — what if it *stopped*? (checkout down on Black Friday)

As a developer you optimise for features working. Security asks the opposite question: what happens when they work *for the wrong person*, or *return the wrong answer*, or *don't return at all*. For a payment, integrity (the amount can't be altered) often matters more than confidentiality.

**AAA — how you control people.**
- **Authentication** — prove who you are (password, passkey, token).
- **Authorisation** — what you're allowed to do (this is where most app bugs live).
- **Accounting** — an immutable record of what you did.

**Non-repudiation** — a user can't credibly deny an action, usually via a digital signature (Day 4).

**Zero trust** — location grants no privilege. A request from inside the office network is checked on identity, device and context just like one from a café. For you, this kills the pattern "the internal API has no auth because it's internal."

### Threat modeling your own app (the skill that pays)

Before writing code, run **STRIDE** over a feature. For each data flow, ask whether an attacker could:

| Letter | Threat | Breaks | Full-stack example |
|---|---|---|---|
| **S** | Spoofing | Authentication | Forged JWT, session fixation |
| **T** | Tampering | Integrity | Change `price` in the checkout request |
| **R** | Repudiation | Accounting | No log of who issued a refund |
| **I** | Information disclosure | Confidentiality | Stack trace leaks the DB schema |
| **D** | Denial of service | Availability | One regex blows up on a crafted input |
| **E** | Elevation of privilege | Authorisation | `role=user` → `role=admin` in a cookie |

You will attack every one of these over the next 19 days. Today you just learn to name them.

### Controls

A **control** is anything that reduces risk. Two axes: *category* (technical, managerial, operational, physical) and *type* (preventive, detective, corrective, deterrent, compensating, directive). You don't memorise the grid; you learn to say **what a control protects and how**. A WAF is a *technical preventive* control; code review is *managerial preventive*; alerting on failed logins is *technical detective*; a restore from backup is *corrective*.

> **Real case: CrowdStrike, 19 July 2024.** A faulty security update crashed ~8.5 million Windows machines worldwide — flights, hospitals, banks. No attacker involved. **Developer lesson:** a security update is still a deploy. Stage it, watch it, and be able to roll it back when the box won't even boot.

### Change management

The reason for process: most breaches exploit a *change* someone made without thinking it through — a firewall rule "just for now," a debug flag left on. A real change request records what/why, impact, risk, **test**, window, and a **tested backout** with a trigger.

## Lab — change control you can actually run

Treat a firewall config as controlled infrastructure.

```bash
mkdir -p /tmp/change-lab && cd /tmp/change-lab && git init -q
printf 'allow 443 from any\nallow 22 from 10.20.99.5\n' > firewall.conf
git add . && git -c user.name=lab -c user.email=lab@example.com commit -qm "Baseline"
git tag known-good
```

Someone makes a "quick fix" opening SSH to the world:

```bash
printf 'allow 443 from any\nallow 22 from any\n' > firewall.conf
git diff
```

Add a guard rail, then prove you can roll back:

```bash
if grep -q 'allow 22 from any' firewall.conf; then echo "REJECT: SSH open to everyone"; fi
git restore firewall.conf
git diff --quiet known-good && echo "rolled back to known-good"
```

You just used version control (detective), an automated policy check (preventive), and a tested backout (corrective) — the same pattern a CI security gate uses.

## Real case, step by step: 45 minutes that broke a company

No attacker appears in this story. It is still a security lesson, because integrity and availability both failed.

1. **The change.** On 1 August 2012 the trading firm Knight Capital put new software on its servers. There were eight. One was missed.
2. **The trap.** The new code reused an old on/off flag. On the forgotten server, that flag still woke up a test function that had been dead for years.
3. **The warnings.** Before the market opened, the system sent staff 97 emails that mentioned an error. Nobody treated them as alarms.
4. **The opening bell.** The old function bought and sold millions of shares by mistake.
5. **The undo that made it worse.** Under pressure, the team removed the new code from the seven good servers. Now all eight ran the old function.
6. **The bill.** Over 460 million dollars, in about 45 minutes. (Source: US Securities and Exchange Commission order, October 2013.)

**What to copy:** check that a change reached *every* machine, delete dead code, make alarms look like alarms, and practise the undo before you need it.

## Code along: a policy gate

This is the guard rail from today's lab, written in Python. It reads firewall rules and refuses the dangerous one.

```python run want="REJECT|2 problems"
rules = [
    "allow 443 from any",
    "allow 22 from any",
    "allow 22 from 10.20.99.5",
    "allow 3306 from any",
]
private_ports = ["22", "3306"]
problems = 0

for rule in rules:
    word, port, _, source = rule.split()
    if source == "any" and port in private_ports:
        print("REJECT:", rule)
        problems = problems + 1
    else:
        print("ok:    ", rule)

print(problems, "problems found")
```

**Line by line:** `rule.split()` cuts a sentence into words. The four names on the left catch the four words. `in` asks "is this value in the list?". Port 443 is the public website, so `any` is fine there. Port 22 is remote control of the server, so it is not.

**Try it:** add a rule that opens port 6379 to everyone. Why is it accepted? Fix the policy.

## Resume line

> *Apply STRIDE threat modeling and change-control practices (tested rollbacks, policy gates) to application features before implementation.*

:::quiz
Q: In a checkout request the browser sends `amount=4200`. Which CIA property and which STRIDE threat matter most?
- Confidentiality / Information disclosure
* Integrity / Tampering
- Availability / Denial of service
- Confidentiality / Spoofing
> The risk is the client altering a value the server should own. That is tampering against integrity.
Q: An internal microservice has no authentication "because it's only reachable inside the VPC." Which principle does this violate?
- Non-repudiation
* Zero trust
- Availability
- Accounting
> Network location is not authorisation. Zero trust checks every request regardless of origin.
Q: A faulty but trusted update takes down thousands of machines. Which control would have limited the blast radius most?
- Stronger encryption
- A longer password policy
* Staged rollout with a tested rollback
- A warning banner
> It's a change-management failure, not a cryptographic one.
Q: Alerting on repeated failed logins is which control type?
- Preventive
* Detective
- Corrective
- Deterrent
> It doesn't stop the attempt; it tells you it happened.
:::
