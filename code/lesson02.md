# Lesson 2 — Boxes with names: variables

> Programming from zero · 25 minutes

To remember something, put it in a box with a name on it. That is a **variable**.

```python run want="126"
price = 42
quantity = 3
total = price * quantity
print(total)
```

Press **Watch it run** and look at the boxes on the right. Each line fills or uses a box.

`=` does not mean "is equal to". It means **put the thing on the right into the box on the left**. `*` means times.

## Boxes can change

```python run want="stock is now 7"
stock = 10
stock = stock - 3
print("stock is now", stock)
```

Read the second line from the right: take what is in `stock`, subtract 3, put the result back.

## Numbers and text are different things

```python run want="22|4"
print("2" + "2")
print(2 + 2)
```

With quotes it is **text** (a *string*), and `+` glues text together. Without quotes it is a **number**. Everything a visitor types into a web page arrives as *text*, so programs convert it: `int("42")` gives the number 42.

## Putting values into a sentence

```python run want="Amira bought 3 for 126 pounds"
name = "Amira"
quantity = 3
total = 126
print(f"{name} bought {quantity} for {total} pounds")
```

The `f` before the quotes means "fill in the curly brackets".

## Your turn

Repair this. It should say how much change the customer gets: 8.

```python run want="Change: 8"
paid = "50"
price = 42
change = paid - price
print("Change:", change)
```

Hint: one of the boxes holds text.

> **Why this matters for security:** ask of every box, "who is allowed to fill it?". A `price` box filled by the customer is Day 11 of this course.

:::quiz
Q: After x = 5 and then x = x + 1, what is in x?
- 5
* 6
- "x + 1"
- An error
> The right side is worked out first, using the old value. Then the result goes into the box.
Q: What does "10" + "5" give?
- 15
* "105"
- 5
- An error
> Both are text, so + glues them together.
:::
