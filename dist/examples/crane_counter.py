"""Run python3 crane_counter.py to start a loopback HTTP experiment.

Observed-tag comparisons and mutations share one lock. This teaching server
accepts the single strong tag used by these clients, a subset of HTTP If-Match.
All HTTP requests in the demonstration run on the machine executing the script.
"""
import http.client
import json
import threading
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


@contextmanager
def station():
    state = {"seat": None, "west": True, "east": True}
    versions = dict.fromkeys(["seat", "west", "east", "bridge"], 1)
    lock = threading.Lock()

    def value(key):
        return {k: state[k] for k in ("west", "east")} if key == "bridge" else state[key]

    class Desk(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def exchange(self, writing=False):
            key = self.path.removeprefix("/")
            if key not in versions:
                self.send_error(404)
                return
            incoming = None
            if writing:
                incoming = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            with lock:
                current = '"' + str(versions[key]) + '"'
                status = 200
                if writing and self.headers.get("If-Match") is None:
                    status = 428
                elif writing and self.headers["If-Match"] != current:
                    status = 412
                elif writing:
                    if key == "bridge":
                        fields = [k for k in ("west", "east") if k in incoming]
                        state.update({k: incoming[k] for k in fields})
                        for k in fields:
                            versions[k] += 1
                    else:
                        state[key] = incoming
                    versions[key] += 1
                    if key in ("west", "east"):
                        versions["bridge"] += 1
                tag = '"' + str(versions[key]) + '"'
                body = json.dumps(value(key)).encode()
            self.send_response(status)
            self.send_header("ETag", tag)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            self.exchange()

        def do_PUT(self):
            self.exchange(True)

        def do_PATCH(self):
            self.exchange(True)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Desk)
    thread = threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.02})
    thread.start()
    try:
        yield server.server_port
    finally:
        server.shutdown()
        thread.join()
        server.server_close()


def run_case(case):
    log = []
    with station() as port:
        def request(client, method, path, data=None, match=None):
            conn = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
            try:
                headers = {"If-Match": match} if match else {}
                conn.request(method, path, None if method == "GET" else json.dumps(data), headers)
                reply = conn.getresponse()
                result = json.loads(reply.read())
                tag = reply.getheader("ETag")
                log.append(dict(client=client, method=method, path=path, match=match,
                                status=reply.status, state=result, tag=tag))
                return result, tag
            finally:
                conn.close()

        if case == "Seat conflict":
            _, first = request("Michi", "GET", "/seat")
            _, other = request("Koko", "GET", "/seat")
            request("Koko", "PUT", "/seat", "Koko", other)
            request("Michi", "PUT", "/seat", "Michi", first)
            owner, _ = request("Michi", "GET", "/seat")
            assert owner == "Koko" and [r["status"] for r in log] == [200, 200, 200, 412, 200]
        elif case == "Missing stamp":
            request("Michi", "PUT", "/seat", "Michi")
            assert log[-1]["status"] == 428 and log[-1]["state"] is None
        elif case == "Separate lantern stamps":
            for cat in ("Michi", "Koko"):
                for path in ("/west", "/east"):
                    request(cat, "GET", path)
            request("Michi", "PUT", "/west", False, log[0]["tag"])
            request("Koko", "PUT", "/east", False, log[3]["tag"])
            pair, _ = request("Keeper", "GET", "/bridge")
            assert all(r["status"] == 200 for r in log) and not any(pair.values())
        else:
            _, av = request("Michi", "GET", "/bridge")
            _, bv = request("Koko", "GET", "/bridge")
            request("Michi", "PATCH", "/bridge", {"west": False}, av)
            request("Koko", "PATCH", "/bridge", {"east": False}, bv)
            current, cv = request("Koko", "GET", "/bridge")
            assert log[-2]["status"] == 412 and current == {"west": False, "east": True}
            if case == "Fresh tag, stale decision":
                current, _ = request("Koko", "PATCH", "/bridge", {"east": False}, cv)
                assert log[-1]["status"] == 200 and not any(current.values())
    return {"name": case, "exchanges": log}


if __name__ == "__main__":
    cases = ["Seat conflict", "Missing stamp", "Separate lantern stamps", "Shared bridge stamp", "Fresh tag, stale decision"]
    print(json.dumps([run_case(c) for c in cases], indent=2))
