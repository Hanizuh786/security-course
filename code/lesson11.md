# Lesson 11 — What happens inside when a line runs

> Programming from zero · 40 minutes · From your keyboard down to the processor

You type `print(price * 2)`, press Run, and see 84. It feels like one step. It is at least six.

:::sim xray

Every code box in this course now has a **Look inside this line** button too. Click on any line first, then press it.

## The six stages

| Stage | What goes in | What comes out | Everyday picture |
|---|---|---|---|
| 1. Encoding | keys you press | numbers, stored as 0 and 1 | Morse code |
| 2. Tokens | characters | words and signs | finding the words in a sentence |
| 3. Tree | tokens | what belongs together | finding the verb and the object |
| 4. Bytecode | the tree | a list of small steps | a recipe |
| 5. Processor | bytecode steps | electrical switching | the cook's hands |
| 6. System call | a request | something you can see | asking the waiter, because guests may not enter the kitchen |

Two of these explain errors you have already met. A `SyntaxError` comes from stage 3: **nothing** has run yet. A `NameError` comes from stage 4: the lines above it have already run.

## See the bytecode yourself

Python has a tool for this, called `dis` (for "disassemble").

```python run want="LOAD_FAST|BINARY_OP"
import dis

def total(price, quantity):
    return price * quantity

dis.dis(total)
```

The exact steps differ a little between Python versions. The idea stays the same.

## Where do the values live?

- The **stack** is a small pile for the step in progress, quick to use and soon forgotten.
- The **heap** is the large storeroom where lists, texts and objects live. A variable is a **label** tied to something in the storeroom, not the thing itself.

That second point surprises everybody once:

```python run want="['A1', 'A2', 'gift']|True"
basket = ["A1", "A2"]
copy = basket              # a second label, not a second basket

copy.append("gift")
print(basket)
print(basket is copy)      # is it the very same object?
```

**Try it:** change the second line to `copy = list(basket)`. Now there are two baskets.

## Why some languages are faster

- **Python** translates to bytecode, and a program reads that bytecode step by step. Quick to write, slower to run.
- **JavaScript** and **Java** start in a similar way, then turn the busiest parts into processor instructions while running (this is called JIT).
- **C, C++, Rust and Go** are translated into processor instructions *before* you ship the program.

It rarely matters for a web shop, which mostly waits for the database. Let us measure, not guess:

```python run
import time

def add_up(n):
    total = 0
    for i in range(n):
        total = total + i
    return total

start = time.perf_counter()
add_up(300_000)
mine = time.perf_counter() - start

start = time.perf_counter()
sum(range(300_000))
builtin = time.perf_counter() - start

print(f"my loop:       {mine * 1000:.1f} ms")
print(f"built-in sum:  {builtin * 1000:.1f} ms")
```

`sum` does the same work inside compiled C code, so it skips the step-by-step reading.

## In real life

- **Security scanners** read your code as a *tree* (stage 3). This is how they find `execute(f"...{name}...")` without running it.
- **Malware analysts** read *bytecode or processor instructions*, because they rarely have the source.
- **Sandboxes** guard *system calls* (stage 6). A phone app that wants your camera has to ask there.

## Your turn: build a tiny scanner

This finds dangerous calls by reading the tree. Add `exec` to the list, so that both are found.

```python run want="line 2: eval|line 3: exec"
import ast

code = '''name = "Amira"
eval(name)
exec("print(1)")
print("evaluate me")'''

dangerous = ["eval"]

for node in ast.walk(ast.parse(code)):
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
        if node.func.id in dangerous:
            print(f"line {node.lineno}: {node.func.id}")
```

Notice that the text "evaluate me" does not fool it. A simple text search for "eval" would have raised a false alarm.

:::quiz
Q: You see a SyntaxError on line 9. Did line 1 run?
- Yes
* No, Python checks the grammar of the whole file before it runs anything
- Only if line 1 was print
- It depends on the computer
> The tree is built for the whole file first. Without a tree there is no bytecode.
Q: a = [1]; b = a; b.append(2). What is in a?
- [1]
* [1, 2]
- [2]
- An error
> a and b are two labels on one list.
Q: Why can a program not write to the screen directly?
- Python is too slow
- The screen is read-only
* The operating system guards the hardware, and programs have to ask through a system call
- Only administrators may print
> That checkpoint is what keeps one program from reading another one's data.
:::
