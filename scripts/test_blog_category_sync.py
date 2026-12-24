"""Regression tests for blog categories, independent of product/case classifications."""
import json
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest.mock import patch

import sync_blog_cases as sync


class BlogCategorySyncTest(unittest.TestCase):
    def test_move_and_missing_category_preserve_connections(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            archive, feed, rss = (root / x for x in ("archive.js", "feed.js", "rss.xml"))
            archived = {
                "10": {"title": "기존 시공 현장", "product": "100", "category": "마루 시공",
                       "size": "165 × 1200 × 7.5 mm", "photo": "https://blogthumb.pstatic.net/old.jpg",
                       "bodyReviewStatus": "본문 확인 · 제품 연결", "bodyChecked": True,
                       "verifiedSpec": "165 × 1200 × 7.5 mm"},
                "11": {"title": "본문 검토 보류", "bodyReviewStatus": "규격 불일치", "bodyChecked": True},
                "14": {"title": "보관 목록의 미연결 글"},
            }
            existing = {"12": {"title": "RSS 범위 밖", "product": "101", "sourceCategory": "기존 분류"},
                        "13": {"title": "수동 승인 글", "sourceCategory": "이전 분류"}}
            archive.write_text("window.MaruBlogArchive=" + json.dumps(archived) + ";", encoding="utf-8")
            feed.write_text(sync.PREFIX + json.dumps(existing) + ";", encoding="utf-8")
            products = [{"id": 100, "brand": "노바", "series": "블랙라벨",
                         "name": "유세이지", "size": [165, 1200, 7.5]}]
            def snapshot(records):
                pairs = {(p, str(row["product"])) for p, row in {**archived, **records}.items() if row.get("product")}
                pairs.add(("13", "100"))
                return {"posts": list(set(archived)|set(records)), "pairs": sorted(pairs),
                        "manual": {"13": [{"id": "100", "size": "165", "photo": False}]},
                        "approved": {}, "protected": {"13": ["100"]}}
            def run(category):
                channel = ET.Element("channel")
                root_xml = ET.Element("rss"); root_xml.append(channel)
                for post, title, desc in [
                    ("10", "기존 시공 현장", ""),
                    ("11", "본문 검토 보류", ""),
                    ("13", "수동 승인 글", ""),
                    ("14", "보관 목록의 미연결 글", ""),
                    ("15", "노바마루 제품 소개", ""),
                    ("16", "노바 블랙라벨 유세이지 시공", "현장｜인천 아파트 마루｜노바 블랙라벨 유세이지 규격｜165 x 1200 x 7.5 시공｜청인마루"),
                ]:
                    item = ET.SubElement(channel, "item")
                    fields = {"link": f"https://blog.naver.com/chonginmaru/{post}", "title": title, "description": desc}
                    if category is not None:
                        fields["category"] = category
                    for key, value in fields.items():
                        ET.SubElement(item, key).text = value
                rss.write_bytes(ET.tostring(root_xml, encoding="utf-8"))
                with patch.object(sync, "ARCHIVE", archive), patch.object(sync, "OUTPUT", feed), \
                     patch.object(sync, "catalog", return_value=products), \
                     patch.object(sync, "portfolio_snapshot", side_effect=snapshot), \
                     patch.object(sync.sys, "argv", ["sync", str(rss)]):
                    sync.main()
                return sync.read_records(feed, sync.PREFIX)
            first = run("시공사례")
            second = run("중·광폭 140-165mm")
            for p in ("10", "11", "13", "14", "16"):
                self.assertEqual(second[p]["sourceCategory"], "중·광폭 140-165mm")
            self.assertEqual(second["10"]["category"], "마루 시공")
            for k in ("product", "photo", "size", "bodyReviewStatus", "verifiedSpec"):
                self.assertEqual(second["10"][k], archived["10"][k])
            self.assertNotIn("product", second["11"])
            self.assertNotIn("product", second["13"])
            self.assertNotIn("product", second["14"])
            self.assertNotIn("15", second)
            self.assertEqual(second["16"]["product"], "100")
            self.assertEqual(second["12"], existing["12"])
            strip = lambda data: {p: {k: v for k, v in row.items() if k != "sourceCategory"} for p, row in data.items()}
            self.assertEqual(strip(first), strip(second))
            saved = feed.read_bytes()
            run("중·광폭 140-165mm")
            self.assertEqual(feed.read_bytes(), saved)
            run(None)
            self.assertEqual(feed.read_bytes(), saved)
            self.assertEqual(sync.read_records(archive, "window.MaruBlogArchive="), archived)


if __name__ == "__main__":
    unittest.main()
