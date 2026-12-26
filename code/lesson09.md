# Lesson 9 — How the web works, in code

> Programming from zero · 35 minutes

When you open a page, your browser sends a short text, the **request**. The server answers with another text, the **response**. That is the whole web.

```python run want="method: GET|path: /invoice|id: 101"
request = "GET /invoice?id=101 HTTP/1.1"

method, address, version = request.split()
path, question = address.split("?")
name, value = question.split("=")

print("method:", method)
print("path:", path)
print(name + ":", value)
```

- **GET** asks for something. **POST** sends something, such as a form or an order.
- The **path** says which page.
- After `?` come extra details. **Anyone can change them.** They are simply text in the address bar.

## A tiny server

```python run want="200 Welcome to the shop|404 Not found"
def home(details):
    return "200 Welcome to the shop"

def product(details):
    names = {"A1": "Blood pressure monitor", "A2": "Thermometer"}
    if details.get("sku") in names:
        return "200 " + names[details["sku"]]
    return "404 Not found"

pages = {"/": home, "/product": product}

def server(path, details):
    if path in pages:
        return pages[path](details)
    return "404 Not found"

print(server("/", {}))
print(server("/product", {"sku": "A2"}))
print(server("/admin", {}))
```

**Watch it run.** `pages` is a dictionary whose values are *functions*. Real web frameworks do the same thing with more features.

## Remembering who you are

The web forgets you after every request. So at login the server hands you a random ticket, and your browser shows it each time. The ticket is a **cookie**.

```python run want="hello amira|please log in"
import secrets

sessions = {}

def login(user):
    ticket = secrets.token_hex(16)
    sessions[ticket] = user
    return ticket

def page(ticket):
    user = sessions.get(ticket)
    if user is None:
        return "please log in"
    return "hello " + user

cookie = login("amira")
print(page(cookie))
print(page("guessed-ticket"))
```

Whoever holds the ticket *is* Amira, as far as the server knows. That is why stealing cookies is worth the trouble (Day 7), and why tickets must be impossible to guess.

## Status numbers worth knowing

| Number | Meaning |
|---|---|
| 200 | Here you are |
| 302 | It is over there |
| 401 | I do not know who you are |
| 403 | I know you, and no |
| 404 | No such thing |
| 500 | I broke |

## Your turn

Add a page `/hours` that answers `200 Open 9 to 5`.

```python run want="200 Open 9 to 5"
def home(details):
    return "200 Welcome"

pages = {"/": home}

def server(path, details):
    if path in pages:
        return pages[path](details)
    return "404 Not found"

print(server("/hours", {}))
```

:::quiz
Q: In /invoice?id=101, who can change the number 101?
- Only the server
- Only an administrator
* Anyone, it is text in the address bar
- Nobody
> So the server has to check every time whether this user may see that invoice.
Q: Why must a session ticket be random?
- To look professional
- To save memory
* If it can be guessed, anyone can become that user
- Browsers demand it
> The ticket stands for the whole login.
:::
