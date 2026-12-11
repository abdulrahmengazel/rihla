#!/usr/bin/env python3
"""Shape the paired publisher text with HarfBuzz; aggregate diagnostics only."""
import hashlib
import io
import json
import pathlib
import zipfile
from urllib.parse import urlencode
import uharfbuzz as hb
from inspect_fonts import read, LIMIT, PINNED_HASHES, ASSETS
from inspect_data import DATA, DATA_HASHES, EXPECTED, rows, integer

def shape(font, text):
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    buf.direction = "rtl"
    buf.script = "Arab"
    buf.language = "ar"
    hb.shape(font, buf)
    return buf.glyph_infos, buf.glyph_positions

def main():
    failures = 0
    for slug, (data_name, font_name) in DATA.items():
        try:
            url = "https://api.cms.itqan.dev/packages/resolve/" + slug + "/?" + urlencode({"language":"ar","version":"1.0.0"})
            result = json.loads(read(url,1024*1024))["result"]
            if (result["slug"],result["resolved_version"],result["asset_version_id"],result["withdrawn"]) != (slug,"1.0.0",ASSETS[slug],False):
                raise ValueError("identity mismatch")
            raw = read(result["download_url"], LIMIT)
            if hashlib.sha256(raw).hexdigest() != PINNED_HASHES[slug]:
                raise ValueError("archive integrity")
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                infos = z.infolist()
                if len(infos)>1000 or sum(i.file_size for i in infos)>128*1024*1024:
                    raise ValueError("archive expansion")
                def entry(name):
                    found = [i for i in infos if pathlib.PurePosixPath(i.filename).name==name]
                    if len(found)!=1 or found[0].file_size>8*1024*1024:
                        raise ValueError("entry integrity")
                    return z.read(found[0])
                data, font_bytes = entry(data_name), entry(font_name)
            if hashlib.sha256(data).hexdigest() != DATA_HASHES[slug]:
                raise ValueError("data integrity")
            face = hb.Face(font_bytes)
            font = hb.Font(face)
            hb.ot_font_set_funcs(font)
            records = rows(json.loads(data.decode("utf-8-sig")))
            keys = [(integer(r["sura_no"]), integer(r["aya_no"])) for r in records]
            if keys != EXPECTED:
                raise ValueError("verse identity")
            missing, empty, bad_advance = [], [], []
            glyph_count = 0
            for r, key in zip(records, keys):
                infos, positions = shape(font, r["aya_text"])
                glyph_count += len(infos)
                ref = f"{key[0]}:{key[1]}"
                if not infos:
                    empty.append(ref)
                if any(i.codepoint==0 or i.codepoint>=face.glyph_count for i in infos):
                    missing.append(ref)
                if sum(p.x_advance for p in positions)<=0:
                    bad_advance.append(ref)
            ok = not (missing or empty or bad_advance)
            failures += not ok
            print(json.dumps({"slug":slug,"status":"ok" if ok else "failed",
                "verses_shaped":len(records),"glyph_count":glyph_count,
                "verses_with_missing_glyphs":len(missing),"missing_sample":missing[:20],
                "empty_shapes":len(empty),"nonpositive_advance":len(bad_advance),
                "advance_sample":bad_advance[:20],"engine":"HarfBuzz RTL Arabic"}))
        except Exception as exc:
            failures += 1
            print(json.dumps({"slug":slug,"status":"failed","error_type":type(exc).__name__}))
    return int(bool(failures))

if __name__ == "__main__":
    raise SystemExit(main())
