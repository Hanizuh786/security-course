# Day 6 — Injection: SQL injection end to end

> Track: Web exploitation · Time: 3–4 hours · Builds: attack + fix the clinic portal

## Learn

Injection happens when input crosses from **data** into **code**. SQL injection is the classic: user input becomes part of a SQL statement. It's A05 in the [OWASP Top 10:2025](https://owasp.org/Top10/2025/) and, 25 years on, still behind many of the largest breaches.

The mechanism, in one line of vulnerable code:

```python
db.execute(f"select id,name from users where name='{name}' and password='{password}'")
```

If `name` is `admin' -- `, the query becomes:

```sql
select id,name from users where name='admin' -- ' and password='x'
```

`--` comments out the password check. You're admin.

**Types:** in-band (error-based, union-based), **blind** (boolean or time-based — you infer data from whether the page changes or how long it takes), and out-of-band. Beyond SQL: **command injection**, **LDAP**, **NoSQL** (`{"$gt":""}`), **template injection (SSTI)**.

**The only real fix is parameterised queries** (prepared statements): the query structure is fixed and input can never change it. Escaping quotes, blocklists and WAFs are defence-in-depth, not fixes.

> **Real case: MOVEit, 2023.** The Cl0p group used one SQL injection zero-day (CVE-2023-34362) in a file-transfer product to steal data from 2,000+ organisations, many via a supplier. **Lesson:** a single SQLi in one component can cascade through an entire supply chain.

## Lab — exploit, then fix

Start the deliberately vulnerable app (localhost only):

```bash
cd security-course/labs
python3 m03_shop.py
```

Open `http://127.0.0.1:8090` with the browser Network tab on.

**Prove the injection.** Enter `'` as the username → a SQL error comes back, meaning your input reached the engine as code. Now log in as admin with **any** password:

```text
username:  admin' -- 
password:  anything
```

You're in. Try a UNION-style read in the search or login field and watch the error messages guide you — error-based SQLi is a conversation with the database.

**Now fix it.** Stop the app, start the repaired build, repeat the attack:

```bash
python3 m03_shop.py --fixed
```

The same payloads now fail. Open `m03_shop.py`, find the line marked `FLAW 1`, and compare it with the `--fixed` branch:

```python
db.execute("select id,name from users where name=? and password=?", (name, password))
```

Being able to point at the exact vulnerable line and its fix is what makes developers trust a security engineer. Record both in your findings file with the payload, the response, and the one-line fix.

## Lab (online)

PortSwigger → **SQL injection** path: "login bypass", then "UNION attack to retrieve data", then one **blind** lab (boolean or time-based). The blind one teaches you that you can extract a whole database one true/false question at a time.

## Resume line

> *Identify and exploit SQL injection (error-based, UNION, blind) and remediate with parameterised queries; verify the fix by re-running the exploit.*

:::quiz
Q: What is the correct, complete fix for SQL injection?
- Strip quotes from input
- Hide database errors
* Parameterised queries / prepared statements
- Cap input length
> The others reduce noise or difficulty. Parameters remove the data-to-code crossing.
Q: A page returns no data either way, but takes 5s when you inject `' AND sleep(5)-- `. Which SQLi is this?
- Error-based
- UNION-based
* Blind (time-based)
- Out-of-band
> You infer the answer from response time, not visible output.
Q: Input `{"$gt": ""}` bypasses a login. Which injection family?
* NoSQL injection
- SQL UNION
- SSTI
- LDAP
> A MongoDB operator smuggled in as data — NoSQL injection.
Q: Why isn't a WAF a real fix for SQLi?
- WAFs are slow
* It's a filter that can be bypassed; the vulnerable code remains
- WAFs block all traffic
- It only works on GET requests
> Defence-in-depth, yes; fix, no. The injection point still exists.
:::
