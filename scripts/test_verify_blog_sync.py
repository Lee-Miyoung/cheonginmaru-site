import unittest

from verify_blog_sync import rss_items, unique_object, verify


class VerificationTests(unittest.TestCase):
    def setUp(self):
        self.archive = {"1": {"product": "100", "bodyChecked": True, "verifiedSpec": "checked"},
                        "2": {"bodyReviewStatus": "보류", "bodyChecked": True},
                        "3": {}}
        self.old = {"4": {"product": "100"}, "5": {}}
        self.products = [{"id": 100, "brand": "노바", "series": "블랙라벨",
                          "name": "유세이지", "size": [165, 1200, 7.5]}]
        self.items = {"6": ("인천 아파트 노바 블랙라벨 유세이지 시공",
                            "현장｜인천 아파트 마루｜노바 블랙라벨 유세이지 규격｜165 × 1200 × 7.5 시공｜청인마루")}
        self.before = {"posts": ["1", "2", "3", "4", "5"],
                       "pairs": [["1", "100"], ["3", "100"], ["4", "100"], ["5", "100"]],
                       "protected": {"3": ["100"], "5": ["100"]},
                       "manual": {"3": [{"id": "100", "size": "실제 규격", "photo": ""}]},
                       "approved": {"5/actual.jpg": [{"id": "100", "size": "실제", "usePhoto": True}]}}
        self.after = {**self.before, "posts": self.before["posts"] + ["6"],
                      "pairs": self.before["pairs"] + [["6", "100"]]}
        self.new = {**self.old, "6": {"product": "100"}}

    def run_verify(self, new=None, after=None):
        return verify(self.archive, self.old, self.new if new is None else new, self.products,
                      self.items, self.before, self.after if after is None else after)

    def test_exact_new_link_and_protection(self):
        report = self.run_verify()
        self.assertEqual(report["added"], [("6", "100")])
        self.assertEqual(report["manual_pairs"], 1)
        self.assertEqual(report["approved_pairs"], 1)

    def test_lost_feed_link_fails(self):
        with self.assertRaises(ValueError):
            self.run_verify(new={"5": {}, "6": {"product": "100"}})

    def test_review_hold_stays_unlinked(self):
        with self.assertRaises(ValueError):
            self.run_verify(new={**self.new, "2": {"product": "100"}})

    def test_approval_photo_option_change_fails(self):
        after = {**self.after, "approved": {"5/actual.jpg": [{"id": "100", "size": "실제", "usePhoto": False}]}}
        with self.assertRaises(ValueError):
            self.run_verify(after=after)

    def test_unverified_portfolio_link_fails(self):
        with self.assertRaises(ValueError):
            self.run_verify(after={**self.after, "pairs": self.after["pairs"] + [["2", "100"]]})

    def test_duplicate_input_fails(self):
        with self.assertRaises(ValueError):
            unique_object([("post", "first"), ("post", "second")])
        with self.assertRaises(ValueError):
            rss_items(b"<rss><channel/></rss>")


if __name__ == "__main__":
    unittest.main()
