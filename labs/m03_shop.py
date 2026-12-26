#!/usr/bin/env python3
"""Module 3: a deliberately vulnerable web app. Listens on this computer only.

  python3 m03_shop.py           vulnerable version, http://127.0.0.1:8090
  python3 m03_shop.py --fixed   same app with the three flaws repaired

Never copy the vulnerable branches into real code.
"""
import html, secrets, sqlite3, sys
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

FIXED = "--fixed" in sys.argv
SESSIONS = {}
db = sqlite3.connect(":memory:", check_same_thread=False)
db.executescript("""
create table users(id integer primary key, name text, password text);
insert into users values (1,'admin','not-guessable-83jx'),(2,'amira','lab-pass-1'),(3,'ben','lab-pass-2');
create table invoices(id integer primary key, owner integer, body text);
insert into invoices values (100,1,'Payroll export, 48,200.00'),(101,2,'Amira: eye test, 45.00'),
                            (102,3,'Ben: X-ray, 180.00');
""")


def login(name, password):
    if FIXED:   # parameters: input stays data and can never become SQL
        return db.execute("select id,name from users where name=? and password=?", (name, password)).fetchone()
    # FLAW 1, SQL injection: input is pasted into the query text
    return db.execute(f"select id,name from users where name='{name}' and password='{password}'").fetchone()


class App(BaseHTTPRequestHandler):
    def page(self, body, code=200, cookie=None):
        self.send_response(code)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        if FIXED:
            self.send_header("Content-Security-Policy", "default-src 'self'")
        if cookie:
            self.send_header("Set-Cookie", f"sid={cookie}; Path=/" + ("; HttpOnly; SameSite=Lax" if FIXED else ""))
        self.end_headers()
        self.wfile.write(f"<!doctype html><title>Harbour Clinic portal</title><h1>Harbour Clinic portal</h1>{body}\n".encode())

    def user(self):
        c = SimpleCookie(self.headers.get("Cookie", ""))
        return SESSIONS.get(c["sid"].value) if "sid" in c else None

    def do_GET(self):
        url = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(url.query).items()}
        if url.path == "/":
            return self.page("""<form method=post action=/login>User <input name=user> Password
              <input name=password type=password> <button>Sign in</button></form>
              <form action=/search>Search <input name=q> <button>Go</button></form><a href='/invoice?id=101'>Invoice 101</a>""")
        if url.path == "/search":
            term = q.get("q", "")
            # FLAW 2, reflected XSS: input is echoed as HTML
            return self.page(f"<p>No results for {html.escape(term) if FIXED else term}</p>")
        if url.path == "/invoice":
            me = self.user()
            if not me:
                return self.page("<p>Sign in first</p>", 401)
            if not q.get("id", "").isdigit():
                return self.page("<p>Bad invoice number</p>", 400)
            row = db.execute("select owner,body from invoices where id=?", (int(q["id"]),)).fetchone()
            # FLAW 3, broken access control: signed in is not the same as allowed
            if not row or (FIXED and row[0] != me[0]):
                return self.page("<p>Not found</p>", 404)
            return self.page(f"<p>{html.escape(row[1])}</p>")
        self.page("<p>Not found</p>", 404)

    def do_POST(self):
        form = parse_qs(self.rfile.read(int(self.headers.get("Content-Length", 0))).decode())
        try:
            who = login(form.get("user", [""])[0], form.get("password", [""])[0])
        except sqlite3.Error as e:
            return self.page("<p>Something went wrong</p>" if FIXED else f"<p>SQL error: {html.escape(str(e))}</p>", 500)
        if not who:
            return self.page("<p>Wrong user or password</p>", 401)
        sid = secrets.token_urlsafe(24)
        SESSIONS[sid] = who
        self.page(f"<p>Welcome {html.escape(who[1])}</p>", cookie=sid)


if __name__ == "__main__":
    print(f"{'FIXED' if FIXED else 'VULNERABLE'} app on http://127.0.0.1:8090  (Ctrl-C to stop)", flush=True)
    try:
        ThreadingHTTPServer(("127.0.0.1", 8090), App).serve_forever()
    except KeyboardInterrupt:
        print("\nstopped")
