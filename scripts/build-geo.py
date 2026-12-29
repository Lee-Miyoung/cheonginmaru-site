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
_wall_spec=importlib.util.spec_from_file_location("wall_cases",ROOT/"scripts/wall-cases.py")
walls=importlib.util.module_from_spec(_wall_spec);_wall_spec.loader.exec_module(walls)
BASE = "https://cheonginmaru.com"
ORG = BASE + "/#business"
WEBSITE = BASE + "/#website"
# Priority search queries are mapped to existing, evidence-backed pages only.
FOCUS_REGIONS = {"incheon", "seoul", "gyeonggi", "chungcheong", "gwangmyeong", "dongtan", "cheonan", "bucheon", "siheung", "suwon"}
FOCUS_TYPES = {"engineered", "hardwood"}
# Explicitly reviewed first-party public homepage cases; no catalogue matching,
# new case count, price, household identifier or unverified dimensions inferred.
HOMEPAGE_EVIDENCE = {
    "gwangmyeong": [("223590524822", "철산푸르지오하늘채 · 노바 플로 시그니처오크")],
    "cheonan": [("224347094048", "천안 독립기념관 제7관 · 성원 원목마루 복합 시공")],
    "chungcheong": [("224347094048", "천안 독립기념관 제7관 · 성원 원목마루 복합 시공")],
}
EXTERNAL_SEOUL = ("숨고 서울 송파구 강마루 시공사례", "https://soomgo.com/portfolio/detail/690869d4d16fbb3fbe96a6a5")
EXTERNAL_SEOUL_WOOD = ("유튜브 서울 은평구 원목마루 시공 영상", "https://www.youtube.com/watch?v=zgfr-UqCdA4")
EXTERNAL_SONGDO = ("송도스토리 청인마루 업체 소개", "https://songdostory.com/stores/%EA%B1%B0%EC%8B%A4-%EB%A7%88%EB%A3%A8-%EA%B2%AC%EC%A0%81%EC%9D%80-%EC%B2%AD%EC%9D%B8%EB%A7%88%EB%A3%A8/")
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
    ("yangju","양주",r"양주"), ("dongducheon","동두천",r"동두천"), ("pocheon","포천",r"포천"), ("guri","구리",r"구리"), ("yeoncheon","연천",r"연천"),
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
# Every metropolitan city with a public case can have its own useful destination.
# Empty cities remain consultation-only entries in the parent directory.
CASE_LANDING_KEYS = {s for s,_,_ in METRO} | {"gyeyang","ongjin","ganghwa"}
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

# Reviewed public complex-name phrases from existing blog siteTitle metadata.
# Exact phrase matching is intentionally conservative: never publish raw siteTitle,
# addresses, unit/floor numbers or infer an apartment identity from a product name.
PUBLIC_COMPLEXES = tuple(sorted("""
서초호반써밋|디에이치방배|일산위시티자이|목감역 호반써밋|목감가온수플|대원칸타빌|플루리움|호반 써밋|대우미래사랑|행복한마을 한양수자인|늘푸른벽산아파트|동탄 금강펜테리움6차센트럴파크|청담동 현대2차|삼성 힐스테이트|DMC SK뷰|힐스테이트 금오더퍼스트|방배 3차 이편한세상|행정타운 두산위브|남산타운아파트|평촌 더샵아이파크|롯데우성아파트|센트럴자이|잠실 예명 아파트|풍림아파트|위브더스테이트|안양어반포레자연앤이편한세상|미사강변스타힐스아파트|우남퍼스트빌 더 센트럴|삼성쉐르빌 2차|롯데캐슬|현대프라임|인덕원 대림2차|홍은벽산아파트|트리우스광명|예성라온팰리스|모아미래도|문정래미안|동탄역센트럴푸르지오|장현동원로얄듀크|휘경 센트레빌|옥구마을 건영7차|우미린더퍼스트|호반베르디움 1차|스카이뷰자이|오룡마을한화아파트|광장극동2차|진달래마을 대우 푸르지오|삼성래미안3차|삼송마을 동원로얄듀크|푸르지오 6차|은하수신성아파트|대우우성 아파트|철산푸르지오하늘채|두산위브|박석고개 아파트|한진타운|주공뜨란채|광교쌍용포레듀엔|송산그린시티 리안비채|권선자이이편한세상|힐스테이트평촌역더퍼스트|KBS우성아파트|은하수벽산아파트|요진와이시티|평촌아크로타워|당정마을엘지아파트|지축 센트럴 푸르지오|삼부아그레빌 아파트|현대아이파크|디에이치퍼스티어아이파크|상암DMC 센트럴아이파크|옥수삼성아파트|위시티3단지|경남아너스빌|행림마을 삼성래미안1차|롯데캐슬리버티 아파트|대주파크빌|더샵파크시티|현대아파트|왕십리 센트라스|금호어울림|경남아너스빌14단지|영풍마드레빌|소만마을 6단지|수정아파트|현대힐스테이트|압구정동 현대7차|동탄푸르지오하임|청량리 한양수자인|보문파크뷰자이|위시티자이 4단지|능곡역 모아미래도에듀포레|판교원마을5단지|위시티일산자이 1단지|센트럴더포레아파트|위시티일산4단지자이|구성지음재 아파트|동아하이빌 아파트|부천스타팰리움|뉴월드아파트|태산 아파트|우물골4단지|반포미도1차 아파트|반달마을 선경아파트|동탄플래티넘|다정한마을쌍용예가|마곡엠벨리8단지|한아름현대1차|진도아파트|우장산힐스테이트|폭포동힐스테이트|한화유로메트로1단지|푸른마을1단지 동익미라벨|당산진로아파트|북가좌신일해피트리|휴먼빌아파트|현대동궁아파트|성복역롯데캐슬클라시엘|동신대아아파트|여주아이파크|우물골두산위브4차|대우푸르지오4차|풍년마을 건영아파트|아이파크아파트|운정아이파크|수기마을 힐스테이트|양도마을 서해아파트2차|연화마을 대원아파트|두산위브더스테이트3단지|은하마을 대우동부아파트|신도림롯데아파트|꿈마을 동아아파트|한솔아파트|동백어은목경남아너스빌|중동역 푸르지오 2차|숲속마을9단지아파트|청구아파트|화정꿈에그린|진달래써미트빌|판교원마을 휴먼시아13단지|원미동두산위브아파트|e편한세상온수역|신도림동 동아3차|은평뉴타운폭포동힐스테이트|등촌동아이파크 1단지|우장산아이파크e편한세상|롯데캐슬프레지던트|상동LGSK아파트|두산아파트|범박동현대힐스테이트 4단지|행복한마을 서해아파트|고잔푸르지오 7차|임광보성|정든마을신화|대우푸르지오아파트|가양강나루2차현대|꽃메마을아이파크|대상아파트|대치은마|삼성산주공아파트|목동14단지|신동아 파밀리에|태영데시앙 아파트|길음뉴타운 e-편한세상|목동 하이페리온|목화신동아아파트
""".strip().split("|"), key=lambda x:len(x.replace(" ","")), reverse=True))
def public_place(site):
    clean=re.sub(r"^\[[^\]]{1,80}\]\s*","",site).split(" -")[0].split("｜")[0]
    # Whitelist outputs are fixed public vocabulary, not user identifiers.
    compact=re.sub(r"\s+","",clean).casefold()
    for name in PUBLIC_COMPLEXES:
        if name.replace(" ","").casefold() in compact:
            return name
    for name in ("단독주택","상가주택","다가구주택","다세대주택","타운하우스","오피스텔","아파트","빌라","사무실","전시장"):
        if name in clean:return name
    return ""

def evidence_label(site,label):
    locality=local_label(site,label)
    name=public_place(site)
    # Avoid repeating a locality embedded in an approved complex name.
    if name and name not in locality:
        if locality.split()[-1] in name and name.startswith(locality.split()[-1]+" "):
            return locality+" "+name.removeprefix(locality.split()[-1]+" ")
        return locality+" "+name
    return locality

SEO_METRO_KEYS={"seoul","gyeonggi",*ALIASES,*[s for s,_,_ in SEOUL],*[s for s,_,_ in METRO]}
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

ISLAND_LABELS = {
    "ganghwa": {
        "224097994988":"강화도 길상면 단독주택", "223908697933":"강화도 단독주택",
        "223837625184":"강화도 화도면 한옥", "223652155558":"강화도 길상면 단독주택",
        "223562964251":"강화도 화도면 펜션", "223395183071":"강화도 길상면 단독주택",
        "223137074095":"강화도 선원면 단독주택", "222995438270":"강화도 길상면 한옥",
        "222970076683":"강화도 길상면", "222598598824":"강화도 선원면",
        "222200144546":"강화도 길상면", "221921339444":"강화도 길상면 단독주택",
        "221031219947":"강화도 화도면 펜션", "220935061033":"강화도 화도면 펜션",
        "220934890112":"강화도 화도면 펜션", "220934816118":"강화도 화도면 펜션",
        "220934187002":"강화도 화도면 펜션",
    },
    "yeongjong":{
        "224387797426":"영종도 운남동 단독주택","224357339481":"영종도 운남동 단독주택",
        "224099466598":"영종도 동보노빌리티","223277139685":"영종도 하늘도시 우미린 아파트",
        "223220879039":"영종도 하늘도시 우미린 1단지 아파트",
        "222806646996":"영종도 마시안해변 단독주택","222668239275":"영종도 운남동",
        "220934135296":"영종도 운서동 단독주택","220934111477":"영종도 운서동 단독주택",
    },
}

def region_groups(groups,case,area,zone,materials,catalog,site=""):
    if not area:return
    regions=region_keys(area,zone,site)
    matches=defaultdict(list)
    for name,spec,ident in materials:
        for kind in types_for(name,spec,ident,catalog):matches[kind].append((name,spec))
    for region in regions:
        item={**case,"label":local_label(site,ALIASES[region][0])} if region in ALIASES else case
        if region in SEO_METRO_KEYS:item={**item,"label":evidence_label(site,ALIASES[region][0] if region in ALIASES else case["label"]),"named":bool(public_place(site))}
        if region in ISLAND_LABELS and case["post"] in ISLAND_LABELS[region]:
            item={**item,"label":ISLAND_LABELS[region][case["post"]]}
        groups[region].append(item)
        for kind,items in matches.items():
            filtered=list(dict.fromkeys(items))
            groups[region+"-"+kind].append({**item,"materials":filtered,"photo":case["photo"] if len(case["materials"])==1 else ""})

# Reviewed first-party archive titles that predate the structured siteTitle field.
# Only body-reviewed flooring articles with a clear city in the original title.
# Fixed safe locality labels avoid guessing from product/contractor names and do
# not copy the raw title (which can contain private addresses).
LEGACY_METRO_LOCATIONS = {
    "222112109814": "경기 시흥시 은행동 대우푸르지오4차", # 원문 32평형, 별도 게시글
    "222798228271": "경기 김포시 풍무동",
    "222498569754": "경기 남양주시 진접읍",
    "222209990900": "경기 파주시 교하 산내마을3단지",
    "221991363279": "경기 부천시 중동 팰리스카운티",
    "221690798382": "경기 화성시 새솔동 화성송산그린시티대방노블랜드",
    "221638308953": "경기 화성시 새솔동 화성송산그린시티대방노블랜드",
    "221620946531": "경기 가평군 가평읍 단독주택",
    "221572019259": "경기 양평군 단독주택",
    "221566617607": "경기 부천시 위브더스테이트",
    "221556576053": "경기 용인시 기흥구",
    "221487924084": "경기 부천시 빌라",
    "221361209821": "경기 부천시",
    "221183382042": "경기 부천시 내동",
    "221162153714": "경기 용인시 수지구 성복동",
    "221062287848": "경기 군포시 사무실",
    "221056438032": "경기 의왕시",
    "221055848467": "경기 부천시",
    "221053225701": "경기 의왕시",
    "221028972094": "경기 파주시 단독주택",
    "220907197579": "경기 의왕시",
    "220902249181": "경기 군포시",
}

def archive_site(post,row):
    site=str(row.get("siteTitle") or "").strip()
    # Structured location always wins; do not override a conflicting city.
    if not area_for(site)[0] and row.get("category")=="마루 시공" and row.get("bodyChecked") is True:
        return LEGACY_METRO_LOCATIONS.get(post,site)
    return site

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
        site=archive_site(post,row)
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
            # Other genuine installation articles have a public regional source,
            # even when the flooring comparison catalogue does not cover them.
            # Keep these in a compact original-blog directory, not in flooring
            # model counts, product filters or duplicate photo cards.
            extra_type = None
            if row.get("category") == "벽장재" or row.get("bodyReviewStatus") == "비교 대상 외 · 벽장재":
                extra_type = "벽장재"
            elif row.get("bodyReviewStatus") == "비교 대상 외 · 데코타일":
                extra_type = "데코타일"
            elif row.get("bodyReviewStatus") == "비교 대상 외 · 장판":
                extra_type = "장판"
            if area and extra_type and (row.get("bodyChecked") is True or row.get("category") == "벽장재"):
                label = zone[1] if zone else area_label
                for region in region_keys(area,zone,site):
                    supplemental[region].append({"post":post,"label":local_label(site, label),"status":"원문 시공사례","kind":extra_type})
                continue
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
            allowed_status={None,"검토 필요 · 제품 식별 불충분","검토 필요 · 규격 불일치","검토 필요 · 규격 미확인","검토 필요 · 모델 미확인","검토 필요 · 복합 시공","검토 필요 · 제목·본문 제품 불일치","검토 필요 · 규격·시공 제품 구분"}
            if not historic and area and row.get("category")=="마루 시공" and status in allowed_status:
                label=zone[1] if zone else area_label
                record={"post":post,"label":local_label(site,label),"materials":[],"photo":photos.get(post,""),"source_only":True}
                for region in region_keys(area,zone,site):
                    item={**record,"label":local_label(site,ALIASES[region][0])} if region in ALIASES else record
                    if region in SEO_METRO_KEYS:item={**item,"label":evidence_label(site,ALIASES[region][0] if region in ALIASES else label),"named":bool(public_place(site))}
                    if region in ISLAND_LABELS and post in ISLAND_LABELS[region]:
                        item={**item,"label":ISLAND_LABELS[region][post]}
                    source_only[region].append(item)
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

def locality_index(page, slug):
    """Link place names to existing case cards, using their public post IDs."""
    districts = {
        "223912148381": "팔달구", "224230023226": "영통구 망포동",
        "223548154037": "권선구 권선동", "223441433163": "권선구 권선동",
        "223353468080": "장안구 정자동", "223138223775": "장안구 이목동",
        "223509048362": "장안구 영화동", "223929509588": "영통구 매탄동",
        "223886189197": "권선구 입북동",
    }
    links = {}
    def mark(match):
        card = match.group()
        post_match = re.search(r'chonginmaru/(\d+)', card)
        title_match = re.search(r'<h3>([^<]+) 마루 시공사례</h3>', card)
        if not post_match or not title_match:
            return card
        post, title = post_match[1], title_match[1]
        if slug == "suwon" and post in districts:
            location = districts[post]
            original = title
            parts = title.removeprefix("수원 ").split()
            if parts and parts[0] == location.split()[-1]:
                parts.pop(0)
            title = " ".join(["수원", location, *parts])
            card = card.replace(original+" 마루 시공사례", title+" 마루 시공사례")
        elif "판교" in title:
            location = "판교"
        else:
            places = re.findall(r'(?:^|\s)([가-힣0-9]+(?:구|동|읍|면|리))(?=\s|$)', title)
            location = " ".join(places[:2]) if places else title
        anchor = "site-"+post
        if location == "판교" and slug in {"bundang", "seongnam"} and location not in links:
            anchor = "pangyo"
        links.setdefault(location, anchor)
        return card.replace("<article>", f'<article id="{anchor}">', 1)
    page = re.sub(r'<article>.*?</article>', mark, page, flags=re.S)
    if not links:
        return page
    directory = " · ".join(f'<a href="#{anchor}">{name}</a>' for name,anchor in links.items())
    if slug == "gyeonggi":
        directory = '<a href="/cases/bundang/#pangyo">판교</a> · ' + directory
    heading = '<h2 class="case-heading">시공사례</h2>'
    expanded = " open" if slug == "suwon" else ""
    return page.replace(heading, heading+f'<details{expanded}><summary>구·동·단지별 시공사례 찾기</summary><p>{directory}</p></details>',1)

# Original public blog body and official creator's pinned comment reviewed 2026-12-29.
# Regional editorial records only: never change live catalogue, approvals or prices.
SIHEUNG_VERIFIED_DETAILS = {
    "223628767101": [("네스트 미네랄마루 아크로", "405 × 810 × 8.2 mm")],
    "223145378471": [("구정마루 파켓 더 헤리티지 다크월넛", "190 × 1900 × 10.5 mm")],
    "222963622668": [("구정 강마루 부분 보수 (배관 누수, 세부 모델 미확인)", "")],
    "221736144922": [("구정 쉐브론 브러쉬 티크러스틱", ""), ("구정 프라하 비잔틴브라운", "")],
    "221008453579": [("노바디자인플로링 강마루 내추럴티크", "")],
    "222112109814": [("동화 나투스진 그란데 헤이즈그레이 JG2003 (32평형)", "325 × 810 × 7 mm")],
    "222032022955": [("동화 나투스진 그란데 헤이즈그레이 (44평형)", "")],
    "221982311698": [("노바 강마루 그레이워시오크", ""), ("아트월: 동화 디자인월 트라버틴2 325", "")],
}
SIHEUNG_VERIFIED_LABELS = {
    "222914131682": "시흥 포동 태산 아파트",
    "221736144922": "시흥 정왕동 배곧신도시 단독주택",
    "221008453579": "시흥 장현동 유호N플러스빌",
}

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
    if not is_cross and parent in PRIORITY_KEYS|SEO_METRO_KEYS:title=f"{label} 마루 시공·견적 상담 | 청인마루"
    description = f"{label} 마루 시공사례, 사용 제품과 실제 현장 사진을 만나보세요. 인천 송도 청인마루 전시장 및 출장 시공 상담."
    if is_cross:description=f"{label} 시공사례와 제품을 살펴보세요. 마루 색상 비교 및 시공 견적 상담은 인천 송도 청인마루."
    if parent in PRIORITY_KEYS and not is_cross:description=f"{label} 마루 시공을 알아보고 계신가요? 청인마루의 지역 시공사례를 살펴보고 강마루·원목마루 등 제품 비교와 견적을 상담하세요. 전시장은 인천 송도에 있습니다."
    existing={c["post"] for c in cases}
    sources=[c for c in source_only if c["post"] not in existing]
    cases=[*cases,*sources]
    if slug in {"siheung", "gyeonggi"}:
        cases=[{**c, "materials": SIHEUNG_VERIFIED_DETAILS.get(c["post"], c["materials"]),
                "label": SIHEUNG_VERIFIED_LABELS.get(c["post"], c["label"])}
               for c in cases]
    supplemental=[c for c in supplemental if c["post"] not in {x["post"] for x in cases}]
    # Lead with real published photographs, retaining every source link and schema entry.
    cases=sorted(cases,key=lambda c:(not bool(c.get("photo")),not bool(c.get("named"))) if parent in SEO_METRO_KEYS else (not bool(c.get("photo")),))
    if parent in SEO_METRO_KEYS:
        if is_cross:
            description=f"{label} 실제 시공사진과 사용 제품을 비교하고 출장 시공 견적을 상담하세요. 인천 송도 청인마루 전시장에서 실물 제품을 비교할 수 있습니다."
        else:
            description=f"{region_title} 아파트·주택 마루 시공사례를 살펴보고 강마루·원목마루·타일형 마루를 비교해 보세요. 청인마루는 {region_title} 시공 견적을 상담하며, 전시장은 인천 송도에 있습니다."
    # Public titles and descriptions are written for customers, not reporting.
    regional_page=parent in {"seoul","gyeonggi","chungcheong",*ALIASES,*CHUNG_ZONES,*[s for s,_,_ in (*SEOUL,*METRO,*PROVINCES)]}
    # Group identical public complex labels, preserving distinct posts and materials.
    # Never assume generic residences or a shared building name are the same household.
    case_groups=[]
    known={}
    for c in cases:
        key=c["label"] if regional_page and not is_cross and any(name.replace(" ","") in c["label"].replace(" ","") for name in PUBLIC_COMPLEXES) else None
        if key and key in known:known[key].append(c)
        else:
            group=[c];case_groups.append(group)
            if key:known[key]=group
    cases=[c for group in case_groups for c in group]
    # The exact item count remains in structured ItemList data.
    focused = parent in FOCUS_REGIONS and (not is_cross or cross[1] in FOCUS_TYPES)
    subject=label if is_cross else region_title+" 마루"
    if regional_page and cases:
        title=f"{subject} 시공사례 · 견적 상담 | 청인마루"
        description=f"{subject} 시공사진과 사용 제품을 살펴보고 견적을 상담해 보세요. 인천 송도 전시장에서 제품을 직접 비교할 수 있습니다."
    if focused and cases and parent != "incheon":
        title=f"{subject} 시공업체 청인마루 | 시공사례·견적 상담"
        description=f"{subject} 시공을 상담하는 청인마루입니다. 실제 시공사례와 제품을 살펴보세요. 인천 송도 전시장은 방문 예약제로 운영합니다."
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
    if regional_page:
        data["@graph"][3].update({"@id":canonical+"#service","url":canonical,"serviceType":(label if is_cross else "마루 시공"),"mainEntityOfPage":{"@id":canonical+"#page"}})
        data["@graph"][2]["sameAs"].append("https://pf.kakao.com/_xkcwEn")
    if focused:
        page, listing, business, service = data["@graph"]
        page.update({"isPartOf":{"@id":WEBSITE},"about":{"@id":canonical+"#service"},
                     "breadcrumb":{"@id":canonical+"#breadcrumb"}})
        service.update({"@id":canonical+"#service","url":canonical,
                        "serviceType":(TYPE_LABELS[cross[1]] if is_cross else "마루 시공"),
                        "name":subject+" 시공 및 견적 상담",
                        "mainEntityOfPage":{"@id":canonical+"#page"}})
        if "https://pf.kakao.com/_xkcwEn" not in business["sameAs"]:
            business["sameAs"].append("https://pf.kakao.com/_xkcwEn")
        business["hasMap"]="https://naver.me/FSvJyU48"
        crumbs=[("청인마루",BASE+"/"),("지역별 시공사례",url("incheon"))]
        if parent!="incheon" and (is_cross or parent in ALIASES or parent in CHUNG_ZONES or parent in {s for s,_,_ in METRO}):
            if parent in ALIASES or parent in {s for s,_,_ in METRO}:crumbs.append(("경기",url("gyeonggi")))
            if parent in CHUNG_ZONES:crumbs.append(("충청권",url("chungcheong")))
            if is_cross:crumbs.append((region_title,url(parent)))
        if canonical!=crumbs[-1][1]:crumbs.append((subject+" 시공사례",canonical))
        data["@graph"].append({"@type":"BreadcrumbList","@id":canonical+"#breadcrumb",
            "itemListElement":[{"@type":"ListItem","position":i,"name":n,"item":u} for i,(n,u) in enumerate(crumbs,1)]})
        listing["description"]=f"{subject} 시공사례 및 사용 제품"
    # External public evidence is relevant to the exact area, never a fabricated local office or review.
    references=[]
    if parent in {"seoul","seoul-songpa"} and not is_cross:
        references=[("숨고 서울 송파구 시공사례","https://soomgo.com/portfolio/detail/690869d4d16fbb3fbe96a6a5")]
    elif parent in {"incheon","songdo","yeonsu"} and not is_cross:
        references=[("오늘의집 고객 시공후기","https://contents.ohou.se/contents/card_collections/21863705"),("숨고 송도 시공사례","https://soomgo.com/portfolio/detail/690869dcd16fbb3fbe96bdd8")]
    if focused:
        if parent=="seoul":
            if not is_cross or cross[1]=="engineered":
                references=[EXTERNAL_SEOUL]
            if not is_cross or cross[1]=="hardwood":
                references.append(EXTERNAL_SEOUL_WOOD)
        if parent=="incheon" and not is_cross:
            references.append(EXTERNAL_SONGDO)
        if parent=="bucheon":
            if not is_cross or cross[1]=="hardwood":
                references.extend([("부천 상동 다정한마을 원목마루 시공 영상","https://www.youtube.com/watch?v=q_SZQSJ4FV4")])
            if not is_cross or cross[1]=="engineered":
                references.extend([("부천 중동 꿈마을 동아아파트 타일형 강마루 시공 영상","https://www.youtube.com/watch?v=GabChQGiuXs")])
            if not is_cross:
                references.append(("부천 상동 진달래마을 노바 플로 시공 영상","https://www.youtube.com/watch?v=sfduvzX0Fm8"))

    external_links="".join(f' · <a href="{escape(href,quote=True)}">{escape(name)}</a>' for name,href in references)
    if references:
        data["@graph"][2]["subjectOf"]=[{"@type":"WebPage","name":name,"url":href} for name,href in references]
    extra=""
    if supplemental:
        extra='<section><details><summary>블로그 시공사례 더 보기</summary><ul>'+''.join(f'<li><a href="https://blog.naver.com/chonginmaru/{c["post"]}">{escape(c["label"] + (" " + c["kind"] if c.get("kind") else ""))} 시공사례</a></li>' for c in supplemental)+'</ul></details></section>'
    cards=[]
    for c in cases:
        post=c["post"]
        products="".join(f"<li>{escape(name)}"+(f" <span>{escape(spec)}</span>" if spec else "")+"</li>" for name,spec in c["materials"])
        photo=c.get("photo","")
        if slug in {"gyeonggi", *[s for s,_,_ in METRO], *ALIASES}:
            regional_photo = f"images/regional-cases/{post}.webp"
            if (Path(__file__).resolve().parents[1] / regional_photo).is_file():
                photo = "/" + regional_photo
            local_materials = {'223548154037': '네스트 미네랄마루 아크로', '223441433163': '네스트 미네랄마루 아크로', '223353468080': '네스트 미네랄마루 세일트', '223929509588': '네스트 미네랄마루 아크로'}
            if slug in {"gyeonggi", "suwon", "siheung"} and not products and post in local_materials:
                products = f"<li>{escape(local_materials[post])}</li>"
        image=f'<img src="{escape(photo,quote=True)}" alt="{escape(c["label"])} 시공사례 사진" loading="lazy" decoding="async" width="400" height="250">' if photo else ""
        details=f"<ul>{products}</ul>" if products else ""
        # Explicitly distinguish editorial title from a confirmed material.
        # These three public Suwon posts lack a verified catalogue mapping.
        suwon_source_topics = {
            "223912148381": "화이트 인테리어 마루 시공",
            "223138223775": "구정 모던강 관련 밝은 마루 시공",
            "223886189197": "네스트 미네랄마루 문스톤 관련 시공",
        }
        if slug in {"suwon","gyeonggi"} and not products and post in suwon_source_topics:
            details=f"<p>블로그 글 주제: {escape(suwon_source_topics[post])} (세부 제품은 원문 확인)</p>"
        cards.append(f'<article>{image}<h3>{escape(c["label"])} 마루 시공사례</h3>{details}<a href="https://blog.naver.com/chonginmaru/{post}">{"블로그 시공사례 보기" if c.get("source_only") else "시공사례 자세히 보기"}</a>{case_video_link(slug,post)}</article>')
    offset=0
    grouped_cards=[]
    for group in case_groups:
        current=cards[offset:offset+len(group)]
        offset+=len(group)
        if len(current)==1:grouped_cards.append(current[0])
        else:grouped_cards.append('<div class="case-group">'+current[0]+f'<details class="case-more"><summary>같은 단지의 다른 게시글 {len(current)-1}건</summary>'+''.join(current[1:])+'</details></div>')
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
    evidence_faq=""
    if focused:
        examples=[]
        # Exact known public portfolio descriptions, paired with the matching post.
        # Do not promote these into product catalogue matches or verified counts.
        case_ids={c["post"] for c in cases}
        for selected_id, name in HOMEPAGE_EVIDENCE.get(parent,[]):
            if not is_cross and selected_id in case_ids:
                examples.append((selected_id,name))
        used={post for post,_ in examples}
        used_labels=set()
        for c in cases:
            if len(examples)>=3:break
            if c["post"] in used or not c.get("materials") or c["label"] in used_labels:continue
            examples.append((c["post"],c["label"]+" · "+c["materials"][0][0]))
            used.add(c["post"]);used_labels.add(c["label"])
        examples_html=" · ".join(f'<a href="https://blog.naver.com/chonginmaru/{post}">{escape(name)}</a>' for post,name in examples)
        if examples_html:
            evidence_faq=f'<details><summary>{escape(subject)} 대표 시공사례</summary><p>{examples_html}</p></details>'
        if is_cross and cross[1]=="hardwood":
            guide="원목마루는 제품별 원목 단판 두께, 전체 두께, 폭·길이, 표면 마감과 바닥 조건을 함께 비교해 주세요. 사진 색상과 실물은 다를 수 있으므로 예약 상담 시 샘플을 확인할 수 있습니다."
        elif is_cross:
            guide="강마루는 우드형·타일형과 판 폭, 길이, 전체 두께를 비교하고 기존 바닥재 철거 여부, 수평 상태, 문틀·걸레받이 마감 범위를 견적 전에 확인해 주세요."
        else:
            guide=f"{region_title} 현장의 아파트명 또는 주택 유형, 실제 시공 면적, 기존 바닥재와 교체 범위, 희망 마루 제품을 알려주시면 출장 시공 견적을 상담할 수 있습니다."
        evidence_faq+=f'<details><summary>{escape(subject)} 견적 비교 시 확인할 항목은?</summary><p>{escape(guide)} <a href="/maru-color/">제품 색상·규격 비교</a></p></details>'
    if focused and not is_cross:
        nav += '<p><strong>벽장재 시공사례</strong> <a href="/cases/walls/">벽장재 모음</a> · <a href="/cases/signiwall/">동화 시그니월</a></p>'
    if regional_page and not is_cross and priority_chips:
        nav=priority_chips+nav
        priority_chips=""
    schema=json.dumps(data,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    page = f'''<!doctype html>
{MARK}
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title><meta name="description" content="{escape(description,quote=True)}">
<link rel="canonical" href="{canonical}"><meta name="robots" content="index,follow">
<meta property="og:title" content="{escape(title,quote=True)}"><meta property="og:description" content="{escape(description,quote=True)}"><meta property="og:url" content="{canonical}"><meta property="og:type" content="website">{'<meta property="og:site_name" content="청인마루"><meta property="og:locale" content="ko_KR">' if focused else ''}
<script type="application/ld+json">{schema}</script>
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#faf7f2;color:#12100e;font-family:Pretendard,system-ui,sans-serif;line-height:1.7;word-break:keep-all}}main,header,footer{{max-width:1050px;margin:auto;padding:24px clamp(16px,4vw,48px)}}header,footer{{border-bottom:1px solid #ddd2c1}}a{{color:#1a3026;text-underline-offset:4px}}h1,h2,h3{{line-height:1.35}}h1{{font-size:clamp(30px,5vw,44px);margin:18px 0}}h3{{margin:0 0 12px;font-size:17px}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));gap:16px}}article{{background:#fff;border:1px solid #e6d8be;padding:20px;border-radius:12px;overflow-wrap:anywhere}}article img{{width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;border-radius:8px;margin-bottom:12px}}article ul{{padding-left:20px}}article span{{display:block;color:#54483c;font-size:14px}}.cta{{display:inline-block;background:#1a3026;color:white;padding:11px 18px;border-radius:8px;text-decoration:none}}.region{{padding:14px 0;border-bottom:1px solid #ddd2c1}}details{{border-bottom:1px solid #ddd2c1;padding:14px 0}}summary{{cursor:pointer;font-weight:700}}.muted{{color:#54483c}}.chips{{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}}.chips a{{text-decoration:none;border:1px solid #ddd2c1;border-radius:7px;background:white;padding:5px 11px;font-size:14px;white-space:nowrap}}.chips a[aria-current]{{background:#1a3026;color:white;border-color:#1a3026}}.region{{padding:8px 0 12px}}.region details{{padding:8px 0;border:0}}.region details details{{border-bottom:1px solid #ddd2c1}}.region p{{margin:8px 0}}.case-heading{{margin:20px 0 10px}}{".case-group{min-width:0;display:flex;flex-direction:column;gap:8px}.case-more{padding:8px 10px;border:1px solid #ddd2c1;border-radius:8px}.case-more summary{font-size:14px}.case-more article{margin-top:10px}" if any(len(g)>1 for g in case_groups) else ""}
</style></head><body>
<header><a href="/">청인마루</a> / <a href="/#portfolio">전체 시공사례</a> / {escape(label)}</header>
<main><h1>{escape(label)}{" 시공사례" if is_cross else " 마루 시공사례"}</h1><p>{escape(description)}</p>
<p><a class="cta" href="/#contact">견적·전시장 방문 상담</a> <a href="/maru-color/">마루 색상 및 규격 비교</a></p>
<nav class="region" aria-label="지역별 시공사례"><div class="chips">{primary_chips}</div>{priority_chips}{f'<div class="chips">{local_chips}</div>' if local_chips else ''}<details><summary>지역·브랜드·제품별 시공사례</summary>{nav}</details></nav>
<section><h2 class="case-heading">시공사례</h2>
<div class="grid">{''.join(grouped_cards)}</div></section>{extra}
<section><h2>마루 시공 상담 안내</h2>{evidence_faq}
<details open><summary>마루를 직접 비교할 수 있나요?</summary><p>인천 송도 전시장에서 실물 샘플을 확인할 수 있습니다. 방문 전 예약이 필요합니다.</p></details>
<details open><summary>시공 비용은 어떻게 확인하나요?</summary><p>제품, 실제 시공 면적, 철거 여부와 바닥 상태에 따라 달라집니다. 현장 정보와 원하는 제품을 알려주시면 상담할 수 있습니다.</p></details>
<details open><summary>전시장 주소와 상담 시간은?</summary><p>인천광역시 연수구 송도미래로 30, E동 1505호. 평일 10:00~17:00, 방문 예약 필수, 주말 예약제. <a href="tel:0322106268">032-210-6268</a></p></details></section>
</main><footer><a href="/">공식 홈페이지</a> · <a href="https://blog.naver.com/chonginmaru">공식 블로그</a> · <a href="https://naver.me/FSvJyU48">전시장 지도</a>{external_links}</footer></body></html>
'''

    if not is_cross and (slug in SEO_METRO_KEYS or slug in {s for s, _, _ in REGIONS} or slug == "incheon"):
        return locality_index(page, slug)
    return page


# Verified public third-party sources. Do not copy ratings or invent local offices.
REVIEW_SONGDO = "https://contents.ohou.se/contents/card_collections/21863705"
DAANGN_PUBLIC = "https://www.daangn.com/kr/local-profile/%EC%B2%AD%EC%9D%B8%EB%A7%88%EB%A3%A8-%EC%86%A1%EB%8F%84%EB%A7%88%EB%A3%A8%EC%A0%84%EC%8B%9C%EC%9E%A5-jswtfbd91yr9/"
SOOMGO_PUBLIC = "https://soomgo.com/profile/users/7104625?from=portfolio_detail"
SOOMGO_GUNPO = "https://soomgo.com/portfolio/detail/690869d5d16fbb3fbe96aa73?from=portfolio_detail"
IDENTITY_FIELDS = ["@type","@id","name","url","image","telephone","address","hasMap","areaServed","sameAs","openingHoursSpecification","description"]

def public_business_identity(root):
    html=(root/"index.html").read_text(encoding="utf-8")
    for raw in re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>',html):
        node=json.loads(raw)
        if node.get("@id")==ORG and node.get("@type")=="HomeAndConstructionBusiness":
            return {field:node[field] for field in IDENTITY_FIELDS if field in node}
    raise ValueError("Public homepage business identity missing")

# A service area is not an office or proof of a completed project.
INCHEON_AREAS = (
    ("ganghwa","강화군","강화"), ("ongjin","옹진군","옹진군"),
    ("geomdan","검단구","검단"), ("gyeyang","계양구","계양구"),
    ("namdong","남동구","남동구"), ("michuhol","미추홀구","미추홀구"),
    ("bupyeong","부평구","부평"), ("cheongna","서해구","청라"),
    ("yeonsu","연수구","연수구"), ("yeongjong","영종구","영종"),
    ("jemulpo","제물포구","제물포구"),
)
CAPITAL_AREAS = {
    "incheon": INCHEON_AREAS,
    "seoul": tuple((s, name, name) for s,name,_ in SEOUL),
    "gyeonggi": tuple((s, name.removeprefix("경기 ")+("군" if s in {"gapyeong","yangpyeong","yeoncheon"} else "시"), name)
                       for s,name,_ in METRO),
}

def service_directory(html, slug):
    """Link a published city page or an exact local card. Otherwise offer consultation only."""
    if slug not in CAPITAL_AREAS or 'id="service-areas"' in html:
        return html
    pages=set(re.findall(r'href="/cases/([a-z0-9-]+)/"',html))
    anchors={}
    for anchor, title in re.findall(r'<article id="(site-\d+)">(?:<img [^>]+>)?<h3>([^<]+) 마루 시공사례</h3>',html):
        anchors.setdefault(title.split()[0],anchor)
        # The public Songrim-dong post predates Incheon's July 2026 district change.
        if slug=="incheon" and anchor=="site-223137662911" and "송림동" in title.split():
            anchors["제물포구"]=anchor
    linked, other = [], []
    for key, name, label in sorted(CAPITAL_AREAS[slug],key=lambda row:row[1]):
        href = "/cases/"+key+"/" if key in pages else "#"+anchors[label] if label in anchors else ""
        if not href:
            other.append(name)
            continue
        if key=="cheongna":
            name+="(청라)"
        if key=="jemulpo" and href.startswith("#"):
            name+="(송림동)"
        linked.append(f'<a href="{href}">{name}</a>')
    heading={"incheon":"전국 시공 안내와 인천 군·구별 사례","seoul":"서울 구별 시공사례와 출장 상담","gyeonggi":"경기도 시·군별 시공사례와 출장 상담"}[slug]
    info=f'<details id="service-areas"><summary>{heading}</summary>'
    if slug=="incheon":
        regions=[("seoul","서울"),("gyeonggi","경기"),("gangwon","강원"),("chungcheong","충청권"),
                 ("daejeon","대전"),("sejong","세종"),("jeonbuk","전북"),("jeonnam","전남"),
                 ("gyeongbuk","경북"),("gyeongnam","경남")]
        refs=" · ".join(f'<a href="/cases/{key}/">{name}</a>' for key,name in regions if key in pages)
        info+='<p>청인마루는 서울·경기·인천 전 지역을 비롯해 전국에서 마루와 벽장재를 시공합니다. 부산·대구·울산·광주·제주 등 다른 지역도 현장 주소로 출장 일정과 비용을 문의해 주세요.</p>'
        info+=f'<p>인천 외 지역의 시공사례 · {refs}</p>'
    if linked:
        info+='<p>지역별 시공사례 · '+" · ".join(linked)+'</p>'
    if other:
        info+='<p>'+" · ".join(other)+' 지역도 출장 시공을 상담하실 수 있습니다.</p>'
    info+='<p>현장 위치와 시공 면적, 기존 바닥 사진, 희망 일정을 알려주시면 철거 여부와 실측 일정을 함께 확인합니다. <a href="/#contact">출장 견적 문의</a></p></details>'
    marker='<h2 class="case-heading">시공사례</h2>'
    if html.count(marker)!=1:
        raise ValueError("Missing case directory: "+slug)
    return html.replace(marker,marker+info,1)


def case_images(html, nodes, page):
    """Use only a photograph already on the same article as the cited Naver post."""
    photos={}
    for card in re.findall(r'<article\b[^>]*>.*?</article>',html,re.S):
        photo=re.search(r'<img src="(/images/(?:regional-cases|portfolio)/[A-Za-z0-9_.-]+)"',card)
        post=re.search(r'href="(https://blog\.naver\.com/chonginmaru/\d+)"',card)
        if photo and post:
            photos[post[1]]=BASE+photo[1]
    listing=next(n for n in nodes if n.get("@type")=="ItemList")
    images=[]
    for row in listing.get("itemListElement",[]):
        src=photos.get(row.get("url"))
        if src:
            row["image"]=src
            images.append(src)
    if images:
        page["primaryImageOfPage"]={"@type":"ImageObject","url":images[0]}
        return images[0]
    return None


# Reviewed public area names only. A place drops out of the lead if its card is removed.
CASE_PLACES = {
    "seoul":"강남구 서초구 송파구 강서구 마포구", "gyeonggi":"수원 시흥 용인 김포 안양 광명 양평",
    "incheon":"송도 청라 검단 부평 영종", "suwon":"영통구 권선구 팔달구 장안구",
    "siheung":"조남동 정왕동 배곧신도시 장곡동 은행동 장현동 죽율동 포동 신천동", "yongin":"삼가동 모현읍 상현동 고기동",
    "gimpo":"고촌읍 월곶면 운양동 풍무동", "yangpyeong":"개군면 강하면 단월면 옥천면",
    "anyang":"평촌동 안양동 비산동 관양동", "gwangmyeong":"소하동 철산동",
    "cheonan":"목천읍 용곡동", "cheongju":"방서동 송절동 미원면 내수읍",
    "dongtan":"반송동 장지동 청계동", "bundang":"판교원마을5단지 운중동 정자동 수내동",
    "seongnam":"운중동 정자동 수내동", "hwaseong":"장지동 새솔동 반송동 우정읍",
    "bucheon":"춘의동 약대동 범박동 소사본동", "goyang":"행신동 고양동 향동동 원흥동",
    "paju":"동패동 탄현면 목동동", "pyeongtaek":"칠원동 비전동", "ansan":"고잔동 초지동",
    "namyangju":"호평동 다산동 수동면 화도읍", "seoul-gangnam":"청담동 삼성동 신사동 개포동",
    "seoul-seocho":"우면동 서초동 반포동", "seoul-mapo":"서교동 공덕동",
    "ganghwa":"길상면 화도면 선원면", "yeongjong":"운남동 운서동 하늘도시 마시안해변",
    "gapyeong":"청평면", "anseong":"일죽면", "gunpo":"당정동", "uiwang":"내손동",
    "dongducheon":"송내동 지행동",
    "seoul-gangseo":"마곡동 내발산동 가양동 화곡동",
}


def enrich_public_evidence(html, slug, identity):
    # Keep original cards, navigation and styles untouched.
    match=re.search(r'<script type="application/ld\+json">([\s\S]*?)</script>',html)
    if not match:
        raise ValueError("Missing regional schema: "+slug)
    graph=json.loads(match.group(1))
    nodes=graph["@graph"]
    company=next(x for x in nodes if x.get("@id")==ORG)
    company.update(identity)
    service=next(x for x in nodes if x.get("@type")=="Service")
    page=next(x for x in nodes if x.get("@type")=="CollectionPage")
    service.setdefault("@id",page["url"]+"#service")
    service.setdefault("url",page["url"])
    page.setdefault("about",{"@id":service["@id"]})
    image=case_images(html,nodes,page)
    refs=[]
    if slug in {"incheon","seoul","gyeonggi"}:
        refs=[("오늘의집 송도 고객 시공 후기",REVIEW_SONGDO),
              ("당근 청인마루 업체 정보 및 방문 후기",DAANGN_PUBLIC),
              ("숨고 청인마루 업체 프로필",SOOMGO_PUBLIC)]
    if slug in {"gyeonggi","gunpo"}:
        refs.append(("숨고 경기 군포시 강마루 시공사례",SOOMGO_GUNPO))
    if refs:
        # A testimonial is not a local case count or an aggregate rating.
        sources=company.setdefault("subjectOf",[])
        existing={x.get("url") for x in sources}
        sources.extend({"@type":"WebPage","name":name,"url":url} for name,url in refs if url not in existing)
    encoded=json.dumps(graph,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    html=html[:match.start(1)]+encoded+html[match.end(1):]
    if image and 'property="og:image"' not in html:
        marker='<meta property="og:type" content="website">'
        html=html.replace(marker,marker+f'<meta property="og:image" content="{image}">',1)
    extra=""
    if slug in SEO_METRO_KEYS or slug in {"chungcheong","incheon",*CHUNG_ZONES}:
        extra='<details><summary>출장 실측과 시공은 어떻게 진행하나요?</summary><p>지역, 실제 시공 면적, 원하는 제품, 기존 바닥 사진을 알려주시면 예상 견적을 상담합니다. 예약한 현장 실측 후 자재와 시공 범위, 일정을 확인합니다. <a href="/#process">시공 절차 보기</a> · <a href="/#contact">상담 문의</a></p></details>'
    if refs:
        extra+='<details><summary>실제 시공 후기와 외부 업체 정보</summary><p>'+" · ".join(f'<a href="{escape(url,quote=True)}">{escape(name)}</a>' for name,url in refs)+'</p></details>'
    marker='<section><h2>마루 시공 상담 안내</h2>'
    if extra and '출장 실측과 시공은 어떻게 진행하나요?' not in html and '실제 시공 후기와 외부 업체 정보' not in html:
        if html.count(marker)!=1:
            raise ValueError("Consultation section missing: "+slug)
        html=html.replace(marker,marker+extra,1)
    return enrich_regional_discovery(service_directory(html,slug), slug)


REGIONAL_DISCOVERY = {"seoul","gyeonggi","suwon","siheung","yongin","gimpo","yangpyeong","anyang","gwangmyeong","cheonan","cheongju","bucheon","dongtan","bundang","seongnam","hwaseong","pyeongtaek","goyang","paju","namyangju","hanam","asan","chungbuk","chungnam","chungcheong","jincheon","chungju","jecheon","daejeon","sejong","ilsan"}
REGIONAL_DISCOVERY.update(s for s,_,_ in (*SEOUL,*METRO,*REGIONS) if s!="seo")
REGIONAL_DISCOVERY.add("incheon")
PRIORITY_EXPOSURE = {"seoul", "gyeonggi", "ganghwa", "yeongjong", *[s for s,_,_ in METRO if s not in {"guri","yeoncheon"}]}
REGIONAL_VIDEOS = {
    "ganghwa":[("강화도 길상면 한옥 노바 블랙라벨 블랑오크 시공 영상","https://www.youtube.com/watch?v=0tda2xplt9k")],
    "paju": [("파주 교하 산내마을3단지 동화 나투스진 그란데 헤이즈그레이 시공 영상","https://www.youtube.com/watch?v=m8qCwmYoPBA")],
    "hwaseong": [("화성 단독주택 네스트 미네랄마루 아크로 시공 영상","https://www.youtube.com/watch?v=22Pl3sMoiDU")],
    "cheongna": [("청라풍경채 동화 돌체내추럴 시공 영상","https://www.youtube.com/watch?v=unCeZ1BN4n4"),
                 ("청라동 단독주택 동화 나투스진 그란데와 헤링본 시공 영상","https://www.youtube.com/watch?v=Cc4NhCKMK-M")],
    "ansan": [("안산 초지동 행복한마을 서해그랑블 구정 브러쉬 헤링본 시공 영상","https://www.youtube.com/watch?v=ttgf-6tclx4")],
    "pyeongtaek": [("평택 단독주택 구정 마뷸러스 뮤즈 모로칸크림과 노바 플로 애프터눈오크 시공 영상","https://www.youtube.com/watch?v=JmqWLhqkMBE")],
    "gimpo": [("김포 양촌읍 단독주택 원목마루 시공 영상","https://www.youtube.com/watch?v=OiSBjcWE410"),("김포 운양동 단독주택 헤링본 시공 영상","https://www.youtube.com/watch?v=7Q98rujw3t0")],
    "yongin": [("용인 수지 성복역롯데캐슬클라시엘 원목마루 시공 영상","https://www.youtube.com/watch?v=FsHxw7De4lo")],
    "anyang": [("안양 동안구 은하수신성 노바 테라스 스퀘어 시공 영상","https://www.youtube.com/watch?v=2eFjSPU5ErI"),("안양 관양동 평촌 아크로타워 노바 테라스 시공 영상","https://www.youtube.com/watch?v=cXJ5546Ygv4")],
    "gwangmyeong": [("광명 동화 진 그란데·시그니월 이모션블랑 시공 영상","https://www.youtube.com/watch?v=nHSi3jM_AIE")],
}

# Public source evidence manually checked against the official @wonmigood
# channel title/description or pinned creator comment, not search keywords alone.
# Do not count videos as additional completed jobs or infer catalogue dimensions.
ADDITIONAL_REGIONAL_VIDEOS = {
    "suwon": [("수원 팔달구 풍림아파트 마루 시공 영상 (고정댓글 현장 확인)", "CZTJX-Mvpz0")],
    "siheung": [("시흥 장현동 청구아파트 노바 그레이워시오크·동화 디자인월 트라버틴2 시공 영상", "x2i9fVyZXGM")],
    "gunpo": [("군포 동아아파트 동화 나투스진 테라 캐러멜 시공 영상", "FXMTxkJL2mI")],
    "yongin": [("용인 종합운동장 개선사업 노바 강마루 시공 영상", "udn7QBoZGfs")],
    "hwaseong": [("화성 송산그린시티 단독주택 모델하우스 마루 영상", "MLRY1b9NU8s")],
    "bucheon": [
        ("부천 상동 진달래써미트빌 마루 시공 영상", "5POSoAnAlcI"),
        ("부천 범박동 현대힐스테이트 구정마루 시공 영상", "PVfLnFCzDuA"),
        ("부천 단독주택 네스트 돌마루 흰여울 시공 영상", "gQ2dQ4_M93Y"),
    ],
    "goyang": [("고양 덕양구 원흥동 스터디카페 마루 시공 영상", "6Qd7WZeUTEg")],
    "paju": [("파주 동패동 운정아이파크 광폭 마루 시공 영상", "SN-HWf-N1x4")],
    "yeoju": [("여주 현암동 여주아이파크 헤링본 시공 영상", "iv3dwXfNzyo")],
    "gimpo": [("김포 운양동 단독주택 동화 헤링본 화이트오크 시공 영상", "hmIRwdt0_Qk")],
    "anyang": [
        ("안양 동안구 두산위브 한솔 SB스톤 시공 사례 인터뷰", "nkfeIfUUfhI"),
        ("안양 평촌아크로타워 구정 마뷸러스젠 시공 영상", "OMcA-PBhTAg"),
    ],
    "gwangmyeong": [
        ("광명 KBS우성 네스트 미네랄마루 아크로 시공 영상", "PpNdsG8VOmg"),
        ("광명 푸르지오 노바 플로 시그니처오크 시공 영상", "kfjmq-NUDYY"),
    ],
    "ansan": [("안산 사동 푸르지오 6차 동화마루 시공 영상", "4CWXbsY_emY")],
}
for _region, _videos in ADDITIONAL_REGIONAL_VIDEOS.items():
    REGIONAL_VIDEOS.setdefault(_region, []).extend(
        (name,"https://www.youtube.com/watch?v="+ident) for name,ident in _videos)
# The province overview provides regional video evidence without claiming a new
# case or mislabeling a city; each city keeps its own actual links.
REGIONAL_VIDEOS["gyeonggi"] = list(dict.fromkeys(
    item for region,_,_ in METRO for item in REGIONAL_VIDEOS.get(region,[])))

# Exact matching of public post location AND video context. Where model/size
# differs, direct readers to the video rather than overriding catalogue fields.
CASE_VIDEO_LINKS = {
    "223912148381": ("공식 시공 영상·고정댓글 보기", "CZTJX-Mvpz0"),
    "222993723183": ("공식 시공 영상 보기", "FXMTxkJL2mI"),
    "221982311698": ("공식 시공 영상·고정댓글 보기", "x2i9fVyZXGM"),
    "223477137154": ("공식 시공 영상 보기", "udn7QBoZGfs"),
    "222283335076": ("공식 시공 영상 보기", "FsHxw7De4lo"),
    "221803167191": ("공식 시공 영상 보기", "MLRY1b9NU8s"),
    "221975236053": ("공식 시공 영상 보기", "5POSoAnAlcI"),
    "221805248904": ("공식 시공 영상 보기", "PVfLnFCzDuA"),
    "222196392124": ("공식 시공 영상 보기", "6Qd7WZeUTEg"),
    "222184891330": ("공식 시공 영상 보기", "iv3dwXfNzyo"),
    "222305041392": ("공식 시공 영상 보기", "7Q98rujw3t0"),
    "223580260479": ("공식 시공 영상·인터뷰 보기", "nkfeIfUUfhI"),
}
def case_video_link(slug, post):
    if slug not in {"gyeonggi", *[s for s,_,_ in METRO], *ALIASES} or post not in CASE_VIDEO_LINKS:
        return ""
    label,ident=CASE_VIDEO_LINKS[post]
    return f' · <a href="https://www.youtube.com/watch?v={ident}">{escape(label)}</a>'

def enrich_regional_discovery(html, slug):
    """Connect existing public projects, not new claims or local storefronts."""
    if slug not in REGIONAL_DISCOVERY:
        return html
    m = re.search(r'<script type="application/ld\+json">([\s\S]*?)</script>', html)
    graph = json.loads(m.group(1))
    nodes = graph["@graph"]
    page = next(n for n in nodes if n.get("@type") == "CollectionPage")
    service = next(n for n in nodes if n.get("@type") == "Service")
    listing = next(n for n in nodes if n.get("@type") == "ItemList")
    rows = listing.get("itemListElement", [])
    if not rows:
        return html
    subject_match = re.search(r"<h1>([^<]+) 마루 시공사례</h1>", html)
    if not subject_match:
        raise ValueError("Regional heading missing: "+slug)
    subject = {"ganghwa":"인천 강화도(강화군)","yeongjong":"인천 영종도(영종구)"}.get(slug,subject_match.group(1))
    title = f"{subject} 마루 시공업체 청인마루 | 시공사례·견적 상담"
    # Never claim a photo exists just because a blog post exists.
    desc = f"{subject} 마루 시공과 견적을 상담하는 청인마루입니다. 지역별 공개 시공사례, 사용 제품과 블로그 원문을 확인하세요. 전시장은 인천 송도에 있으며 방문 예약제로 운영합니다."
    present = {part for label in re.findall(r'<h3>([^<]+) 마루 시공사례</h3>',html) for part in label.split()}
    places = [name for name in CASE_PLACES.get(slug,"").split() if name in present]
    if places:
        desc = (f"{subject} 마루 시공업체 청인마루의 {'·'.join(places)} 현장을 소개합니다. "
                "사례별 블로그 원문을 살펴보고 마루 선택과 출장 견적을 상담하세요. 인천 송도 전시장은 예약제로 운영합니다.")
    if slug in PRIORITY_EXPOSURE:
        public_rows = {r["url"]: r for r in rows if re.fullmatch(r"https://blog\.naver\.com/chonginmaru/\d{8,15}", r.get("url", ""))}
        count = len(public_rows)
        photographed = sum(bool(r.get("image")) for r in public_rows.values())
        shown = f"공개 시공사례 게시글 {count}건"
        if photographed:
            shown += f"(이 페이지에서 현장사진 확인 가능한 게시글 {photographed}건 포함)"
        desc = f"청인마루는 {subject} 지역에 출장하여 마루를 시공합니다. {shown}을 연결했습니다."
        if places:
            desc += f" {'·'.join(places)} 등에서 진행한 현장을 확인할 수 있습니다."
        if slug == "suwon":
            desc += " 망포동·매탄동·권선동·입북동·정자동·이목동·영화동 사례를 구별로 찾아볼 수 있습니다."
        desc += " 실제 사진과 블로그 원문을 참고해 견적을 상담하세요. 인천 송도 전시장은 방문 예약제입니다."
        listing["numberOfItems"] = count
        service["description"] = desc
    page["name"], page["description"] = title, desc
    listing["description"] = subject+" 마루 공개 시공사례 및 확인된 사용 제품"
    service["name"] = subject+" 마루 시공 및 견적 상담"
    service["serviceType"] = "마루 시공"
    videos = REGIONAL_VIDEOS.get(slug, [])
    if videos:
        service["subjectOf"] = [{"@type":"WebPage","name":name,"url":href} for name,href in videos]
    encoded = json.dumps(graph, ensure_ascii=False, separators=(",",":")).replace("<","\\u003c")
    html = html[:m.start(1)] + encoded + html[m.end(1):]
    html = re.sub(r"<title>[^<]*</title>", lambda _: "<title>"+escape(title)+"</title>", html, count=1)
    for prop in ('name="description"', 'property="og:title"', 'property="og:description"'):
        value = title if prop == 'property="og:title"' else desc
        html = re.sub(r'<meta '+re.escape(prop)+r' content="[^"]*">', lambda _: '<meta '+prop+' content="'+escape(value,quote=True)+'">', html, count=1)
    if slug in PRIORITY_EXPOSURE or places or slug in ISLAND_LABELS or not any(row.get("image") for row in rows):
        html = re.sub(r"(<main><h1>[^<]+</h1>)<p>[^<]*</p>",lambda m: m[1]+"<p>"+escape(desc)+"</p>",html,count=1)
    # Reference actual list entries only; use post URL exactly as publicly listed.
    if "현장별 시공 내용과 제품은 어디서 확인하나요?" not in html:
        seen, examples = set(), []
        for row in sorted(rows, key=lambda r: " · " not in r.get("name","")):
            name = row.get("name","")
            href = row.get("url","")
            locality = name.split(" 마루 시공사례",1)[0]
            if not name or locality in seen or not re.fullmatch(r"https://blog\.naver\.com/chonginmaru/\d{8,15}",href):
                continue
            seen.add(locality)
            examples.append((name,href))
            if len(examples) == 3:
                break
        links = " · ".join(f'<a href="{escape(href,quote=True)}">{escape(name)}</a>' for name,href in examples)
        video_links = " · ".join(f'<a href="{escape(href,quote=True)}">{escape(name)}</a>' for name,href in videos)
        extra = '<details><summary>현장별 시공 내용과 제품은 어디서 확인하나요?</summary><p>'+links+'</p>'
        if video_links:
            extra += '<p>청인마루 공식 채널의 실제 시공 영상: '+video_links+'</p>'
        extra += '</details>'
        marker = '<section><h2>마루 시공 상담 안내</h2>'
        if html.count(marker) != 1:
            raise ValueError("Consultation marker missing: "+slug)
        html = html.replace(marker,marker+extra,1)
    return html



def group_homepage_cases(root):
    """A single visible card per public blog post, with all product variants retained.
    Keep links and photos in ordinary HTML so crawler and no-JS views agree with
    the existing interactive homepage grouping. Do not merge unrelated records.
    """
    path=root/"index.html"
    html=path.read_text(encoding="utf-8")
    pattern=r"(<!-- SSR:PORTFOLIO:START -->)(.*?)(<!-- SSR:PORTFOLIO:END -->)"
    match=re.search(pattern,html,re.S)
    if not match:
        return False
    block=match[2]
    card_pattern=r'<a class="portfolio-card"[^>]*>.*?</a>'
    cards=re.findall(card_pattern,block,re.S)
    # Only accept the existing flat markup and the exact generated group wrapper.
    remainder=re.sub(card_pattern,"",block,flags=re.S)
    remainder=re.sub(r'<div class="portfolio-post-group">\s*<details><summary>같은 게시글의 다른 시공 정보 \d+건</summary>\s*</details></div>',"",remainder)
    if not cards or remainder.strip():
        return False
    groups=[]
    seen={}
    for card in cards:
        post=re.search(r'href="https://(?:m\.)?blog\.naver\.com/chonginmaru/(\d{8,15})/?"',card)
        key=post[1] if post else None
        if key and key in seen:
            seen[key].append(card)
        else:
            group=[card]
            groups.append(group)
            if key:
                seen[key]=group
    rendered=[]
    for group in groups:
        if len(group)==1:
            rendered.append(group[0])
        else:
            rendered.append('<div class="portfolio-post-group">'+group[0]+'<details><summary>같은 게시글의 다른 시공 정보 '+str(len(group)-1)+'건</summary>'+"\n".join(group[1:])+'</details></div>')
    new_block="\n\n      "+"\n\n      ".join(rendered)+"\n      "
    if Counter(re.findall(card_pattern,new_block,re.S)) != Counter(cards):
        raise ValueError("Homepage case grouping changed original cards")
    return write_changed(path,html[:match.start(2)]+new_block+html[match.end(2):])


def build(root, date):
    group_homepage_cases(root)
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
        return len(groups[s])>=MIN_CASES or (s in PRIORITY_KEYS|CASE_LANDING_KEYS and bool(groups[s] or groups["__source_only__"].get(s))) or (s in SEO_METRO_KEYS and len(groups[s])+len(groups["__source_only__"].get(s,[]))>=MIN_CASES)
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
    identity=public_business_identity(root)
    for slug,label in links:
        dest = root/"cases"/("index.html" if slug=="incheon" else slug+"/index.html")
        html=render(slug,"인천" if slug=="incheon" else label,groups[slug],links,groups["__supplemental__"].get(slug,[]),groups["__source_only__"].get(slug,[]))
        changed = write_changed(dest,enrich_public_evidence(html,slug,identity))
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
    # Static source indexes remain visible to search engines without JavaScript.
    wall_rows=walls.collect(archive,feed,(root/"index.html").read_text(encoding="utf-8"),area_for,evidence_label)
    sig_rows=[r for r in wall_rows if "signiwall" in r["families"]]
    if len(wall_rows)<60 or len(sig_rows)<27:
        raise ValueError("wall source data unexpectedly incomplete")
    style=re.search(r"<style>(.*?)</style>",(root/"cases/index.html").read_text(encoding="utf-8"),re.S).group(1)
    for slug,rows in (("walls",wall_rows),("signiwall",sig_rows)):
        dest=root/"cases"/slug/"index.html"
        changed=write_changed(dest,walls.render(slug,rows,style))
        canonical=url(slug)
        element=entries.get(canonical)
        if element is None:
            element=ET.SubElement(rootxml,f"{{{NS}}}url")
            ET.SubElement(element,f"{{{NS}}}loc").text=canonical
            changed=True
        if changed:
            last=element.find(f"{{{NS}}}lastmod")
            if last is None:last=ET.SubElement(element,f"{{{NS}}}lastmod")
            last.text=date
    print("벽장재 관련 글:",len(wall_rows),"시그니월:",len(sig_rows),"대표사진:",sum(bool(r["photo"]) for r in wall_rows),sum(bool(r["photo"]) for r in sig_rows))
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
