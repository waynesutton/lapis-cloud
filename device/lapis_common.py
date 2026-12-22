"""Shared helpers for push.py, backup.py and restore.py.

Python 3 standard library only. Keep this file next to the scripts
(~/projects/lapis-sync/scripts/). It never prints the device token.
"""

import hashlib
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.request
import urllib.parse
from pathlib import Path

USER_AGENT = "lapis-sync-device/1"
RETRIES = 3  # retries after the first attempt


def sync_home():
    """Folder holding .env, state.json, outbox/, snapshots/, exports/, restore/."""
    return Path(os.environ.get("LAPIS_SYNC_HOME") or "~/projects/lapis-sync").expanduser()


def projects_dir():
    """Parent of the sync home, normally ~/projects. Workspace paths are relative to it."""
    return sync_home().resolve().parent


def load_env():
    """Read KEY=VALUE lines from <home>/.env. Process env vars win."""
    values = {}
    path = sync_home() / ".env"
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, val = line.partition("=")
            key = key.strip()
            if key.startswith("export "):
                key = key[len("export "):].strip()
            val = val.strip()
            if len(val) >= 2 and val[0] == val[-1] and val[0] in "\"'":
                val = val[1:-1]
            values[key] = val
    for key in ("CONVEX_HTTP_URL", "LAPIS_SYNC_TOKEN"):
        if os.environ.get(key):
            values[key] = os.environ[key]
    return values


# --------------------------------------------------------------------------
# Redaction of secrets in text (log lines, error bodies, file contents).
# --------------------------------------------------------------------------

_SECRET_WORDS = (
    r"api[_-]?keys?|apikeys?|secret[_-]?keys?|secrets?|client[_-]?secrets?|"
    r"access[_-]?tokens?|refresh[_-]?tokens?|auth[_-]?tokens?|id[_-]?tokens?|tokens?|"
    r"passwords?|passwd|private[_-]?keys?|access[_-]?keys?"
)

# convex/lib/redact.ts mirrors these rules. Change both, then run scripts/redact.test.mjs.
# Never put an open-ended prefix such as [A-Za-z0-9_.-]* before the secret words: on
# minified or base64 text it retries from every character and one file takes minutes.
REDACTION_RULES = [
    (
        "private-key-block",
        re.compile(
            r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|\Z)"
        ),
        lambda m: "[REDACTED]",
    ),
    ("sk-key", re.compile(r"\bsk-[A-Za-z0-9_-]{16,}"), lambda m: "[REDACTED]"),
    ("lapis-token", re.compile(r"\blps_[A-Za-z0-9_-]{8,}"), lambda m: "[REDACTED]"),
    ("bearer", re.compile(r"(?i)\b(Bearer)\s+[A-Za-z0-9._~+/=-]{8,}"), lambda m: m.group(1) + " [REDACTED]"),
    (
        "github-token",
        re.compile(r"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})"),
        lambda m: "[REDACTED]",
    ),
    ("aws-access-key", re.compile(r"\bAKIA[0-9A-Z]{16}\b"), lambda m: "[REDACTED]"),
    # Quoted value after a secret-looking key: apiKey: "abc", "token": "abc", password='abc'
    (
        "secret-assignment",
        re.compile(
            r"(?i)(?P<key>(?:" + _SECRET_WORDS + r")[\"']?)"
            r"(?P<sep>\s*(?::|=|:=|=>)\s*)(?P<q>[\"'`])(?P<val>[^\"'`\n]{4,})(?P=q)"
        ),
        lambda m: m.group("key") + m.group("sep") + m.group("q") + "[REDACTED]" + m.group("q"),
    ),
    # Inline key=value with no spaces, as in URLs and prose: ?access_token=abc123, token=abcd1234
    (
        "secret-assignment",
        re.compile(
            r"(?i)(?P<pre>(?:" + _SECRET_WORDS + r"))"
            r"(?P<sep>=)(?P<val>(?=[^\s&\"'`]*\d)[^\s&\"'`#,;]{6,})"
        ),
        lambda m: m.group("pre") + m.group("sep") + "[REDACTED]",
    ),
    # Unquoted env/yaml/ini style at line start: TOKEN=abc123..., password: hunter22
    # Needs 8+ chars and a digit so type annotations like "token: string" survive.
    (
        "secret-assignment",
        re.compile(
            r"(?im)^(?P<pre>[ \t]*(?:export[ \t]+)?[A-Za-z0-9_.-]*(?:" + _SECRET_WORDS + r"))"
            r"(?P<sep>\s*[:=]\s*)(?P<val>(?=[^\s\"'`]*\d)[^\s\"'`#,;]{8,})"
        ),
        lambda m: m.group("pre") + m.group("sep") + "[REDACTED]",
    ),
]

_REDACTED_VALUE = re.compile(r"^\[REDACTED\]$")


def redact_text(text, record=None):
    """Replace secrets with [REDACTED]. If record is a list, append {rule, line} per hit."""
    for name, rx, repl in REDACTION_RULES:
        def sub(m, name=name, repl=repl):
            val = m.groupdict().get("val")
            if val is not None and (_REDACTED_VALUE.match(val) or val.startswith("$") or "process.env" in val):
                return m.group(0)
            if record is not None:
                record.append({"rule": name, "line": text.count("\n", 0, m.start()) + 1})
            return repl(m)

        text = rx.sub(sub, text)
    return text


def scrub(text):
    """Make any string safe to print: no token, no Authorization header, no upload URL secrets."""
    if not isinstance(text, str):
        text = str(text)
    token = load_env().get("LAPIS_SYNC_TOKEN")
    if token:
        text = text.replace(token, "[REDACTED]")
    text = re.sub(r"(?i)(authorization\s*[:=]\s*)\S+(\s+\S+)?", r"\1[REDACTED]", text)
    return redact_text(text)


def keep_private(path):
    """Close a file or folder to accounts outside its group.

    The group stays as it is, because the Lapis agent can share this folder
    through the lapis group.
    """
    try:
        os.chmod(str(path), os.stat(str(path)).st_mode & 0o7770)
    except OSError:
        pass  # Not the owner, or it is gone. A backup must still run.


def die(msg, code=1):
    print("error: " + scrub(msg), file=sys.stderr)
    sys.exit(code)


# --------------------------------------------------------------------------
# HTTP
# --------------------------------------------------------------------------


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(scrub(message))
        self.status = status  # 0 for network errors

    def __str__(self):
        prefix = "HTTP %d: " % self.status if self.status else "network: "
        return prefix + self.args[0]


def _backoff_base():
    try:
        return float(os.environ.get("LAPIS_SYNC_BACKOFF", "1"))
    except ValueError:
        return 1.0


class Client:
    def __init__(self, timeout=60):
        # Queued chats and prompts wait in here. Closing the top folder covers all of them.
        keep_private(sync_home())
        env = load_env()
        self.base = (env.get("CONVEX_HTTP_URL") or "").rstrip("/")
        self.token = env.get("LAPIS_SYNC_TOKEN") or ""
        if not self.base or not self.token:
            die("set CONVEX_HTTP_URL and LAPIS_SYNC_TOKEN in %s" % (sync_home() / ".env"))
        origin = urllib.parse.urlsplit(self.base)
        local = origin.scheme == "http" and origin.hostname == "localhost"
        if not origin.hostname or origin.username is not None or (origin.scheme != "https" and not local):
            die("CONVEX_HTTP_URL must start with https://")
        self.timeout = timeout

    def _once(self, method, url, data, headers):
        headers = headers.copy()
        authorization = headers.pop("Authorization", None)
        req = urllib.request.Request(url, data=data, method=method, headers=headers)
        # Redirects must never carry a device credential to another host.
        if authorization:
            req.add_unredirected_header("Authorization", authorization)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as res:
                return res.status, dict(res.headers), res.read()
        except urllib.error.HTTPError as e:
            body = e.read()
            return e.code, dict(e.headers or {}), body
        except (urllib.error.URLError, OSError) as e:
            reason = getattr(e, "reason", e)
            raise ApiError(0, str(reason))

    def raw(self, method, url, data=None, headers=None, auth=True):
        """Request with retries on network errors, 429 and 5xx. Fails fast on other 4xx.

        Returns (status, headers, body_bytes) for 2xx, raises ApiError otherwise.
        """
        hdrs = {"User-Agent": USER_AGENT}
        if auth:
            hdrs["Authorization"] = "Bearer " + self.token
        hdrs.update(headers or {})
        last = None
        for attempt in range(RETRIES + 1):
            if attempt:
                delay = _backoff_base() * (2 ** (attempt - 1)) + random.uniform(0, _backoff_base() / 2)
                if isinstance(last, ApiError) and getattr(last, "retry_after", None):
                    delay = max(delay, min(float(last.retry_after), 60.0))
                time.sleep(delay)
            try:
                status, rh, body = self._once(method, url, data, hdrs)
            except ApiError as e:
                last = e
                continue
            if 200 <= status < 300:
                return status, rh, body
            err = ApiError(status, _error_text(body))
            if status == 429 or status >= 500:
                ra = {k.lower(): v for k, v in rh.items()}.get("retry-after")
                try:
                    err.retry_after = float(ra) if ra else None
                except ValueError:
                    err.retry_after = None
                last = err
                continue
            raise err
        raise last

    def call(self, method, path, body=None, query=None):
        url = self.base + path
        if query:
            from urllib.parse import urlencode

            url += "?" + urlencode({k: v for k, v in query.items() if v is not None and v != ""})
        data = None
        headers = {}
        if body is not None:
            data = encode_body(body)
            headers["Content-Type"] = "application/json"
        _, _, raw = self.raw(method, url, data, headers)
        try:
            return json.loads(raw.decode("utf-8"))
        except ValueError:
            raise ApiError(200, "response was not JSON")

    def get(self, path, **query):
        return self.call("GET", path, query=query)

    def post(self, path, body):
        return self.call("POST", path, body=body)


def _error_text(body):
    try:
        parsed = json.loads(body.decode("utf-8"))
        if isinstance(parsed, dict) and parsed.get("error"):
            return str(parsed["error"])
    except (ValueError, UnicodeDecodeError):
        pass
    text = body[:300].decode("utf-8", "replace").strip()
    return text or "empty response"


# --------------------------------------------------------------------------
# JSON and hashing
# --------------------------------------------------------------------------


def dumps(obj):
    """Compact JSON text. Non-ASCII stays as is (UTF-8 on the wire is smaller)."""
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def encode_body(obj):
    """UTF-8 request body. Falls back to ASCII escapes if a lone surrogate slipped in."""
    try:
        return dumps(obj).encode("utf-8")
    except UnicodeEncodeError:
        return json.dumps(obj, ensure_ascii=True, separators=(",", ":")).encode("ascii")


def wire_len(obj):
    return len(encode_body(obj))


def canonical(obj):
    return json.dumps(obj, ensure_ascii=True, separators=(",", ":"), sort_keys=True)


def content_id(obj, n=32):
    return hashlib.sha256(canonical(obj).encode("utf-8")).hexdigest()[:n]


def sha256_bytes(b):
    return hashlib.sha256(b).hexdigest()


def write_json(path, obj):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    keep_private(tmp)
    os.replace(str(tmp), str(path))


def human_bytes(n):
    n = float(n)
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return ("%d %s" % (n, unit)) if unit == "B" else ("%.1f %s" % (n, unit))
        n /= 1024
