# Lesson 10 — Build it, break it, fix it

> Programming from zero · 45 minutes · Your first security project

You have all the pieces: boxes, choices, loops, functions, dictionaries, text and errors. Now build a small login, attack it with your own program, and repair it.

## Build

```python run want="welcome amira|wrong user or password"
users = {"amira": "sunshine", "chen": "clinic-22"}

def login(name, password):
    if name in users and users[name] == password:
        return "welcome " + name
    return "wrong user or password"

print(login("amira", "sunshine"))
print(login("amira", "guess"))
```

It works. Every ordinary test passes.

## Break

Now be Mallory. You know one name and a list of popular passwords.

```python run want="found it after 4 tries"
users = {"amira": "sunshine", "chen": "clinic-22"}

def login(name, password):
    return name in users and users[name] == password

popular = ["123456", "password", "qwerty", "sunshine", "iloveyou"]
tries = 0

for guess in popular:
    tries = tries + 1
    if login("amira", guess):
        print("found it after", tries, "tries:", guess)
        break
```

`break` leaves the loop early. Two things made this easy: the program never said "enough", and the password was popular. There is a third problem too. Anyone who sees the `users` box sees every password.

## Fix

```python run want="too many tries|stored: scrambled"
import hashlib, hmac, os

def scramble(password, salt):
    # Slow on purpose: 20,000 rounds for every guess.
    # In real projects use Argon2id, scrypt or bcrypt from a trusted library.
    mix = salt + password.encode()
    for _ in range(20_000):
        mix = hashlib.sha256(mix + salt).digest()
    return mix

def new_user(password):
    if len(password) < 12:
        raise ValueError("at least 12 characters, please")
    salt = os.urandom(16)
    return {"salt": salt, "hash": scramble(password, salt), "failed": 0}

users = {"amira": new_user("green-tram-sings-42")}

def login(name, password):
    user = users.get(name)
    if user is None:
        return "wrong user or password"
    if user["failed"] >= 3:
        return "too many tries, wait 15 minutes"
    if hmac.compare_digest(user["hash"], scramble(password, user["salt"])):
        user["failed"] = 0
        return "welcome " + name
    user["failed"] += 1
    return "wrong user or password"

for guess in ["123456", "password", "qwerty", "sunshine"]:
    print(guess.ljust(10), login("amira", guess))

print("stored: scrambled, for example", users["amira"]["hash"].hex()[:16])
```

What changed:

1. **Slow, salted scrambling.** Reading the box no longer gives you the passwords.
2. **A counter.** After three wrong tries, guessing stops.
3. **Longer passwords,** checked when the account is made.
4. **The same answer** for a wrong name and a wrong password, so Mallory does not learn which names exist.

## Your turn

Three questions. Change the program to test your answers.

1. Mallory fails three times on purpose, just to lock Amira out. What would you do about that?
2. Mallory tries one password on a thousand accounts. Which counter do you need now?
3. How would you prove to a colleague that the repair works? (Run the *attack* again. That is called a retest, and you will do it every day from here.)

> **You can code now.** Continue with Lessons 11 to 13 to see what happens under the hood, or go to **Day 0**. When a day shows you Python, you will be able to read it, and that puts you ahead of many people who only run tools.

:::quiz
Q: Why run the old attack again after a repair?
- To slow down the server
* It is the proof that the hole is closed
- Because the rules demand it
- To collect more passwords
> A repair you have not attacked is a guess.
Q: The login says "no such user" for unknown names. What does an attacker gain?
- Nothing
- The passwords
* A way to find out which names exist
- A faster connection
> Give the same answer in both cases.
:::
