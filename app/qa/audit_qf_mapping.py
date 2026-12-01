"""Authenticated, read-only mapping comparison. No credentials or Quran text in reports.
This audit does not approve font revisions or alter the reader.
"""
import argparse
import base64
import csv
import html
import json
import os
import re
import time
from collections import defaultdict
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

class Client:
    def __init__(self):
        env = os.environ.get("QF_ENV", "prelive")
        if env not in ("production", "prelive"):
            raise ValueError("QF_ENV must be production or prelive")
        self.env = env
        self.id = os.environ["QF_CLIENT_ID"]
        self.secret = os.environ["QF_CLIENT_SECRET"]
        self.scope = os.environ.get("QF_SCOPE", "content.quran.read")
        self.auth = "https://oauth2.quran.foundation" if env == "production" else "https://prelive-oauth2.quran.foundation"
        self.api = "https://apis.quran.foundation" if env == "production" else "https://apis-prelive.quran.foundation"
        self.token = None
        self.expiry = 0

    @staticmethod
    def request(url, headers, data=None):
        for attempt in range(3):
            try:
                with urlopen(Request(url, data=data, headers={**headers, 'User-Agent': 'Rihla/1.0 (Quran mapping audit)'}), timeout=30) as response:
                    return json.load(response)
            except HTTPError as e:
                if attempt < 2 and (e.code == 429 or 500 <= e.code < 600):
                    delay = e.headers.get("Retry-After", "")
                    time.sleep(min(60, max(1, int(delay))) if delay.isdigit() else 2 ** attempt)
                    continue
                raise

    def renew(self):
        basic = base64.b64encode((self.id + ":" + self.secret).encode()).decode()
        result = self.request(self.auth + "/oauth2/token",
            {"Authorization": "Basic " + basic, "Content-Type": "application/x-www-form-urlencoded"},
            urlencode({"grant_type": "client_credentials", "scope": self.scope}).encode())
        self.token = result["access_token"]
        self.expiry = time.monotonic() + max(0, int(result["expires_in"]) - 60)

    def get(self, path, params):
        for retry in range(2):
            if not self.token or time.monotonic() >= self.expiry:
                self.renew()
            try:
                return self.request(self.api + "/content/api/v4/" + path + "?" + urlencode(params),
                    {"x-auth-token": self.token, "x-client-id": self.id, "Accept": "application/json"})
            except HTTPError as e:
                if e.code == 401 and retry == 0:
                    self.token = None
                    continue
                raise
        raise RuntimeError("Token retry exhausted")

def fetch_page(client, n):
    result = []
    page = 1
    seen = set()
    while page <= 100:
        data = client.get(f"verses/by_page/{n}", {"mushaf": 19, "words": "true",
            "word_fields": "code_v2,text_qpc_hafs,page_number,line_number",
            "per_page": 50, "page": page})
        for verse in data["verses"]:
            key = verse["verse_key"]
            if not re.fullmatch(r"[0-9]+:[0-9]+", key) or key in seen:
                raise ValueError("Invalid or duplicate verse identity")
            seen.add(key)
            for w in verse["words"]:
                if w["page_number"] != n:
                    continue
                kind = w["char_type_name"]
                if kind not in ("word", "end"):
                    raise ValueError("Unexpected word type: " + str(kind))
                pos, line = w["position"], w["line_number"]
                if not isinstance(pos, int) or pos < 1 or not isinstance(line, int) or not 1 <= line <= 15:
                    raise ValueError("Invalid word position/line")
                code = html.unescape(w.get("code_v2") or "")
                codes = [ord(ch) for ch in code if not ch.isspace()]
                if kind == "word" and (not codes or any(c < 0xE000 or c > 0xF8FF and not 0xFB50 <= c <= 0xFDFF and not 0xFE70 <= c <= 0xFEFF for c in codes)):
                    raise ValueError("Unexpected official glyph encoding")
                result.append({"location": f"{key}:{pos}", "kind": kind, "line": line,
                               "codes": codes, "text": w.get("text_qpc_hafs") or ""})
        pg = data["pagination"]
        if pg["current_page"] != page:
            raise ValueError("Incorrect pagination")
        next_page = pg["next_page"]
        if next_page is None:
            if pg["total_pages"] != page or not result:
                raise ValueError("Incomplete official page")
            return result
        if next_page != page + 1:
            raise ValueError("Nonsequential pagination")
        page = next_page
    raise ValueError("Pagination limit")

def catalog(root):
    with (root / "words.csv").open(encoding="utf-8", newline="") as f:
        words = {int(w["id"]): w for w in csv.DictReader(f)}
    pages = defaultdict(list)
    with (root / "qpc_mapping.csv").open(encoding="utf-8", newline="") as f:
        for m in csv.DictReader(f):
            w = words[int(m["word_id"])]
            text = w["text"]
            pages[int(m["page_number"])].append({"location": w["location"],
                "kind": "end" if text.strip().isdecimal() else "word",
                "codes": list(map(int, m["code"].split())), "text": text})
    if len(pages) != 604 or sum(map(len, pages.values())) != 83668:
        raise ValueError("Incomplete pinned candidate catalog")
    return pages

def compare(expected, actual):
    a, b = [r["location"] for r in expected], [r["location"] for r in actual]
    if len(set(a)) != len(a) or len(set(b)) != len(b):
        raise ValueError("Duplicate word identity")
    if a != b:
        return {"identity_match": False, "expected_count": len(a), "actual_count": len(b),
                "missing": sorted(set(a)-set(b)), "unexpected": sorted(set(b)-set(a))}
    changed = []
    for old, new in zip(expected, actual):
        differences = []
        if old["kind"] != new["kind"]:
            differences.append("kind")
        if old["text"].strip() != new["text"].strip():
            differences.append("text")
        # Official documentation recommends Unicode verse-end markers.
        # Report differences there separately rather than trusting old font codes.
        if old["codes"] != new["codes"]:
            differences.append("end_codes" if old["kind"] == "end" else "word_codes")
        if differences:
            changed.append({"location": old["location"], "fields": differences})
    return {"identity_match": True, "count": len(a), "differences": changed}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("catalog", type=Path)
    parser.add_argument("pages", type=Path)
    parser.add_argument("report", type=Path)
    args = parser.parse_args()
    selected = json.loads(args.pages.read_text())
    if not selected or len(set(selected)) != len(selected) or any(not isinstance(n,int) or not 1 <= n <= 604 for n in selected):
        raise ValueError("Invalid page selection")
    client = Client()
    if client.env != "production" and any(n > 49 for n in selected):
        raise ValueError("Full audit requires approved production access")
    expected = catalog(args.catalog)
    report = []
    for n in selected:
        try:
            report.append({"page": n, **compare(expected[n], fetch_page(client, n))})
        except HTTPError as e:
            report.append({"page": n, "error": "HTTP " + str(e.code)})
            if e.code in (401, 403, 429):
                break
        except (ValueError, KeyError, TypeError) as e:
            # Never log raw response bodies or authentication data.
            report.append({"page": n, "error": type(e).__name__})
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps({"requested": len(selected), "checked": len(report), "results": report}, indent=2))
    print(f"Official mapping audit: {len(report)}/{len(selected)} pages checked")
    for row in report:
        counts = defaultdict(int)
        for change in row.get("differences", []):
            for field in change["fields"]:
                counts[field] += 1
        print("PAGE_AUDIT " + json.dumps({"page": row["page"], "error": row.get("error"),
            "identity_match": row.get("identity_match"), "count": row.get("count"),
            "expected_count": row.get("expected_count"), "actual_count": row.get("actual_count"),
            "difference_counts": dict(counts)}))
    if len(report) != len(selected) or any("error" in r or not r.get("identity_match") for r in report):
        raise SystemExit(1)

if __name__ == "__main__":
    main()
