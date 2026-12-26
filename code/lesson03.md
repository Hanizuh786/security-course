# Lesson 3 — Making choices: if

> Programming from zero · 25 minutes

So far your programs do the same thing every time. With `if` they can decide.

```python run want="Welcome in"
age = 20

if age >= 18:
    print("Welcome in")
else:
    print("Sorry, not today")
```

Two things to notice. The line ends with a **colon**. And the lines below it are **indented** by four spaces: that is how Python knows which lines belong to the choice. (In the code boxes here, the Tab key adds the four spaces.)

Change the age to 12 and press **Watch it run**. One line is skipped.

## Comparing

| You write | It means |
|---|---|
| `==` | is equal to (two signs, because one `=` fills a box) |
| `!=` | is not equal to |
| `<` `>` | less than, greater than |
| `<=` `>=` | at most, at least |
| `and` `or` `not` | combine them |

## More than two ways

```python run want="Too many at once"
quantity = 500

if quantity < 1:
    print("At least one, please")
elif quantity > 20:
    print("Too many at once")
else:
    print("Order placed")
```

`elif` is short for "else if". Python takes the **first** one that is true and skips the rest. Firewalls work exactly like this (Day 15).

## Your turn

Staff may enter when they have a badge **and** know the code. This version lets the wrong people in. Repair it so that it prints "door stays closed".

```python run want="door stays closed"
has_badge = True
code = "0000"

if has_badge or code == "7319":
    print("door opens")
else:
    print("door stays closed")
```

> **Why this matters for security:** one wrong word, `or` in place of `and`, and the door is open. Much of security testing is trying the combinations nobody thought about.

:::quiz
Q: What is the difference between = and ==?
- None
* = puts a value in a box, == asks whether two values are equal
- == is for text only
- = is older
> Filling and asking are different jobs, so they have different signs.
Q: quantity is -3. Which check stops it?
- if quantity > 20
- if quantity == 0
* if quantity < 1
- if quantity != 1
> -3 is less than 1. People forget negative numbers because honest customers never type them.
:::
