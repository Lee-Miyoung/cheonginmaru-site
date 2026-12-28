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
    def test_wall_photo_review_gate(self):
        url="https://postfiles.pstatic.net/example/wall.jpg?type=w966"
        row={"title":"시그니월 시공","photo":"https://blogthumb.pstatic.net/example"}
        c={"status":"selected","sourceTitle":row["title"],"sourcePhoto":row["photo"],
           "reason":"실제 시공완료 벽면 확인 · 큰 홍보 문구 없음","photos":[url],"selected":url}
        self.assertEqual(geo.walls.approved_body_photo(c,[row]),url)
        for bad in (dict(c,status="review"),dict(c,sourceTitle="다른 현장"),dict(c,sourcePhoto="changed"),
                    dict(c,reason="마루 시공완료 사진 · 큰 홍보 문구 없음"),dict(c,photos=[]),
                    dict(c,selected="https://example.com/other.jpg",photos=["https://example.com/other.jpg"])):
            self.assertEqual(geo.walls.approved_body_photo(bad,[row]),"")
        h='<!-- SSR:PORTFOLIO:START --><a href="https://blog.naver.com/chonginmaru/224329869127"><img src="images/portfolio/portfolio_04.jpg"><span class="pill">우드형 강마루/벽장재</span></a><a href="https://blog.naver.com/chonginmaru/224254587725"><img src="images/portfolio/portfolio_16.jpg"><span class="pill">우드형 강마루</span></a><!-- SSR:PORTFOLIO:END -->'
        self.assertEqual(geo.walls.wall_photos(h),{"224329869127":"/images/portfolio/portfolio_04.jpg"})
        self.assertEqual(geo.walls.wall_photos(h.replace("portfolio_04.jpg","portfolio_020.jpg")),{})

    def test_current_data_idempotence_and_sitemap(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td)
            d=root/"maru-color";d.mkdir()
            for n in ["blog-archive.js","blog-feed.js","case-approvals.js","home-cover-candidates.js","products.js","narrow.js","tile-catalog.js","duo-catalog.js","hardwood.js","product-names.js","display-name.js","tile-visibility.js"]:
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
                # Wall pages may also use a previously wall-reviewed blog body photo.
                allowed=set(geo.published_photos(root).values())
                if geo.walls.MARK in html:
                    archive=geo.load_literal(d/"blog-archive.js","MaruBlogArchive")
                    feed=geo.load_literal(d/"blog-feed.js","MaruBlogFeed")
                    covers=geo.load_literal(d/"home-cover-candidates.js","MaruHomeCoverCandidates")
                    rows=geo.walls.collect(archive,feed,(root/"index.html").read_text(),geo.area_for,geo.evidence_label,covers)
                    allowed.update(r["photo"] for r in rows if r["photo"])
                for src in re.findall(r'src="([^"]+)"',html):
                    self.assertIn(src,allowed)
                self.assertNotIn("회의록",html)
                data=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))
                if geo.forms.MARK in html:
                    self.assertEqual(data["@type"],"CollectionPage")
                    self.assertEqual(data["url"],canonical)
                    continue
                entries=data["@graph"][1]["itemListElement"]
                self.assertEqual(len(entries),len(set(x["url"] for x in entries)))
                self.assertEqual(len(entries),html.count("<article>"))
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
            self.assertGreaterEqual(content.count("<article>"),3,slug)
            self.assertIn("인천 송도 청인마루",content)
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
