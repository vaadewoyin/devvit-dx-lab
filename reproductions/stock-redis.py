"""Usage: python3 experiments/redis/reference.py /path/to/redis-server"""
import json
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time


class Client:
    def __init__(self, path):
        self.sock = socket.socket(socket.AF_UNIX)
        self.sock.settimeout(3)
        self.sock.connect(str(path))
        self.stream = self.sock.makefile("rb")

    def command(self, *parts):
        self.sock.sendall(("*%s\r\n" % len(parts)).encode() + b"".join(
            ("$%s\r\n%s\r\n" % (len(p), p)).encode() for p in parts))
        return self.read()

    def read(self):
        line = self.stream.readline()
        kind, value = line[:1], line[1:-2].decode()
        if kind == b"+": return value
        if kind == b"-": return {"error": value}
        if kind == b":": return int(value)
        if int(value) == -1: return None
        if kind == b"*": return [self.read() for _ in range(int(value))]
        assert kind == b"$"
        data = self.stream.read(int(value))
        assert self.stream.read(2) == b"\r\n"
        return data.decode()


def experiment(a, b):
    a.command("WATCH", "attempt")
    assert a.command("GET", "attempt") is None
    b.command("SET", "attempt", "winner")
    a.command("MULTI")
    a.command("SET", "attempt", "stale")
    a.command("ZADD", "rank", "1", "a")
    reply = a.command("EXEC")
    assert reply is None and a.command("GET", "attempt") == "winner"
    assert a.command("ZCARD", "rank") == 0
    # Retry once, rewatch and re-read the winner; exit without an overwrite.
    a.command("WATCH", "attempt")
    existing = a.command("GET", "attempt")
    a.command("UNWATCH")
    a.command("WATCH", "clean")
    a.command("MULTI")
    a.command("SET", "clean", "5")
    a.command("ZADD", "rank", "5", "c")
    clean = a.command("EXEC")
    assert clean == ["OK", 1]
    a.command("ZADD", "rank", "3", "a", "3", "b")
    rows = a.command("ZREVRANGE", "rank", "0", "4")
    assert rows == ["c", "b", "a"]
    empty = a.command("HMGET", "missing")
    assert "wrong number" in empty["error"]
    missing = a.command("HMGET", "missing", "a")
    assert missing == [None]
    print(json.dumps(dict(conflict=reply, retry=existing, clean=clean, reverse=rows,
                          empty_fields=empty, missing=missing)))


binary = str(Path(sys.argv[1]).resolve())
print(subprocess.check_output([binary, "--version"], text=True).strip())
with tempfile.TemporaryDirectory() as directory:
    path = Path(directory) / "db.sock"
    proc = subprocess.Popen([binary, "--port", "0", "--unixsocket", str(path),
                             "--dir", directory, "--save", "", "--appendonly", "no"],
                            stdout=subprocess.DEVNULL)
    try:
        for _ in range(100):
            if path.exists(): break
            time.sleep(0.02)
        experiment(Client(path), Client(path))
    finally:
        proc.terminate()
        proc.wait(timeout=5)
