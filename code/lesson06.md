# Lesson 6 — Dictionaries: looking things up

> Programming from zero · 25 minutes

A list finds things by position. A **dictionary** finds them by name, like a phone book.

```python run want="4200|None"
prices = {"A1": 4200, "A2": 1500}

print(prices["A1"])
print(prices.get("B9"))
```

`prices["B9"]` would stop the program with a `KeyError`. `.get` politely answers `None`. Try both.

## Describing one thing

```python run want="Amira is a customer"
user = {"name": "Amira", "role": "customer", "orders": 3}
user["orders"] = user["orders"] + 1
print(user["name"], "is a", user["role"], "with", user["orders"], "orders")
```

Almost every message between a web page and a server looks like this. There it is called **JSON**, and you will change plenty of it on Day 11.

## Going through all of it

```python run want="A1 costs 42.0 pounds"
prices = {"A1": 4200, "A2": 1500}

for code, pence in prices.items():
    print(code, "costs", pence / 100, "pounds")
```

## Counting with a dictionary

```python run want="203.0.113.66 5"
senders = ["10.0.0.5", "203.0.113.66", "203.0.113.66", "10.0.0.9",
           "203.0.113.66", "203.0.113.66", "203.0.113.66"]
count = {}

for ip in senders:
    count[ip] = count.get(ip, 0) + 1

for ip, times in count.items():
    print(ip, times)
```

`count.get(ip, 0)` means: the number so far, or 0 if we have not seen it. **Watch it run** and see the dictionary grow.

## Your turn

A visitor sends extra fields, hoping that one of them works. Build a clean copy that holds only `name` and `email`.

```python run want="{'name': 'Mallory', 'email': 'm@example.com'}"
sent = {"name": "Mallory", "email": "m@example.com", "role": "admin"}
allowed = ["name", "email"]
clean = {}

for field in allowed:
    pass   # put the field into clean

print(clean)
```

Hint: `clean[field] = sent[field]`.

> **Why this matters for security:** what you just prevented has a name, **mass assignment**. Without the clean copy, Mallory would now be an admin.

:::quiz
Q: d = {"a": 1}. What does d.get("b") give?
- 0
- An error
* None
- "b"
> .get returns None when the name is missing. d["b"] would stop with a KeyError.
Q: Why copy the allowed fields and not delete the forbidden ones?
* You cannot list every bad field that somebody may invent
- Copying is faster
- Deleting is impossible
- It uses less memory
> A list of what is allowed stays right when new fields appear.
:::
