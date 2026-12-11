#!/usr/bin/env python3
"""Audit approved Fanar recitations: track and timing metadata, not audio bytes."""
import argparse
from copy import deepcopy
from collections import Counter
import json
import pathlib
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from inspect_data import COUNTS

ROOT = pathlib.Path(__file__).resolve().parent
BASE = "https://api.cms.itqan.dev/recitations/"
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def fetch(id):
    opener = build_opener(NoRedirect())
    tracks = []
    total = None
    for page in range(1,115):
        url = f"{BASE}{id}/?" + urlencode({"page":page,"page_size":20})
        with opener.open(Request(url, headers={"Accept":"application/json","Accept-Language":"ar",
            "X-Client-Name":"rihla-research"}),timeout=25) as response:
            raw = response.read(16*1024*1024+1)
        if len(raw)>16*1024*1024:
            raise ValueError("response limit")
        body = json.loads(raw)
        if isinstance(body,list):
            if page != 1:
                raise ValueError("unexpected list envelope")
            return body
        n, items = body["count"],body["results"]
        if type(n) is not int or not 0<=n<=114 or not isinstance(items,list) or (total is not None and n!=total):
            raise ValueError("pagination metadata")
        total = n
        tracks.extend(items)
        if len(tracks)==total:
            return tracks
        if not items or len(tracks)>total:
            raise ValueError("pagination coverage")
    raise ValueError("pagination limit")

def audit(tracks, advertised):
    seen=set()
    invalid_tracks=[]
    missing_timings=[]
    invalid_timings=[]
    complete=0
    reasons=Counter()
    bounds_details=Counter()
    max_tail_overrun=0
    max_overlap=0
    reason_surahs={}
    examples=[]
    word_fields=set()
    track_fields=set()
    timing_fields=set()
    total_bytes=0
    duration=0
    for t in tracks:
        track_fields.update(t)
        s=t["surah_number"]
        if type(s) is not int or not 1<=s<=114 or s in seen:
            raise ValueError("surah identity")
        seen.add(s)
        ms=t.get("duration_ms")
        size=t.get("size_bytes")
        url=urlsplit(t.get("audio_url") or "")
        if not (type(ms) is int and ms>0 and type(size) is int and size>0 and url.scheme=="https" and url.hostname and not url.username and not url.password and t.get("ayahs_count")==COUNTS[s-1]):
            invalid_tracks.append(s)
        else:
            total_bytes+=size
            duration+=ms
        ts=t.get("ayahs_timings")
        if not ts:
            missing_timings.append(s)
            continue
        if not isinstance(ts,list):
            invalid_timings.append(s)
            continue
        keys=set()
        issues=set()
        previous_end=0
        previous_start=-1
        for x in ts:
            timing_fields.update(x)
            k=x.get("ayah_key")
            a,b,d=x.get("start_ms"),x.get("end_ms"),x.get("duration_ms")
            row_issues=[]
            if not isinstance(k,str) or k in keys:
                row_issues.append("invalid_or_duplicate_key")
            if not all(type(v) is int for v in (a,b,d,ms)):
                row_issues.append("invalid_numeric_type")
            else:
                if not 0<=a<b<=ms:
                    row_issues.append("outside_track_or_empty")
                    if a<0:
                        bounds_details["negative_start"]+=1
                    if b<=a:
                        bounds_details["empty_or_reversed"]+=1
                    if b>ms:
                        bounds_details["end_after_track"]+=1
                        max_tail_overrun=max(max_tail_overrun,b-ms)
                        if k==f"{s}:{COUNTS[s-1]}":
                            bounds_details["final_ayah_end_after_track"]+=1
                if d!=b-a:
                    row_issues.append("duration_mismatch")
                if a<previous_end:
                    row_issues.append("overlap")
                    max_overlap=max(max_overlap,previous_end-a)
                if a<previous_start:
                    row_issues.append("nonmonotonic_start")
                previous_end=b
                previous_start=a
            for issue in row_issues:
                reasons[issue]+=1
                issues.add(issue)
                if len(examples)<12:
                    examples.append({"surah":s,"ayah_key":k if isinstance(k,str) else None,
                        "reason":issue,"duration_delta_ms":d-(b-a) if all(type(v) is int for v in (a,b,d)) else None})
            if isinstance(k,str):
                keys.add(k)
            word_fields.update(f for f in x if "word" in f.lower() or "segment" in f.lower())
        if keys!={f"{s}:{a}" for a in range(1,COUNTS[s-1]+1)}:
            issues.add("incomplete_ayah_keys")
            reasons["incomplete_ayah_keys"]+=1
        if not issues:
            complete+=1
        else:
            invalid_timings.append(s)
            for issue in issues:
                reason_surahs.setdefault(issue,[]).append(s)
    coverage=seen==set(range(1,115))
    return {"surahs":len(seen),"missing_surahs":sorted(set(range(1,115))-seen),
        "invalid_track_surahs":invalid_tracks,"complete_ayah_timing_surahs":complete,
        "missing_timing_surahs":len(missing_timings),"invalid_timing_surahs":invalid_timings,
        "bounds_details":dict(bounds_details),"max_tail_overrun_ms":max_tail_overrun,"max_overlap_ms":max_overlap,
        "timing_issue_counts":dict(reasons),"timing_issue_surah_counts":{k:len(v) for k,v in reason_surahs.items()},
        "timing_issue_examples":examples,
        "track_fields":sorted(track_fields),"ayah_timing_fields":sorted(timing_fields),
        "possible_word_timing_fields":sorted(word_fields),"declared_timing":advertised,
        "total_bytes_metadata":total_bytes,"total_duration_ms_metadata":duration,
        "track_metadata_pass":coverage and not invalid_tracks,
        "ayah_timing_metadata_pass":coverage and complete==114 and not invalid_timings,
        "word_timing_verified":False,"audio_playback_verified":False}

def derived_timing_manifest(tracks):
    """Metadata-only candidate; preserve source and never adjust internal boundaries."""
    derived=deepcopy(tracks)
    adjusted=0
    for t in derived:
        ts=t.get("ayahs_timings")
        if not isinstance(ts,list) or not ts:
            continue
        final=ts[-1]
        s=t["surah_number"]
        ms=t.get("duration_ms")
        a,b,d=final.get("start_ms"),final.get("end_ms"),final.get("duration_ms")
        if (final.get("ayah_key")==f"{s}:{COUNTS[s-1]}"
                and all(type(v) is int for v in (a,b,d,ms))
                and 0<=a<ms and b==ms+1 and d==b-a):
            final["end_ms"]=ms
            final["duration_ms"]=ms-a
            adjusted+=1
    return derived,adjusted

def self_test():
    t={"surah_number":1,"duration_ms":700,"size_bytes":800,"audio_url":"https://example.com/a.mp3","ayahs_count":7,
        "ayahs_timings":[{"ayah_key":f"1:{i}","start_ms":(i-1)*100,"end_ms":i*100,"duration_ms":100} for i in range(1,8)]}
    assert audit([t],"ayah")["complete_ayah_timing_surahs"]==1
    assert not audit([t],"ayah")["track_metadata_pass"]
    t["ayahs_timings"][1]["start_ms"]=50
    report=audit([t],"ayah")
    assert report["invalid_timing_surahs"]==[1]
    assert report["timing_issue_counts"]["overlap"]==1
    assert report["timing_issue_counts"]["duration_mismatch"]==1
    t["ayahs_timings"][1]["start_ms"]=100
    t["ayahs_timings"][-1]["end_ms"]=705
    t["ayahs_timings"][-1]["duration_ms"]=105
    report=audit([t],"ayah")
    assert report["bounds_details"]["final_ayah_end_after_track"]==1
    assert report["max_tail_overrun_ms"]==5
    derived,count=derived_timing_manifest([t])
    assert count==0
    t["ayahs_timings"][-1].update(end_ms=701,duration_ms=101)
    derived,count=derived_timing_manifest([t])
    assert count==1 and derived[0]["ayahs_timings"][-1]["end_ms"]==700
    assert t["ayahs_timings"][-1]["end_ms"]==701
    assert audit(derived,"ayah")["complete_ayah_timing_surahs"]==1
    t["ayahs_timings"][1].update(start_ms=99,duration_ms=101)
    derived,count=derived_timing_manifest([t])
    assert audit(derived,"ayah")["invalid_timing_surahs"]==[1]
    t["ayahs_timings"]=[]
    assert audit([t],None)["missing_timing_surahs"]==1
    print("Audio metadata helper tests passed")

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--self-test",action="store_true")
    args=parser.parse_args()
    if args.self_test:
        self_test()
        return 0
    selection=json.loads((ROOT/"approved_reciters.json").read_text())
    reciters=[r for r in selection["reciters"] if r["provider"]=="itqan"]
    ids={r["recitation_id"] for r in reciters}
    if ids!={131,132,133,134,136} or len(reciters)!=5 or set(selection['excluded_recitation_ids'])!={11,135}:
        raise ValueError("approved selection mismatch")
    failed=0
    for r in reciters:
        try:
            tracks=fetch(r["recitation_id"])
            report=audit(tracks,r["timing"])
            derived,adjusted=derived_timing_manifest(tracks)
            candidate=audit(derived,r["timing"])
            report.update(derived_final_end_adjustments=adjusted,
                derived_complete_ayah_timing_surahs=candidate["complete_ayah_timing_surahs"],
                derived_timing_metadata_pass=candidate["ayah_timing_metadata_pass"],
                playback_duration_verified=False, runtime_sync_approved=False,
                source_manifest_modified=False)
            passed=report["track_metadata_pass"] and (r["timing"] not in ("ayah","word") or candidate["ayah_timing_metadata_pass"])
            failed+=not passed
            print(json.dumps({"recitation_id":r["recitation_id"],"key":r["key"],"status":"ok" if passed else "failed",**report}))
        except Exception as exc:
            failed+=1
            print(json.dumps({"recitation_id":r["recitation_id"],"status":"failed","error":type(exc).__name__,"http_status":getattr(exc,"code",None)}))
    return int(bool(failed))

if __name__=="__main__":
    raise SystemExit(main())
