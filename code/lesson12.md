# Lesson 12 — One click, all the way to the backend

> Programming from zero · 40 minutes

The **frontend** is the part you see, running in your browser. The **backend** is the part you do not see, running on somebody's server. When you press Buy, your click visits about nine places and comes back, often in less time than a blink.

:::sim journey

## The same journey as a program

Here is a complete miniature backend. Press **Watch it run** and follow one order through it.

```python run want="200 paid 4200|401 please log in|400 unknown product|orders saved: 1"
sessions = {"ticket-1": "amira"}
catalog = {"A1": 4200, "A2": 1500}
database = []

def check_login(request):
    return sessions.get(request.get("cookie"))

def work_out_price(request):
    return catalog.get(request.get("sku"))

def save(user, sku, amount):
    database.append({"user": user, "sku": sku, "amount": amount})

def checkout(request):
    user = check_login(request)
    if user is None:
        return "401 please log in"
    amount = work_out_price(request)
    if amount is None:
        return "400 unknown product"
    save(user, request["sku"], amount)
    return f"200 paid {amount}"

print(checkout({"cookie": "ticket-1", "sku": "A1", "price": 1}))
print(checkout({"cookie": "guess", "sku": "A1"}))
print(checkout({"cookie": "ticket-1", "sku": "ZZ"}))
print("orders saved:", len(database))
```

Look at the first order: it carries `"price": 1`. Nobody reads it. The backend looks the price up itself.

Notice the **layers** as well. One function talks to visitors, one knows the prices, one stores things. Each can be changed without touching the others.

## All or nothing: transactions

Money leaves one account and arrives in another. What if the power fails in between? A database groups the steps into a **transaction**: either all of them count, or none.

```python run want="after the crash: {'amira': 100, 'shop': 0}"
accounts = {"amira": 100, "shop": 0}

def pay(amount, power_cut):
    before = dict(accounts)          # remember the starting point
    try:
        accounts["amira"] -= amount
        if power_cut:
            raise RuntimeError("power cut!")
        accounts["shop"] += amount
    except RuntimeError as problem:
        accounts.clear()
        accounts.update(before)      # roll back
        print("rolled back:", problem)

pay(42, power_cut=True)
print("after the crash:", accounts)
```

**Try it:** delete the two lines after `except` that restore the accounts. Where did the 42 go?

## Real time: when the server speaks first

Normally the browser asks and the server answers. A chat, a taxi on a map or a live score needs the opposite.

| Way | How it works | Used for |
|---|---|---|
| Polling | "Anything new?" every few seconds | simple dashboards |
| Server-sent events | the server keeps one answer open and adds to it | live scores, notifications |
| WebSocket | one open line, both sides talk | chat, games, editing together |

And slow jobs, such as sending a receipt, wait in a **queue**, so that you get your "thank you" at once:

```python run want="shop: thank you, order 7|worker: receipt for order 7"
from collections import deque

queue = deque()

def shop(order):
    queue.append(order)               # leave a note for later
    print("shop: thank you, order", order)

def worker():
    while queue:
        order = queue.popleft()       # oldest note first
        print("worker: receipt for order", order)

shop(7)
shop(8)
shop(9)
print("...visitors already see their thank-you page...")
worker()
```

The shop does not wait for the worker. In a real system the worker is a separate program, often on another computer, and the queue is kept by a tool such as Redis or RabbitMQ.

## Your turn

Asking the database is slow, so remember answers in a **cache**. Repair `price` so that the second question does not go to the database. It should end with `database asked 1 times`.

```python run want="database asked 1 times"
asked = 0
cache = {}

def ask_database(sku):
    global asked
    asked = asked + 1
    return {"A1": 4200}.get(sku)

def price(sku):
    # if sku is in the cache, return it from there
    answer = ask_database(sku)
    # remember the answer in the cache
    return answer

price("A1")
price("A1")
print("database asked", asked, "times")
```

> **Why this matters for security:** every stop on this journey is a stop on the attacker's list too. When you test an app, walk the same path and ask at each stop: what if this were a lie?

:::quiz
Q: Which part may decide the final price?
- The browser
- The DNS server
* The backend
- The cache of the visitor
> The browser belongs to the visitor. Only the backend is yours.
Q: A page is slow and the database takes 400 of 480 milliseconds. What do you look at first?
- A faster font
* The query, and whether an index is missing
- More colours
- Moving to another programming language
> Improve the longest stop first. The rest hardly matters.
Q: What does a transaction guarantee?
- That it is fast
* That all steps count, or none of them
- That nobody can see it
- That it is free
> Half a payment is worse than no payment.
:::
