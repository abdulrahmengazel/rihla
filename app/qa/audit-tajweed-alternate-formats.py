"""Probe documented Quran Foundation alternate COLRv1 formats.

No third-party files are bundled or approved by this diagnostic. Compare every
rendering-related table against the exact reference, ignoring only name and
head timestamps/checksum. A different container format alone is not a change.
"""
import argparse
import hashlib
import io
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from runpy import run_path
from urllib.request import Request, urlopen
from fontTools.ttLib import TTFont

helpers = run_path(str(Path(__file__).with_name("compare-tajweed-font-revisions.py")))
base = "https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/"
metadata_only = {102,103,104,106,109,111,119,202,209,227,230,231,233,236,324,390,391,466,473,474,569}

def probe(job):
    page, fmt, reference = job
    result = {"page": page, "format": fmt, "equivalent": False}
    try:
        url = base + f"{fmt}/p{page}.{fmt}"
        with urlopen(Request(url, headers={"User-Agent": "Rihla-font-audit/1.0"}), timeout=30) as response:
            data = response.read(4_000_001)
            result["status"] = response.status
        if len(data) > 4_000_000:
            raise ValueError("Unexpected font size")
        result["hash"] = helpers["blob_hash"](data)
        cmp = helpers["compare"](reference, data)
        result.update(cmp)
        result["equivalent"] = (set(cmp["different_tables"]) <= {"name"}
                                and not cmp["missing_tables"] and not cmp["extra_tables"]
                                and cmp["cmap_equal"] and cmp["glyph_order_equal"])
    except Exception as error:
        result["error"] = str(error)
    return result

def main():
    p = argparse.ArgumentParser()
    p.add_argument("reference", type=Path)
    p.add_argument("observed", type=Path)
    p.add_argument("output", type=Path)
    a = p.parse_args()
    pages = sorted({i["page"] for i in json.loads(a.observed.read_text())} - metadata_only)
    assert len(pages) == 70
    jobs = [(n, fmt, (a.reference / f"p{n}.woff2").read_bytes()) for n in pages for fmt in ("woff", "ttf")]
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(probe, jobs))
    matches = [r for r in results if r["equivalent"]]
    recovered = sorted({r["page"] for r in matches})
    report = {"pages_checked": len(pages), "resources_checked": len(results), "matching_pages": recovered,
              "matches": [{"page": r["page"], "format": r["format"], "hash": r["hash"]} for r in matches],
              "remaining": sorted(set(pages) - set(recovered)), "results": results}
    a.output.parent.mkdir(parents=True, exist_ok=True)
    a.output.write_text(json.dumps(report, indent=2))
    print("ALTERNATE_FORMATS " + json.dumps({k:v for k,v in report.items() if k != "results"}))

if __name__ == "__main__":
    main()
