"""Submit changed public sitemap URLs only, after confirming Pages deployment."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
import re
import time
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit
from urllib.error import HTTPError
import xml.etree.ElementTree as ET

BASE = "https://cheonginmaru.com"
KEY = "f84c1031a9744fc09b5f13b8c72e46df"
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
def public_urls(sitemap):
    return {x.text for x in ET.fromstring(sitemap).iter(NS+"loc")
            if x.text and urlsplit(x.text).netloc=="cheonginmaru.com"
            and x.text.startswith(BASE+"/")
            and re.fullmatch(r"https://cheonginmaru\.com/(?:cases/(?:[a-z0-9-]+/)?|maru-color/)?", x.text)}

def page_url(filename):
    if filename=="index.html":return BASE+"/"
    if filename=="maru-color/index.html":return BASE+"/maru-color/"
    if re.fullmatch(r"cases/(?:[a-z0-9-]+/)?index\.html",filename):
        return BASE+"/"+filename.removesuffix("index.html")
    return None

def changed_urls(files, allowed):
    return {url:f["sha"] for f in files if f.get("status")!="removed"
            and (url:=page_url(f["filename"])) in allowed and f.get("sha")}

def request(url, data=None, headers=None):
    req=urllib.request.Request(url,data=data,headers={"User-Agent":"Cheonginmaru-IndexNow/1.0",**(headers or {})})
    with urllib.request.urlopen(req, timeout=25) as response:
        return response.status,response.read()

def blob_sha(data):
    return hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()

def main():
    allowed=public_urls(Path("sitemap.xml").read_bytes())
    event=json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    after=os.environ["GITHUB_SHA"]
    if os.environ["GITHUB_EVENT_NAME"]=="workflow_dispatch":
        targets=sorted(allowed); changed={}
    else:
        before=event.get("before","")
        if not re.fullmatch(r"[0-9a-f]{40}",before) or not re.fullmatch(r"[0-9a-f]{40}",after) or before=="0"*40:
            raise RuntimeError("No comparable push; run workflow manually")
        api=f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}/compare/{before}...{after}"
        _,body=request(api,headers={"Authorization":"Bearer "+os.environ["GH_TOKEN"],"Accept":"application/vnd.github+json"})
        files=json.loads(body)["files"]
        if len(files)>=300:raise RuntimeError("Compare limit reached; run workflow manually")
        changed=changed_urls(files,allowed)
        targets=sorted(changed)
    if not targets:
        print("No changed public sitemap pages");return
    key_url=BASE+"/"+KEY+".txt"
    for attempt in range(30):
        try:
            _,key_body=request(key_url+"?v="+after)
            if key_body.decode().strip()!=KEY:raise ValueError("verification key not deployed")
            _,live_sitemap=request(BASE+"/sitemap.xml?v="+after)
            if not set(targets)<=public_urls(live_sitemap):raise ValueError("sitemap not deployed")
            # A single verified URL is not sufficient when several regional
            # pages changed. Verify every changed page against its commit blob.
            def verify_page(item):
                url,expected=item
                _,page=request(url+"?v="+after)
                if blob_sha(page)!=expected:
                    raise ValueError("changed page not deployed: "+url)
                return url
            with ThreadPoolExecutor(max_workers=6) as executor:
                verified=list(executor.map(verify_page,changed.items()))
            if changed:print(f"Verified live page content matches commit: {len(verified)} URLs",flush=True)
            break
        except (OSError,ValueError) as exc:
            print(f"Waiting for Pages ({attempt+1}/30): {type(exc).__name__}",flush=True)
            time.sleep(15)
    else:
        raise RuntimeError("Pages deployment not confirmed; no URLs submitted")
    payload=json.dumps({"host":"cheonginmaru.com","key":KEY,"keyLocation":key_url,"urlList":targets}).encode()
    status,_=request("https://api.indexnow.org/indexnow",payload,{"Content-Type":"application/json; charset=utf-8"})
    if status not in (200,202):raise RuntimeError(f"IndexNow unexpected response: {status}")
    print(f"IndexNow accepted {len(targets)} public URLs (HTTP {status}); indexing is not guaranteed")

if __name__=="__main__":main()
