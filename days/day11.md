# Day 11 — Payment gateways I: amounts, prices and orders

> Track: Payments · Time: 3–4 hours · Builds: attack + fix the checkout (price, coupon, IDOR)

## Learn

Payment bugs are where appsec meets money, and they are overwhelmingly **business-logic** bugs — the code does exactly what it was told, for the wrong amount or the wrong person. No scanner finds these; you reason about them.

The golden rule: **the server owns the money.** The client may say what to buy; it must never say what to charge.

Today's three flaw families:

1. **Price / amount tampering** — the app trusts a `price` or `amount` sent by the browser. Always recompute from the server-side catalog; the request carries only `sku` and `qty`.
2. **Coupon / discount abuse** — stacking a coupon, applying it many times, negative quantities, integer overflow, or rounding a total to zero. Validate: one coupon, server-side, with caps, after recomputing the price.
3. **Order IDOR/BOLA** — reading or acting on another customer's order by id (you saw this on Day 8; here it exposes payment details).

How real payment flows work (so you know where to attack): you create an order server-side → you charge via the provider's SDK/API with the **server's** amount → the provider confirms, ideally via a **signed webhook** (Day 12) → you fulfil only after confirmation. Attacks target every arrow.

> **Real case pattern.** Price-tampering and coupon-logic flaws are among the most frequently paid bug-bounty categories on e-commerce targets precisely because they're invisible to scanners and cost real money per exploit. Interviewers love them because they test reasoning, not tool use.

## Lab — break the checkout, then harden it

Everything is local and uses the provider's **test card** `4242 4242 4242 4242`. No real money, no real gateway.

```bash
cd security-course/labs
python3 pay_shop.py
```

In a second terminal:

```bash
J=/tmp/jar
curl -s -c $J localhost:8095/login -d '{"user":"amira"}' >/dev/null

# F1 — real price is 4200p; tell the server to charge 1p:
curl -s -b $J localhost:8095/checkout -d '{"sku":"A1","qty":1,"price":1}'

# F2 — stack the 20% coupon five times:
curl -s -b $J localhost:8095/checkout -d '{"sku":"A1","qty":1,"coupon":"SAVE20","coupon_times":5}'
```

You bought a £42 device for 1p, and stacked a discount into the ground. Now the order IDOR:

```bash
OID=$(curl -s -b $J localhost:8095/checkout -d '{"sku":"A1","qty":1}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["order"])')
curl -s -c /tmp/jar2 localhost:8095/login -d '{"user":"mallory"}' >/dev/null
curl -s -b /tmp/jar2 localhost:8095/order/$OID      # mallory reads amira's order
```

**Now fix all three** and re-run every command:

```bash
python3 pay_shop.py --fixed
```

The fixed server ignores the client `price` (recomputes 4200), caps the coupon to one application (3360), and returns `403` on another user's order. Read the `FLAW 1/2/3` branches against their fixes. Record each: request, result, root cause, fix.

## Resume line

> *Discover and remediate payment business-logic flaws — price/amount tampering, discount abuse and order-level BOLA — by enforcing server-side pricing and per-object authorization.*

:::quiz
Q: The browser sends `price=1` for a £42 item and is charged 1p. Root cause?
* The server trusted a client-supplied price instead of its catalog
- Weak TLS
- Missing MFA
- SQL injection
> The server must recompute the amount from trusted data; the client sends only sku + qty.
Q: A 20% coupon can be applied five times in one request. Best fix?
- Rename the coupon
* Validate and apply at most one coupon, server-side, with caps, after recomputing price
- Hide the coupon field
- Lower the discount
> Server-side validation with limits; never let the client control how many times it applies.
Q: Why do scanners miss these bugs?
- They're encrypted
* They're business-logic flaws; the code runs "correctly" for a wrong value
- They need admin access
- They only occur in production
> Logic flaws require understanding intent, which automated tools lack.
Q: Reading another customer's order by incrementing an id exposes payment info. Name it.
* BOLA / IDOR
- Mass assignment
- SSRF
- Replay
> Object-level authorization is missing on the order endpoint.
:::
