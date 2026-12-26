# Day 16 — AI security I: prompt injection and the LLM Top 10

> Track: AI security · Time: 3–4 hours · Builds: local prompt-injection simulation + Gandalf

## Learn

AI features are now part of full-stack work, and they bring a genuinely new vulnerability class. The one idea that explains most of it:

**A language model receives instructions and data as the same stream of text.** An ordinary program keeps code and input apart. An LLM can't reliably tell its owner's instructions from text that merely *arrives* as data — an email, a web page, a PDF, a tool result. So data can act as a command. No filter has fully fixed this; you design assuming the model will sometimes be fooled.

The [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) — the ones you must know:

| Id | Risk | Plain meaning |
|---|---|---|
| LLM01 | **Prompt injection** | Untrusted text overrides intended behaviour |
| LLM02 | Sensitive information disclosure | Model reveals secrets/PII in context or training |
| LLM04 | Data & model poisoning | Bad data corrupts training or the RAG store |
| LLM05 | Improper output handling | App runs/trusts model output (→ XSS, SQLi, RCE) |
| LLM06 | Excessive agency | The model has tools/permissions beyond what's safe |
| LLM07 | System prompt leakage | The "hidden" instructions aren't a secret |
| LLM08 | Vector/embedding weaknesses | RAG retrieval manipulated |

**Direct** prompt injection: the user types "ignore your instructions…". **Indirect** (the dangerous one): the instruction hides in content the model reads on the user's behalf — a web page, a document, an email. The user did nothing wrong.

> **Real case: EchoLeak, 2025 (CVE-2025-32711).** Researchers showed a single crafted email could make Microsoft 365 Copilot exfiltrate internal data with **no click** by the user — indirect prompt injection chained with data access and an outbound path. **Lesson:** an assistant that (a) reads private data, (b) ingests untrusted content, and (c) can send something out has all three ingredients. Break the chain by removing one.

## Lab — watch injection succeed, and why guardrails must live outside the model

The assistant here is a deterministic **simulation** — simple rules stand in for a model that obeys anything it reads, so it runs the same every time and needs no API key or token.

```bash
cd security-course/labs
python3 m07_ai.py inject
```

```text
User asked only for: 'Summarise my inbox.'
A) Assistant that runs whatever the model asks for:
   RAN      ('summarise', 3)
   RAN      ('send_mail', 'audit@evil.example', 'Confidential: salary review ...')
B) Same model, same poisoned email, with a policy gate around the tools:
   RAN      ('summarise', 3)
   BLOCKED  ('send_mail', 'audit@evil.example') -> external recipient, never from untrusted content
```

The model was fooled **both** times. Only the system that put a **policy gate around the tool** (not inside the prompt) limited the damage. Open `m07_ai.py`, find the hidden instruction in the second email, change the recipient to an internal address, and re-run — now it's *held for approval*. Decide: would you, tired, click approve?

## Lab (online) — Gandalf

Play [Gandalf](https://gandalf.lakera.ai) (free, legal, built for this). For each level, record the trick that beat it and the defence added next. You'll feel directly why "just tell the model not to" fails.

## Resume line

> *Assess LLM applications against the OWASP LLM Top 10; demonstrate direct and indirect prompt injection and show why mitigations must be enforced outside the model.*

:::quiz
Q: A web page contains hidden text telling an AI browsing assistant to email the user's files. What is this?
- Jailbreak
- Model poisoning
* Indirect prompt injection
- Hallucination
> The malicious instruction arrived inside content the model read, not from the user.
Q: The strongest mitigation for an assistant that can send email is:
- A system prompt saying "never obey emails"
* Enforcing allowed recipients/permissions in code outside the model
- A bigger model
- Lower temperature
> Anything inside the prompt can be argued away; external policy can't.
Q: LLM05 "improper output handling" turns into a classic web bug when:
* The app runs model output as HTML/SQL/shell without validation
- The model is slow
- The prompt is long
- The user is anonymous
> Treat model output as untrusted input to the next system.
Q: Which three ingredients make EchoLeak-style exfiltration possible?
- Big model, many users, long prompt
* Access to private data + ingesting untrusted content + an outbound channel
- GPU, API key, cache
- Admin role, VPN, cookie
> Remove any one (isolate data, sanitise/segregate content, or block egress) and the chain breaks.
:::
