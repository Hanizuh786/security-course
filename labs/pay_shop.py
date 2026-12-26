#!/usr/bin/env python3
"""Payment-gateway lab: a checkout with a fake provider in TEST MODE.

  python3 pay_shop.py            vulnerable checkout,  http://127.0.0.1:8095
  python3 pay_shop.py --fixed    the same checkout with every flaw repaired

It listens on 127.0.0.1 only. No real money and no real card ever touches it:
the "provider" is a local stub that accepts the test card 4242 4242 4242 4242,
the way a real provider's sandbox does. Never point this at a real gateway.

The flaws, each marked FLAW in the code:
  1. Price/amount trust  - the client tells the server what to charge
  2. Coupon abuse        - a percentage coupon stacks on itself
  3. Broken access       - any logged-in user can read any order (IDOR)
  4. Forged webhook      - "payment succeeded" is believed without a signature
  5. No idempotency      - a retried charge charges twice (double-charge race)
  6. Refund abuse        - you can refund more than was paid
"""
import hashlib, hmac, json, secrets, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

FIXED = "--fixed" in sys.argv
WEBHOOK_SECRET = b"whsec_test_do_not_use_in_prod"
CATALOG = {"A1": ("Blood pressure monitor", 4200), "A2": ("Thermometer", 1500)}  # price in pence
SESSIONS, ORDERS, CHARGED_KEYS = {}, {}, set()


def provider_charge(card, amount):
    """Stub of a provider sandbox. Only the published test card is accepted."""
    if card.replace(" ", "") != "4242424242424242":
        return {"status": "declined", "reason": "test mode accepts only 4242..."}
    return {"status": "succeeded", "id": "ch_test_" + secrets.token_hex(6), "amount": amount}


def sign(payload: bytes):
    return hmac.new(WEBHOOK_SECRET, payload, hashlib.sha256).hexdigest()


class App(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def reply(self, obj, code=200, cookie=None):
        body = json.dumps(obj, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        if cookie:
            self.send_header("Set-Cookie", f"sid={cookie}; Path=/; HttpOnly; SameSite=Lax")
        self.end_headers()
        self.wfile.write(body + b"\n")

    def user(self):
        c = self.headers.get("Cookie", "")
        sid = c.split("sid=")[1].split(";")[0] if "sid=" in c else None
        return SESSIONS.get(sid)

    def body(self):
        n = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(n)
        try:
            return json.loads(raw or b"{}"), raw
        except json.JSONDecodeError:
            return {k: v[0] for k, v in parse_qs(raw.decode()).items()}, raw

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/":
            return self.reply({"catalog": CATALOG,
                               "how_to": "POST /login {user}, then /checkout, then watch /webhook",
                               "test_card": "4242 4242 4242 4242"})
        if path.startswith("/order/"):
            me = self.user()
            if not me:
                return self.reply({"error": "sign in first"}, 401)
            oid = path.split("/")[-1]
            order = ORDERS.get(oid)
            if not order:
                return self.reply({"error": "no such order"}, 404)
            # FLAW 3: signed in is checked, ownership is not
            if FIXED and order["user"] != me:
                return self.reply({"error": "not your order"}, 403)
            return self.reply(order)
        self.reply({"error": "not found"}, 404)

    def do_POST(self):
        path = urlparse(self.path).path
        data, raw = self.body()
        if path == "/login":
            who = (data.get("user") or "guest").strip()
            sid = secrets.token_urlsafe(18)
            SESSIONS[sid] = who
            return self.reply({"ok": True, "user": who}, cookie=sid)
        if path == "/checkout":
            me = self.user()
            if not me:
                return self.reply({"error": "sign in first"}, 401)
            item = CATALOG.get(data.get("sku"))
            if not item:
                return self.reply({"error": "unknown sku"}, 400)
            qty = int(data.get("qty", 1))
            if FIXED and qty < 1:
                return self.reply({"error": "bad quantity"}, 400)
            # FLAW 1: trust the client's price/amount instead of the catalog
            if FIXED:
                unit = item[1]
            else:
                unit = int(data.get("price", item[1]))
            amount = unit * qty
            # FLAW 2: coupon applied without a cap and stackable
            coupon = data.get("coupon")
            if coupon == "SAVE20":
                times = 1 if FIXED else int(data.get("coupon_times", 1))
                for _ in range(times):
                    amount = int(amount * 0.8)
            amount = max(amount, 0)
            # FLAW 5: no idempotency key, so a retry charges again
            key = data.get("idempotency_key")
            if FIXED:
                if not key:
                    return self.reply({"error": "idempotency_key required"}, 400)
                if key in CHARGED_KEYS:
                    return self.reply({"error": "already processed (idempotent)", "amount": amount}, 409)
                CHARGED_KEYS.add(key)
            result = provider_charge(data.get("card", "4242 4242 4242 4242"), amount)
            if result["status"] != "succeeded":
                return self.reply({"error": result}, 402)
            oid = "ord_" + secrets.token_hex(4)
            ORDERS[oid] = {"id": oid, "user": me, "sku": data["sku"], "qty": qty,
                           "amount_charged": amount, "paid": True, "refunded": 0, "charge": result["id"]}
            return self.reply({"order": oid, "amount_charged": amount, "charge": result["id"]})
        if path == "/webhook":
            # FLAW 4: trust a "paid" event with no signature check
            sig = self.headers.get("X-Signature", "")
            if FIXED and not hmac.compare_digest(sig, sign(raw)):
                return self.reply({"error": "bad signature"}, 400)
            oid = data.get("order")
            if oid in ORDERS:
                ORDERS[oid]["paid"] = True
                ORDERS[oid]["marked_paid_by_webhook"] = True
            return self.reply({"ok": True, "order": oid})
        if path == "/refund":
            me = self.user()
            oid = data.get("order")
            order = ORDERS.get(oid)
            if not order:
                return self.reply({"error": "no such order"}, 404)
            if FIXED and order["user"] != me:
                return self.reply({"error": "not your order"}, 403)
            amount = int(data.get("amount", order["amount_charged"]))
            # FLAW 6: no check that refunds stay within what was paid
            if FIXED and amount > order["amount_charged"] - order["refunded"]:
                return self.reply({"error": "refund exceeds amount paid"}, 400)
            order["refunded"] += amount
            return self.reply({"order": oid, "refunded_total": order["refunded"],
                               "amount_charged": order["amount_charged"]})
        self.reply({"error": "not found"}, 404)


if __name__ == "__main__":
    mode = "FIXED" if FIXED else "VULNERABLE"
    print(f"{mode} checkout on http://127.0.0.1:8095  (test card 4242 4242 4242 4242, Ctrl-C to stop)", flush=True)
    if not FIXED:
        print(f"[lab] webhook secret for your forged-vs-signed test: {WEBHOOK_SECRET.decode()}", flush=True)
    try:
        ThreadingHTTPServer(("127.0.0.1", 8095), App).serve_forever()
    except KeyboardInterrupt:
        print("\nstopped")
