"""Run: python -m unittest discover -s scripts -p test_sync_blog_cases.py"""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import xml.etree.ElementTree as ET

import sync_blog_cases as sync

def sync_pairs(archive, feed):
    return {(post, str(pid)) for post in archive.keys() | feed.keys()
            if (pid := archive.get(post, {}).get("product") or feed.get(post, {}).get("product"))}


def structured_desc():
    return "현장｜인천 아파트 마루｜노바 블랙라벨 유세이지 규격｜165 × 1200 × 7.5 시공｜청인마루"


class SyncTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.archive = self.root / "blog-archive.js"
        self.output = self.root / "blog-feed.js"
        self.rss = self.root / "rss.xml"
        self.product = {"id": 100, "brand": "노바", "series": "블랙라벨", "name": "유세이지", "size": [165, 1200, 7.5]}
        self.second = dict(self.product, id=101, name="테스트오크")
        self.archive_data = {"10": {"title": "원래 제목", "product": "100", "photo": "https://blogthumb.pstatic.net/photo.jpg", "size": "165 × 1200 × 7.5 mm"},
                             "11": {"title": "아직 미연결"}, "12": {"product": "100", "title": "RSS 범위 밖"}}
        self.feed_data = {"13": {"title": "RSS 최초 연결", "product": "100"}, "14": {"title": "검토 필요", "reason": "검토 필요"}}
        self.archive.write_text("window.MaruBlogArchive=" + json.dumps(self.archive_data) + ";", encoding="utf-8")
        self.output.write_text(sync.PREFIX + json.dumps(self.feed_data) + ";", encoding="utf-8")

    def run_feed(self, entries):
        root = ET.Element("rss")
        channel = ET.SubElement(root, "channel")
        for post, title, desc in entries:
            item = ET.SubElement(channel, "item")
            for tag, value in (("link", f"https://blog.naver.com/chonginmaru/{post}"), ("title", title), ("description", desc)):
                ET.SubElement(item, tag).text = value
        self.rss.write_bytes(ET.tostring(root, encoding="utf-8"))
        def snapshot(feed):
            pairs = sync_pairs(self.archive_data, feed)
            return {"posts": sorted(set(self.archive_data) | set(feed)), "pairs": sorted(pairs),
                    "manual": {}, "approved": {}, "protected": {}}
        with patch.object(sync, "ARCHIVE", self.archive), patch.object(sync, "OUTPUT", self.output), \
             patch.object(sync, "catalog", return_value=[self.product, self.second]), \
             patch.object(sync, "portfolio_snapshot", side_effect=snapshot), patch.object(sync.sys, "argv", ["sync", str(self.rss)]):
            sync.main()
        return sync.read_records(self.output, sync.PREFIX)

    def test_partial_rss_title_change_preserves_prior_links(self):
        data = self.run_feed([("10", "수정된 글", ""), ("13", "제목 변경", "")])
        self.assertEqual(data["10"]["product"], "100")
        self.assertEqual(data["10"]["photo"], self.archive_data["10"]["photo"])
        self.assertEqual(data["10"]["size"], self.archive_data["10"]["size"])
        self.assertEqual(data["13"]["product"], "100")
        self.assertIn("reviewReason", data["10"])
        self.assertIn("14", data)
        self.assertEqual(sync.read_records(self.archive, "window.MaruBlogArchive="), self.archive_data)

    def test_conflicting_match_requires_review_and_is_idempotent(self):
        entries = [("10", "인천 아파트 노바 블랙라벨 테스트오크 시공", "165 x 1200 x 7.5")]
        data = self.run_feed(entries)
        self.assertEqual(data["10"]["product"], "100")
        self.assertEqual(data["10"]["candidateProduct"], "101")
        self.assertIn("reviewReason", data["10"])
        first = self.output.read_bytes()
        self.run_feed(entries)
        self.assertEqual(first, self.output.read_bytes())

    def test_new_match_and_new_post(self):
        entries = [(post, "인천 아파트 노바 블랙라벨 유세이지 시공", structured_desc()) for post in ("11", "15")]
        data = self.run_feed(entries)
        self.assertEqual(data["11"]["product"], "100")
        self.assertEqual(data["15"]["product"], "100")
        self.assertNotIn("reason", data["11"])

    def test_title_only_is_a_candidate(self):
        row = self.run_feed([("15", "인천 아파트 노바 블랙라벨 유세이지 시공", "165 × 1200 × 7.5")])["15"]
        self.assertNotIn("product", row)
        self.assertEqual(row["candidateProduct"], "100")

    def test_body_review_hold_is_not_replaced_by_rss(self):
        self.archive_data["11"].update(bodyReviewStatus="검토 필요 · 규격 불일치", bodyChecked=True,
                                       bodyReviewReason="본문 규격 불일치")
        self.archive.write_text("window.MaruBlogArchive=" + json.dumps(self.archive_data) + ";", encoding="utf-8")
        result = self.run_feed([("11", "인천 아파트 노바 블랙라벨 유세이지 시공", structured_desc())])["11"]
        self.assertNotIn("product", result)
        self.assertEqual(result["candidateProduct"], "100")
        self.assertEqual(result["bodyReviewReason"], "본문 규격 불일치")

    def test_confirmed_body_link_survives_truncated_unchanged_rss(self):
        self.archive_data["10"]["bodyReviewStatus"] = "본문 확인 · 제품 연결"
        self.archive_data["10"]["bodyChecked"] = True
        self.archive.write_text("window.MaruBlogArchive=" + json.dumps(self.archive_data) + ";", encoding="utf-8")
        result = self.run_feed([("10", "원래 제목", "")])["10"]
        self.assertEqual(result["product"], "100")
        self.assertNotIn("reviewReason", result)

    def test_hansol_valley_natural_spelling_alias(self):
        product = {"id": 10533, "brand": "한솔", "series": "SB강 165",
                   "name": "밸리내추럴", "size": [165, 1205, 7.5]}
        title = "천안 천흥리 신축 단독주택｜한솔홈데코 SB강 165 밸리내추럴 강마루 시공"
        desc = "현장｜천안 서북구 천흥리 단독주택 건축｜더원하우징 마루｜한솔마루_SB강 '벨리내추럴' 규격｜165(W) x 1205(L) x 7.5(T)mm 시공｜청인마루(032-210-6268)"
        result = sync.structured_match(title, desc, [product])
        self.assertEqual(result["product"], "10533")
        self.assertEqual(result["size"], "165 × 1205 × 7.5 mm")
        self.assertIn("밸리내추럴", result["material"])
        self.assertNotIn("product", sync.structured_match(title, desc.replace("1205", "1200"), [product]))
        self.assertNotIn("product", sync.structured_match(title, desc.replace("벨리내추럴", "벨리오크"), [product]))
        self.assertNotIn("product", sync.structured_match(title, desc, [product, dict(product, id=999)]))

    def test_minor_model_vowel_typo_requires_unique_title_and_size(self):
        product = {"id": 200, "brand": "노바", "series": "블랙라벨",
                   "name": "멜로우오크", "size": [165, 1200, 7.5]}
        title = "인천 아파트 노바 블랙라벨 멜로우오크 시공"
        desc = "현장｜인천 아파트 마루｜노바마루 블랙라벨 멜로우오크 규격｜165 x 1200 x 7.5 시공｜청인마루"
        typo = desc.replace("멜로우오크", "맬로우오크")
        self.assertEqual(sync.structured_match(title, typo, [product])["product"], "200")
        self.assertNotIn("product", sync.structured_match("인천 아파트 시공", typo, [product]))
        self.assertNotIn("product", sync.structured_match(title, typo.replace("1200", "1205"), [product]))
        self.assertNotIn("product", sync.structured_match(title, typo, [product, dict(product, id=201, name="밀로우오크")]))
        self.assertNotIn("product", sync.structured_match(title, typo.replace("노바마루", "한솔마루"), [product]))
        self.assertNotIn("product", sync.structured_match(title, typo.replace("맬로우오크", "탤로우오크"), [product]))

    def test_invalid_rss_does_not_write(self):
        old = self.output.read_bytes()
        with self.assertRaises(ValueError):
            self.run_feed([])
        self.assertEqual(old, self.output.read_bytes())

    def test_missing_archive_does_not_write(self):
        self.archive.unlink()
        old = self.output.read_bytes()
        with self.assertRaises(FileNotFoundError):
            self.run_feed([("10", "수정", "")])
        self.assertEqual(old, self.output.read_bytes())

    def test_output_guard_detects_loss(self):
        with self.assertRaises(ValueError):
            sync.assert_links_preserved(self.archive_data, self.feed_data, {"14": self.feed_data["14"]})
        with self.assertRaises(ValueError):
            sync.assert_links_preserved(self.archive_data, self.feed_data, {"13": {"product": "101"}, "14": self.feed_data["14"]})

if __name__ == "__main__":
    unittest.main()
