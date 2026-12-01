"""Strictly compare observed CDN revisions to the pinned reference font.

A binary difference may be harmless container metadata. No changed drawing,
palette, glyph ordering, shaping, metrics or other semantic table is allowed.
Do not update the reader's hashes automatically. Research only.
"""
import argparse
import hashlib
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen
from fontTools.ttLib import TTFont

CDN = "https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/"


def blob_hash(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def table_bytes(font, tag):
    # Exclude only the checksum adjustment and timestamps in the head table.
    # All geometry, units, flags, bounds, outlines, colors and shaping remain exact.
    raw = font.reader[tag]
    if tag == "head":
        return raw[:8] + bytes(4) + raw[12:20] + bytes(16) + raw[36:]
    return raw


def compare(reference, actual):
    with TTFont(io.BytesIO(reference), lazy=True) as a, TTFont(io.BytesIO(actual), lazy=True) as b:
        tags_a, tags_b = set(a.reader.keys()), set(b.reader.keys())
        different = sorted(tag for tag in tags_a & tags_b if table_bytes(a, tag) != table_bytes(b, tag))
        missing = sorted(tags_a - tags_b)
        extra = sorted(tags_b - tags_a)
        cmap_equal = a.getBestCmap() == b.getBestCmap()
        glyph_order_equal = a.getGlyphOrder() == b.getGlyphOrder()
        # Names, signatures and informational metadata may vary without changing drawing.
        # Be conservative: even these changes are reported and not auto-approved.
        return {"different_tables": different, "missing_tables": missing, "extra_tables": extra,
                "cmap_equal": cmap_equal, "glyph_order_equal": glyph_order_equal,
                "strict_equivalent": not (different or missing or extra) and cmap_equal and glyph_order_equal}


def check(item, reference_dir, downloads):
    page = item["page"]
    result = {"page": page, "observed_hash": item["hash"], "strict_equivalent": False}
    try:
        reference = (reference_dir / f"p{page}.woff2").read_bytes()
        req = Request(CDN + f"p{page}.woff2", headers={"User-Agent": "Rihla-font-audit/1.0"})
        with urlopen(req, timeout=30) as response:
            actual = response.read(4_000_001)
        if len(actual) > 4_000_000:
            raise ValueError("Font exceeds expected size limit")
        result["reference_hash"] = blob_hash(reference)
        result["live_hash"] = blob_hash(actual)
        if result["live_hash"] not in (item["hash"], result["reference_hash"]):
            raise ValueError("Unexpected third revision")
        result.update(compare(reference, actual))
        (downloads / f"p{page}.woff2").write_bytes(actual)
    except Exception as error:
        result["error"] = str(error)
    return result


def main():
    p = argparse.ArgumentParser()
    p.add_argument("reference", type=Path)
    p.add_argument("observed", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("downloads", type=Path)
    args = p.parse_args()
    items = json.loads(args.observed.read_text())
    if len(items) != 91 or len({i["page"] for i in items}) != 91:
        raise ValueError("Expected all 91 unique mismatches from the failed run")
    args.downloads.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(lambda i: check(i, args.reference, args.downloads), items))
    approved = [r for r in results if r["strict_equivalent"]]
    rejected = [r for r in results if not r["strict_equivalent"]]
    report = {"checked": len(results), "equivalent": len(approved), "unresolved": len(rejected), "results": results}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2))
    print("TABLE_COMPARISON " + json.dumps({"checked": len(results), "equivalent": len(approved), "unresolved": len(rejected),
           "approved": [{"page": r["page"], "hash": r["live_hash"]} for r in approved],
           "rejected": rejected}, ensure_ascii=False))
    # Fail closed; the report is not a release authorization.
    if rejected:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
