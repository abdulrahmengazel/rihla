#!/usr/bin/env python3
"""Resolve public candidate packages without downloading their content."""
import json
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

BASE = "https://api.cms.itqan.dev/packages/resolve/"
ASSETS = {
    "madinah-mushaf-hafs-1441": "1.0.0",
    "unicode-uthmanic-font-hafs-narration": "1.0.0",
    "unicode-uthmanic-font-hafs-narration-smart-devices": "1.0.0",
    "tajweed-muyassar": None,
    "tafseer-muyassar": "1.1.0",
}
KEYS = {"slug", "name", "version", "language", "category", "license", "licence",
        "license_name", "publisher", "publisher_name", "access", "is_open_access",
        "files", "path", "filename", "file_name", "size", "size_bytes", "sha256",
        "format", "mime_type", "content_type", "checksum", "assets", "package",
        "resolved", "rendition", "asset", "file_count", "result", "versions", "license_type", "license_text", "description", "file_type", "extension", "file_size", "total_size", "format_name", "download_size", "file_hash"}
def project(value, depth=0):
    if depth > 6:
        return None
    if isinstance(value, dict):
        return {k: project(v, depth+1) for k,v in value.items() if k in KEYS}
    if isinstance(value, list):
        return {"count": len(value), "sample": [project(v, depth+1) for v in value[:12]]}
    if isinstance(value, str):
        return "[URL omitted]" if "://" in value else value[:240]
    return value if isinstance(value, (int, float, bool)) else None

def main():
    failed = 0
    for slug, version in ASSETS.items():
        query = {"language": "ar", **({"version": version} if version else {})}
        url = BASE + slug + "/"
        if query:
            url += "?" + urlencode(query)
        try:
            with urlopen(Request(url, headers={"Accept": "application/json",
                         "X-Client-Name": "rihla-research"}), timeout=20) as response:
                raw = response.read(8*1024*1024+1)
            if len(raw)>8*1024*1024:
                raise ValueError("response size")
            data = json.loads(raw)
            if not isinstance(data, dict):
                raise ValueError("unexpected response")
            result = data.get("result")
            if not isinstance(result, dict) or not result:
                raise ValueError("empty or invalid result envelope")
            print(json.dumps({"slug": slug, "status": "ok",
                              "fields": sorted(result), "metadata": project(result)}, ensure_ascii=False))
        except (HTTPError, URLError, ValueError, OSError) as exc:
            failed += 1
            error_name = None
            if isinstance(exc, HTTPError):
                try:
                    err = json.loads(exc.read(16384))
                    name = err.get("error_name")
                    if isinstance(name, str) and name.replace("_", "").isalnum():
                        error_name = name[:100]
                except (ValueError, OSError, AttributeError):
                    pass
            print(json.dumps({"slug": slug, "status": "failed", "error": type(exc).__name__,
                              "error_name": error_name, "http_status": exc.code if isinstance(exc, HTTPError) else None}))
    return int(bool(failed))
if __name__ == "__main__":
    raise SystemExit(main())
