# Day 12 — Payment gateways II: webhooks, idempotency, refunds, PCI

> Track: Payments · Time: 3–4 hours · Builds: forge vs sign webhooks; double-charge; refund abuse

## Learn

Day 11 was the cart. Today is the money-movement machinery, where the subtle, expensive bugs live.

**1. Webhook forgery.** The provider tells your server "payment succeeded" via a webhook. If you don't verify it, **anyone** can POST that event and get free goods. Fix: every provider signs webhooks with a shared secret (HMAC); verify the signature on the raw body, in constant time, and check the timestamp to stop replay.

**2. Idempotency / double-charge races.** Networks retry. A "Pay" button double-clicks. Without an **idempotency key**, the same intent charges twice — or, reversed, a race lets one payment create two fulfilments. Fix: require a client-generated idempotency key, store it, and make the charge exactly-once.

**3. Refund & payout abuse.** Refunding more than was paid, refunding to a different instrument, or looping partial refunds. Fix: refunds are server-authoritative and bounded by `amount_charged − already_refunded`, with authorization and an audit trail.

**4. PCI DSS, the developer's slice.** PCI DSS governs handling cardholder data. The single most powerful move is **scope reduction**: never let a raw card number (PAN) touch your server. Use the provider's hosted fields / tokenization so you store only a token and last-4 (Day 14). Then most of PCI simply doesn't apply to your servers. Know the terms: PAN, tokenization, SAQ-A (the lightest self-assessment, for fully outsourced card handling), "never log the PAN or CVV."

> **Real case pattern: webhook trust.** Unauthenticated or unverified payment webhooks are a recurring, high-payout bug-bounty finding: a forged `charge.succeeded` yields free product. Signature verification is ~5 lines and closes it completely.

## Lab — forge, double-charge, over-refund, then fix

```bash
cd security-course/labs
python3 pay_shop.py        # prints the webhook secret for the signing exercise
```

```bash
J=/tmp/jar; curl -s -c $J localhost:8095/login -d '{"user":"amira"}' >/dev/null
OID=$(curl -s -b $J localhost:8095/checkout -d '{"sku":"A1","qty":1}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["order"])')

# F4 — forge a "paid" webhook with NO signature:
curl -s -b $J localhost:8095/webhook -d "{\"order\":\"$OID\"}"

# F5 — no idempotency: the same charge twice bills twice:
curl -s -b $J localhost:8095/checkout -d '{"sku":"A1","qty":1}'
curl -s -b $J localhost:8095/checkout -d '{"sku":"A1","qty":1}'

# F6 — refund far more than was paid:
curl -s -b $J localhost:8095/refund -d "{\"order\":\"$OID\",\"amount\":999999}"
```

**Now fix** and re-run:

```bash
python3 pay_shop.py --fixed
```

The fixed server: rejects an unsigned webhook (`bad signature`); requires an `idempotency_key` and returns `409` on replay; and caps refunds to what remains. To send a *valid* signed webhook to the fixed server:

```bash
S=$(python3 -c "import hmac,hashlib;print(hmac.new(b'whsec_test_do_not_use_in_prod',b'{\"order\":\"x\"}',hashlib.sha256).hexdigest())")
curl -s -b $J -H "X-Signature: $S" localhost:8095/webhook -d '{"order":"x"}'
```

Read `FLAW 4/5/6` against their fixes. This is your strongest portfolio piece: a documented attack-and-fix of a payment flow.

## Resume line

> *Secure payment integrations: verify signed webhooks (HMAC), enforce idempotency to prevent double-charges, bound refunds server-side, and reduce PCI DSS scope via tokenization.*

:::quiz
Q: Your `/webhook` marks orders paid with no signature check. Impact?
* Anyone can POST a fake "paid" event and get free goods
- Slower checkout
- Cards are declined
- Duplicate emails
> Unverified webhooks are forgeable. Verify the HMAC on the raw body.
Q: A double-clicked "Pay" charges the customer twice. Correct fix?
- Disable the button in JS only
* Require and store an idempotency key so the charge is exactly-once
- Retry on the client
- Add a CAPTCHA
> Client-only guards fail on retries/races; idempotency keys enforce exactly-once server-side.
Q: What most reduces your PCI DSS scope?
* Never letting a raw PAN touch your servers (tokenization / hosted fields)
- Encrypting logs
- A longer TLS key
- Storing the CVV encrypted
> If card data never reaches you, most PCI requirements don't apply to your systems. And never store CVV.
Q: A refund endpoint lets you refund more than was paid. Fix?
- Log refunds
* Bound refunds to amount_charged − already_refunded, server-side, with authorization
- Email the customer
- Rate limit
> Refunds must be server-authoritative and capped to the remaining paid amount.
:::
