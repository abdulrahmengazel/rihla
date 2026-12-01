"""Audit official API layout and live CDN coverage. Keep only technical reports.
Do not write Quran Foundation responses, font files, or API credentials to disk.
"""
import hashlib
import io
import json
import os
from collections import Counter
from pathlib import Path
from urllib.request import Request, urlopen
from fontTools.ttLib import TTFont
from audit_qf_mapping import Client, fetch_page

BASE = "https://verses.quran.foundation/fonts/quran/hafs/"
def get_font(path):
    with urlopen(Request(BASE + path, headers={"User-Agent": "Rihla/1.0 (Mushaf audit)"}), timeout=30) as r:
        b = r.read(4_000_001)
    if len(b) > 4_000_000:
        raise ValueError("font size")
    return b

def glyph_coverage(data):
    with TTFont(io.BytesIO(data)) as font:
        cmap = font.getBestCmap()
        if not cmap:
            raise ValueError("missing cmap")
        return {c for c, name in cmap.items() if name != ".notdef"}, "COLR" in font and "CPAL" in font

def main():
    client = Client()
    if client.env != "production":
        raise ValueError("Production required")
    source = Path("qcf4-audit/pages")
    results = []
    headers = Counter()
    official_ends = []
    for n in range(1, 605):
        row = {"page": n}
        try:
            words = fetch_page(client, n)
            lines = {}
            for w in words:
                lines.setdefault(w["line"], []).append(w)
            count = 8 if n <= 2 else 15
            if not lines or any(l > count for l in lines) or list(lines) != sorted(lines):
                raise ValueError("line order or range")
            end_keys = [w["location"].rsplit(":",1)[0] for w in words if w["kind"] == "end"]
            official_ends.extend(end_keys)
            primary = json.loads((source / f"{n:03}.json").read_text())
            primary_ends = [w["verse_key"] for l in primary["lines"] for w in l["words"] if w["type"] == "end"]
            row["end_identity_match"] = end_keys == primary_ends
            row["verse_identity_match"] = list(dict.fromkeys(w["location"].rsplit(":",1)[0] for w in words)) == list(dict.fromkeys(w["verse_key"] for l in primary["lines"] for w in l["words"] if w["type"] in ("word","end")))
            for l in range(1, count+1):
                if l in lines:
                    continue
                nxt = next((k for k in range(l+1,count+1) if k in lines),None)
                if nxt is None:
                    chapter = int(words[-1]["location"].split(":")[0])+1
                    kind = "name"
                else:
                    first = lines[nxt][0]["location"].split(":")
                    chapter = int(first[0])
                    if first[1:] != ["1","1"]:
                        raise ValueError("heading before noninitial word")
                    kind = "bismillah" if nxt == l+1 and chapter not in (1,9) else "name"
                if not 1 <= chapter <= 114:
                    raise ValueError("heading chapter")
                headers[(chapter,kind)] += 1
            font = get_font(f"v4/colrv1/woff2/p{n}.woff2")
            cmap, color = glyph_coverage(font)
            missing = sorted({c for w in words if w["kind"]=="word" for c in w["codes"] if c not in cmap})
            row.update({"words":len(words), "color_tables":color, "missing_codes":missing,
                        "font_hash":hashlib.sha1(b"blob "+str(len(font)).encode()+b"\0"+font).hexdigest()})
            row["ok"] = color and not missing and row["end_identity_match"] and row["verse_identity_match"]
        except Exception as exc:
            row.update({"ok":False,"error":type(exc).__name__})
        results.append(row)
        print("OFFICIAL_FONT " + json.dumps(row), flush=True)
    expected = Counter((s,k) for s in range(1,115) for k in ("name","bismillah") if k=="name" or s not in (1,9))
    summary = {"checked":len(results),"passed":sum(r["ok"] for r in results),"end_count":len(official_ends),
               "unique_end_count":len(set(official_ends)), "heading_slots_match":headers==expected,
               "headings":sum(headers.values()),"failed_pages":[r["page"] for r in results if not r["ok"]]}
    Path("audit").mkdir(exist_ok=True)
    Path("audit/official-font-report.json").write_text(json.dumps({"summary":summary,"pages":results},indent=2))
    print("OFFICIAL_FONT_SUMMARY "+json.dumps(summary))
    if summary["passed"]!=604 or summary["end_count"]!=6236 or summary["unique_end_count"]!=6236 or not summary["heading_slots_match"]:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
