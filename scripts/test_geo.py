import importlib.util
from pathlib import Path
import tempfile
import unittest
import shutil
import json
import re
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("geo",ROOT/"scripts/build-geo.py")
geo=importlib.util.module_from_spec(spec)
spec.loader.exec_module(geo)
class GeoTests(unittest.TestCase):
    def test_verified_video_links_and_source_cards(self):
        for post,(name,ident) in geo.CASE_VIDEO_LINKS.items():
            self.assertRegex(ident,r"^[A-Za-z0-9_-]{11}$")
            link="https://www.youtube.com/watch?v="+ident
            self.assertIn(link,geo.case_video_link("gyeonggi",post))
            self.assertEqual(geo.case_video_link("products",post),"")
        for slug in ("suwon","gunpo","gyeonggi"):
            html=(ROOT/"cases"/slug/"index.html").read_text()
            for name,url in geo.REGIONAL_VIDEOS[slug]:
                self.assertIn(url,html)
            self.assertIn("https://www.youtube.com/watch?v="+("FXMTxkJL2mI" if slug=="gunpo" else "CZTJX-Mvpz0"),html)
        html=(ROOT/"cases/suwon/index.html").read_text()
        self.assertRegex(html,r'(?s)<article id="site-223912148381">[^<]*.*?CZTJX-Mvpz0.*?</article>')
        self.assertIn("블로그 글 주제: 화이트 인테리어 마루 시공",html)

    def test_siheung_reviewed_details_no_duplicate_posts(self):
        for slug in ("siheung", "gyeonggi"):
            html=(ROOT/"cases"/slug/"index.html").read_text()
            graph=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html,re.S)[1])["@graph"]
            listing=next(n for n in graph if n["@type"]=="ItemList")
            urls=[r["url"] for r in listing["itemListElement"]]
            self.assertEqual(len(urls),len(set(urls)))
            for post, materials in geo.SIHEUNG_VERIFIED_DETAILS.items():
                cards=re.findall(r'<article id="site-'+post+r'">.*?</article>',html,re.S)
                self.assertEqual(len(cards),1)
                for name,size in materials:
                    self.assertIn(geo.escape(name), cards[0])
                    if size:self.assertIn(size,cards[0])
                self.assertEqual(urls.count("https://blog.naver.com/chonginmaru/"+post),1)
            self.assertIn("공식 시공 영상·고정댓글 보기",html)
            self.assertIn("같은 단지의 다른 게시글 2건",html)
            if slug=="siheung":
                self.assertGreaterEqual(len(urls),15)
    def test_legacy_metro_archive_locations(self):
        archive=geo.load_literal(ROOT/"maru-color/blog-archive.js","MaruBlogArchive")
        feed=geo.load_literal(ROOT/"maru-color/blog-feed.js","MaruBlogFeed")
        approvals=geo.load_literal(ROOT/"maru-color/case-approvals.js","MaruCaseApprovals")
        rows={**archive,**feed}
        result=geo.collect(archive,feed,approvals)
        for post,site in geo.LEGACY_METRO_LOCATIONS.items():
            self.assertIn(post,rows)
            self.assertIs(rows[post].get("bodyChecked"),True)
            slug=geo.area_for(site)[2][0]
            self.assertIn(post,{r["post"] for r in result[slug]+result["__source_only__"].get(slug,[])})
            self.assertIn(post,{r["post"] for r in result["gyeonggi"]+result["__source_only__"].get("gyeonggi",[])})
        self.assertEqual(geo.archive_site("222798228271",{"siteTitle":"인천 송도","bodyChecked":True,"category":"마루 시공"}),"인천 송도")
        self.assertNotIn("221054885282",geo.LEGACY_METRO_LOCATIONS) # 양평동 is not 양평군.
        self.assertNotIn("221766396624",geo.LEGACY_METRO_LOCATIONS) # no city evidence.
        html=(ROOT/"cases/suwon/index.html").read_text()
        self.assertIn("망포동·매탄동·권선동·입북동·정자동·이목동·영화동",html)
        self.assertIn("블로그 글 주제: 네스트 미네랄마루 문스톤 관련 시공",html)
        for slug in ("guri","yeoncheon"):
            self.assertFalse(result[slug]+result["__source_only__"].get(slug,[]))

    def test_expanded_metro_case_pages_and_islands(self):
        for slug in ("gapyeong","anseong","gunpo","uiwang","yangju","dongducheon","gyeyang","ongjin","ganghwa","yeongjong"):
            html=(ROOT/"cases"/slug/"index.html").read_text(encoding="utf-8")
            rows=re.findall(r'<article\b[^>]*>[\s\S]*?</article>',html)
            self.assertTrue(rows,slug)
            self.assertTrue(all("https://blog.naver.com/chonginmaru/" in card for card in rows),slug)
        for slug,name in (("ganghwa","강화도"),("yeongjong","영종도")):
            html=(ROOT/"cases"/slug/"index.html").read_text(encoding="utf-8")
            self.assertIn(name+"(",html)
            self.assertIn(name+' ',html)
        for slug in ("guri","yeoncheon"):
            page=ROOT/"cases"/slug/"index.html"
            if page.exists():
                self.assertIn("<article",page.read_text(encoding="utf-8"))

    def test_capital_service_areas_and_navigation(self):
        identity=geo.public_business_identity(ROOT)
        self.assertIn({"@type":"Country","name":"대한민국"},identity["areaServed"])
        self.assertIn('/cases/#service-areas',(ROOT/'index.html').read_text(encoding='utf-8'))
        for slug,count in (("incheon",11),("seoul",25),("gyeonggi",31)):
            base=ROOT/"cases"
            path=(base if slug=="incheon" else base/slug)/"index.html"
            html=path.read_text(encoding="utf-8")
            self.assertEqual(html.count('id="service-areas"'),1)
            directory=re.search(r'<details id="service-areas">(.*?)</details>',html)[1]
            names={name for _,name,_ in geo.CAPITAL_AREAS[slug]}
            self.assertEqual(len(names),count)
            for name in names:
                self.assertIn(name,directory)
            for href in re.findall(r'href="([^"]+)"',directory):
                if href.startswith("#"):
                    self.assertEqual(html.count('<article id="'+href[1:]+'">'),1,href)
                elif href.startswith("/cases/"):
                    self.assertTrue((ROOT/href.strip("/")/"index.html").exists(),href)
                else:
                    self.assertEqual(href,"/#contact")
            self.assertEqual(html,geo.enrich_public_evidence(html,slug,identity))

    def test_case_images_require_matching_public_article(self):
        for path in (ROOT/"cases").rglob("index.html"):
            html=path.read_text(encoding="utf-8")
            if geo.MARK not in html:
                continue
            nodes=json.loads(re.search(r'application/ld\+json">(.*?)</script>',html)[1])["@graph"]
            page=next(n for n in nodes if n.get("@type")=="CollectionPage")
            listing=next(n for n in nodes if n.get("@type")=="ItemList")
            cards=re.findall(r'<article\b[^>]*>[\s\S]*?</article>',html)
            self.assertEqual(len(cards),len(listing["itemListElement"]))
            photos=[]
            for card,item in zip(cards,listing["itemListElement"]):
                self.assertIn('href="'+item["url"]+'"',card)
                photo=re.search(r'<img src="([^"]+)"',card)
                if photo:
                    photos.append(geo.BASE+photo[1])
                    self.assertEqual(item["image"],photos[-1])
                else:
                    self.assertNotIn("image",item)
            if photos:
                self.assertEqual(page["primaryImageOfPage"]["url"],photos[0])
                self.assertIn('<meta property="og:image" content="'+photos[0]+'">',html)
            else:
                self.assertNotIn("primaryImageOfPage",page)
                self.assertNotIn('property="og:image"',html)

    def test_verified_external_evidence_preserves_cards_and_schema(self):
        identity=geo.public_business_identity(ROOT)
        self.assertIn(geo.SOOMGO_PUBLIC,identity['sameAs'])
        for slug in ('seoul','gyeonggi','suwon','siheung','bucheon','chungcheong'):
            path=ROOT/'cases'/slug/'index.html'
            original=path.read_text(encoding='utf-8')
            html=geo.enrich_public_evidence(original,slug,identity)
            self.assertEqual(re.findall(r'<article\b[^>]*>[\s\S]*?</article>',original),re.findall(r'<article\b[^>]*>[\s\S]*?</article>',html))
            self.assertEqual(re.findall(r'<style>[\s\S]*?</style>',original),re.findall(r'<style>[\s\S]*?</style>',html))
            self.assertEqual(html,geo.enrich_public_evidence(html,slug,identity))
            data=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))
            company=next(x for x in data['@graph'] if x.get('@id')==geo.ORG)
            self.assertEqual(company['sameAs'],identity['sameAs'])
            self.assertNotIn('aggregateRating',company)
            if slug in ('seoul','gyeonggi'):
                self.assertIn('오늘의집 송도 고객 시공 후기',html)
            if slug=='gyeonggi':
                self.assertIn(geo.SOOMGO_GUNPO,html)

    def test_regional_discovery_preserves_existing_cases(self):
        for slug in geo.REGIONAL_DISCOVERY:
            path=ROOT/'cases'/slug/'index.html'
            if not path.exists():
                continue
            html=path.read_text(encoding='utf-8')
            self.assertEqual(html,geo.enrich_regional_discovery(html,slug))
            self.assertIn('마루 시공업체 청인마루',html)
            self.assertIn('현장별 시공 내용과 제품은 어디서 확인하나요?',html)
            graph=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))['@graph']
            company=next(n for n in graph if n.get('@type')=='HomeAndConstructionBusiness')
            self.assertEqual(company['address']['addressRegion'],'인천광역시')
            listing=next(n for n in graph if n.get('@type')=='ItemList')
            self.assertTrue(listing['itemListElement'])
            for name,href in geo.REGIONAL_VIDEOS.get(slug,[]):
                self.assertIn(href,html)
                self.assertIn(name,html)

    def test_priority_exposure_matches_public_post_and_photo_counts(self):
        for slug in geo.PRIORITY_EXPOSURE:
            html=(ROOT/"cases"/slug/"index.html").read_text(encoding="utf-8")
            graph=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))["@graph"]
            listing=next(n for n in graph if n["@type"]=="ItemList")
            service=next(n for n in graph if n["@type"]=="Service")
            rows={r["url"]:r for r in listing["itemListElement"]}
            self.assertEqual(listing["numberOfItems"],len(rows),slug)
            self.assertIn(f"공개 시공사례 게시글 {len(rows)}건",service["description"])
            photos=sum(bool(r.get("image")) for r in rows.values())
            if photos:
                self.assertIn(f"현장사진 확인 가능한 게시글 {photos}건",service["description"])
            self.assertIn("출장하여 마루를 시공합니다",service["description"])
            self.assertIn(service["description"],html)
            self.assertEqual(html,geo.enrich_regional_discovery(html,slug))

    def test_public_complex_names_without_private_details(self):
        site="경기도 화성시 청계동 동탄역센트럴푸르지오 101동 1203호"
        self.assertEqual(geo.public_place(site),"동탄역센트럴푸르지오")
        self.assertEqual(geo.evidence_label(site,"화성"),"화성 청계동 동탄역센트럴푸르지오")
        self.assertEqual(geo.evidence_label("서울 강남구 청담동 현대2차 82동","강남구"),"강남구 청담동 현대2차")
        self.assertEqual(geo.public_place("경기도 화성시 장지동 123-4 단독주택 2층"),"단독주택")
        self.assertEqual(geo.public_place("서울 강남구 삼성동 300-2 고객명 105호"),"")
        row={"siteTitle":site,"category":"마루 시공","bodyReviewStatus":"검토 필요 · 제품 식별 불충분"}
        r=geo.collect({"123456789":row},{},{})
        html=geo.render("hwaseong","화성",[],[("hwaseong","화성")],source_only=r["__source_only__"]["hwaseong"])
        self.assertIn("화성 청계동 동탄역센트럴푸르지오",html)
        self.assertNotIn("101동",html)
        self.assertNotIn("1203호",html)
        self.assertNotIn("제품 식별 불충분",html)
        self.assertEqual(geo.area_for("경기도 포천시 소흘읍 단독주택")[2][0],"pocheon")

    def test_filter_and_dedup(self):
        verified={"siteTitle":"인천 연수구 송도 101동 123호","bodyChecked":True,"product":"p","bodyReviewStatus":"본문 확인 · 제품 연결","verifiedMaterial":"오크","verifiedSpec":"165 × 1200 × 7.5 mm"}
        result=geo.collect({"123456789":verified,"223456789":dict(verified,siteTitle="서울 송도길"),"323456789":dict(verified,bodyReviewStatus="검토 필요 · 규격 불일치")},{"123456789":verified},{})
        self.assertEqual(len(result["incheon"]),1)
        self.assertEqual(len(result["seoul"]),1)
        self.assertEqual(len(result["songdo"]),1)
        self.assertNotIn("123호",str(result))
    def test_approval_and_escape(self):
        row={"siteTitle":"인천 연수구 송도 아파트","bodyReviewStatus":"검토 필요"}
        ap={"123456789":{"products":[{"productName":"A & B","size":"165 × 1200 × 7.5 mm"}]}}
        result=geo.collect({"123456789":row},{},ap)
        html=geo.render("songdo","송도",result["songdo"],[("incheon","인천 전체")])
        self.assertIn("A &amp; B",html)
        self.assertIn("123456789",html)
        self.assertNotIn("아파트",html)
        json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))
    def test_current_data_idempotence_and_sitemap(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            d=root/"maru-color";d.mkdir()
            for n in ["blog-archive.js","blog-feed.js","case-approvals.js","products.js","narrow.js","tile-catalog.js","duo-catalog.js","hardwood.js","product-names.js","display-name.js","tile-visibility.js"]:
                shutil.copyfile(ROOT/"maru-color"/n,d/n)
            (root/"scripts").mkdir()
            shutil.copyfile(ROOT/"scripts/export-geo-catalog.js",root/"scripts/export-geo-catalog.js")
            shutil.copyfile(ROOT/"sitemap.xml",root/"sitemap.xml")
            shutil.copyfile(ROOT/"index.html",root/"index.html")
            geo.build(root,"2026-12-27")
            files=[*root.glob("cases/**/index.html"),root/"sitemap.xml"]
            first={p:p.read_bytes() for p in files}
            geo.build(root,"2026-12-28")
            self.assertEqual(first,{p:p.read_bytes() for p in files})
            urls=[x.text for x in ET.parse(root/"sitemap.xml").iter(f"{{{geo.NS}}}loc")]
            self.assertEqual(len(urls),len(set(urls)))
            for p in files[:-1]:
                html=p.read_text()
                canonical=re.search(r'<link rel="canonical" href="([^"]+)"',html).group(1)
                self.assertIn(canonical,urls)
                self.assertNotIn("blogthumb.pstatic",html)
                approved_photos=geo.walls.wall_photos((root/"index.html").read_text(encoding="utf-8")) if geo.walls.MARK in html else geo.published_photos(root)
                for article in re.findall(r'<article\b[^>]*>[\s\S]*?</article>',html):
                    img=re.search(r'<img\b[^>]*src="([^"]+)"',article)
                    if not img:
                        continue
                    src=img.group(1)
                    post=re.search(r'https://blog\.naver\.com/chonginmaru/(\d+)',article)
                    self.assertIsNotNone(post,article[:200])
                    if re.fullmatch(r"/images/regional-cases/\d+\.webp",src):
                        self.assertEqual(src,f"/images/regional-cases/{post.group(1)}.webp")
                        self.assertTrue((ROOT/src.lstrip("/")).is_file(),src)
                    else:
                        self.assertEqual(src,approved_photos.get(post.group(1)),src)
                self.assertNotIn("회의록",html)
                data=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))
                if geo.forms.MARK in html:
                    self.assertEqual(data["@type"],"CollectionPage")
                    self.assertEqual(data["url"],canonical)
                    continue
                entries=data["@graph"][1]["itemListElement"]
                self.assertEqual(len(entries),len(set(x["url"] for x in entries)))
                self.assertEqual(len(entries),len(re.findall(r"<article\b[^>]*>",html)))
            self.assertIn("https://cheonginmaru.com/",urls)
            self.assertIn("https://cheonginmaru.com/maru-color/",urls)
    def test_product_groups_and_approval_variants(self):
        row={"siteTitle":"경기도 김포시 아파트","bodyReviewStatus":"검토 필요"}
        ap={"123456789/2":{"products":[{"id":"42","productName":"한솔 SB강 오크","size":"165 × 1205 × 7.5 mm"}]}}
        result=geo.collect({"123456789":row},{},ap)
        self.assertEqual(len(result["gimpo"]),1)
        self.assertEqual(len(result["gyeonggi"]),1)
        self.assertEqual(len(result["brand-hansol"]),1)
        self.assertEqual(len(result["products"]),1)
        self.assertEqual(len(result["__labels__"]),1)

    def test_historic_region_only(self):
        row={"siteTitle":"인천 연수구 송도","category":"마루 시공","bodyChecked":True,
             "bodyReviewStatus":"제품명 확인 · 비교 목록 미등록","verifiedMaterial":"구형 마루 제품"}
        result=geo.collect({"123456789":row,"223456789":dict(row,category="벽장재"),"323456789":dict(row,bodyReviewStatus="검토 필요 · 규격 불일치")},{},{})
        self.assertEqual(len(result["songdo"]),1)
        self.assertEqual(len(result["products"]),0)
        self.assertTrue(result["songdo"][0]["historic"])
        self.assertEqual(result["songdo"][0]["materials"],[("구형 마루 제품","")])
        self.assertEqual(geo.area_for("충북 진천 단독주택")[0],"chungbuk")
        self.assertEqual(geo.area_for("서울 강남구 청담동")[2][0],"seoul-gangnam")
        self.assertEqual(geo.area_for("동탄 단독주택")[2][0],"hwaseong")

    def test_form_catalogue_and_exact_case_match(self):
        rows=geo.forms.catalog(ROOT)
        pages=geo.forms.collect_pages(rows,[])
        self.assertGreaterEqual(len(pages),27)
        self.assertEqual(sum(len(p["products"]) for p in pages.values() if not p["band"]),len(rows))
        self.assertTrue(all(590<=p["size"][0]<=610 and p["size"][0]==p["size"][1] for p in pages["form-tile-sq600"]["products"]))
        self.assertTrue(all(190<=p["size"][0]<200 for p in pages["form-wood-190"]["products"]))
        row=pages["form-wood-190"]["products"][0]
        spec=" × ".join(str(x) for x in row["size"])+" mm"
        cases=[{"post":"123456789","label":"인천","verified":[("확인 제품",spec,row["id"])]},
               {"post":"223456789","label":"인천","verified":[("다른 제품",spec,"wrong")]},
               {"post":"323456789","label":"인천","verified":[("다른 규격","190 × 1700 × 100 mm",row["id"])]}]
        matched=geo.forms.collect_pages(rows,cases)["form-wood-190"]["cases"]
        self.assertEqual([r[0] for r in matched],["123456789"])
        self.assertEqual(geo.forms.catalog_url("tile","sq600"),"/maru-color/?shape=tile&band=sq600")
        self.assertEqual(geo.forms.catalog_url("wood","190"),"/maru-color/?width=190")
    def test_chungcheong_and_geo_product_intersection(self):
        self.assertEqual(geo.area_for("청주시 흥덕구 단독주택"),("chungbuk","충청북도",("cheongju","청주")))
        self.assertEqual(geo.area_for("충남 아산시 둔포면"),("chungnam","충청남도",("asan","아산")))
        self.assertEqual(geo.area_for("천안 동남구 목천읍"),("chungnam","충청남도",("cheonan","천안")))
        self.assertEqual(geo.area_for("경기도 세종시 장군면"),(None,None,None))
        self.assertEqual(geo.area_for("강남구 청담동")[0],"seoul")
        self.assertIsNone(geo.area_for("일반 마루 시공 - 송도마루전시장")[0])
        row={"siteTitle":"충남 아산시 단독주택 101동 123호","category":"마루 시공","bodyChecked":True,
             "bodyReviewStatus":"제품명 확인 · 비교 목록 미등록","verifiedMaterial":"성원 원목마루 오크"}
        other=dict(row,bodyReviewStatus="검토 필요 · 규격 불일치")
        r=geo.collect({"123456789":row,"223456789":other},{},{})
        self.assertEqual(len(r["chungcheong"]),1)
        self.assertEqual(len(r["chungcheong-hardwood"]),1)
        self.assertEqual(len(r["asan-hardwood"]),1)
        self.assertEqual(len(r["chungcheong-engineered"]),0)
        self.assertEqual(len(r["__supplemental__"]["chungcheong"]),1)
        html=geo.render("chungcheong","충청권",r["chungcheong"],[("chungcheong","충청권")],r["__supplemental__"]["chungcheong"])
        self.assertIn("블로그 시공사례 더 보기",html)
        self.assertIn("223456789",html)
        self.assertNotIn("검토 중",html)
        self.assertNotIn("확인된 시공 기록",html)
        self.assertNotIn("123호",html)
        schema=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))
        self.assertEqual(schema["@graph"][1]["numberOfItems"],1)
        self.assertEqual(schema["@graph"][3]["areaServed"],["충청북도","충청남도","대전광역시","세종특별자치시"])
        self.assertNotIn("223456789",str(schema))
        self.assertEqual(geo.types_for("원목마루 느낌 강마루","","",{}),set())
        self.assertNotIn("spc",geo.types_for("돌마루","","",{}))
    def test_priority_sources_are_location_only(self):
        row={"siteTitle":"경기 광명시 소하동 101동 123호","category":"마루 시공"}
        archive={"123456789":row,"223456789":dict(row,bodyReviewStatus="검토 필요 · 기존 현장 연결과 불일치"),"323456789":dict(row,category="벽장재"),"423456789":dict(row,siteTitle="경기도 세종시 장군면")}
        r=geo.collect(archive,{}, {})
        self.assertEqual(len(r["gwangmyeong"]),0)
        source=r["__source_only__"]["gwangmyeong"]
        self.assertEqual([c["post"] for c in source],["123456789"])
        self.assertEqual(source[0]["materials"],[])
        self.assertNotIn("123호",str(source))
        self.assertEqual(geo.subregion("경기도 화성시 동탄구 장지동",("hwaseong","화성")),"dongtan")
        self.assertEqual(geo.subregion("경기도 성남시 분당구 정자동",("seongnam","성남")),"bundang")
        for slug in geo.PRIORITY_KEYS:
            page=ROOT/"cases"/slug/"index.html"
            self.assertTrue(page.exists(),slug)
            self.assertIn("시공사례",page.read_text())
            self.assertIn("견적",page.read_text())
    def test_core_region_type_pages(self):
        for slug in ("seoul-engineered","seoul-hardwood","gyeonggi-engineered","gyeonggi-hardwood","chungcheong-engineered","chungcheong-hardwood"):
            file=ROOT/"cases"/slug/"index.html"
            self.assertTrue(file.exists(),slug)
            content=file.read_text()
            self.assertGreaterEqual(len(re.findall(r"<article\b[^>]*>",content)),3,slug)
            self.assertIn("인천 송도 전시장",content)
            self.assertIn("청인마루",content)
            self.assertIn("전체 시공사례",content)
    def test_noindex_private_not_in_sitemap(self):
        names=["price.html","leak-estimate.html","leak-dashboard.html","stock.html","reply.html","internal-stats.html","maru-color/case-admin.html","maru-color/case-approval-publish.html","maru-color/home-cover-admin.html"]
        urls=[x.text for x in ET.parse(ROOT/"sitemap.xml").iter(f"{{{geo.NS}}}loc")]
        for name in names:
            html=(ROOT/name).read_text()
            self.assertRegex(html,r'<meta name="robots" content="noindex,nofollow">')
            self.assertNotIn(geo.BASE+"/"+name,urls)

    def test_empty_input_fails_closed(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);d=root/"maru-color";d.mkdir()
            for name,var in [("blog-archive.js","MaruBlogArchive"),("blog-feed.js","MaruBlogFeed"),("case-approvals.js","MaruCaseApprovals")]:
                (d/name).write_text("window."+var+"={};")
            with self.assertRaises(ValueError):geo.build(root,"2026-12-27")
            self.assertFalse((root/"cases").exists())
if __name__=="__main__":unittest.main()
