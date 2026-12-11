#!/usr/bin/env python3
"""Stage exact public font/data pairs for an ephemeral Flutter research test."""
import hashlib
import io
import json
import pathlib
import sys
import zipfile
from urllib.parse import urlencode
from inspect_fonts import read, LIMIT, PINNED_HASHES, ASSETS
from inspect_data import DATA, DATA_HASHES

def main():
    root = pathlib.Path(sys.argv[1]).resolve()
    root.mkdir(parents=True, exist_ok=True)
    for index, (slug, (data_name, font_name)) in enumerate(DATA.items()):
        url = "https://api.cms.itqan.dev/packages/resolve/" + slug + "/?" + urlencode({"language":"ar","version":"1.0.0"})
        result = json.loads(read(url, 1024*1024))["result"]
        if (result["slug"],result["resolved_version"],result["asset_version_id"],result["withdrawn"]) != (slug,"1.0.0",ASSETS[slug],False):
            raise ValueError("asset identity mismatch")
        raw = read(result["download_url"], LIMIT)
        if hashlib.sha256(raw).hexdigest() != PINNED_HASHES[slug]:
            raise ValueError("archive integrity")
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            infos = z.infolist()
            if len(infos)>1000 or sum(i.file_size for i in infos)>128*1024*1024:
                raise ValueError("archive expansion")
            for name, suffix in ((data_name,"json"),(font_name,"ttf")):
                found = [i for i in infos if pathlib.PurePosixPath(i.filename).name == name]
                if len(found)!=1 or found[0].file_size>8*1024*1024:
                    raise ValueError("entry integrity")
                data = z.read(found[0])
                if suffix=="json" and hashlib.sha256(data).hexdigest()!=DATA_HASHES[slug]:
                    raise ValueError("data integrity")
                (root / f"candidate_{index}.{suffix}").write_bytes(data)
        print(json.dumps({"candidate": index, "slug": slug, "status":"staged"}))
if __name__ == "__main__":
    main()
