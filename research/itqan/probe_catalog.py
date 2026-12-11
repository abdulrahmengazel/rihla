#!/usr/bin/env python3
"""Read-only Fanar catalog discovery; no asset downloads or credentials in output."""
import argparse
import json
import os
import re
import sys
from urllib.parse import urljoin, urlparse, urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

BASE = "https://api.cms.itqan.dev/"
ENDPOINTS = ("packages/", "reciters/", "recitations/")
MAX_PAGES = 100
PAGE_SIZE = 100
MAX_BYTES = 8 * 1024 * 1024
MATCH = re.compile(r"1441|qcf|hafs|حفص|tajweed|تجويد|minsh[aeo]w[iy]|منشاوي|معلم|muallim|teacher", re.I)
SAFE_KEYS = {"id", "slug", "name", "title", "category", "type", "version", "license",
             "licence", "publisher", "reciter", "riwayah", "access", "access_status",
             "latest_version", "language", "languages", "tags", "name_ar", "name_en",
             "surahs_count", "recitations_count", "access_status", "requires_approval", "folders", "is_default", "qualities", "timing_level", "asset_slug", "asset_name", "version_number"}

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
    if isinstance(value, dict) and isinstance(value.get('packages'), list):
        return value['packages'], None
    if isinstance(value, dict) and isinstance(value.get("assets"), list):
        return value["assets"], None
    if isinstance(value, dict):
        # Report shape only; never dump the response.
        print(json.dumps({"envelope_fields": {k: type(v).__name__ for k,v in value.items()}}))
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
    base_url = urljoin(BASE, endpoint)
    paginated = endpoint != "packages/"
    page = 1
    def page_url(n):
        return base_url + "?" + urlencode({"page": n, "page_size": PAGE_SIZE})
    url = page_url(page) if paginated else base_url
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
        body = json.loads(raw)
        if endpoint == "packages/":
            shape = {"type": type(body).__name__}
            if isinstance(body, dict):
                shape["fields"] = {k: type(v).__name__ for k, v in body.items()}
                shape["count"] = body.get("count") if type(body.get("count")) is int else None
            print(json.dumps({"package_shape": shape}))
        items, next_url = rows(body)
        total = body.get('count') if isinstance(body, dict) else None
        if paginated and (type(total) is not int or total < 0):
            raise ValueError('Missing or invalid count')
        for item in items:
            if not isinstance(item, dict):
                raise ValueError("Unexpected catalog row")
            count += 1
            fields.update(item.keys())
            if endpoint == 'packages/' or MATCH.search(json.dumps(item, ensure_ascii=False)):
                candidates.append(metadata(item))
        if paginated:
            if count > total or (count < total and not items):
                raise ValueError('Inconsistent pagination count')
            page += 1
            url = page_url(page) if count < total else None
        else:
            url = urljoin(url, next_url) if next_url else None
            if not url and type(total) is int and count != total:
                raise ValueError('Incomplete package catalog')
    return {"endpoint": endpoint, "status": "ok", "count": count,
            "pages": len(seen), "fields": sorted(fields), "candidates": candidates}

def self_test():
    assert rows({"results": [{"id": 1}], "next": None}) == ([{"id": 1}], None)
    assert rows([]) == ([], None)
    assert rows({"packages": [{"slug": "hafs"}]}) == ([{"slug": "hafs"}], None)
    assert rows({"assets": [{"slug": "hafs"}]}) == ([{"slug": "hafs"}], None)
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
            if type(exc) is ValueError:
                result["reason"] = str(exc) if str(exc) in {"Unexpected pagination origin", "Unrecognized response envelope", "Pagination limit or cycle", "Response size limit", "Missing or invalid count", "Unexpected catalog row", "Inconsistent pagination count", "Incomplete package catalog"} else "other validation error"
            if isinstance(exc, HTTPError):
                result["http_status"] = exc.code
            print(json.dumps(result))
    return int(bool(failures))

if __name__ == "__main__":
    sys.exit(main())
