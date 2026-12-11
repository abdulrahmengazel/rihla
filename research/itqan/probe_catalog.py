#!/usr/bin/env python3
"""Read-only Fanar catalog discovery; no asset downloads or credentials in output."""
import argparse
import json
import os
import re
import sys
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

BASE = "https://api.cms.itqan.dev/"
ENDPOINTS = ("packages/", "reciters/", "recitations/")
MAX_PAGES = 100
MAX_BYTES = 8 * 1024 * 1024
MATCH = re.compile(r"1441|qcf|hafs|حفص|tajweed|تجويد|minsh[aeo]w[iy]|منشاوي|معلم|muallim|teacher", re.I)
SAFE_KEYS = {"id", "slug", "name", "title", "category", "type", "version", "license",
             "licence", "publisher", "reciter", "riwayah", "access", "access_status",
             "latest_version", "language", "languages", "tags", "name_ar", "name_en"}

def safe_url(url):
    p = urlparse(url)
    if p.scheme != "https" or p.netloc != urlparse(BASE).netloc:
        raise ValueError("Unexpected pagination origin")
    return url

def rows(value):
    if isinstance(value, list):
        return value, None
    if isinstance(value, dict) and isinstance(value.get("results"), list):
        return value["results"], value.get("next")
    raise ValueError("Unrecognized response envelope")

def metadata(value, depth=0):
    if depth > 4:
        return None
    if isinstance(value, dict):
        return {k: metadata(v, depth+1) for k, v in value.items() if k in SAFE_KEYS}
    if isinstance(value, list):
        return [metadata(v, depth+1) for v in value[:30]]
    if isinstance(value, str):
        return value[:200] if not value.startswith(("https://", "http://")) else "[URL omitted]"
    return value if isinstance(value, (int, float, bool)) else None

def scan(endpoint):
    url = urljoin(BASE, endpoint)
    seen, fields, candidates = set(), set(), []
    count = 0
    headers = {"Accept": "application/json", "Accept-Language": "ar",
               "X-Client-Name": "rihla-research"}
    key = os.environ.get("ITQAN_API_KEY")
    if key:
        headers["X-API-Key"] = key
    # Do not follow redirects with credentials.
    from urllib.request import HTTPRedirectHandler, build_opener
    class NoRedirect(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, hdrs, newurl):
            return None
    opener = build_opener(NoRedirect())
    while url:
        safe_url(url)
        if url in seen or len(seen) >= MAX_PAGES:
            raise ValueError("Pagination limit or cycle")
        seen.add(url)
        with opener.open(Request(url, headers=headers), timeout=20) as response:
            raw = response.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise ValueError("Response size limit")
        items, next_url = rows(json.loads(raw))
        for item in items:
            if not isinstance(item, dict):
                raise ValueError("Unexpected catalog row")
            count += 1
            fields.update(item.keys())
            if MATCH.search(json.dumps(item, ensure_ascii=False)):
                candidates.append(metadata(item))
        url = urljoin(url, next_url) if next_url else None
    return {"endpoint": endpoint, "status": "ok", "count": count,
            "pages": len(seen), "fields": sorted(fields), "candidates": candidates}

def self_test():
    assert rows({"results": [{"id": 1}], "next": None}) == ([{"id": 1}], None)
    assert rows([]) == ([], None)
    assert MATCH.search("محمد صديق المنشاوي المعلم")
    assert MATCH.search("Hafs 1441")
    assert metadata({"id": 1, "secret": "hidden", "name": "Hafs"}) == {"id": 1, "name": "Hafs"}
    try:
        safe_url("https://example.org/")
    except ValueError:
        pass
    else:
        raise AssertionError("Unexpected origin accepted")
    print("Offline helper assertions passed")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return 0
    failures = 0
    for endpoint in ENDPOINTS:
        try:
            print(json.dumps(scan(endpoint), ensure_ascii=False))
        except (HTTPError, URLError, ValueError, OSError) as exc:
            failures += 1
            result = {"endpoint": endpoint, "status": "failed", "error_type": type(exc).__name__}
            if isinstance(exc, HTTPError):
                result["http_status"] = exc.code
            print(json.dumps(result))
    return int(bool(failures))

if __name__ == "__main__":
    sys.exit(main())
