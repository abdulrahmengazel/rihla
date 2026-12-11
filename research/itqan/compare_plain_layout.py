#!/usr/bin/env python3
"""Diagnostic only: compare paired text token counts with pinned word-line ranges.

Never infer an accepted word-ID mapping from equal counts. Never export source text.
"""
import collections
import hashlib
import json
import pathlib
import sqlite3
import sys
import tempfile
from urllib.parse import quote
from inspect_fonts import read
from inspect_data import DATA, DATA_HASHES, EXPECTED, rows, integer

REPO = "Itqan-community/Unified-Quranic-Syntax-Adapted-Database"
REV = "83c1e3e6e399c888a19551f90a5bdee866e333cd"
PATH = "data/Mushafs/11-qpc-v4-tajweed-15-lines.db/qpc-v4-tajweed-15-lines.db"
HASH = "4b3fb1cbe8dff749ab0173c4b86cb40fe3c48dd072f41d3c7e715654a9f843cd"

def layout():
    raw = read("https://raw.githubusercontent.com/"+REPO+"/"+REV+"/"+quote(PATH), 1024*1024)
    if hashlib.sha256(raw).hexdigest() != HASH:
        raise ValueError("layout hash mismatch")
    with tempfile.TemporaryDirectory() as directory:
        path = pathlib.Path(directory)/"layout.db"
        path.write_bytes(raw)
        with sqlite3.connect(path.as_uri()+"?mode=ro&immutable=1", uri=True) as conn:
            conn.execute("PRAGMA trusted_schema=OFF")
            if conn.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                raise ValueError("layout integrity")
            lines = conn.execute("SELECT page_number,line_number,line_type,first_word_id,last_word_id FROM pages ORDER BY page_number,line_number").fetchall()
    by_page = collections.defaultdict(list)
    all_ids = []
    for p,l,t,a,b in lines:
        if t == "ayah":
            if not (type(a) is int and type(b) is int and 0<a<=b<=83668):
                raise ValueError("invalid word range")
            by_page[p].extend([l]*(b-a+1))
            all_ids.extend(range(a,b+1))
    if set(by_page) != set(range(1,605)) or all_ids != list(range(1,83669)):
        raise ValueError("layout coverage")
    return by_page

def compare(records, line_map):
    if [(integer(r["sura_no"]),integer(r["aya_no"])) for r in records] != EXPECTED:
        raise ValueError("verse identity mismatch")
    pages = collections.defaultdict(list)
    for r in records:
        pages[integer(r["page"])].append(r)
    if set(pages)!=set(line_map):
        raise ValueError("page coverage")
    count_mismatches, line_mismatches = [], []
    checked = total_tokens = 0
    for p in sorted(pages):
        counts = [len(r["aya_text"].split()) for r in pages[p]]
        if not all(counts):
            raise ValueError("empty verse")
        count = sum(counts)
        total_tokens += count
        expected = len(line_map[p])
        if count != expected:
            count_mismatches.append({"page":p,"text_tokens":count,"layout_slots":expected})
            continue
        offset = 0
        for r,n in zip(pages[p],counts):
            candidate = line_map[p][offset:offset+n]
            offset += n
            checked += 1
            if (candidate[0],candidate[-1]) != (integer(r["line_start"]),integer(r["line_end"])):
                line_mismatches.append({"verse":f'{r["sura_no"]}:{r["aya_no"]}',"page":p})
    return {"pages":len(pages),"text_whitespace_tokens":total_tokens,
            "layout_slots":sum(map(len,line_map.values())),
            "pages_equal_token_count":len(pages)-len(count_mismatches),
            "page_count_mismatches":len(count_mismatches),"page_examples":count_mismatches[:12],
            "verse_line_bounds_compared":checked,"verse_line_bound_mismatches":len(line_mismatches),
            "line_examples":line_mismatches[:12],
            "count_and_bounds_match":not count_mismatches and not line_mismatches,
            "word_identity_verified":False,"exact_layout_approved":False}

LEGACY_BASE = "https://raw.githubusercontent.com/MohamadHajjRabee/quran-qcf4/5130511027e769f0a8f4eeb7f00f46bde3788d60/pages/"
SMART_REVIEW_PAGES = (1, 2, 236, 262, 451, 482, 604)

def targeted_legacy_comparison(records, line_map):
    pages = collections.defaultdict(list)
    for r in records:
        pages[integer(r["page"])].append(r)
    reports = []
    for p in SMART_REVIEW_PAGES:
        baseline = json.loads(read(LEGACY_BASE+f"{p:03d}.json", 2*1024*1024))
        if baseline.get("page") != p:
            raise ValueError("legacy page identity")
        legacy_verses = collections.Counter()
        legacy_types = collections.Counter()
        legacy_line_counts = {}
        for line in baseline["lines"]:
            words = line["words"]
            legacy_types.update(w["type"] for w in words)
            tokens = [w for w in words if w["type"] in ("word","end")]
            legacy_line_counts[integer(line["line"])] = len(tokens)
            for w in tokens:
                legacy_verses[w["verse_key"]] += 1
        publisher = {f'{r["sura_no"]}:{r["aya_no"]}': len(r["aya_text"].split()) for r in pages[p]}
        common = sorted(publisher.keys() & legacy_verses.keys(), key=lambda k:tuple(map(int,k.split(":"))))
        layout_line_counts = collections.Counter(line_map[p])
        reports.append({"page":p,"publisher_tokens":sum(publisher.values()),
            "legacy_word_end_tokens":sum(legacy_verses.values()),
            "layout_slots":len(line_map[p]),"legacy_token_types":dict(legacy_types),
            "missing_legacy_verse_keys":sorted(publisher.keys()-legacy_verses.keys()),
            "extra_legacy_verse_keys":sorted(legacy_verses.keys()-publisher.keys()),
            "verse_token_count_differences":[{"verse":k,"publisher":publisher[k],"legacy":legacy_verses[k]}
                for k in common if publisher[k]!=legacy_verses[k]],
            "legacy_vs_layout_line_count_differences":[{"line":l,"legacy":legacy_line_counts.get(l,0),
                "layout":layout_line_counts.get(l,0)}
                for l in sorted(legacy_line_counts.keys()|layout_line_counts.keys())
                if legacy_line_counts.get(l,0)!=layout_line_counts.get(l,0)]})
    return reports

def main():
    root = pathlib.Path(sys.argv[1])
    line_map = layout()
    for index,slug in enumerate(DATA):
        data = (root/f"candidate_{index}.json").read_bytes()
        if hashlib.sha256(data).hexdigest()!=DATA_HASHES[slug]:
            raise ValueError("data hash mismatch")
        records = rows(json.loads(data.decode("utf-8-sig")))
        report = compare(records,line_map)
        print(json.dumps({"slug":slug,"status":"diagnostic_only",**report}))
        if slug == "unicode-uthmanic-font-hafs-narration-smart-devices":
            print(json.dumps({"comparison":"targeted legacy baseline counts only","pages":targeted_legacy_comparison(records,line_map),"word_identity_verified":False}))

if __name__=="__main__":
    main()
