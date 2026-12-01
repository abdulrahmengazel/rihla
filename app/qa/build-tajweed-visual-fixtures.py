"""Build temporary research-only browser fixtures; no font data enters the application."""
import argparse
import json
from pathlib import Path
from collections import defaultdict
from runpy import run_path
from fontTools.ttLib import TTFont

audit = run_path(str(Path(__file__).with_name("audit-tajweed-candidate.py")))
SAMPLES = (1, 2, 22, 42, 176, 187, 251, 272, 282, 293, 309, 334, 341,
           365, 379, 416, 451, 454, 480, 528, 585, 586, 589, 598, 604)


def build(primary, candidate, out):
    rows = audit["rows"]
    by_id = {int(w["id"]): w for w in rows(candidate / "data/words.csv")}
    by_mapping = {int(w["word_id"]): w for w in rows(candidate / "data/qpc_mapping.csv")}
    page_lines = defaultdict(list)
    for line in rows(candidate / "data/page_lines.csv"):
        page_lines[int(line["page_number"])].append(line)
    fixtures = []
    for n in SAMPLES:
        source = json.loads((primary / "pages" / f"{n:03}.json").read_text(encoding="utf-8"))
        ids = [i for line in sorted(page_lines[n], key=lambda l: int(l["line_number"]))
               if line["line_type"] == "ayah"
               for i in range(int(line["first_word_id"]), int(line["last_word_id"]) + 1)]
        with TTFont(candidate / "fonts/qpcv4" / f"p{n}.woff2") as font:
            cmap = {c for c, name in (font.getBestCmap() or {}).items() if name != ".notdef"}
            rendered = []
            groups, errors = audit["reconcile_page"](source, ids, by_id, by_mapping, cmap, rendered)
            if errors:
                raise ValueError(f"Page {n}: {errors}")
        by_first = {g["source_ids"][0]: g for g in rendered}
        consumed = {key for g in rendered for key in g["source_ids"][1:]}
        lines = []
        for line in source["lines"]:
            mono, color = [], []
            for i, word in enumerate(line["words"]):
                loc = f"{word.get('verse_key')}:{word.get('position')}" if word["type"] in ("word", "end") else f"ornament:{line['line']}:{i}"
                glyph = {"ids": [loc], "font": word["font"], "codes": [word["code"]], "kind": word["type"]}
                mono.append(glyph)
                if loc in consumed:
                    continue
                if loc in by_first:
                    group = by_first[loc]
                    color.append({"ids": group["source_ids"], "font": f"tajweed-{n}", "codes": group["codes"], "kind": group["kind"]})
                else:
                    if word["type"] in ("word", "end"):
                        raise ValueError(f"Unmatched lexical token {n}/{loc}")
                    color.append(glyph)
            if [i for g in mono for i in g["ids"]] != [i for g in color for i in g["ids"]]:
                raise ValueError(f"Line identity mismatch on {n}/{line['line']}")
            lines.append({"line": line["line"], "mono": mono, "color": color})
        fixtures.append({"page": n, "lines": lines, "exceptions": groups})
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(fixtures, ensure_ascii=False), encoding="utf-8")
    print(f"Generated {len(fixtures)} temporary page fixtures (not release assets)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    for arg in ("primary", "candidate", "out"):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    build(args.primary, args.candidate, args.out)
