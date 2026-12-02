"""Read-only availability probe. No content, credentials or checkpoint tokens are persisted."""
import os, json, base64
from collections import Counter
from urllib.parse import urlencode
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None
opener = build_opener(NoRedirect())
base = "https://apis.quran.foundation/content/api/v4/"
def read(url, headers, data=None, cap=100_000_000, stage='api'):
    print('SYNC_STAGE',stage,flush=True)
    with opener.open(Request(url, headers={**headers, 'User-Agent': 'Rihla/1.0 (Content Sync audit)'}, data=data), timeout=90) as response:
        raw=response.read(cap+1)
        if len(raw)>cap:
            raise ValueError("response size limit")
        return json.loads(raw)
def main():
    client=os.environ["QF_CLIENT_ID"]
    secret=os.environ["QF_CLIENT_SECRET"]
    auth=base64.b64encode((client+":"+secret).encode()).decode()
    token=read("https://oauth2.quran.foundation/oauth2/token",{"Authorization":"Basic "+auth,"Content-Type":"application/x-www-form-urlencoded"},urlencode({"grant_type":"client_credentials","scope":"content.sync.read"}).encode(),100_000,stage="oauth")["access_token"]
    headers={"x-auth-token":token,"x-client-id":client,"Accept":"application/json"}
    selection="mushafs:19"
    sync=read(base+"resources/sync?"+urlencode({"bootstrap":"true","resources":selection,"per_page":100}),headers,stage="bootstrap")
    mutations=sync["mutations"]
    matching=[m for m in mutations if m.get("resource_group")=="mushafs" and m.get("resource_id")==19 and m.get("snapshot_url")]
    print("SYNC_BOOTSTRAP "+json.dumps({"matching":len(matching),"has_more":sync["sync"]["has_more"],"checkpoint_present":bool(sync["sync"].get("next_sync_token"))}),flush=True)
    if len(matching)!=1 or sync["sync"]["has_more"] or not sync["sync"].get("next_sync_token"):
        raise ValueError("unexpected bootstrap structure")
    snapshot=read(base+"resources/snapshots/mushafs/19",headers,stage="snapshot")
    if snapshot["resource_group"]!="mushafs" or snapshot["resource_id"]!=19:
        raise ValueError("resource identity mismatch")
    rows=snapshot["records"]
    counts=Counter(r["record_type"] for r in rows)
    pages={r["page_number"] for r in rows if r["record_type"]=="mushaf_page"}
    words=[r for r in rows if r["record_type"]=="mushaf_word"]
    valid=all(isinstance(w.get("text"),str) and w.get("page_number") in pages and isinstance(w.get("line_number"),int) for w in words)
    result={"resource":19,"counts":dict(counts),"pages":len(pages),"word_fields":sorted(set.intersection(*(set(w) for w in words))) if words else [],"valid_positioned_words":valid}
    print("SYNC_SNAPSHOT "+json.dumps(result),flush=True)
    if pages!=set(range(1,605)) or not words or not valid:
        raise ValueError("incomplete snapshot")
    delta=read(base+"resources/sync?"+urlencode({"sync_token":sync["sync"]["next_sync_token"],"resources":selection,"per_page":100}),headers,stage="next")
    print("SYNC_NEXT "+json.dumps({"mutations":len(delta["mutations"]),"has_more":delta["sync"]["has_more"],"checkpoint_present":bool(delta["sync"].get("next_sync_token"))}),flush=True)
    if delta["sync"]["has_more"] or not delta["sync"].get("next_sync_token"):
        raise ValueError("incremental pagination requires further implementation")
if __name__=="__main__":
    try:
        main()
    except HTTPError as exc:
        try:
            raw=exc.read(16384)
            if raw.strip()==b"error code: 1010":
                print("SYNC_EDGE_BLOCK 1010",flush=True)
            body=json.loads(raw)
            kind=body.get("type") or body.get("error")
            if isinstance(kind,dict):
                kind=kind.get("code")
            allowed={"invalid_scope","insufficient_scope","forbidden","unauthorized","invalid_client","invalid_token","invalid_request","access_denied","snapshot_not_found","invalid_resources","rate_limit_exceeded"}
            kind=kind if isinstance(kind,str) and kind in allowed else "unclassified"
        except Exception:
            kind="unclassified"
        print("SYNC_HTTP_ERROR",exc.code,kind,flush=True)
        raise SystemExit(1)
    except Exception as exc:
        print("SYNC_PROBE_ERROR",type(exc).__name__,flush=True)
        raise SystemExit(1)
