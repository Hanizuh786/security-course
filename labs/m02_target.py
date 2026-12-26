#!/usr/bin/env python3
"""Module 2: a harmless practice target that listens on this computer only.

Five pretend services announce old versions so you can practise port scanning,
banner grabbing and reporting without touching anyone else's system.
"""
import socketserver, threading

SERVICES = {
    2121: ("ftp", b"220 (vsFTPd 2.3.4)\r\n"),
    2222: ("ssh", b"SSH-2.0-OpenSSH_7.2p2 Ubuntu-4ubuntu2.8\r\n"),
    2525: ("smtp", b"220 mail.harbour.example ESMTP Postfix (Ubuntu)\r\n"),
    8081: ("http", None),
    3307: ("db", b"harbour-db 5.5 ready, auth=none\r\n"),
}
HTTP = (b"HTTP/1.1 200 OK\r\nServer: Apache/2.4.49 (Unix)\r\nX-Powered-By: PHP/7.4.3\r\n"
        b"Content-Type: text/html\r\nConnection: close\r\n\r\n"
        b"<title>Harbour Clinic intranet</title><!-- TODO remove /backup before go-live -->\n")


class Handler(socketserver.BaseRequestHandler):
    def handle(self):
        name, banner = SERVICES[self.server.server_address[1]]
        self.request.settimeout(3)
        try:
            if banner is None:
                self.request.recv(2048)
                self.request.sendall(HTTP)
            else:
                self.request.sendall(banner)
                self.request.recv(256)
        except OSError:
            pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    for port in SERVICES:
        threading.Thread(target=Server(("127.0.0.1", port), Handler).serve_forever, daemon=True).start()
    print("Practice target is up on 127.0.0.1. Ports are for you to find. Ctrl-C to stop.", flush=True)
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        print("\nstopped")
