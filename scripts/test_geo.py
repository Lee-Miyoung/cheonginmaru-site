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
    def test_filter_and_dedup(self):
        verified={"siteTitle":"인천 연수구 송도 101동 123호","bodyChecked":True,"product":"p","bodyReviewStatus":"본문 확인 · 제품 연결","verifiedMaterial":"오크","verifiedSpec":"165 × 1200 × 7.5 mm"}
        result=geo.collect({"123456789":verified,"223456789":dict(verified,siteTitle="서울 송도길"),"323456789":dict(verified,bodyReviewStatus="검토 필요 · 규격 불일치")},{"123456789":verified},{})
        self.assertEqual(len(result["incheon"]),1)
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
            for n in ["blog-archive.js","blog-feed.js","case-approvals.js"]:
                shutil.copyfile(ROOT/"maru-color"/n,d/n)
            shutil.copyfile(ROOT/"sitemap.xml",root/"sitemap.xml")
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
                self.assertNotIn("회의록",html)
                data=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',html).group(1))
                entries=data["@graph"][1]["itemListElement"]
                self.assertEqual(len(entries),len(set(x["url"] for x in entries)))
                self.assertEqual(len(entries),html.count("<article>"))
            self.assertIn("https://cheonginmaru.com/",urls)
            self.assertIn("https://cheonginmaru.com/maru-color/",urls)
    def test_empty_input_fails_closed(self):
        with tempfile.TemporaryDirectory() as td:
            root=Path(td);d=root/"maru-color";d.mkdir()
            for name,var in [("blog-archive.js","MaruBlogArchive"),("blog-feed.js","MaruBlogFeed"),("case-approvals.js","MaruCaseApprovals")]:
                (d/name).write_text("window."+var+"={};")
            with self.assertRaises(ValueError):geo.build(root,"2026-12-27")
            self.assertFalse((root/"cases").exists())
if __name__=="__main__":unittest.main()
