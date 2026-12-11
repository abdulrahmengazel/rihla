#!/usr/bin/env python3
"""Inspect publicly downloadable, pinned font packages in memory only."""
import hashlib
import io
import json
import pathlib
import zipfile
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from fontTools.ttLib import TTFont

ASSETS = {
    "unicode-uthmanic-font-hafs-narration": 62,
    "unicode-uthmanic-font-hafs-narration-smart-devices": 61,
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
        return {"sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw),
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
    fonts, notices = [], []
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        infos = z.infolist()
        if len(infos) > 1000 or sum(x.file_size for x in infos) > 128*1024*1024:
            raise ValueError("archive expansion limit")
        for info in infos:
            if info.is_dir():
                continue
            p = pathlib.PurePosixPath(info.filename)
            if p.suffix.lower() in FONT_EXTS:
                fonts.append({"file": p.name, **inspect_font(z.read(info))})
            elif any(x in p.name.lower() for x in ("license", "licence", "readme", "read.me", "copyright", "حقوق")):
                notices.append({"file": p.name, "bytes": info.file_size})
        return {"archive": True, "entry_count": len(infos), "fonts": fonts, "notice_files": notices}

def main():
    failed = 0
    for slug, expected_id in ASSETS.items():
        try:
            url = "https://api.cms.itqan.dev/packages/resolve/" + slug + "/?" + urlencode({"language":"ar","version":"1.0.0"})
            r = json.loads(read(url, 1024*1024))["result"]
            if (r["slug"], r["resolved_version"], r["asset_version_id"], r["withdrawn"]) != (slug, "1.0.0", expected_id, False):
                raise ValueError("identity mismatch")
            raw = read(r["download_url"], LIMIT)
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
