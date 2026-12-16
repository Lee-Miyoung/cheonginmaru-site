"""청인마루 공개 RSS의 시공 기록을 제품별 블로그 링크로 갱신한다."""
from html.parser import HTMLParser
import html
import json
import re
import subprocess
import sys
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
CAT = ROOT / "maru-color"
OUTPUT = CAT / "blog-feed.js"
PREFIX = "window.MaruBlogFeed="
RSS = "https://rss.blog.naver.com/chonginmaru.xml"

def norm(s):
    return re.sub(r"[^가-힣a-z0-9]", "", unicodedata.normalize("NFKC", s).lower()).replace("텍스처", "텍스쳐")

def catalog():
    js = """
const fs=require('fs'),vm=require('vm'),c={window:{}};
vm.createContext(c);
for(const p of ['products','tile-catalog'])vm.runInContext(fs.readFileSync(p+'.js','utf8'),c);
const rows=vm.runInContext('inventory.map(p=>{const [brand,series,w,l,,t=7.5]=lines[p.line];return {id:p.id,brand,series,name:p.name,size:[w,p.length||l,t]}})',c);
console.log(JSON.stringify(rows.concat(c.window.MaruTileCatalog)));
"""
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=CAT))

def match(title, desc, products):
    title = unicodedata.normalize("NFKC", title)
    if re.search(r"\d+\s*종|패턴\s*특징|제품\s*소개", title):
        return None
    if not re.search(r"시공|현장|아파트|단독주택", title):
        return None
    place = re.search(r"아파트|주택|빌라|오피스텔|빌딩|타운|하이빌|[가-힣]+(?:동|구|시|군|읍|면)\s", title)
    text = norm(title)
    found = []
    for p in products:
        series = re.sub(r"(?:165|161|215)$", "", norm(p["series"]))
        model = norm(re.sub(r"1900$|^그랜드 | 165$", "", p["name"]))
        if p["brand"] and norm(p["brand"]) in text and series and series in text and model and model in text:
            found.append(p)
    clean = re.sub(r"\([WLT]\)|(?<=\d),(?=\d{3})", "", desc, flags=re.I)
    dims = {tuple(map(float,m)) for m in re.findall(r"(\d{2,4})\s*[x×*]\s*(\d{2,4})\s*[x×*]\s*(\d+(?:\.\d+)?)",clean,re.I)}
    clean = re.sub(r"(?<=\d)\s*[WL](?=\s*[x×*])|(?<=[x×*])\s*[WL](?=\d)", "", clean, flags=re.I)
    dims.update(tuple(map(float,m)) for m in re.findall(r"(\d{2,4})\s*[x×*]\s*(\d{2,4})\s*[x×*]\s*(\d+(?:\.\d+)?)",clean,re.I))
    if dims:
        def compatible(p, size):
            w,l,t = size
            width,length,thickness = p["size"]
            if tuple(p["size"]) == size:
                return True
            if thickness != t:
                return False
            if p["brand"] == "노바" and p["series"] == "플로":
                return w == width and {l,length} == {1600,1900}
            return (p["brand"] == "동화" and norm(p["series"]) == "진그란데스퀘어"
                    and w == 650 and width == 675
                    and ((l == 650 and length == 675) or (l in (1210,1220) and length == 1210)))
        found=[p for p in found if any(compatible(p, size) for size in dims)]
    if place and len(found)==1 and len(dims)<=1:
        return {"product":str(found[0]["id"])}
    return {"reason":"현장·제품·규격 확인 필요"}

class FeedPhoto(HTMLParser):
    def __init__(self):
        super().__init__()
        self.src = ""

    def handle_starttag(self, tag, attrs):
        if self.src or tag != "img":
            return
        src = dict(attrs).get("src") or ""
        url = urlsplit(src)
        if url.scheme == "https" and url.netloc in {"blogthumb.pstatic.net", "postfiles.pstatic.net", "blogfiles.naver.net"}:
            self.src = src


def main():
    data = Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(RSS,timeout=40).read()
    channel = ET.fromstring(data).find("channel")
    if channel is None or not channel.findall("item"):
        raise ValueError("블로그 RSS에 글이 없습니다")
    records = json.loads(OUTPUT.read_text()[len(PREFIX):].strip().removesuffix(";")) if OUTPUT.exists() else {}
    products = catalog()
    validated = 0
    for item in channel.findall("item"):
        link=urlsplit(item.findtext("link",""))
        post=re.fullmatch(r"/chonginmaru/(\d+)",link.path)
        if link.scheme!="https" or link.hostname!="blog.naver.com" or not post:
            continue
        validated+=1
        key=post[1]
        title=html.unescape(item.findtext("title","")).strip()
        desc=html.unescape(re.sub("<[^>]+>"," ",item.findtext("description","")))
        result=match(title,desc,products)
        # 검토한 광주 800각 시공글. 제목 변경 또는 다른 규격 발견 시 기존 검토 절차를 따른다.
        if key == "224494524212" and title == "경기도 광주 상가주택 단독주택 공간기록 한솔 SB스톤 스퀘어 800각 마테라베이지 대형 타일 마루 시공":
            reviewed_id = "c-한솔-sb스퀘어-마테라베이지-800-800-75"
            candidates = [p for p in products if p["id"] == reviewed_id]
            if len(candidates) == 1:
                square = dict(candidates[0], series="스퀘어")
                checked = match(title, desc, [square])
                if checked and checked.get("product") == reviewed_id:
                    result = checked
        place = re.search(r"(?:^|\s)현장\s*[｜|:]\s*(.+?)(?=\s+(?:건축|인테리어|마루|제품|규격|시공)\s*[｜|:])", desc)
        site = place is not None and "시공사례" in item.findtext("category", "")
        if result or site:
            entry = {"title": title, **(result or {"reason": "제품 확인 필요"})}
            if site or entry.get("product"):
                photo = FeedPhoto()
                photo.feed(item.findtext("description", ""))
                if photo.src:
                    entry["photo"] = photo.src
                if place:
                    entry["siteTitle"] = place[1].strip()
                entry["category"] = "벽장재" if re.search(r"벽장재|아트월|시그니월|디자인월", title) else "마루 시공"
                if size := re.search(r"규격\s*[｜|:]\s*(.{3,85}?)(?=\s+시공\s*[｜|:])", desc):
                    entry["sourceSpec"] = size[1].strip()
            records[key] = entry
        else:
            records.pop(key,None)
    if not validated:
        raise ValueError("청인마루 글 주소를 확인할 수 없습니다")
    content=PREFIX+json.dumps(records,ensure_ascii=False,sort_keys=True,indent=1)+";\n"
    temp=OUTPUT.with_suffix(".tmp")
    temp.write_text(content)
    temp.replace(OUTPUT)

if __name__=="__main__":
    main()
