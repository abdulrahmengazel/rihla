#!/usr/bin/env python3
"""Inspect publicly downloadable, pinned font packages in memory only."""
import hashlib
import io
import json
import pathlib
import re
import zipfile
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from fontTools.ttLib import TTFont

ASSETS = {
    "unicode-uthmanic-font-hafs-narration": 62,
    "unicode-uthmanic-font-hafs-narration-smart-devices": 61,
}
PINNED_HASHES = {
    "unicode-uthmanic-font-hafs-narration": "a7b0e5591945712ec5e4d6142938ae4d1e9b49bdc89dff06222789bfebdfd72c",
    "unicode-uthmanic-font-hafs-narration-smart-devices": "e0db8d3ccb9889abe70606a70fef102f1e3a4646e682c0263ef9554775a05ffe",
}
LIMIT = 32 * 1024 * 1024
FONT_EXTS = {".ttf", ".otf", ".woff", ".woff2"}
class HttpsOnly(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, hdrs, newurl):
        if urlparse(newurl).scheme != "https":
            raise ValueError("non HTTPS redirect")
        return super().redirect_request(req, fp, code, msg, hdrs, newurl)
OPENER = build_opener(HttpsOnly())
def read(url, limit):
    if urlparse(url).scheme != "https":
        raise ValueError("non HTTPS URL")
    with OPENER.open(Request(url, headers={"X-Client-Name": "rihla-research"}), timeout=30) as r:
        raw = r.read(limit + 1)
    if len(raw) > limit:
        raise ValueError("download size limit")
    return raw

def license_summary(value):
    if not value:
        return None
    normalized = " ".join(value.split())
    clauses = [x.strip() for x in re.split(r"(?<=[.!?])\s+", normalized)
               if re.search(r"distribut|free of cost|modif|alter|embed|copy|sold|reverse engineer|commercial", x, re.I)]
    return {"sha256": hashlib.sha256(value.encode("utf-8")).hexdigest(),
            "chars": len(value), "relevant_clauses": [x[:400] for x in clauses[:8]]}

def inspect_font(raw):
    font = TTFont(io.BytesIO(raw), lazy=True)
    try:
        cmap = font.getBestCmap() or {}
        tags = sorted(font.keys())
        names = {}
        for ident in (1, 2, 5, 13, 14):
            value = font["name"].getDebugName(ident) if "name" in font else None
            if value:
                names[str(ident)] = value[:300]
        license_text = font["name"].getDebugName(13) if "name" in font else None
        return {"sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw),
                "license_summary": license_summary(license_text),
                "names": names, "tables": tags,
                "glyph_count": font["maxp"].numGlyphs,
                "unicode_codepoints": len(cmap),
                "arabic_codepoints": sum(0x600 <= c <= 0x6ff for c in cmap),
                "private_use_codepoints": sum(0xe000 <= c <= 0xf8ff for c in cmap),
                "color_tables": [t for t in tags if t in {"COLR", "CPAL", "SVG ", "CBDT", "CBLC", "sbix"}],
                "embedding_flags": font["OS/2"].fsType if "OS/2" in font else None}
    finally:
        font.close()

def inspect_archive(raw):
    if not zipfile.is_zipfile(io.BytesIO(raw)):
        return {"fonts": [inspect_font(raw)], "archive": False}
    fonts, notices, entries = [], [], []
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        infos = z.infolist()
        if len(infos) > 1000 or sum(x.file_size for x in infos) > 128*1024*1024:
            raise ValueError("archive expansion limit")
        for info in infos:
            if info.is_dir():
                continue
            p = pathlib.PurePosixPath(info.filename)
            entries.append({"file": p.name, "bytes": info.file_size})
            if p.suffix.lower() in FONT_EXTS:
                fonts.append({"file": p.name, **inspect_font(z.read(info))})
            elif any(x in p.name.lower() for x in ("license", "licence", "readme", "read.me", "copyright", "حقوق")):
                data = z.read(info) if info.file_size <= 65536 else b""
                decoded = data.decode("utf-8-sig", errors="replace")
                notices.append({"file": p.name, "bytes": info.file_size, "license_summary": license_summary(decoded)})
        return {"archive": True, "entry_count": len(infos), "fonts": fonts, "notice_files": notices, "entries": entries}

def main():
    failed = 0
    for slug, expected_id in ASSETS.items():
        try:
            url = "https://api.cms.itqan.dev/packages/resolve/" + slug + "/?" + urlencode({"language":"ar","version":"1.0.0"})
            r = json.loads(read(url, 1024*1024))["result"]
            if (r["slug"], r["resolved_version"], r["asset_version_id"], r["withdrawn"]) != (slug, "1.0.0", expected_id, False):
                raise ValueError("identity mismatch")
            raw = read(r["download_url"], LIMIT)
            if hashlib.sha256(raw).hexdigest() != PINNED_HASHES[slug]:
                raise ValueError("package hash mismatch")
            report = inspect_archive(raw)
            if not report["fonts"]:
                raise ValueError("no supported font")
            print(json.dumps({"slug":slug,"status":"ok","package_sha256":hashlib.sha256(raw).hexdigest(),**report},ensure_ascii=False))
        except Exception as exc:
            failed += 1
            print(json.dumps({"slug":slug,"status":"failed","error_type":type(exc).__name__,"http_status":getattr(exc,"code",None)}))
    return int(bool(failed))
if __name__ == "__main__":
    raise SystemExit(main())
