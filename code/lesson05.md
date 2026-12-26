# Lesson 5 — Your own commands: functions

> Programming from zero · 30 minutes

You have used commands such as `print` and `len`. With `def` you make your own.

```python run want="84|1500"
def total(price, quantity):
    return price * quantity

print(total(42, 2))
print(total(1500, 1))
```

- `def` says: remember these steps under the name `total`.
- `price` and `quantity` are the **inputs**. They get filled in when you call it.
- `return` hands back the answer and leaves the function.

Press **Watch it run**. Python jumps up into the function and back, twice.

## Print or return?

`print` shows something to a person. `return` gives something to the rest of the program. If you forget `return`, the answer is `None`, which means "nothing".

```python run
def forgot(price):
    price * 2

print(forgot(42))
```

It prints `None`. Repair it so that it prints 84.

## One rule, one place

```python run want="amira: True|mallory: False"
def may_read(user, owner):
    return user == owner

for user in ["amira", "mallory"]:
    print(user + ":", may_read(user, "amira"))
```

If twenty pages each have their own copy of this check, one of them will be forgotten. If all twenty call `may_read`, you repair it once. That is Day 8 in one sentence.

## Your turn

Finish `discount` so that it takes a percentage off, but never more than 50 percent.

```python run want="80.0|50.0"
def discount(price, percent):
    # if percent is more than 50, make it 50
    return price

print(discount(100, 20))
print(discount(100, 90))
```

Hint: `price * (100 - percent) / 100`.

> **Why this matters for security:** a function that checks its own inputs protects every place that uses it.

:::quiz
Q: What does return do?
- Shows text on the screen
* Hands back a value and leaves the function
- Starts the program again
- Deletes the function
> print is for people, return is for the rest of the program.
Q: Why put a permission check into one function?
- It runs faster
- Python requires it
* There is one place to get right and one place to repair
- It hides the code
> Copies drift apart, and the forgotten copy is the hole.
:::
