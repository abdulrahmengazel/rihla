"""Research-only audit of candidate per-page color glyphs, never consumed by the reader."""
import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

from fontTools.ttLib import TTFont

QCF_REV = "5130511027e769f0a8f4eeb7f00f46bde3788d60"
CANDIDATE_REV = "f84ccb5688d5404748a0d38e6c53e09df4469ec9"


def rows(path):
    with path.open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def audit(primary, candidate):
    words = rows(candidate / "data/words.csv")
    mappings = rows(candidate / "data/qpc_mapping.csv")
    layout = rows(candidate / "data/page_lines.csv")
    by_id = {int(w["id"]): w for w in words}
    by_location = {w["location"]: int(w["id"]) for w in words}
    by_mapping = {int(w["word_id"]): w for w in mappings}
    lines_by_page = defaultdict(list)
    for line in layout:
        lines_by_page[int(line["page_number"])].append(line)
    errors = []
    if len(by_id) != len(words) or len(by_location) != len(words):
        errors.append("Duplicate word ID or location")
    if len(by_mapping) != len(mappings) or set(by_mapping) != set(by_id):
        errors.append("Mapping IDs do not exactly match word IDs")
    if set(lines_by_page) != set(range(1, 605)):
        errors.append("Layout does not cover pages 1-604")
    different_pages, different_lines, bad_glyph_pages, font_info = [], [], [], []
    visited = []
    primary_locations = []
    primary_ends = {}
    displaced = []
    unresolved = []
    mapping_cmaps = {}
    multiparts = 0
    for p in range(1, 605):
        source = json.loads((primary / "pages" / f"{p:03}.json").read_text(encoding="utf-8"))
        source_lines = [
            [f"{w['verse_key']}:{w['position']}" for w in line["words"] if w["type"] in ("word", "end")]
            for line in source["lines"]
        ]
        for line in source['lines']:
            for word in line['words']:
                if word['type'] not in ('word', 'end'):
                    continue
                location = f"{word['verse_key']}:{word['position']}"
                primary_locations.append(location)
                if word['type'] == 'end':
                    primary_ends[word['verse_key']] = (location, p)
        candidate_lines = []
        candidate_ids = []
        for line in sorted(lines_by_page[p], key=lambda l: int(l["line_number"])):
            ids = range(int(line["first_word_id"]), int(line["last_word_id"]) + 1) if line["line_type"] == "ayah" else []
            candidate_ids.extend(ids)
            candidate_lines.append([by_id[i]["location"] for i in ids])
        original = [loc for line in source_lines for loc in line]
        alternative = [loc for line in candidate_lines for loc in line]
        visited.extend(candidate_ids)
        if original != alternative:
            different_pages.append({"page": p, "primary": len(original), "candidate": len(alternative)})
        if source_lines != candidate_lines:
            changed = [i + 1 for i in range(max(len(source_lines), len(candidate_lines)))
                       if (source_lines[i] if i < len(source_lines) else None) !=
                          (candidate_lines[i] if i < len(candidate_lines) else None)]
            different_lines.append({"page": p, "lines": changed})
        font_path = candidate / "fonts/qpcv4" / f"p{p}.woff2"
        with TTFont(font_path, lazy=True) as font:
            cmap = font.getBestCmap() or {}
            mapping_cmaps[p] = {code for code, name in cmap.items() if name != '.notdef'}
            has_color = ("COLR" in font and "CPAL" in font) or "SVG " in font
            font_info.append({"page": p, "color": has_color})
            # Only compare exact identity + page + supported glyphs. No approximate remapping.
            problems = []
            for loc in original:
                row = by_mapping.get(by_location.get(loc, -1))
                if row is None:
                    unresolved.append({'location': loc, 'primary_page': p, 'reason': 'missing mapping'})
                    problems.append(loc + ': missing mapping')
                    continue
                if int(row['page_number']) != p:
                    displaced.append({'location': loc, 'primary_page': p, 'candidate_page': int(row['page_number']), 'codes': [int(c) for c in row['code'].split()]})
                    problems.append(loc + ': assigned to another page')
                    continue
                codes = [int(c) for c in row["code"].split()]
                if len(codes) > 1:
                    multiparts += 1
                if not codes or any(c not in cmap or cmap[c] == ".notdef" for c in codes):
                    problems.append(loc + ': unsupported codepoint')
                    unresolved.append({'location': loc, 'primary_page': p, 'reason': 'unsupported codepoint'})
            if problems:
                bad_glyph_pages.append({"page": p, "count": len(problems), "examples": problems[:5]})
    visits = Counter(visited)
    if set(visits) != set(by_id) or any(v != 1 for v in visits.values()):
        errors.append("Candidate layout does not use each word ID exactly once")
    for item in displaced:
        page = item['candidate_page']
        codes = item['codes']
        item['valid_in_candidate_font'] = bool(codes) and all(c in mapping_cmaps.get(page, set()) for c in codes)
        item['distance'] = page - item['primary_page']
    candidate_locations = [w['location'] for w in sorted(words, key=lambda w: int(w['id']))]
    global_sequence_match = primary_locations == candidate_locations
    candidate_ends = {}
    for w in sorted(words, key=lambda w: int(w['id'])):
        candidate_ends[w['surah'] + ':' + w['ayah']] = (w['location'], int(by_mapping[int(w['id'])]['page_number']))
    end_differences = sorted(k for k in set(primary_ends) | set(candidate_ends) if primary_ends.get(k) != candidate_ends.get(k))
    return {
        'global_word_sequence_matches': global_sequence_match,
        'verse_end_identity_or_page_differences': end_differences,
        'displaced_words_count': len(displaced),
        'displaced_words_valid_in_candidate_font': sum(item['valid_in_candidate_font'] for item in displaced),
        'displaced_words_adjacent_page': sum(abs(item['distance']) == 1 for item in displaced),
        'displaced_words': displaced,
        'unresolved_words': unresolved,
        "primary_revision": QCF_REV, "candidate_revision": CANDIDATE_REV,
        "pages_checked": 604, "words": len(words), "mappings": len(mappings),
        "multi_codepoint_mappings": multiparts,
        "color_table_pages": sum(f["color"] for f in font_info),
        "different_word_sequence_pages": different_pages,
        "different_line_layout_pages": different_lines,
        "missing_or_invalid_glyph_pages": bad_glyph_pages,
        "structural_errors": errors,
        "safe_to_enable": False,
        "note": "Research only. Codepoint coverage cannot establish correct shapes, tajweed rules, proofreading, or license."
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("primary", type=Path)
    parser.add_argument("candidate", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    report = audit(args.primary, args.candidate)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: len(v) if isinstance(v, list) else v for k, v in report.items()}, indent=2))
    # Print affected page IDs in logs so they can be reviewed without downloading artifacts.
    print('Affected pages:', [p['page'] for p in report['different_word_sequence_pages']])
    print('Displacement page pairs:', sorted({(p['primary_page'], p['candidate_page']) for p in report['displaced_words']}))
    # Differences are findings, not permission to ship or a regression in the primary reader.
    if report["structural_errors"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
