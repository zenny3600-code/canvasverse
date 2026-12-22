"""Dev helper: mint a Clerk session token for a +clerk_test user. Usage: python clerk_token.py jane > /tmp/tok"""
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request


def secret(name="CLERK_SECRET_KEY"):
    if os.environ.get(name):
        return os.environ[name]
    for pid in subprocess.run(["pgrep", "-f", "uvicorn"], capture_output=True, text=True).stdout.split():
        try:
            for kv in open(f"/proc/{pid}/environ", "rb").read().split(b"\0"):
                if kv.startswith(name.encode() + b"="):
                    return kv.split(b"=", 1)[1].decode()
        except OSError:
            pass
    for line in open("/app/backend/.env"):
        if line.startswith(name + "="):
            return line.split("=", 1)[1].strip().strip('"')
    raise SystemExit("no key")


SK = secret()


def bapi(path, body=None):
    req = urllib.request.Request("https://api.clerk.com/v1" + path, None if body is None else json.dumps(body).encode(),
                                 headers={"Authorization": "Bearer " + SK, "Content-Type": "application/json",
                                          "User-Agent": "emergent-test"})
    return json.load(urllib.request.urlopen(req))


def test_user(name):
    email = f"{name}+clerk_test@example.com"
    found = bapi("/users?" + urllib.parse.urlencode({"email_address": email}))
    return found[0] if found else bapi("/users", {"email_address": [email], "password": "Test-pass-12345!",
                                                  "skip_password_checks": True})


if __name__ == "__main__":
    name = sys.argv[1] if len(sys.argv) > 1 else "jane"
    mode = sys.argv[2] if len(sys.argv) > 2 else "token"
    user = test_user(name)
    if mode == "ticket":
        print(bapi("/sign_in_tokens", {"user_id": user["id"], "expires_in_seconds": 600})["token"])
    else:
        session = bapi("/sessions", {"user_id": user["id"]})
        print(bapi(f"/sessions/{session['id']}/tokens", {"expires_in_seconds": 600})["jwt"])
