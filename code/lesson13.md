# Lesson 13 — Design patterns you will really meet

> Programming from zero · 50 minutes

A **design pattern** is a good answer to a problem that keeps coming back, with a name so that people can talk about it. "Use an observer here" saves ten minutes of explaining.

## Which one is used most?

There is no official ranking, and it depends on the kind of program. In web development, which is what this course is about, these are the ones you will run into almost daily:

| Pattern | The idea in one line | Where you have already met it |
|---|---|---|
| **Layers / MVC** | screen, rules and storage are kept apart | nearly every web framework: Django, Rails, Laravel, Spring |
| **Middleware chain** | every request walks through the same row of checks | Express, Django, Laravel |
| **Observer** | "tell me when it happens" | button clicks, webhooks, notifications |
| **Repository** | one place talks to the database | most larger backends |
| **Strategy** | swap the method, keep the rest | payment methods, delivery options, sorting |
| **Factory** | one function decides what to create | opening the right file reader, connecting to the right database |
| **Singleton** | exactly one of it, shared by all | settings, a pool of database connections |
| **Decorator** | wrap extra behaviour around a function | `@login_required`, `@app.route` |
| **Adapter** | a travel plug between two shapes | switching to another payment company |

If you learn only one, learn **layers**. Almost every web app is built that way, and it is the first thing you look for when you read somebody else's code.

:::sim patterns

## Layers, with a repository

```python run want="amira pays 6720"
# Storage: the only place that knows where prices are kept
class ProductRepository:
    def __init__(self):
        self.rows = {"A1": 4200, "A2": 1500}
    def price_of(self, sku):
        return self.rows[sku]

# Rules: knows how a shop works, but not where data lives or how it looks
class CheckoutService:
    def __init__(self, products):
        self.products = products
    def total(self, sku, quantity, percent_off=0):
        amount = self.products.price_of(sku) * quantity
        return amount * (100 - percent_off) // 100

# Screen: talks to people, calculates nothing
def show(user, amount):
    print(user, "pays", amount)

service = CheckoutService(ProductRepository())
show("amira", service.total("A1", 2, percent_off=20))
```

A `class` is a plan for making objects: data together with the functions that use it. `self` means "this one". `__init__` runs when a new object is made.

**Why it pays off:** in a test you can hand the service a pretend repository. And because only one class talks to the database, there is only one place to check for SQL injection.

## Observer

```python run want="email: receipt for 7|fraud: checking 7"
listeners = []

def when_paid(function):
    listeners.append(function)

when_paid(lambda order: print("email: receipt for", order))
when_paid(lambda order: print("warehouse: pack", order))
when_paid(lambda order: print("fraud: checking", order))

def order_paid(order):
    for listener in listeners:
        listener(order)

order_paid(7)
```

**Try it:** make the warehouse listener fail with an error. Does the fraud check still run? Put a `try` around the call.

## Decorator and middleware

```python run want="deleted A1|403 not allowed"
def admin_only(function):
    def guarded(user, *details):
        if user["role"] != "admin":
            return "403 not allowed"
        return function(user, *details)
    return guarded

@admin_only
def delete_product(user, sku):
    return "deleted " + sku

print(delete_product({"name": "sam", "role": "admin"}, "A1"))
print(delete_product({"name": "mallory", "role": "customer"}, "A1"))
```

`@admin_only` wraps the function below it in a guard. Now look for functions **without** the `@` line: that is how testers find forgotten checks in seconds.

## Strategy and adapter

```python run want="card: 4200 + fee 83|voucher: 4200 + fee 0"
def card(amount):
    return amount * 15 // 1000 + 20

def voucher(amount):
    return 0

ways_to_pay = {"card": card, "voucher": voucher}

def checkout(amount, way):
    if way not in ways_to_pay:
        return "refused: unknown way to pay"
    return f"{way}: {amount} + fee {ways_to_pay[way](amount)}"

print(checkout(4200, "card"))
print(checkout(4200, "voucher"))
print(checkout(4200, "__import__"))
```

The dictionary is also a guard: only names on the list can be chosen, whatever a visitor sends.

## When not to use one

Patterns cost something: more files, more names, more places to look. A program of fifty lines does not need a repository. Feel the problem first, usually the **second** time you change the same thing in three places. Then reach for the pattern.

Two warnings from practice:

- A **singleton** that holds data about "the current user" can show one visitor another visitor's data, because everybody shares it.
- A **factory** that creates whatever name a visitor sends is a way to run code you never meant to run. Use a list of allowed names, as above.

## Your turn

Add a new way to pay, `bank`, with a fixed fee of 35, **without changing** `checkout`.

```python run want="bank: 35"
def card(amount):
    return amount * 15 // 1000 + 20

ways_to_pay = {"card": card}

def checkout(amount, way):
    if way not in ways_to_pay:
        return "refused"
    return ways_to_pay[way](amount)

print("bank:", checkout(4200, "bank"))
```

:::quiz
Q: A payment succeeds, and email, warehouse and statistics all need to know. Which pattern fits?
- Singleton
* Observer
- Adapter
- Factory
> One event, many listeners. The checkout does not need to know who they are.
Q: You switch to another payment company whose commands have different names. What helps?
* An adapter
- A bigger server
- An observer
- Another programming language
> The adapter translates, so the rest of the shop stays as it is.
Q: What is the first thing to look for in a stranger's web app?
- The colours
- The number of files
* The layers: where requests arrive, where rules live, where data is stored
- The longest function
> Once you know the layers, you know where each kind of bug would be.
:::
