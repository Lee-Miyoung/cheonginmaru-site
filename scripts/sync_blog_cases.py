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
ARCHIVE = CAT / "blog-archive.js"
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


def read_records(path, prefix):
    text = path.read_text(encoding="utf-8")
    if not text.startswith(prefix):
        raise ValueError(f"잘못된 블로그 목록: {path}")
    records = json.loads(text[len(prefix):].strip().removesuffix(";"))
    if not isinstance(records, dict) or any(
        not re.fullmatch(r"\d+", key) or not isinstance(row, dict)
        for key, row in records.items()
    ):
        raise ValueError(f"잘못된 블로그 목록 데이터: {path}")
    return records


def merge_record(archived, current, entry):
    """검증된 제품 연결은 RSS 재매칭으로 삭제하거나 다른 제품으로 바꾸지 않는다."""
    previous = archived.get("product") or current.get("product")
    candidate = entry.get("product")
    merged = {**archived, **current}
    if archived.get("product") and current.get("product") != archived["product"]:
        # 다른 제품 매칭 결과가 기존 제품의 검증된 시공 사진/규격을 덮어쓰지 않는다.
        merged.update({k: archived[k] for k in ("photo", "siteTitle", "material", "size", "category") if archived.get(k)})
    # RSS는 전체 이력을 제공하지 않으므로 빈 값으로 기존 현장·사진·규격을 지우지 않는다.
    safe_fields = {"title"} if previous and str(candidate) != str(previous) else None
    merged.update({k: v for k, v in entry.items() if v and k not in
                   {"product", "reason", "reviewReason", "candidateProduct"}
                   and (safe_fields is None or k in safe_fields)})
    if archived.get("bodyReviewStatus"):
        for field in ("bodyReviewStatus", "bodyChecked", "bodyReviewedAt", "bodyReviewReason",
                      "verifiedMaterial", "verifiedSpec", "verification", "method", "candidates", "existingSiteIds"):
            if field in archived:
                merged[field] = archived[field]
        if not previous:
            merged.pop("product", None)
            merged.pop("reviewReason", None)
            merged.pop("candidateProduct", None)
            if candidate:
                merged["reviewReason"] = "본문 검토 보류 · RSS 후보는 관리자 확인 필요"
                merged["candidateProduct"] = str(candidate)
            return merged
    if previous:
        merged["product"] = str(previous)
        merged.pop("reason", None)
        merged.pop("reviewReason", None)
        merged.pop("candidateProduct", None)
        if candidate and str(candidate) != str(previous):
            merged["reviewReason"] = "기존 제품과 신규 자동 매칭 불일치 · 기존 연결 유지"
            merged["candidateProduct"] = str(candidate)
        elif not candidate and not (archived.get("bodyChecked") and
                                   archived.get("product") and entry.get("title") == archived.get("title")):
            merged["reviewReason"] = "RSS 재매칭 실패 · 기존 연결 유지"
    elif candidate:
        merged["product"] = str(candidate)
        for field in ("reason", "reviewReason", "candidateProduct"):
            merged.pop(field, None)
    elif entry.get("reason"):
        merged["reason"] = entry["reason"]
    return merged


def assert_links_preserved(archive, before, after):
    # 보관 목록을 우선하고, 이전 동기화에서 얻은 제품 링크도 유지한다.
    # 수동 변경은 별도 관리자 자료에서 처리하며 RSS에서는 수행하지 않는다.
    for post in before:
        if post not in after:
            raise ValueError(f"기존 블로그 글 누락: {post}")
    for post in {*before, *archive}:
        old_id = archive.get(post, {}).get("product") or before.get(post, {}).get("product")
        new_id = archive.get(post, {}).get("product") or after.get(post, {}).get("product")
        if old_id and str(old_id) != str(new_id):
            raise ValueError(f"기존 제품 연결 변경: {post} ({old_id} -> {new_id})")


def main():
    data = Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(RSS,timeout=40).read()
    channel = ET.fromstring(data).find("channel")
    if channel is None or not channel.findall("item"):
        raise ValueError("블로그 RSS에 글이 없습니다")
    archive = read_records(ARCHIVE, "window.MaruBlogArchive=")
    if not archive:
        raise ValueError("블로그 보관 목록이 비어 있습니다")
    records = read_records(OUTPUT, PREFIX)
    before = dict(records)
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
        archived = archive.get(key, {})
        current = records.get(key, {})
        if not title:
            continue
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
        if result or site or current or archived.get("product"):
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
            records[key] = merge_record(archived, current, entry)
    if not validated:
        raise ValueError("청인마루 글 주소를 확인할 수 없습니다")
    assert_links_preserved(archive, before, records)
    content=PREFIX+json.dumps(records,ensure_ascii=False,sort_keys=True,indent=1)+";\n"
    temp=OUTPUT.with_suffix(".tmp")
    temp.write_text(content)
    temp.replace(OUTPUT)

if __name__=="__main__":
    main()
