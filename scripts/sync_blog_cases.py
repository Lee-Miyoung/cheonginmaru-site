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
for(const p of ['products','tile-catalog','hardwood'])vm.runInContext(fs.readFileSync(p+'.js','utf8'),c);
const rows=vm.runInContext('inventory.map(p=>{const [brand,series,w,l,,t=7.5]=lines[p.line];return {id:p.id,brand,series,name:p.name,size:[w,p.length||l,t]}})',c);
console.log(JSON.stringify([...new Map(rows.concat(c.window.MaruTileCatalog,c.window.MaruHardwood).map(p=>[String(p.id),p])).values()]));
"""
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=CAT))


def portfolio_snapshot(feed):
    """게시된 수동 승인과 기존 현장 연결을 읽기 전용으로 확인한다."""
    js = """
const fs=require('fs'),vm=require('vm'),c={URL};c.window=c;
vm.createContext(c);
for(const p of ['products','cases','case-overrides','tile-catalog','blog-archive','blog-feed',
                'hardwood','blog-case-overrides','case-approvals','case-approval-candidates','portfolio-sync'])
    vm.runInContext(p==='blog-feed'?'window.MaruBlogFeed='+fs.readFileSync(0,'utf8'):fs.readFileSync(p+'.js','utf8'),c);
const portfolio=c.MaruPortfolio;
if(!portfolio.ready())throw Error('시공사례 연결 목록 초기화 실패');
const protectedPosts=new Map();
for(const [key,row] of Object.entries(c.MaruBlogCaseOverrides)){
    protectedPosts.set(key.split('/')[0],(row.products||[]).map(p=>String(p.id)));
}
for(const [key,row] of Object.entries(c.MaruCaseApprovals)){
    const post=key.split('/')[0];
    protectedPosts.set(post,[...(protectedPosts.get(post)||[]),...(row.products||[]).map(p=>String(p.id))]);
}
for(const key of Object.keys(c.MaruCaseOverrides)) {
    const post=key.split('/')[0];if(!protectedPosts.has(post))protectedPosts.set(post,[]);
}
for(const post of Object.keys(portfolio.blogRecords)){
    const ids=portfolio.linkedProductIds(post);
    if((ids.length&&!portfolio.blogRecords[post]?.product)||protectedPosts.has(post)){
        protectedPosts.set(post,[...new Set([...(protectedPosts.get(post)||[]),...ids.map(String)])]);
    }
}
for(const row of portfolio.statuses()){
    if(row.status==='제외'&&!protectedPosts.has(row.post))protectedPosts.set(row.post,[]);
    if(row.status==='연결'&&!portfolio.blogRecords[row.post]?.product&&!protectedPosts.has(row.post)){
        protectedPosts.set(row.post,portfolio.linkedProductIds(row.post).map(String));
    }
}
const posts=Object.keys(portfolio.blogRecords);
const pairs=posts.flatMap(post=>portfolio.linkedProductIds(post).sort().map(id=>[post,String(id)]));
const manual=Object.fromEntries(posts.map(post=>[post,portfolio.manualProducts(post).map(({id,size,photo})=>({id,size,photo}))]).filter(([,items])=>items.length));
const approved=Object.fromEntries(Object.keys(c.MaruCaseApprovals).map(key=>[key,portfolio.approvedItems(key).map(({id,size,usePhoto})=>({id,size,usePhoto}))]));
console.log(JSON.stringify({protected:Object.fromEntries(protectedPosts),posts,pairs,manual,approved}));
"""
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=CAT,
                                             input=json.dumps(feed).encode("utf-8")))


# 실제 시공글에 공통으로 기재되는 현장 및 제품 정보. 카테고리(제조사)는 달라도 된다.
FIELD = r"(?:^|\s)"
SEP = r"\s*[｜|:]\s*"
CASE_FIELD = r"(?:현장|건축|인테리어|마루|제품명|제품|모델|바닥재|벽재|규격|시공)"


def field(desc, label):
    found = re.search(FIELD + label + SEP + r"(.+?)(?=\s+" + CASE_FIELD + SEP + r"|$)", desc)
    return found[1].strip() if found else ""


def dimension_values(text):
    clean = unicodedata.normalize("NFKC", text)
    clean = re.sub(r"(?<=\d),(?=\d{3})|\([WLT]\)", "", clean, flags=re.I)
    clean = re.sub(r"(?<=\d)\s*(?:mm|[WLT])\b", "", clean, flags=re.I)
    match = re.fullmatch(r"\s*(\d{2,4})\s*[x×*]\s*(\d{2,4})\s*[x×*]\s*(\d+(?:\.\d+)?)\s*", clean, re.I)
    return {tuple(map(float, match.groups()))} if match else set()


def product_names(product):
    brand = product["brand"]
    brands = {norm(brand), norm(brand + "마루")}
    if brand == "한솔":
        brands.add("한솔홈데코")
    series = norm(product["series"])
    series_names = {series, re.sub(r"(?:165|161|215)$", "", series)}
    if series == "돌마루spc":
        series_names.update(("돌마루", "spc돌마루"))
    model = product["name"]
    models = {norm(model), norm(re.sub(r"1900$|^그랜드 | 165$", "", model))}
    # 한솔 SB강 밸리내추럴의 실제 블로그 표기 오타만 허용한다.
    if brand == "한솔" and series == "sb강165" and norm(model) == "밸리내추럴":
        models.add("벨리내추럴")
    if series == "블랙라벨" and norm(model) in {"오드페일", "프릴리아", "글라이드", "유세이지", "나잇포그"}:
        series_names.add("블랙라벨포근")
    if series == "돌마루spc":
        models.add(norm(re.sub(r"\(NFS\s*\d+\)$", "", model, flags=re.I)))
    return {b+s+m for b in brands for s in series_names for m in models if b and s and m}


def exact_size(product, dimensions):
    size = tuple(product["size"])
    if size == dimensions:
        return True
    # 타일형/석재형은 카탈로그와 시공글에서 폭·길이 기재 순서가 다를 수 있다.
    return (product.get("base") in {"보드", "합판", "SPC", "미네랄", "NSC"}
            and size == (dimensions[1], dimensions[0], dimensions[2]))


def minor_model_typo(material, product):
    """정확한 브랜드·제품군 뒤의 모델명에서 한글 모음 한 글자 오타만 인정."""
    brand = product["brand"]
    brands = {norm(brand), norm(brand + "마루")}
    if brand == "한솔":
        brands.add("한솔홈데코")
    series = norm(product["series"])
    series_names = {series, re.sub(r"(?:165|161|215)$", "", series)}
    model = norm(product["name"])
    if len(model) < 4:
        return False
    for prefix in {b+s for b in brands for s in series_names if b and s}:
        if not material.startswith(prefix):
            continue
        entered = material[len(prefix):]
        if len(entered) != len(model):
            continue
        differences = [(a, b) for a, b in zip(entered, model) if a != b]
        if len(differences) != 1:
            continue
        a, b = map(ord, differences[0])
        if not (0xAC00 <= a <= 0xD7A3 and 0xAC00 <= b <= 0xD7A3):
            continue
        a, b = a - 0xAC00, b - 0xAC00
        # 초성·종성은 유지하고 중성(모음)만 다를 때로 제한.
        if a // 588 == b // 588 and a % 28 == b % 28:
            return True
    return False


def structured_match(title, desc, products):
    """현장·제품·규격·시공업체가 명시된 RSS의 유일한 정확한 제품만 연결한다."""
    if re.search(r"\d+\s*종|패턴\s*특징|제품\s*소개", unicodedata.normalize("NFKC", title)):
        return None
    site = field(desc, "현장")
    material = field(desc, "(?:마루|제품명|제품|모델|바닥재)")
    spec = field(desc, "규격")
    installer = re.search(FIELD + "시공" + SEP + r"청인마루", desc)
    if not (site and material and spec and installer):
        return None
    case_header = desc[:installer.start()]
    if (len(re.findall(FIELD + "(?:마루|제품명|제품|모델|바닥재)" + SEP, case_header)) != 1
            or len(re.findall(FIELD + "규격" + SEP, case_header)) != 1):
        return {"reason": "복수 제품·규격 확인 필요"}
    sizes = dimension_values(spec)
    if len(sizes) != 1:
        return {"reason": "시공 규격 확인 필요"}
    dimensions = next(iter(sizes))
    identified = [p for p in products if norm(material) in product_names(p)]
    candidates = [p for p in identified if exact_size(p, dimensions)]
    # 정확 일치가 없을 때만 사용. 제목의 정식 모델명과 규격까지 일치해야 한다.
    typo_corrected = False
    if not identified:
        title_text = norm(title)
        near = [p for p in products if exact_size(p, dimensions)
                and minor_model_typo(norm(material), p)]
        if len(near) == 1 and any(name in title_text for name in product_names(near[0])):
            candidates = near
            typo_corrected = True
    if len(candidates) != 1:
        reason = "제품·규격 확인 필요" if not candidates else "동일한 제품·규격 후보가 여러 개"
        result = {"reason": reason}
        if len(identified) == 1:
            result["candidateProduct"] = str(identified[0]["id"])
            result["reviewReason"] = reason
        return result
    product = candidates[0]
    title_text = norm(title)
    title_matches = [p for p in products if any(name in title_text for name in product_names(p))
                     and exact_size(p, dimensions)]
    if any(str(p["id"]) != str(product["id"]) for p in title_matches):
        return {"reason": "제목과 시공 제품 항목 불일치",
                "reviewReason": "제목과 시공 제품 항목 불일치",
                "candidateProduct": str(product["id"])}
    if product["brand"] == "한솔" and norm(product["series"]) == "sb강165" and norm(product["name"]) == "밸리내추럴":
        material = material.replace("벨리내추럴", product["name"])
    if typo_corrected:
        material = f'{product["brand"]} {product["series"]} {product["name"]}'
    return {"product": str(product["id"]), "siteTitle": site, "material": material,
            "size": " × ".join(format(v, "g") for v in dimensions) + " mm",
            "sourceSpec": spec}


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
    if place and len(found)==1 and len(dims)==1:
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


def merge_record(archived, current, entry, protected=None):
    """검증된 제품 연결은 RSS 재매칭으로 삭제하거나 다른 제품으로 바꾸지 않는다."""
    previous = archived.get("product") or current.get("product")
    candidate = entry.get("product")
    merged = {**archived, **current}
    if archived.get("product") and current.get("product") != archived["product"]:
        # 다른 제품 매칭 결과가 기존 제품의 검증된 시공 사진/규격을 덮어쓰지 않는다.
        merged.update({k: archived[k] for k in ("photo", "siteTitle", "material", "size", "category") if archived.get(k)})
    # RSS는 전체 이력을 제공하지 않으므로 빈 값으로 기존 현장·사진·규격을 지우지 않는다.
    conflict = previous and str(candidate) != str(previous)
    if protected is not None and not previous:
        conflict = not candidate or len(protected) != 1 or str(candidate) not in protected
    safe_fields = {"title"} if conflict else None
    merged.update({k: v for k, v in entry.items() if v and k not in
                   {"product", "reason", "reviewReason", "candidateProduct"}
                   and (safe_fields is None or k in safe_fields)
                   and (k == "title" or not (archived.get("bodyReviewStatus") or protected is not None)
                        or not merged.get(k))
                   and not (previous and k in {"siteTitle", "material", "size", "sourceSpec", "photo", "category"}
                            and merged.get(k))})
    if protected is not None and not previous:
        merged.pop("product", None)
        if candidate and str(candidate) not in protected:
            merged["reviewReason"] = "기존 수동·승인·현장 연결 유지 · RSS 후보는 관리자 검토"
            merged["candidateProduct"] = str(candidate)
        elif candidate:
            for field in ("reason", "reviewReason", "candidateProduct"):
                merged.pop(field, None)
        elif entry.get("candidateProduct"):
            merged["reviewReason"] = entry.get("reviewReason", "RSS 후보는 관리자 검토")
            merged["candidateProduct"] = str(entry["candidateProduct"])
        # 이미 검토한 보관 목록의 제품·규격·사진 등은 아래 UI의 보관 목록 우선과 함께 보존.
        for field in ("bodyReviewStatus", "bodyChecked", "bodyReviewedAt", "bodyReviewReason",
                      "verifiedMaterial", "verifiedSpec", "verification", "method", "candidates",
                      "existingSiteIds", "photo", "siteTitle", "material", "size", "category"):
            if field in archived and (field not in merged or field in
                    ("bodyReviewStatus", "bodyChecked", "bodyReviewedAt", "bodyReviewReason",
                     "verifiedMaterial", "verifiedSpec", "verification", "method", "candidates", "existingSiteIds")):
                merged[field] = archived[field]
        return merged
    if archived.get("bodyReviewStatus"):
        for field in ("bodyReviewStatus", "bodyChecked", "bodyReviewedAt", "bodyReviewReason",
                      "verifiedMaterial", "verifiedSpec", "verification", "method", "candidates", "existingSiteIds"):
            if field in archived:
                merged[field] = archived[field]
        if not previous:
            merged.pop("product", None)
            merged.pop("reviewReason", None)
            merged.pop("candidateProduct", None)
            if candidate or entry.get("candidateProduct"):
                merged["reviewReason"] = "본문 검토 보류 · RSS 후보는 관리자 확인 필요"
                merged["candidateProduct"] = str(candidate or entry["candidateProduct"])
            return merged
    if previous:
        merged["product"] = str(previous)
        merged.pop("reason", None)
        merged.pop("reviewReason", None)
        merged.pop("candidateProduct", None)
        if candidate and str(candidate) != str(previous):
            merged["reviewReason"] = "기존 제품과 신규 자동 매칭 불일치 · 기존 연결 유지"
            merged["candidateProduct"] = str(candidate)
        elif entry.get("candidateProduct"):
            merged["reviewReason"] = entry.get("reviewReason", "RSS 재매칭 실패 · 기존 연결 유지")
            merged["candidateProduct"] = str(entry["candidateProduct"])
        elif not candidate and not (archived.get("bodyChecked") and
                                   archived.get("product") and entry.get("title") == archived.get("title")):
            merged["reviewReason"] = "RSS 재매칭 실패 · 기존 연결 유지"
    elif candidate:
        merged["product"] = str(candidate)
        for field in ("reason", "reviewReason", "candidateProduct"):
            merged.pop(field, None)
    elif entry.get("reason"):
        merged["reason"] = entry["reason"]
        for field in ("reviewReason", "candidateProduct"):
            if entry.get(field):
                merged[field] = entry[field]
            else:
                merged.pop(field, None)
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
    snapshot = portfolio_snapshot(before)
    protected = snapshot["protected"]
    validated = 0
    for item in channel.findall("item"):
        link=urlsplit(item.findtext("link",""))
        post=re.fullmatch(r"/chonginmaru/(\d+)",link.path)
        if link.scheme!="https" or link.hostname!="blog.naver.com" or not post:
            raise ValueError("유효하지 않은 RSS 글 주소")
        validated+=1
        key=post[1]
        title=html.unescape(item.findtext("title","")).strip()
        archived = archive.get(key, {})
        current = records.get(key, {})
        # 원문 분류는 상품 분류와 별도 메타데이터로 관리한다.
        source_category = html.unescape(item.findtext("category", "")).strip()
        current_case = any(k not in {"title", "sourceCategory"} for k in current)
        if not title:
            raise ValueError(f"RSS 글 제목 누락: {key}")
        desc=html.unescape(re.sub("<[^>]+>"," ",item.findtext("description","")))
        result = structured_match(title, desc, products)
        if result is None:
            result = match(title, desc, products)
            # 제목만으로 제품군과 모델을 부분 일치시키는 기존 방식은 재검토용으로 사용.
            # 신규 제품 연결은 명시된 시공 항목과 정확한 규격에서만 허용한다.
            if result and result.get("product") and not (archived.get("product") or current.get("product")):
                result = {"reason": "시공 제품 항목 확인 필요",
                          "reviewReason": "시공 제품 항목 확인 필요",
                          "candidateProduct": result["product"]}
        # 검토한 광주 800각 시공글. 제목 변경 또는 다른 규격 발견 시 기존 검토 절차를 따른다.
        if (archived.get("product") or current.get("product")) and key == "224494524212" and title == "경기도 광주 상가주택 단독주택 공간기록 한솔 SB스톤 스퀘어 800각 마테라베이지 대형 타일 마루 시공":
            reviewed_id = "c-한솔-sb스퀘어-마테라베이지-800-800-75"
            candidates = [p for p in products if p["id"] == reviewed_id]
            if len(candidates) == 1:
                square = dict(candidates[0], series="스퀘어")
                checked = match(title, desc, [square])
                if checked and checked.get("product") == reviewed_id:
                    result = checked
        place = re.search(r"(?:^|\s)현장\s*[｜|:]\s*(.+?)(?=\s+(?:건축|인테리어|마루|제품|규격|시공)\s*[｜|:])", desc)
        # 카테고리를 옮겨도 시공 여부 및 제품 매칭 판정은 바뀌지 않는다.
        site = bool(place is not None and not current_case and not archived and field(desc, "규격")
                    and re.search(FIELD + "시공" + SEP + r"청인마루", desc))
        if result or site or current_case or archived.get("product"):
            entry = {"title": title, **(result or {"reason": "제품 확인 필요"})}
            if site or entry.get("product"):
                photo = FeedPhoto()
                photo.feed(item.findtext("description", ""))
                if photo.src:
                    entry["photo"] = photo.src
                if place:
                    entry.setdefault("siteTitle", field(desc, "현장"))
                entry["category"] = "벽장재" if re.search(r"벽장재|아트월|시그니월|디자인월", title) else "마루 시공"
                if size := re.search(r"규격\s*[｜|:]\s*(.{3,85}?)(?=\s+시공\s*[｜|:])", desc):
                    entry.setdefault("sourceSpec", size[1].strip())
            records[key] = merge_record(archived, current, entry, protected.get(key))
        elif key in archive or key in records:
            # 보관 글이라면 매칭되지 않아도 원문 제목·분류만 갱신한다.
            # 메타데이터만 있는 행은 다음 동기화에서 시공 사례로 오인하지 않는다.
            records[key] = {**current, "title": title}
        if key in records and source_category:
            # 충돌·본문 검토 보류·수동 승인과 관계없이 원문 분류만 갱신.
            # RSS에 분류가 빠졌으면 마지막으로 확인된 분류를 보존한다.
            records[key]["sourceCategory"] = source_category
    if not validated:
        raise ValueError("청인마루 글 주소를 확인할 수 없습니다")
    assert_links_preserved(archive, before, records)
    after_snapshot = portfolio_snapshot(records)
    if set(snapshot["posts"]) - set(after_snapshot["posts"]):
        raise ValueError("기존 포트폴리오 글 누락")
    if set(map(tuple, snapshot["pairs"])) - set(map(tuple, after_snapshot["pairs"])):
        raise ValueError("기존 포트폴리오 제품 연결 누락")
    for name in ("manual", "approved"):
        if snapshot[name] != after_snapshot[name]:
            raise ValueError(f"기존 수동·승인 연결 변경: {name}")
    existing_pairs = set(map(tuple, snapshot["pairs"]))
    for post, product_id in set(map(tuple, after_snapshot["pairs"])) - existing_pairs:
        if post in protected:
            raise ValueError(f"기존 수동·승인·현장 연결 충돌: {post}, {product_id}")
    content=PREFIX+json.dumps(records,ensure_ascii=False,sort_keys=True,indent=1)+";\n"
    temp=OUTPUT.with_suffix(".tmp")
    temp.write_text(content)
    temp.replace(OUTPUT)

if __name__=="__main__":
    main()
