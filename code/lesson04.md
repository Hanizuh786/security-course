# Lesson 4 — Lists and loops

> Programming from zero · 30 minutes

A **list** is one box that holds many things in order. A **loop** does the same steps for each of them.

```python run want="checking chen"
users = ["amira", "chen", "sam"]

for user in users:
    print("checking", user)

print("done")
```

Press **Watch it run**. The box `user` gets a new value each time round. The last line is not indented, so it runs once, after the loop.

## Counting as you go

```python run want="3 failed logins"
results = ["ok", "fail", "fail", "ok", "fail"]
failed = 0

for result in results:
    if result == "fail":
        failed = failed + 1

print(failed, "failed logins")
```

This is a pattern you will use for ever: start at zero, look at everything, add one when it fits.

## Picking from a list

```python run want="first: amira|last: sam|how many: 3"
users = ["amira", "chen", "sam"]
print("first:", users[0])
print("last:", users[-1])
print("how many:", len(users))
users.append("mallory")
print(users)
```

Counting starts at **zero**. Everyone trips over that at first, and professionals still do.

## Repeating until something happens

```python run want="locked after 3 tries"
tries = 0
while tries < 3:
    tries = tries + 1
    print("wrong password, try number", tries)
print("locked after", tries, "tries")
```

If the condition never becomes false, the loop never ends. Here, the page stops a runaway program after eight seconds, so you can try it safely: delete the line `tries = tries + 1`.

## Your turn

Print only the orders above 100, and then how many there were. Expected: `250`, `120`, and `2 big orders`.

```python run want="250|120|2 big orders"
orders = [40, 250, 99, 120, 100]
big = 0

for order in orders:
    print(order)

print(big, "big orders")
```

> **Why this matters for security:** you now know enough to write a password guesser, and enough to write the program that notices one. Days 4 and 5 do both.

:::quiz
Q: users = ["a", "b", "c"]. What is users[1]?
- "a"
* "b"
- "c"
- An error
> Counting starts at 0, so number 1 is the second item.
Q: What makes a while loop run for ever?
- A long list
- Too many print lines
* Nothing inside ever makes the condition false
- Using numbers
> The loop checks the condition each time round. Something has to change.
:::
