# Day 17 — AI security II: RAG, agents, poisoning and guardrails

> Track: AI security · Time: 3–4 hours · Builds: data-poisoning demo + an AI app security review

## Learn

Day 16 was the core flaw. Today is the architecture you'll actually be asked to secure: **RAG** and **agents**.

**RAG (retrieval-augmented generation)** — the app fetches documents and feeds them to the model as context. The attack surface: if an attacker can get text into the knowledge base (a support ticket, a public doc you ingest, a wiki page), they can plant **indirect prompt injection** that fires whenever that document is retrieved. Defences: treat retrieved content as untrusted, separate it clearly from instructions, restrict what the model can do with it, and control who can write to the store.

**Agents & tool permissions** — the model can call tools (send email, run SQL, hit APIs, browse). This is **excessive agency** (LLM06) waiting to happen. The rule mirrors Day 8's access control: **authorization lives in the tool, not the prompt.** Each tool enforces who/what/how-much on the server side; high-impact actions need human approval; the agent runs with the *user's* permissions, not god-mode.

**Data & model poisoning** — corrupt the training data or the RAG store so the model learns the attacker's behaviour. Subtle because overall accuracy barely moves. Defences: control and vet data sources, keep a clean held-out test set, monitor for drift, limit how much any one contributor influences the model.

**Guardrails you can build (and test):**
- Input/output filtering (but never your *only* defence — it's bypassable).
- Least-privilege tools + human-in-the-loop for risky actions.
- Segregate untrusted content from instructions.
- Egress control (break the EchoLeak chain).
- Logging of prompts and tool calls; alerting on anomalies; a kill switch.
- **Red-team it** before launch and on a schedule (MITRE ATLAS, NIST AI RMF, ISO/IEC 42001).

> **Real cases.** *Air Canada, 2024* — its chatbot invented a refund policy; a tribunal held the airline liable. Your bot's words are your words. *Chevrolet dealer bot, 2023* — users talked it into "agreeing" to sell a car for $1. **Lesson:** never let model output alone commit you to money or contracts; put a deterministic check in front.

## Lab 1 — poison a classifier (real, local, no tokens)

```bash
cd security-course/labs
python3 m07_ai.py poison
```

```text
message                       clean model   poisoned model
claim your free prize              SPAM           SPAM
free gift offer now                SPAM             ok     <- now slips through
review the invoice on monday         ok             ok
```

Six false "not spam" reports flipped the model for the attacker's phrasing, while other spam is still caught — which is exactly why poisoning hides. Change the `6` to `20`, re-run, then write two defences (limit per-reporter influence; test each new model against a fixed set before release).

## Lab 2 — security-review an AI feature (portfolio piece)

Harbour Clinic wants a chatbot that reads the calendar and books appointments. Produce a one-page review answering:

1. What can it **read**? (only this patient's bookings — enforced by the booking API, not the prompt)
2. What can it **do**? (book/cancel for the signed-in user; high-impact actions need confirmation)
3. What **untrusted content** reaches it? (messages, uploads, web) — how is it segregated?
4. Where do conversations **go**? (storage, retention, training yes/no)
5. What happens when it's **wrong**? (route to a human; no medical/payment commitments from model output)
6. How do you **know**? (logs of prompts + tool calls, anomaly alerts, kill switch)
7. Who **red-teamed** it, with which attacks, and when is the next test?

End with a decision: go / go-with-conditions / no. This document is a strong, distinctive resume artifact — few developers can write it.

## Resume line

> *Threat-model RAG and agentic LLM systems (indirect injection via retrieval, excessive agency, data poisoning) and design/test guardrails: least-privilege tools, human-in-the-loop, content segregation and egress control.*

:::quiz
Q: An attacker plants instructions in a support doc your RAG app later retrieves. Which risks combine?
* Indirect prompt injection + vector/RAG store poisoning
- CSRF + XSS
- SQLi + SSRF
- Replay + brute force
> Writable knowledge stores let injected instructions fire on retrieval.
Q: Where must an AI agent's tool permissions be enforced?
- In the system prompt
* In the tool/server, against the user's own permissions
- In the model weights
- In the UI
> Prompt-level limits are bypassable; authorization must be deterministic and server-side.
Q: A fraud model quietly stops flagging one merchant after outsiders influence its feedback data. What happened?
* Data poisoning
- Prompt injection
- Evasion
- Hallucination
> Training/feedback data was corrupted; overall accuracy barely moved, hiding it.
Q: A chatbot "agrees" to sell a product for $1. What's the design fix?
- A bigger model
* Never let model output alone commit money/contracts; put a deterministic check in front
- A disclaimer
- Lower temperature
> Business-critical commitments need code, not model text, to decide.
:::
