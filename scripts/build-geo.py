#!/usr/bin/env python3
"""Generate public, JS-independent regional case indexes from verified blog data.
No network, prices, private feeds, photo selection, product mapping or deployment.
"""
import argparse
import importlib.util
from collections import defaultdict, Counter
from hashlib import sha256
from datetime import datetime
from html import escape
import json
from pathlib import Path
import re
from zoneinfo import ZoneInfo
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
_form_spec=importlib.util.spec_from_file_location("geo_forms",ROOT/"scripts/geo-forms.py")
forms=importlib.util.module_from_spec(_form_spec);_form_spec.loader.exec_module(forms)
BASE = "https://cheonginmaru.com"
ORG = BASE + "/#business"
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
REGIONS = (
    ("songdo", "송도", r"송도"),
    ("cheongna", "청라", r"청라"),
    ("geomdan", "검단", r"검단"),
    ("bupyeong", "부평", r"부평"),
    ("yeongjong", "영종", r"영종"),
    ("yeonsu", "연수구", r"연수구"),
    ("seo", "서구", r"서구"),
    ("michuhol", "미추홀구", r"미추홀구"),
    ("namdong", "남동구", r"남동구"),
    ("gyeyang", "계양구", r"계양구"),
    ("ganghwa", "강화", r"강화(?:도|군)?"),
    ("ongjin", "옹진군", r"옹진군"),
)
METRO = (
    ("gimpo","김포",r"김포"), ("bucheon","부천",r"부천"),
    ("siheung","시흥",r"시흥"), ("gwangmyeong","광명",r"광명"),
    ("goyang","고양",r"고양"), ("yongin","용인",r"용인"),
    ("hwaseong","화성",r"화성"), ("anyang","안양",r"안양"),
    ("seongnam","성남",r"성남"), ("suwon","수원",r"수원"),
    ("paju","파주",r"파주"), ("hanam","하남",r"하남"),
    ("osan","오산",r"오산"), ("uijeongbu","의정부",r"의정부"),
    ("namyangju","남양주",r"남양주"), ("gwacheon","과천",r"과천"),
    ("pyeongtaek","평택",r"평택"), ("gwangju-gg","경기 광주",r"광주"),
    ("ansan","안산",r"안산"), ("yangpyeong","양평",r"양평"),
    ("gapyeong","가평",r"가평"), ("yeoju","여주",r"여주"),
    ("icheon","이천",r"이천"), ("anseong","안성",r"안성"),
    ("gunpo","군포",r"군포"), ("uiwang","의왕",r"의왕"),
)
SEOUL = tuple(("seoul-"+slug,label,label) for slug,label in (
    ("gangnam","강남구"),("seocho","서초구"),("songpa","송파구"),("mapo","마포구"),
    ("gangseo","강서구"),("yangcheon","양천구"),("gangdong","강동구"),
    ("yeongdeungpo","영등포구"),("seongdong","성동구"),("gwangjin","광진구"),
    ("eunpyeong","은평구"),("dongdaemun","동대문구"),("seongbuk","성북구"),
    ("guro","구로구"),("dongjak","동작구"),("gwanak","관악구"),("yongsan","용산구"),
    ("nowon","노원구"),("jungnang","중랑구"),("gangbuk","강북구"),("dobong","도봉구"),
    ("jongno","종로구"),("seodaemun","서대문구"),("geumcheon","금천구"),("jung","중구")))
PROVINCES = (
    ("chungbuk","충청북도",r"충북|충청북도"),("chungnam","충청남도",r"충남|충청남도"),
    ("gangwon","강원도",r"강원(?:도|특별자치도)?"),("jeonbuk","전북",r"전북(?:특별자치도)?|전라북도"),
    ("jeonnam","전남",r"전남|전라남도"),("gyeongbuk","경북",r"경북|경상북도"),
    ("gyeongnam","경남",r"경남|경상남도"),("daejeon","대전",r"대전(?:광역시)?"),
    ("busan","부산",r"부산(?:광역시)?"),("daegu","대구",r"대구(?:광역시)?"),
    ("ulsan","울산",r"울산(?:광역시)?"),("gwangju","광주광역시",r"광주광역시"),
    ("sejong","세종",r"세종(?:특별자치시)?"),("jeju","제주",r"제주(?:특별자치도|도)?"))
BRANDS = (
    ("dongwha","동화",r"^동화"), ("hansol","한솔",r"^한솔"),
    ("kujung","구정",r"^구정"), ("nova","노바",r"^노바"),
    ("nest","네스트",r"^네스트"), ("eagon","이건",r"^이건"),
    ("sungwon","성원",r"^(?:성원|수입원목마루 성원|Nass)"),
)
# Only city/county names that uniquely identify the relevant province.
CHUNGCHEONG = (
    ("chungbuk", (("cheongju","청주"),("chungju","충주"),("jecheon","제천"),("jincheon","진천"),("eumseong","음성"),("goesan","괴산"),("danyang","단양"),("yeongdong","영동"),("boeun","보은"),("okcheon","옥천"),("jeungpyeong","증평"))),
    ("chungnam", (("cheonan","천안"),("asan","아산"),("dangjin","당진"),("seosan","서산"),("nonsan","논산"),("gongju","공주"),("boryeong","보령"),("hongseong","홍성"),("yesan","예산"),("taean","태안"),("geumsan","금산"),("cheongyang","청양"),("gyeryong","계룡"),("buyeo","부여"),("seocheon","서천"))),
)
CHUNG_ZONES = {slug:(name,province) for province,items in CHUNGCHEONG for slug,name in items}
PROV_LABELS = dict((s,n) for s,n,_ in PROVINCES)
TYPE_LABELS = {"engineered":"강마루","hardwood":"원목마루","tile":"타일형 마루","dry":"강화마루·건식시공","spc":"SPC마루"}
# Exact current catalogue identity + dimensions, or explicit old product name.
# Do not infer material composition from width alone.
ENGINEERED_SERIES = {
    "구정":{"그랜드 텍스쳐 165","모던강 115","마뷸러스 리브","마뷸러스 엘","마뷸러스 젠"},
    "노바":{"블랙라벨","뉴트로","플로","테라스","테라스 스퀘어"},
    "동화":{"강 텍스쳐","강스퀘어","진 테라 161","진 테라 맥스","진 텍스쳐","진 그란데","진 그란데 스퀘어"},
    "한솔":{"SB강 165","SB강 95","울트라 165","울트라 95","스토리플로어 165","스토리플로어 190","SB스톤","SB스퀘어"},
}
# Priority navigation follows consumer search names, never fictitious branches.
PRIORITY = (
    ("인천", ("songdo","cheongna","geomdan","bupyeong","yeongjong")),
    ("서울", ("seoul-gangnam","seoul-seocho","seoul-songpa","seoul-gangseo","seoul-mapo")),
    ("경기 서부", ("bucheon","gimpo","siheung","gwangmyeong")),
    ("경기 남부", ("yongin","hwaseong","dongtan","suwon","pyeongtaek","anyang")),
    ("경기 북부·동부", ("goyang","ilsan","paju","namyangju","hanam","seongnam","bundang")),
    ("충남", ("cheonan","asan")),
    ("충북", ("cheongju","chungju","jecheon","jincheon")),
    ("대전·세종", ("daejeon","sejong")),
)
PRIORITY_KEYS = {s for _, members in PRIORITY for s in members}
ALIASES = {"dongtan":("동탄","hwaseong"),"ilsan":("일산","goyang"),"bundang":("분당","seongnam")}
MIN_CASES = 3

def subregion(site, zone):
    if not zone:return None
    clean=re.sub(r"^\[[^\]]{1,80}\]\s*","",site).strip()
    # Only explicit locality tokens, never a showroom footer or road name.
    patterns={"hwaseong":("dongtan",r"동탄(?:구|역[가-힣]*|푸르지오[가-힣]*|플래티넘)?"),"goyang":("ilsan",r"일산(?:동구|서구)?"),"seongnam":("bundang",r"분당(?:구)?")}
    if zone[0] not in patterns:return None
    slug,pattern=patterns[zone[0]]
    return slug if re.search(r"(?:^|\s)"+pattern+r"(?:\s|$)",clean.split(" -")[0]) else None

def region_keys(area,zone,site):
    if not area:return []
    keys=[area]+([zone[0]] if zone else [])
    alias=subregion(site,zone)
    if alias:keys.append(alias)
    if area in ("chungbuk","chungnam","daejeon","sejong"):keys.append("chungcheong")
    return keys

def local_label(site,label):
    # Public locality only; never copy a street, building/unit or household identifier.
    clean=re.sub(r"^\[[^\]]{1,80}\]\s*","",site).strip().split(" -")[0]
    match=re.search(r"(?:^|\s)([가-힣]{2,7}(?:동|읍|면))(?=\s|$)",clean)
    locality=match.group(1) if match else ""
    return label+(" "+locality if locality and locality not in label else "")

MARK = "<!-- Generated by scripts/build-geo.py -->"

def load_literal(path, var):
    s = path.read_text(encoding="utf-8")
    m = re.search(r"\bwindow\." + re.escape(var) + r"\s*=\s*", s)
    if not m:
        raise ValueError(f"missing data: {path}")
    obj, end = json.JSONDecoder().raw_decode(s[m.end():])
    if not isinstance(obj, dict):
        raise ValueError(f"invalid object: {path}")
    return obj

def published_photos(root):
    """Reuse only photos already published on the matching homepage case card."""
    path=root/"index.html"
    if not path.exists():
        return {}
    html=path.read_text(encoding="utf-8")
    if "<!-- SSR:PORTFOLIO:START -->" not in html:
        return {}
    html=html.split("<!-- SSR:PORTFOLIO:START -->",1)[1].split("<!-- SSR:PORTFOLIO:END -->",1)[0]
    images=defaultdict(set)
    for post,body in re.findall(r'<a\b[^>]*href="https://(?:m\.)?blog\.naver\.com/chonginmaru/(\d{8,15})"[^>]*>(.*?)</a>',html,re.S):
        m=re.search(r'<img\b[^>]*src="(images/portfolio/[A-Za-z0-9_.-]+\.(?:jpg|jpeg|png|webp))"',body,re.I)
        if m and ".." not in m.group(1):
            images[post].add("/"+m.group(1))
    return {post:next(iter(paths)) for post,paths in images.items() if len(paths)==1}

def area_for(site):
    # SiteTitle may be a legacy blog title. Strip only a leading editorial tag;
    # never match footer "송도마루전시장" as a construction location.
    site=re.sub(r"^\[[^\]]{1,80}\]\s*","",site).strip()
    if re.match(r"^인천(?:광역시|시)?(?:\s|$)|^(?:송도|청라|검단|영종|강화(?:도|군)?)(?:\s|동|구|$)",site):
        zone=next(((slug,label) for slug,label,pattern in REGIONS if re.search(pattern,site)),None)
        return "incheon","인천",zone
    if re.match(r"^서울(?:특별시|시)?(?:\s|$)",site):
        return "seoul","서울",next(((slug,label) for slug,label,pattern in SEOUL if re.search(pattern,site)),None)
    # Distinct Seoul district names can be recognized without the city prefix.
    seoul=next(((slug,label) for slug,label,pattern in SEOUL if slug!="seoul-jung" and re.match(pattern+r"(?:\s|$)",site)),None)
    if seoul:
        return "seoul","서울",seoul
    prov=next(((slug,label) for slug,label,pattern in PROVINCES if re.match(r"^(?:"+pattern+r")(?:\s|$)",site)),None)
    if prov and prov[0] not in ("chungbuk","chungnam"):
        return prov[0],prov[1],None
    for province,items in CHUNGCHEONG:
        if prov and prov[0]!=province:continue
        stripped=re.sub(r"^(?:충북|충남|충청북도|충청남도)\s+","",site)
        zone=next(((slug,label) for slug,label in items if re.match(label+r"(?:시|군|\s|$)",stripped)),None)
        if zone or prov:
            return province,PROV_LABELS[province],zone
    stripped=re.sub(r"^경기(?:도)?\s+","",site)
    # Conflicting province/city text is not sufficiently reliable.
    if re.match(r"^(?:세종시|대전시)(?:\s|$)",stripped):
        return None,None,None
    alias=next(((slug,label) for slug,label,pattern in (("hwaseong","화성",r"동탄"),("goyang","고양",r"일산"),("seongnam","성남",r"분당|판교"),("anyang","안양",r"평촌")) if re.match(r"^(?:"+pattern+r")(?:\s|동구|서구|구|$)",stripped)),None)
    if alias:
        return "gyeonggi","경기",alias
    zone=next(((slug,label) for slug,label,pattern in METRO if re.match(pattern+r"(?:시|군|구|\s|$)",stripped) and (slug!="gwangju-gg" or stripped.startswith("광주시") or site.startswith("경기"))),None)
    if re.match(r"^경기(?:도)?(?:\s|$)",site) or zone:
        return "gyeonggi","경기",zone
    return None,None,None

def types_for(name,spec,ident,catalog):
    compact=re.sub(r"[\s_#·-]","",name).lower()
    types=set()
    if "원목마루" in compact or re.search(r"(?:노바|동화|성원)원목",compact):types.add("hardwood")
    if "강마루" in compact or re.search(r"나투스강|구정강|구정모던강|구정프리미엄강|노바강|sb강",compact):types.add("engineered")
    if "강화마루" in compact:types.add("dry")
    if "spc" in compact:types.add("spc")
    if "타일형마루" in compact or "타일형강마루" in compact:types.add("tile")
    # Current catalogue identity is only accepted with the verified dimensions.
    for p in catalog.get((ident,forms.dims(spec)),[]):
        if p["shape"]=="hardwood":types.add("hardwood")
        if p["shape"]=="tile":types.add("tile")
        if p["shape"]=="dry":types.add("dry")
        if p["brand"]=="네스트" and p["series"]=="돌마루 SPC":types.add("spc")
        if p["series"] in ENGINEERED_SERIES.get(p["brand"],set()):types.add("engineered")
    # Mixed/ambiguous names are not promoted into a material category.
    if "hardwood" in types and "engineered" in types:return set()
    return types

def region_groups(groups,case,area,zone,materials,catalog,site=""):
    if not area:return
    regions=region_keys(area,zone,site)
    matches=defaultdict(list)
    for name,spec,ident in materials:
        for kind in types_for(name,spec,ident,catalog):matches[kind].append((name,spec))
    for region in regions:
        groups[region].append({**case,"label":local_label(site,ALIASES[region][0])} if region in ALIASES else case)
        for kind,items in matches.items():
            filtered=list(dict.fromkeys(items))
            groups[region+"-"+kind].append({**case,"label":local_label(site,ALIASES[region][0]) if region in ALIASES else case["label"],"materials":filtered,"photo":case["photo"] if len(case["materials"])==1 else ""})

def collect(archive, feed, approvals, photos=None, catalogue=None):
    groups=defaultdict(list)
    photos=photos or {}
    model_labels=defaultdict(Counter)
    by_identity=defaultdict(list)
    for p in catalogue or []:by_identity[(p["id"],tuple(p["size"]))].append(p)
    supplemental=defaultdict(list)
    source_only=defaultdict(list)
    for post,row in sorted({**archive,**feed}.items(),reverse=True):
        if not re.fullmatch(r"\d{8,15}",post) or not isinstance(row,dict):
            continue
        site=str(row.get("siteTitle") or "").strip()
        area,area_label,zone=area_for(site)
        materials=[]
        approved=[p for k,v in approvals.items() if k==post or k.startswith(post+"/") for p in v.get("products",[])]
        if approved:
            for p in approved:
                materials.append((str(p.get("productName") or "").strip(),str(p.get("size") or "").strip(),str(p.get("id") or "")))
        elif row.get("bodyChecked") is True and row.get("product") and str(row.get("bodyReviewStatus","")).startswith("본문 확인 · 제품 연결"):
            materials.append((str(row.get("verifiedMaterial") or row.get("material") or "").strip(),str(row.get("verifiedSpec") or row.get("size") or "").strip(),str(row.get("product"))))
        safe=[]
        for name,spec,ident in materials:
            if not name or len(name)>140 or re.search(r"[\r\n<>]",name):
                continue
            if len(spec)>80 or not re.fullmatch(r"[0-9.,\s×xX*()mMtT단판두께/~-]*",spec):
                spec=""
            if (name,spec,ident) not in safe:
                safe.append((name,spec,ident))
        historic=(area and row.get("category")=="마루 시공" and row.get("bodyChecked") is True
                  and row.get("bodyReviewStatus") in ("제품명 확인 · 비교 목록 미등록","구형 제품 표현 확인 · 비교 목록 미등록")
                  and row.get("verifiedMaterial"))
        if not safe and historic:
            name=str(row["verifiedMaterial"]).strip()
            if name and len(name)<=140 and not re.search(r"[\r\n<>]",name):
                label=zone[1] if zone else area_label
                historic_case={"post":post,"label":label,"materials":[(name,"")],"photo":photos.get(post,""),"historic":True}
                region_groups(groups,historic_case,area,zone,[(name,"","")],by_identity,site)
        if not safe:
            # Body-reviewed source records with unresolved dimensions/product variants
            # can help customers discover the original post, but never count as a
            # verified model or a search landing-page eligibility signal.
            status=row.get("bodyReviewStatus")
            if not historic and area and row.get("bodyChecked") is True and row.get("category")=="마루 시공" and row.get("verifiedMaterial") and status in {"검토 필요 · 규격 불일치","검토 필요 · 규격 미확인","검토 필요 · 모델 미확인","검토 필요 · 복합 시공"}:
                label=zone[1] if zone else area_label
                record={"post":post,"label":label,"status":status}
                for region in region_keys(area,zone,site):
                    supplemental[region].append(record)
            # Existing public blog location metadata is independent of product identity.
            # Show original article only, not inferred product or confirmed project counts.
            allowed_status={None,"검토 필요 · 제품 식별 불충분","검토 필요 · 규격 불일치","검토 필요 · 규격 미확인","검토 필요 · 모델 미확인","검토 필요 · 복합 시공","검토 필요 · 제목·본문 제품 불일치"}
            if not historic and area and row.get("category")=="마루 시공" and status in allowed_status:
                label=zone[1] if zone else area_label
                record={"post":post,"label":local_label(site,label),"materials":[],"photo":photos.get(post,""),"source_only":True}
                for region in region_keys(area,zone,site):
                    source_only[region].append({**record,"label":local_label(site,ALIASES[region][0])} if region in ALIASES else record)
            continue
        label=zone[1] if zone else (area_label or "지역 미분류")
        case={"post":post,"label":label,"materials":list(dict.fromkeys((n,s) for n,s,_ in safe)),"photo":photos.get(post,""),"verified":safe}
        groups["products"].append(case)
        region_groups(groups,case,area,zone,safe,by_identity,site)
        brand_matches=defaultdict(list)
        model_matches=defaultdict(list)
        for n,spec,ident in safe:
            brand=next((slug for slug,_,pattern in BRANDS if re.search(pattern,n,re.I)),None)
            if brand:
                brand_matches["brand-"+brand].append((n,spec))
            dim=re.sub(r"\s|mm|[tT]","",spec.lower()).replace("x","×").replace("*","×")
            if brand and ident and re.fullmatch(r"[\w.-]+",ident) and dim:
                key="product-"+sha256((ident+"|"+dim).encode()).hexdigest()[:12]
                model_matches[key].append((n,spec))
                model_labels[key][n+" ("+spec+")"]+=1
        for key,items in {**brand_matches,**model_matches}.items():
            groups[key].append({**case,"materials":list(dict.fromkeys(items)),"photo":case["photo"] if len(safe)==1 else ""})
    groups["__supplemental__"]=dict(supplemental)
    groups["__source_only__"]=dict(source_only)
    groups["__labels__"]={key:counts.most_common(1)[0][0] for key,counts in model_labels.items()}
    return groups

def url(slug):
    return BASE + "/cases/" + ("" if slug == "incheon" else slug + "/")

def write_changed(path, value):
    if path.exists() and path.read_text(encoding="utf-8") == value:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value, encoding="utf-8")
    return True

def full_region_label(slug,label):
    if slug in ALIASES:return "경기 "+ALIASES[slug][0]
    if slug in CHUNG_ZONES:return PROV_LABELS[CHUNG_ZONES[slug][1]]+" "+CHUNG_ZONES[slug][0]
    if slug in {s for s,_,_ in SEOUL}:return "서울 "+label
    if slug in {s for s,_,_ in METRO}:return label if label.startswith("경기 ") else "경기 "+label
    if slug in {s for s,_,_ in REGIONS}:return "인천 "+label
    return "인천" if slug=="incheon" else label

def render(slug, label, cases, links, supplemental=(), source_only=()):
    cross=next(((slug.removesuffix("-"+kind),kind) for kind in TYPE_LABELS if slug.endswith("-"+kind)),None)
    is_cross=bool(cross)
    region_labels=dict(links)
    parent=cross[0] if cross else slug
    region_title=region_labels.get(parent,label)
    region_title=full_region_label(parent,region_title)
    if not is_cross and parent not in {"products"} and not parent.startswith(("brand-","product-")):label=region_title
    title = f"{label} 마루 시공사례 | 청인마루" if slug!="products" else "브랜드·제품별 마루 시공사례 | 청인마루"
    if is_cross:title=f"{label} 시공사례·견적 상담 | 청인마루"
    if not is_cross and parent in PRIORITY_KEYS:title=f"{label} 마루 시공·견적 상담 | 청인마루"
    description = f"{label} 마루 시공사례, 사용 제품과 실제 현장 사진을 만나보세요. 인천 송도 청인마루 전시장 및 출장 시공 상담."
    if is_cross:description=f"{label} 시공사례와 제품을 살펴보세요. 마루 색상 비교 및 시공 견적 상담은 인천 송도 청인마루."
    if parent in PRIORITY_KEYS and not is_cross:description=f"{label} 마루 시공을 알아보고 계신가요? 청인마루의 지역 시공사례를 살펴보고 강마루·원목마루 등 제품 비교와 견적을 상담하세요. 전시장은 인천 송도에 있습니다."
    existing={c["post"] for c in cases}
    sources=[c for c in source_only if c["post"] not in existing]
    cases=[*cases,*sources]
    supplemental=[c for c in supplemental if c["post"] not in {x["post"] for x in cases}]
    # Lead with real published photographs, retaining every source link and schema entry.
    cases=sorted(cases,key=lambda c:not bool(c.get("photo")))
    canonical = url(slug)
    region={"incheon":"인천광역시","seoul":"서울특별시","gyeonggi":"경기도","chungcheong":["충청북도","충청남도","대전광역시","세종특별자치시"]}.get(parent,region_title)
    if parent=="products" or parent.startswith(("brand-","product-")):region=["인천광역시","서울특별시","경기도","충청북도","충청남도"]
    data = {"@context":"https://schema.org","@graph":[
        {"@type":"CollectionPage","@id":canonical+"#page","url":canonical,"name":title,
         "description":description,"inLanguage":"ko","publisher":{"@id":ORG},
         "mainEntity":{"@id":canonical+"#cases"}},
        {"@type":"ItemList","@id":canonical+"#cases","numberOfItems":len(cases),
         "itemListElement":[{"@type":"ListItem","position":i,"name":c["label"]+" 마루 시공사례"+(" · "+c["materials"][0][0] if c["materials"] else ""),"url":"https://blog.naver.com/chonginmaru/"+c["post"]}
                            for i,c in enumerate(cases,1)]},
        {"@type":"HomeAndConstructionBusiness","@id":ORG,"name":"청인마루","url":BASE+"/",
         "telephone":"032-210-6268","sameAs":["https://blog.naver.com/chonginmaru"],"address":{"@type":"PostalAddress","streetAddress":"송도미래로 30, E동 1505호",
         "addressLocality":"연수구","addressRegion":"인천광역시","addressCountry":"KR"}},
        {"@type":"Service","name":(label if is_cross else region_title+" 마루")+" 시공 및 견적 상담","provider":{"@id":ORG},"areaServed":region}
    ]}
    extra=""
    if supplemental:
        extra='<section><details><summary>블로그 시공사례 더 보기</summary><ul>'+''.join(f'<li><a href="https://blog.naver.com/chonginmaru/{c["post"]}">{escape(c["label"])} 시공사례</a></li>' for c in supplemental)+'</ul></details></section>'
    cards=[]
    for c in cases:
        post=c["post"]
        products="".join(f"<li>{escape(name)}"+(f" <span>{escape(spec)}</span>" if spec else "")+"</li>" for name,spec in c["materials"])
        photo=c.get("photo","")
        image=f'<img src="{escape(photo,quote=True)}" alt="{escape(c["label"])} 시공사례 사진" loading="lazy" decoding="async" width="400" height="250">' if photo else ""
        details=f"<ul>{products}</ul>" if products else ""
        cards.append(f'<article>{image}<h3>{escape(c["label"])} 마루 시공사례</h3>{details}<a href="https://blog.naver.com/chonginmaru/{post}">{"블로그 시공사례 보기" if c.get("source_only") else "시공사례 자세히 보기"}</a></article>')
    regional=[(s,n) for s,n in links if s!="products" and not s.startswith(("brand-","product-")) and not any(s.endswith("-"+k) for k in TYPE_LABELS)]
    brand=[(s,n) for s,n in links if s=="products" or s.startswith("brand-")]
    models=[(s,n) for s,n in links if s.startswith("product-")]
    def navlinks(items):
        return " · ".join(f'<a href="{url(s).removeprefix(BASE)}">{escape(n)}</a>' for s,n in items if s!=slug)
    core={"incheon","seoul","gyeonggi","chungcheong","songdo","cheongna","geomdan","bupyeong","yeongjong"}
    # Keep ordinary HTML links crawlable; compact controls remove the long directory from the first screen.
    primary=[(s,n) for s,n in regional if s in {"incheon","seoul","gyeonggi","chungcheong"}]
    primary_chips="".join(f'<a href="{url(s).removeprefix(BASE)}"'+(' aria-current="page"' if s==parent else '')+f'>{escape(n)}</a>' for s,n in primary)
    nav=f"<p><strong>주요 지역</strong> {navlinks([(s,n) for s,n in regional if s in core])}</p>"
    for heading,regions in (("인천 세부 지역",REGIONS),("서울 구별",SEOUL),("경기 시별",METRO),("충청권 시·군",tuple((s,n,"") for s,(n,_) in CHUNG_ZONES.items())),("기타 지역",PROVINCES)):
        keys={s for s,_,_ in regions}-core
        more=navlinks([(s,n) for s,n in regional if s in keys])
        if more:
            nav+=f"<details><summary>{heading}</summary><p>{more}</p></details>"
    local_types=[(s,n) for s,n in links if s in {parent+"-"+k for k in TYPE_LABELS}]
    if local_types:nav+=f'<p><strong>{escape(region_title)} 제품별 시공사례</strong> {navlinks(local_types)}</p>'
    if is_cross:nav+=f'<p><a href="{url(parent).removeprefix(BASE)}">{escape(region_title)} 전체 시공사례</a> · <a href="/cases/forms/">제품 형태·규격 비교</a></p>'
    nav+=f"<p><strong>브랜드별</strong> {navlinks(brand)}</p>"
    if slug=="products":
        nav+='<p><a class="cta" href="/cases/forms/">마루 형태·폭·규격별 비교</a></p>'
    if slug=="products" or slug.startswith(("brand-","product-")):
        nav+=f"<details><summary>제품별 시공사례</summary><p>{navlinks(models)}</p></details>"
    # Priority city links are visible on their parent hub, concise adjacent choices on city pages.
    priority_chips=""
    selected=next((members for _,members in PRIORITY if parent in members),())
    hub_groups={"incheon":PRIORITY[:1],"seoul":PRIORITY[1:2],"gyeonggi":PRIORITY[2:5],"chungcheong":PRIORITY[5:],"chungnam":PRIORITY[5:6],"chungbuk":PRIORITY[6:7]}
    display_groups=hub_groups.get(parent,())
    if selected:display_groups=(("",selected),)
    for heading,members in display_groups:
        chips="".join(f'<a href="{url(s).removeprefix(BASE)}"'+(' aria-current="page"' if s==parent else '')+f'>{escape(region_labels[s])}</a>' for s in members if s in region_labels)
        if chips:priority_chips+=f'<div class="priority-row">{f"<strong>{escape(heading)}</strong>" if heading and len(display_groups)>1 else ""}<div class="chips">{chips}</div></div>'
    if parent in PRIORITY_KEYS and not local_types:
        broader=next((key for key, members in (("incheon",PRIORITY[0][1]),("seoul",PRIORITY[1][1]),("gyeonggi",tuple(s for _,m in PRIORITY[2:5] for s in m)),("chungcheong",tuple(s for _,m in PRIORITY[5:] for s in m))) if parent in members),None)
        if broader:nav+=f'<p><strong>인근 권역의 제품별 시공사례</strong> {navlinks([(s,n) for s,n in links if s in {broader+"-"+k for k in TYPE_LABELS}])}</p>'
    local_chips="".join(f'<a href="{url(s).removeprefix(BASE)}"'+(' aria-current="page"' if s==slug else '')+f'>{escape(n.removeprefix(region_title+" "))}</a>' for s,n in local_types)
    schema=json.dumps(data,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    return f'''<!doctype html>
{MARK}
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title><meta name="description" content="{escape(description,quote=True)}">
<link rel="canonical" href="{canonical}"><meta name="robots" content="index,follow">
<meta property="og:title" content="{escape(title,quote=True)}"><meta property="og:description" content="{escape(description,quote=True)}"><meta property="og:url" content="{canonical}"><meta property="og:type" content="website">
<script type="application/ld+json">{schema}</script>
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#faf7f2;color:#12100e;font-family:Pretendard,system-ui,sans-serif;line-height:1.7;word-break:keep-all}}main,header,footer{{max-width:1050px;margin:auto;padding:24px clamp(16px,4vw,48px)}}header,footer{{border-bottom:1px solid #ddd2c1}}a{{color:#1a3026;text-underline-offset:4px}}h1,h2,h3{{line-height:1.35}}h1{{font-size:clamp(30px,5vw,44px);margin:18px 0}}h3{{margin:0 0 12px;font-size:17px}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));gap:16px}}article{{background:#fff;border:1px solid #e6d8be;padding:20px;border-radius:12px;overflow-wrap:anywhere}}article img{{width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;border-radius:8px;margin-bottom:12px}}article ul{{padding-left:20px}}article span{{display:block;color:#54483c;font-size:14px}}.cta{{display:inline-block;background:#1a3026;color:white;padding:11px 18px;border-radius:8px;text-decoration:none}}.region{{padding:14px 0;border-bottom:1px solid #ddd2c1}}details{{border-bottom:1px solid #ddd2c1;padding:14px 0}}summary{{cursor:pointer;font-weight:700}}.muted{{color:#54483c}}.chips{{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}}.chips a{{text-decoration:none;border:1px solid #ddd2c1;border-radius:7px;background:white;padding:5px 11px;font-size:14px;white-space:nowrap}}.chips a[aria-current]{{background:#1a3026;color:white;border-color:#1a3026}}.region{{padding:8px 0 12px}}.region details{{padding:8px 0;border:0}}.region details details{{border-bottom:1px solid #ddd2c1}}.region p{{margin:8px 0}}.case-heading{{margin:20px 0 10px}}
</style></head><body>
<header><a href="/">청인마루</a> / <a href="/#portfolio">전체 시공사례</a> / {escape(label)}</header>
<main><h1>{escape(label)}{" 시공사례" if is_cross else " 마루 시공사례"}</h1><p>{escape(description)}</p>
<p><a class="cta" href="/#contact">견적·전시장 방문 상담</a> <a href="/maru-color/">마루 색상 및 규격 비교</a></p>
<nav class="region" aria-label="지역별 시공사례"><div class="chips">{primary_chips}</div>{priority_chips}{f'<div class="chips">{local_chips}</div>' if local_chips else ''}<details><summary>지역·브랜드·제품별 시공사례</summary>{nav}</details></nav>
<section><h2 class="case-heading">시공사례</h2>
<div class="grid">{''.join(cards)}</div></section>{extra}
<section><h2>마루 시공 상담 안내</h2>
<details open><summary>마루를 직접 비교할 수 있나요?</summary><p>인천 송도 전시장에서 실물 샘플을 확인할 수 있습니다. 방문 전 예약이 필요합니다.</p></details>
<details open><summary>시공 비용은 어떻게 확인하나요?</summary><p>제품, 실제 시공 면적, 철거 여부와 바닥 상태에 따라 달라집니다. 현장 정보와 원하는 제품을 알려주시면 상담할 수 있습니다.</p></details>
<details open><summary>전시장 주소와 상담 시간은?</summary><p>인천광역시 연수구 송도미래로 30, E동 1505호. 평일 10:00~17:00, 방문 예약 필수, 주말 예약제. <a href="tel:0322106268">032-210-6268</a></p></details></section>
</main><footer><a href="/">공식 홈페이지</a> · <a href="https://blog.naver.com/chonginmaru">공식 블로그</a> · <a href="https://naver.me/FSvJyU48">전시장 지도</a></footer></body></html>
'''

def build(root, date):
    data = root / "maru-color"
    archive=load_literal(data/"blog-archive.js","MaruBlogArchive")
    feed=load_literal(data/"blog-feed.js","MaruBlogFeed")
    approved=load_literal(data/"case-approvals.js","MaruCaseApprovals")
    if not archive and not feed:raise ValueError("empty blog inputs")
    catalogue=forms.catalog(root)
    groups=collect(archive,feed,approved,published_photos(root),catalogue)
    if len(groups["incheon"]) < MIN_CASES:
        raise ValueError("verified Incheon data insufficient; preserve previous pages")
    def eligible(s):
        # Priority pages with only a single post still connect to its genuine source;
        # no empty pages or manufactured project evidence.
        return len(groups[s])>=MIN_CASES or (s in PRIORITY_KEYS and bool(groups[s] or groups["__source_only__"].get(s)))
    links = [("incheon","인천 전체")] + [(s,n) for s,n,_ in REGIONS if eligible(s)]
    links += [(s,n) for s,n in (("seoul","서울"),("gyeonggi","경기"),("chungcheong","충청권")) if len(groups[s])>=MIN_CASES]
    links += [(s,n) for s,n,_ in (*SEOUL,*METRO,*PROVINCES) if eligible(s)]
    links += [(s,n) for s,(n,province) in CHUNG_ZONES.items() if eligible(s)]
    links += [(s,n) for s,(n,_) in ALIASES.items() if eligible(s)]
    # Regional-product landing pages are indexed only after three distinct verified posts.
    regions=list(links)
    links += [(s+"-"+k,full_region_label(s,n)+" "+name) for s,n in regions for k,name in TYPE_LABELS.items() if len(groups[s+"-"+k])>=MIN_CASES]
    links += [("products","브랜드·제품 전체")] + [("brand-"+s,n) for s,n,_ in BRANDS if len(groups["brand-"+s])>=MIN_CASES]
    links += [(s,n) for s,n in sorted(groups["__labels__"].items()) if len(groups[s])>=MIN_CASES]
    wanted = {root/"cases"/("index.html" if s=="incheon" else s+"/index.html") for s,_ in links}
    # Fail closed if a previously indexed generated group loses evidence.
    for p in (root/"cases").rglob("index.html"):
        if MARK in p.read_text(encoding="utf-8") and p not in wanted:
            raise ValueError(f"previous regional page lost evidence: {p}")
    sitemap = root/"sitemap.xml"
    tree = ET.parse(sitemap)
    rootxml = tree.getroot()
    entries = {e.findtext(f"{{{NS}}}loc"):e for e in rootxml.findall(f"{{{NS}}}url")}
    for slug,label in links:
        dest = root/"cases"/("index.html" if slug=="incheon" else slug+"/index.html")
        changed = write_changed(dest,render(slug,"인천" if slug=="incheon" else label,groups[slug],links,groups["__supplemental__"].get(slug,[]),groups["__source_only__"].get(slug,[])))
        canonical=url(slug)
        element=entries.get(canonical)
        if element is None:
            element=ET.SubElement(rootxml,f"{{{NS}}}url")
            ET.SubElement(element,f"{{{NS}}}loc").text=canonical
            changed=True
        if changed:
            last=element.find(f"{{{NS}}}lastmod")
            if last is None:
                last=ET.SubElement(element,f"{{{NS}}}lastmod")
            last.text=date
    form_pages=forms.collect_pages(catalogue,groups["products"])
    form_pages_with_hub={"forms":None,**form_pages}
    for slug,page in form_pages_with_hub.items():
        dest=root/"cases"/slug/"index.html"
        changed=write_changed(dest,forms.render(slug,page,form_pages))
        canonical=forms.form_url(slug)
        element=entries.get(canonical)
        if element is None:
            element=ET.SubElement(rootxml,f"{{{NS}}}url")
            ET.SubElement(element,f"{{{NS}}}loc").text=canonical
            changed=True
        if changed:
            last=element.find(f"{{{NS}}}lastmod")
            if last is None:last=ET.SubElement(element,f"{{{NS}}}lastmod")
            last.text=date
    # Prevent silently abandoning previously indexed filter groups.
    for p in (root/"cases").rglob("index.html"):
        if forms.MARK in p.read_text(encoding="utf-8") and p.parent.name not in form_pages_with_hub:
            raise ValueError("catalogue filter disappeared: "+str(p))
    print("형태·규격 페이지:",len(form_pages_with_hub))
    print("주요 지역 추가 검토 기록:",{s:len(groups["__supplemental__"].get(s,[])) for s in ("incheon","seoul","gyeonggi","chungcheong")})
    ET.register_namespace("",NS)
    ET.indent(tree,space="  ")
    write_changed(sitemap,'<?xml version="1.0" encoding="UTF-8"?>\n'+ET.tostring(rootxml,encoding="unicode")+"\n")
    print("검증 기록:", ", ".join(f"{label} {len(groups[slug])}건" for slug,label in links))

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",type=Path,default=ROOT)
    parser.add_argument("--date",default=datetime.now(ZoneInfo("Asia/Seoul")).date().isoformat())
    args=parser.parse_args()
    build(args.root,args.date)
