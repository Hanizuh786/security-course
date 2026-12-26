# Lesson 8 — When things go wrong: errors

> Programming from zero · 25 minutes

Visitors type nonsense, files go missing, networks drop. A good program expects it.

```python run want="that is not a number"
typed = "twelve"

try:
    quantity = int(typed)
    print("ordering", quantity)
except ValueError:
    print("that is not a number")
```

Python tries the first part. If it fails with that kind of error, it jumps to `except`. Change `typed` to `"12"` and **watch it run** again.

## Fail closed

What should a door do when its lock breaks? In a bank, stay shut.

```python run want="broken check: True|careful check: False"
def ask_permission_server(user):
    raise TimeoutError("no answer")

def broken_check(user):
    try:
        return ask_permission_server(user)
    except Exception:
        return True      # "it will probably be fine"

def careful_check(user):
    try:
        return ask_permission_server(user)
    except Exception:
        return False     # no answer means no

print("broken check:", broken_check("mallory"))
print("careful check:", careful_check("mallory"))
```

The first one is called **failing open**. If Mallory can make the permission server slow, Mallory gets in. It is on the OWASP list you will meet on Day 9.

## Say little to strangers, much to yourself

```python run want="visitor sees: Something went wrong. Number 7F3A."
def show(error):
    print("log keeps:   ", type(error).__name__, "-", error)
    print("visitor sees: Something went wrong. Number 7F3A.")

try:
    open("/secret/config.txt")
except OSError as error:
    show(error)
```

The full message contains file names and details. That helps you, and it helps an attacker. So the visitor gets a number, and the log gets the story.

## Your turn

Make `safe_age` return `None` for text that is not a number, and also for numbers below 0 or above 130.

```python run want="34 None None None"
def safe_age(typed):
    return int(typed)

print(safe_age("34"), safe_age("abc"), safe_age("-5"), safe_age("999"))
```

> **Why this matters for security:** testers send strange input on purpose. The happy path has been tested a thousand times. The unhappy one often never has.

:::quiz
Q: The permission service does not answer. What should the program do?
- Let the user in and check later
* Refuse, and log it
- Try for ever
- Delete the user
> Fail closed: no answer means no.
Q: What should a visitor see after an unexpected error?
- The full error text
- The database query
* A short friendly message with a reference number
- Nothing at all
> The details go to your log, where they help you and nobody else.
:::
