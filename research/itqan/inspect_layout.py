#!/usr/bin/env python3
"""Discover ITQAN research layout database, inspect metadata only; no redistribution."""
import hashlib
import json
import pathlib
import sqlite3
import tempfile
from urllib.parse import quote
from inspect_fonts import read

REPO = "Itqan-community/Unified-Quranic-Syntax-Adapted-Database"
API = "https://api.github.com/repos/" + REPO

def main():
    commit = json.loads(read(API + "/commits/main", 2*1024*1024))["sha"]
    if len(commit)!=40 or any(c not in "0123456789abcdef" for c in commit):
        raise ValueError("invalid commit identity")
    tree = json.loads(read(API + "/git/trees/" + commit + "?recursive=1", 8*1024*1024))
    if tree.get("truncated"):
        raise ValueError("incomplete tree")
    matches = [x for x in tree["tree"] if x["type"]=="blob" and
               "qpc-v4-tajweed-15-lines" in x["path"].lower()]
    print(json.dumps({"repository":REPO,"commit":commit,"candidates":[{"path":x["path"],"size":x.get("size")} for x in matches]}))
    dbs = [x for x in matches if x["path"].lower().endswith((".db",".sqlite",".sqlite3")) and 0<x.get("size",0)<=16*1024*1024]
    if len(dbs)!=1:
        raise ValueError("no unique bounded database")
    item=dbs[0]
    raw=read("https://raw.githubusercontent.com/"+REPO+"/"+commit+"/"+quote(item["path"]),16*1024*1024)
    if len(raw)!=item["size"] or not raw.startswith(b"SQLite format 3\x00"):
        raise ValueError("invalid database file")
    with tempfile.TemporaryDirectory() as directory:
        path=pathlib.Path(directory)/"layout.db"
        path.write_bytes(raw)
        conn=sqlite3.connect(path.as_uri()+"?mode=ro&immutable=1",uri=True)
        try:
            conn.execute("PRAGMA trusted_schema=OFF")
            if conn.execute("PRAGMA quick_check").fetchone()[0]!="ok":
                raise ValueError("database integrity")
            tables=[r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")]
            fields=[r[1] for r in conn.execute("PRAGMA table_info(pages)")]
            required={"page_number","line_number","line_type","first_word_id","last_word_id"}
            if not required.issubset(fields):
                raise ValueError("unknown layout schema")
            records=conn.execute("SELECT page_number,line_number,line_type,first_word_id,last_word_id FROM pages ORDER BY page_number,line_number").fetchall()
            page_set={r[0] for r in records}
            slots={(r[0],r[1]) for r in records}
            types={}
            invalid=0
            ranges=[]
            for p,l,t,a,b in records:
                types[t]=types.get(t,0)+1
                if not (isinstance(p,int) and 1<=p<=604 and isinstance(l,int) and 1<=l<=15):
                    invalid+=1
                if t=="ayah":
                    if not (type(a) is int and type(b) is int and 0<a<=b):
                        invalid+=1
                    else:
                        ranges.append((a,b))
            gaps=sum(b+1!=c for (_,b),(c,_) in zip(ranges,ranges[1:]))
            print(json.dumps({"sha256":hashlib.sha256(raw).hexdigest(),"tables":tables,"fields":fields,
                "pages":len(page_set),"all_pages":page_set==set(range(1,605)),"line_rows":len(records),
                "duplicate_slots":len(records)-len(slots),"line_types":types,"invalid_rows":invalid,
                "ayah_ranges":len(ranges),"word_ids_in_ranges":sum(b-a+1 for a,b in ranges),
                "range_discontinuities":gaps,"status":"inspection_only"}))
            if page_set!=set(range(1,605)) or len(records)!=len(slots) or invalid or not ranges:
                raise ValueError("layout structure gate")
        finally:
            conn.close()

if __name__=="__main__":
    main()
