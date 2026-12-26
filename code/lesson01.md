# Lesson 1 — Your first program

> Programming from zero · 20 minutes · Nothing to install

A program is a list of instructions. The computer follows them from top to bottom, exactly as written. It never gets bored and never guesses what you meant.

We use **Python**. It reads almost like English, it is widely used in security work, and all the labs in this course are written in it.

## Try it

Press **Run**.

```python run want="Hello, world"
print("Hello, world")
```

`print` is a command: show this. The round brackets hold what to show. The quotes mean "this is text, take it as it is".

## Order matters

Press **Watch it run** and see the highlight move.

```python run
print("1. Boil water")
print("2. Add tea")
print("3. Wait")
```

Swap two lines and run it again. The computer does not mind that your tea is now wrong. Noticing that is *your* job, and it is most of programming.

## Break it on purpose

This program has a mistake. Run it, read the message, and repair it.

```python run want="I fixed it"
prnt("I fixed it")
```

The message names the line and the word it does not know. Error messages are help, not blame. Read them slowly, last line first.

## Your turn

Make this print your name on one line and a reason to learn on the next. Then add a third line.

```python run
print("My name is ...")
print("I want to learn because ...")
```

> **Why this matters for security:** attackers and defenders both live from the difference between what someone *meant* and what the program *says*. You just met that difference.

:::quiz
Q: A program has three print lines. In which order do they run?
- All at the same time
* From top to bottom
- The shortest first
- In a random order
> Unless you say otherwise, Python runs one line after another, from the top.
Q: You see "NameError on line 1: name 'prnt' is not defined". What happened?
- The computer is broken
- The text is too long
* Python does not know the word prnt, probably a typing mistake
- You need the internet
> The message names the word and the line. Compare it letter by letter with the right one.
:::
