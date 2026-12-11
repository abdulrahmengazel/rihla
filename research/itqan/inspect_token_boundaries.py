#!/usr/bin/env python3
"""Diagnose publisher token boundaries without changing Quran source data."""
import collections
import hashlib
import json
import pathlib
import sys
import unicodedata
from inspect_data import DATA, DATA_HASHES, EXPECTED, rows, integer

TARGET = {(12,11),(15,7),(37,129),(37,130),(37,131),(41,47),(41,51)}
SEARCH_REVIEW = {(17,2),(19,31),(21,112),(69,27),(77,26)}

def key(r):
    return integer(r["sura_no"]),integer(r["aya_no"])

def read_records(root,index,slug):
    raw=(root/f"candidate_{index}.json").read_bytes()
    if hashlib.sha256(raw).hexdigest()!=DATA_HASHES[slug]:
        raise ValueError("data identity")
    records=rows(json.loads(raw.decode("utf-8-sig")))
    if [key(r) for r in records]!=EXPECTED:
        raise ValueError("verse identity")
    return {key(r):r for r in records}

def cp(ch):
    return f"U+{ord(ch):04X}"

def boundaries(text):
    return {"tokens":len(text.split()),
            "separators":dict(collections.Counter(cp(c) for c in text if c.isspace() or unicodedata.category(c)=="Cf")),
            "token_lengths":[len(t) for t in text.split()],
            "final_token_codepoints":[cp(c) for c in text.split()[-1]]}

def search_key(value):
    # Derived search index only. Never use this to rewrite display Quran text.
    return " ".join(value.replace("\u200e","").split())

def main():
    root=pathlib.Path(sys.argv[1])
    a,b=[read_records(root,i,slug) for i,slug in enumerate(DATA)]
    # Candidate end-marker sequences are observed from source text only.
    # A repeated suffix is not a verified semantic mapping.
    endings=collections.defaultdict(collections.Counter)
    for k,r in b.items():
        if k not in TARGET:
            endings[k[1]][r["aya_text"].split()[-1]]+=1
    for k in sorted(TARGET):
        smart=b[k]["aya_text"]
        choices=endings[k[1]].most_common(3)
        suffix_matches=[{"suffix_codepoints":[cp(c) for c in suffix],"other_verse_occurrences":n,
                         "separate_final_token":smart.split()[-1]==suffix}
                        for suffix,n in choices if smart.endswith(suffix)]
        print(json.dumps({"type":"boundary_review","verse":f"{k[0]}:{k[1]}",
            "page":integer(b[k]["page"]),"uthmanic":boundaries(a[k]["aya_text"]),
            "smart":boundaries(smart),"observed_suffix_matches":suffix_matches,
            "imlaey_equal":a[k]["aya_text_emlaey"]==b[k]["aya_text_emlaey"]}))
    raw_differences = [k for k in a if a[k]["aya_text_emlaey"] != b[k]["aya_text_emlaey"]]
    normalized_differences = [k for k in a if search_key(a[k]["aya_text_emlaey"]) != search_key(b[k]["aya_text_emlaey"])]
    print(json.dumps({"type":"search_index_parity","compared":len(a),"raw_differences":len(raw_differences),
        "derived_key_differences":len(normalized_differences),
        "source_text_modified":False,"remaining_keys":[f"{k[0]}:{k[1]}" for k in normalized_differences[:20]]}))
    if set(raw_differences) != SEARCH_REVIEW or normalized_differences:
        raise ValueError("unexpected search discrepancy")
    for k in sorted(SEARCH_REVIEW):
        x,y=a[k]["aya_text_emlaey"],b[k]["aya_text_emlaey"]
        # Record differing codepoint spans, not replacement text or a correction.
        import difflib
        edits=[{"operation":op,"left_index":i,"right_index":j,
                "left_codepoints":[cp(c) for c in x[i:i2]],"right_codepoints":[cp(c) for c in y[j:j2]]}
               for op,i,i2,j,j2 in difflib.SequenceMatcher(None,x,y,autojunk=False).get_opcodes() if op!="equal"]
        print(json.dumps({"type":"search_review","verse":f"{k[0]}:{k[1]}","edits":edits,
                          "requires_authoritative_review":True}))

if __name__=="__main__":
    main()
