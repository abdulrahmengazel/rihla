#!/usr/bin/env python3
"""Validate a locally supplied QUL word database against the pinned layout.

No fetching authenticated resources, no text export, no font or data modification.
A structural pass is not visual or redistribution approval.
"""
import argparse
import collections
import hashlib
import json
import pathlib
import sqlite3
import tempfile
from compare_plain_layout import layout
from inspect_data import EXPECTED

def validate(words, page_lines, expected_verses=EXPECTED):
    expected_ids = list(range(1, sum(map(len, page_lines.values()))+1))
    ids = [w[0] for w in words]
    if ids != expected_ids:
        raise ValueError("word ID sequence mismatch")
    verse_order = []
    verse_positions = collections.defaultdict(list)
    verse_pages = collections.defaultdict(set)
    line_bounds = collections.defaultdict(list)
    offset = 0
    for page, lines in sorted(page_lines.items()):
        for line in lines:
            idx, sura, aya, text = words[offset]
            offset += 1
            if type(sura) is not int or type(aya) is not int or not isinstance(text,str) or not text.strip():
                raise ValueError("invalid word")
            key = (sura,aya)
            if not verse_order or key != verse_order[-1]:
                verse_order.append(key)
            verse_positions[key].append(idx)
            verse_pages[key].add(page)
            line_bounds[key].append(line)
    if verse_order != expected_verses or any(len(v)!=1 for v in verse_pages.values()):
        raise ValueError("verse identity or page split mismatch")
    return {k:(next(iter(verse_pages[k])),min(line_bounds[k]),max(line_bounds[k])) for k in verse_order}

def self_test():
    words=[(1,1,1,"a"),(2,1,1,"b"),(3,1,2,"c")]
    assert validate(words,{1:[1,2,2]},[(1,1),(1,2)])=={(1,1):(1,1,2),(1,2):(1,2,2)}
    for bad in ([words[1],words[0],words[2]],[(1,1,1,""),*words[1:]],[(1,1,2,"a"),*words[1:]]):
        try:
            validate(bad,{1:[1,2,2]},[(1,1),(1,2)])
        except ValueError:
            pass
        else:
            raise AssertionError("invalid reference accepted")
    print("Reference mapping helper tests passed")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--self-test",action="store_true")
    p.add_argument("--word-db",type=pathlib.Path)
    p.add_argument("--sha256")
    p.add_argument("--publisher-json",type=pathlib.Path)
    args=p.parse_args()
    if args.self_test:
        self_test()
        return
    if not args.word_db or not args.sha256 or not args.publisher_json:
        p.error("Supply approved local word database, its independently pinned SHA-256 and publisher JSON")
    if args.word_db.stat().st_size>32*1024*1024:
        raise ValueError("word database size limit")
    raw=args.word_db.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=args.sha256.lower():
        raise ValueError("word database hash mismatch")
    with tempfile.TemporaryDirectory() as tmp:
        path=pathlib.Path(tmp)/"reference.sqlite"
        path.write_bytes(raw)
        conn=sqlite3.connect(path.as_uri()+"?mode=ro&immutable=1",uri=True)
        try:
            conn.execute("PRAGMA trusted_schema=OFF")
            if conn.execute("PRAGMA quick_check").fetchone()[0]!="ok":
                raise ValueError("word database integrity")
            words=conn.execute("SELECT word_index,surah,ayah,text FROM words ORDER BY word_index").fetchall()
        finally:
            conn.close()
    reference=validate(words,layout())
    from inspect_data import rows,integer,DATA_HASHES
    if args.publisher_json.stat().st_size>8*1024*1024:
        raise ValueError("publisher JSON size limit")
    source=args.publisher_json.read_bytes()
    if hashlib.sha256(source).hexdigest() not in DATA_HASHES.values():
        raise ValueError("publisher JSON hash mismatch")
    records=rows(json.loads(source.decode("utf-8-sig")))
    if [(integer(r["sura_no"]),integer(r["aya_no"])) for r in records]!=EXPECTED:
        raise ValueError("publisher verse sequence")
    differences=[]
    for r in records:
        k=(integer(r["sura_no"]),integer(r["aya_no"]))
        if reference[k]!=(integer(r["page"]),integer(r["line_start"]),integer(r["line_end"])):
            differences.append(f"{k[0]}:{k[1]}")
    print(json.dumps({"reference_word_slots":len(words),"verses_compared":len(records),
        "verse_bounds_mismatches":len(differences),"examples":differences[:20],
        "structural_mapping_pass":not differences,"exact_text_identity_verified":False,
        "visual_fidelity_verified":False,"distribution_approved":False}))
    if differences:
        raise SystemExit(1)

if __name__=="__main__":
    main()
