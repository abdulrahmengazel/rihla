#!/usr/bin/env python3
"""Read-only audit of publisher-supplied JSON and matching fonts; aggregate results only."""
import collections
import hashlib
import io
import json
import pathlib
import re
import unicodedata
import zipfile
from urllib.parse import urlencode
from fontTools.ttLib import TTFont
from inspect_fonts import read, LIMIT, PINNED_HASHES, ASSETS

DATA = {
    "unicode-uthmanic-font-hafs-narration": ("hafsData_v2-0.json", "uthmanic_hafs_v20.ttf"),
    "unicode-uthmanic-font-hafs-narration-smart-devices": ("hafs_smart_v8.json", "HafsSmart_08.ttf"),
}
COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
EXPECTED = [(s,a) for s,n in enumerate(COUNTS,1) for a in range(1,n+1)]
DATA_HASHES = {
    "unicode-uthmanic-font-hafs-narration": "d2960b3217962e7e4252abdcece67bea3d6b48271e4cd3af45bbbb2dd5c872ca",
    "unicode-uthmanic-font-hafs-narration-smart-devices": "a272a119a4272f10cf42d8e389857b469183d3217fa23aa38b6a7331d0ac4aa2",
}

def baseline_pages():
    source = pathlib.Path(__file__).resolve().parents[2] / "app/src/quran/mushaf-audio-data.ts"
    match = re.search(r"const pageCounts:readonly number\[\]=\[(.*?)\];", source.read_text(encoding="utf-8"), re.S)
    if not match:
        raise ValueError("legacy page-count baseline not found")
    counts = json.loads("[" + match.group(1) + "]")
    if len(counts) != 604 or sum(counts) != len(EXPECTED) or any(type(n) is not int or n <= 0 for n in counts):
        raise ValueError("invalid legacy baseline")
    return dict(zip(EXPECTED, (p for p,n in enumerate(counts,1) for _ in range(n))))

def normalize_search(value):
    return " ".join(unicodedata.normalize("NFC", value).replace("\u0640","").split())

def discrepancy_report(a,b):
    result=[]
    for k in sorted(a.keys() & b.keys()):
        x,y=a[k][3],b[k][3]
        if x==y:
            continue
        if not isinstance(x,str) or not isinstance(y,str):
            category="invalid_search_text"
        elif unicodedata.normalize("NFC",x)==unicodedata.normalize("NFC",y):
            category="unicode_canonical_equivalence"
        elif normalize_search(x)==normalize_search(y):
            category="spacing_or_tatweel"
        elif "".join(c for c in normalize_search(x) if not unicodedata.category(c).startswith("M"))=="".join(c for c in normalize_search(y) if not unicodedata.category(c).startswith("M")):
            category="combining_marks_only"
        else:
            category="requires_text_review"
        result.append({"verse_key":f"{k[0]}:{k[1]}","category":category})
    return result

def compare(a,b,fields):
    common = sorted(a.keys() & b.keys())
    return {"compared": len(common), "missing_left": len(b.keys()-a.keys()),
            "missing_right": len(a.keys()-b.keys()),
            **{name: sum(a[k][i] != b[k][i] for k in common) for i,name in enumerate(fields)}}


def rows(data):
    if isinstance(data,list) and all(isinstance(r,dict) for r in data):
        return data
    if isinstance(data,dict):
        options = [v for v in data.values() if isinstance(v,list) and v and all(isinstance(r,dict) for r in v)]
        if len(options)==1:
            return options[0]
    raise ValueError("unknown JSON schema")

def field(fields, candidates, required=True):
    matches = [x for x in candidates if x in fields]
    if not matches and required:
        raise ValueError("required field absent")
    return matches[0] if matches else None

def integer(value):
    if type(value) is int:
        return value
    if isinstance(value,str) and value.isascii() and value.isdigit():
        return int(value)
    raise ValueError("invalid integer")

def audit(data,cmap):
    records=rows(data)
    fields=set().union(*(r.keys() for r in records))
    print(json.dumps({"row_count":len(records),"fields":sorted(fields)}))
    sura=field(fields,("sura_no","surah_no","sura","surah","sura_id","surah_id"))
    aya=field(fields,("aya_no","ayah_no","aya","ayah","verse","verse_no"))
    page=field(fields,("page","page_no","page_number"))
    text=field(fields,("aya_text","ayah_text","text","aya_text_uthmani"))
    start=field(fields,("line_start","start_line"),False)
    end=field(fields,("line_end","end_line"),False)
    keys=[]
    pages={}
    details={}
    line_reversals=0
    multline=0
    page_counts=collections.Counter()
    missing=collections.Counter()
    empty=bad_lines=0
    for r in records:
        key=(integer(r[sura]),integer(r[aya]))
        p=integer(r[page])
        keys.append(key)
        pages[key]=p
        details[key]=(p,r.get(start),r.get(end),r.get('aya_text_emlaey'),r.get('jozz'))
        page_counts[p]+=1
        val=r.get(text)
        if not isinstance(val,str) or not val.strip():
            empty+=1
        else:
            for ch in val:
                if ord(ch) not in cmap and not ch.isspace() and unicodedata.category(ch)!="Cf":
                    missing[ord(ch)]+=1
        if start and end:
            try:
                a,b=integer(r[start]),integer(r[end])
                line_reversals += a > b
                multline += a != b
                if not (1<=a<=15 and 1<=b<=15):
                    bad_lines+=1
            except (ValueError,KeyError):
                bad_lines+=1
    report={"verse_count":len(keys),"unique_verses":len(set(keys)),
            "expected_verse_keys":set(keys)==set(EXPECTED),
            "canonical_order":keys==EXPECTED,"unique_pages":len(page_counts),
            "all_pages_1_to_604":set(page_counts)==set(range(1,605)),
            "page_order_non_decreasing":all(pages[a]<=pages[b] for a,b in zip(keys,keys[1:])),
            "empty_text_rows":empty,"line_start_field":start,"line_end_field":end,
            "invalid_line_bounds":bad_lines if start and end else None,
            "line_start_after_end":line_reversals, "multiline_verses":multline,
            "unmapped_codepoint_count":len(missing),
            "unmapped_codepoints":[{"codepoint":f"U+{cp:04X}","occurrences":n} for cp,n in missing.most_common(30)]}
    return report,pages,details

def main():
    failed=0
    maps={}
    details_by_slug={}
    baseline=baseline_pages()
    for slug,(data_name,font_name) in DATA.items():
        try:
            url="https://api.cms.itqan.dev/packages/resolve/"+slug+"/?"+urlencode({"language":"ar","version":"1.0.0"})
            r=json.loads(read(url,1024*1024))["result"]
            if (r["slug"],r["resolved_version"],r["asset_version_id"],r["withdrawn"])!=(slug,"1.0.0",ASSETS[slug],False):
                raise ValueError("asset identity mismatch")
            raw=read(r["download_url"],LIMIT)
            if hashlib.sha256(raw).hexdigest()!=PINNED_HASHES[slug]:
                raise ValueError("package hash mismatch")
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                infos=z.infolist()
                if len(infos)>1000 or sum(x.file_size for x in infos)>128*1024*1024:
                    raise ValueError("archive expansion limit")
                def entry(name):
                    matches=[i for i in infos if pathlib.PurePosixPath(i.filename).name==name]
                    if len(matches)!=1 or matches[0].file_size>8*1024*1024:
                        raise ValueError("invalid entry")
                    return z.read(matches[0])
                data=entry(data_name)
                if hashlib.sha256(data).hexdigest()!=DATA_HASHES[slug]:
                    raise ValueError("JSON hash mismatch")
                with TTFont(io.BytesIO(entry(font_name)),lazy=True) as font:
                    report,pages,details=audit(json.loads(data.decode("utf-8-sig")),font.getBestCmap() or {})
            valid=all((report["expected_verse_keys"], report["canonical_order"],report["all_pages_1_to_604"],report["page_order_non_decreasing"],report["empty_text_rows"]==0,report["invalid_line_bounds"]==0,report["unmapped_codepoint_count"]==0))
            maps[slug]=pages
            details_by_slug[slug]=details
            report["legacy_page_comparison"]={"compared":len(pages.keys()&baseline.keys()),"different":sum(pages[k]!=baseline[k] for k in pages.keys()&baseline.keys())}
            print(json.dumps({"slug":slug,"status":"ok" if valid else "failed","data_sha256":hashlib.sha256(data).hexdigest(),**report}))
            failed+=not valid
        except Exception as exc:
            failed+=1
            print(json.dumps({"slug":slug,"status":"failed","error_type":type(exc).__name__}))
    if len(maps)==2:
        a,b=maps.values()
        print(json.dumps({"comparison":"cross-package verse page assignments","compared":len(a.keys()&b.keys()),"different":sum(a[k]!=b[k] for k in a.keys()&b.keys())}))
        x,y=details_by_slug.values()
        print(json.dumps({"comparison":"cross-package exact metadata and imlaey text",**compare(x,y,("page_differences","start_line_differences","end_line_differences","imlaey_text_differences","juz_differences"))}))
        print(json.dumps({"comparison":"imlaey difference classification","differences":discrepancy_report(x,y)}))
    return int(bool(failed))
if __name__=="__main__":
    raise SystemExit(main())
