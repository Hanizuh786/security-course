# Lesson 7 — Working with text

> Programming from zero · 30 minutes

Logs, web pages, passwords, addresses: security work is mostly text.

```python run want="amira@example.com|True|amira"
email = "  Amira@Example.com "
email = email.strip().lower()
print(email)
print(email.endswith("@example.com"))
print(email.split("@")[0])
```

- `.strip()` removes spaces at the ends.
- `.lower()` makes it all small letters.
- `.split("@")` cuts it into a list at each `@`.

## Reading a log line

```python run want="m.ortiz from 203.0.113.66"
line = "02:14:09 LOGIN ok user=m.ortiz ip=203.0.113.66"

parts = line.split()
user = parts[3].split("=")[1]
ip = parts[4].split("=")[1]
print(user, "from", ip)
```

**Watch it run** to see each cut.

## Finding patterns

A **regular expression** describes the *shape* of a text. `\d` is a digit, `+` means one or more.

```python run want="['10.0.0.8', '203.0.113.66']"
import re

text = "ok 10.0.0.8 then fail 203.0.113.66 at 02:14"
print(re.findall(r"\d+\.\d+\.\d+\.\d+", text))
```

`import` fetches a toolbox that comes with Python. `re` is the one for patterns.

## Your turn

Hide card numbers before they reach a log. Keep only the last four digits: `card ************4242`.

```python run want="card ************4242"
card = "4242424242424242"
hidden = card   # change this line
print("card", hidden)
```

Hint: `"*" * 12` makes twelve stars, and `card[-4:]` is the last four characters.

> **Why this matters for security:** cleaning text *before* you compare it closes a whole family of tricks. `Admin`, `admin ` and `ADMIN` should not be three different users.

:::quiz
Q: What does "a,b,c".split(",") give?
- "abc"
* ["a", "b", "c"]
- 3
- "a"
> split cuts text at the separator and gives back a list.
Q: Why call .strip().lower() on an email before looking it up?
- It encrypts it
- It is required by law
* So that the same address typed in two ways is treated as one
- To make it shorter
> Otherwise one person can end up with several accounts, or slip past a block list.
:::
