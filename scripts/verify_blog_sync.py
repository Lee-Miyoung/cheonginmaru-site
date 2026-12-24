"""Run and independently verify the public blog RSS merge. Never publishes itself."""
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit

import sync_blog_cases as sync

READ_ONLY = [
    sync.ROOT / "scripts" / "sync_blog_cases.py",
    *[sync.CAT / (name + ".js") for name in (
        "products", "tile-catalog", "hardwood", "blog-archive", "cases",
        "case-overrides", "blog-case-overrides", "portfolio-sync",
        "case-approvals", "case-approval-candidates",
    )],
]
BODY_FIELDS = (
    "bodyReviewStatus", "bodyChecked", "bodyReviewedAt", "bodyReviewReason",
    "verifiedMaterial", "verifiedSpec", "verification", "method", "candidates",
    "existingSiteIds",
)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(items):
    result = {}
    for key, value in items:
        require(key not in result, f"JSON 중복 키: {key}")
        result[key] = value
    return result


def records(path, prefix):
    result = sync.read_records(path, prefix)
    json.loads(path.read_text(encoding="utf-8")[len(prefix):].strip().removesuffix(";"),
               object_pairs_hook=unique_object)
    return result


def rss_items(data):
    channel = ET.fromstring(data).find("channel")
    require(channel is not None, "RSS channel 누락")
    result = {}
    for item in channel.findall("item"):
        url = urlsplit(item.findtext("link", ""))
        match = re.fullmatch(r"/chonginmaru/(\d+)", url.path)
        require(url.scheme == "https" and url.hostname == "blog.naver.com" and match,
                "RSS 글 주소 오류")
        post = match[1]
        require(post not in result, f"RSS 중복 글 번호: {post}")
        title = html.unescape(item.findtext("title", "")).strip()
        require(title, f"RSS 제목 누락: {post}")
        desc = html.unescape(re.sub("<[^>]+>", " ", item.findtext("description", "")))
        result[post] = (title, desc)
    require(result, "빈 RSS")
    return result


def effective_pairs(archive, feed):
    return {(post, str(pid)) for post in archive.keys() | feed.keys()
            if (pid := archive.get(post, {}).get("product") or feed.get(post, {}).get("product"))}


def body_metadata(archive, feed, post):
    a, f = archive.get(post, {}), feed.get(post, {})
    # The full-body review recorded in the archive is authoritative.
    return {field: a[field] if field in a else f[field] for field in BODY_FIELDS
            if field in a or field in f}


def pairset(snapshot):
    return set(map(tuple, snapshot["pairs"]))


def verify(archive, old, new, products, items, before, after):
    old_posts = archive.keys() | old.keys()
    new_posts = archive.keys() | new.keys()
    require(old.keys() <= new.keys(), "기존 RSS 글 누락")
    require(old_posts <= new_posts, "보관 목록+RSS 글 누락")
    old_links, new_links = effective_pairs(archive, old), effective_pairs(archive, new)
    require(old_links <= new_links, f"기존 제품 연결 누락 또는 변경: {sorted(old_links - new_links)}")
    for post in old_posts:
        require(body_metadata(archive, old, post) == body_metadata(archive, new, post),
                f"본문 검토 정보 변경: {post}")
        prior = archive.get(post, {}).get("product") or old.get(post, {}).get("product")
        a, f = archive.get(post, {}), old.get(post, {})
        if not prior and (a.get("bodyReviewStatus") or f.get("bodyReviewStatus")):
            require(not new.get(post, {}).get("product"), f"본문 검토 보류 글 연결: {post}")
    known = {str(p["id"]) for p in products}
    added = new_links - old_links
    for post, pid in added:
        require(post not in before["protected"], f"수동·승인·현장 연결 충돌: {post}")
        require(pid in known and post in items, f"신규 제품 또는 RSS 글 미확인: {post}, {pid}")
        matched = sync.structured_match(*items[post], products)
        require(matched and matched.get("product") == pid, f"신규 제품·규격 유일 일치 실패: {post}, {pid}")
    require(set(before["posts"]) <= set(after["posts"]), "포트폴리오 기존 글 누락")
    b, a = pairset(before), pairset(after)
    require(b <= a, f"포트폴리오 기존 연결 누락 또는 변경: {sorted(b - a)}")
    require(a - b <= added, f"검증되지 않은 포트폴리오 신규 연결: {sorted((a - b) - added)}")
    for name in ("manual", "approved"):
        require(before[name] == after[name], f"수동·승인 연결/규격/사진 변경: {name}")
    for post, rows in before["manual"].items():
        require(all((post, str(row["id"])) in b and (post, str(row["id"])) in a for row in rows),
                f"수동 연결 실제 제품/글 쌍 누락: {post}")
    # Approval keys may include a specific image. A previously portfolio-visible
    # approved pair must remain visible; unpublished candidates are not counted.
    approvals = {(key.split("/")[0], str(row["id"]))
                 for key, rows in before["approved"].items() for row in rows}
    require((approvals & b) <= a, "게시된 관리자 승인 연결 누락")
    review_fields = ("reason", "reviewReason", "candidateProduct")
    changed_reviews = [(post, row) for post, row in sorted(new.items())
                       if any(row.get(field) for field in review_fields)
                       and tuple(row.get(field) for field in review_fields) !=
                           tuple(old.get(post, {}).get(field) for field in review_fields)]
    return {
        "posts_before": len(old_posts), "posts_after": len(new_posts),
        "feed_before": len(old), "feed_after": len(new),
        "valid_links_before": len({pair for pair in old_links if pair[1] in known}),
        "valid_links_after": len({pair for pair in new_links if pair[1] in known}),
        "portfolio_pairs_before": len(b), "portfolio_pairs_after": len(a),
        "manual_pairs": len({(p, str(row["id"])) for p, rows in before["manual"].items() for row in rows}),
        "approved_pairs": len(approvals & b),
        "added": sorted(added), "reviews": changed_reviews,
    }


def summarize(report, digest, changed, items):
    clean = lambda s: html.escape(re.sub(r"\s+", " ", str(s)))[:500]
    lines = ["## 청인마루 RSS 검증 결과",
             f"- RSS 원본 SHA-256: `{digest}` ({len(items)}개 글)",
             f"- 고유 글: {report['posts_before']} → {report['posts_after']}",
             f"- RSS 보존: {report['feed_before']} → {report['feed_after']}",
             f"- 유효 자동 제품 연결: {report['valid_links_before']} → {report['valid_links_after']}",
             f"- 실제 포트폴리오 연결: {report['portfolio_pairs_before']} → {report['portfolio_pairs_after']}",
             f"- 수동 연결 {report['manual_pairs']}쌍, 게시 승인 {report['approved_pairs']}쌍 유지",
             "- 기존 글·기존 연결 누락/변경 0건, 동일 RSS 재실행 일치",
             f"- 신규 연결 {len(report['added'])}건, 신규·변경 검토 {len(report['reviews'])}건",
             "- " + ("변경 감지: 배포 검증 전" if changed else "파일 변경 없음")]
    for post, pid in report["added"]:
        lines.append(f"- 신규 [글 {post}](https://blog.naver.com/chonginmaru/{post}): {clean(pid)}")
    for post, row in report["reviews"]:
        reason = row.get("reviewReason") or row.get("reason")
        candidate = row.get("candidateProduct", "")
        lines.append(f"- 검토 [글 {post}](https://blog.naver.com/chonginmaru/{post}): "
                     f"{clean(row.get('title', ''))} / {clean(reason)} / {clean(candidate)}")
    result = "\n".join(lines) + "\n"
    print(result)
    if summary_file := os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(summary_file, "a", encoding="utf-8") as out:
            out.write(result)


def main(rss_path):
    data = rss_path.read_bytes()
    items = rss_items(data)
    original = sync.OUTPUT.read_bytes()
    old = records(sync.OUTPUT, sync.PREFIX)
    archive = records(sync.ARCHIVE, "window.MaruBlogArchive=")
    require(archive, "보관 목록 없음")
    hashes = {path: hashlib.sha256(path.read_bytes()).digest() for path in READ_ONLY}
    products = sync.catalog()
    require(products, "제품 목록 없음")
    before = sync.portfolio_snapshot(old)
    try:
        command = [sys.executable, str(sync.ROOT / "scripts" / "sync_blog_cases.py"), str(rss_path)]
        subprocess.run(command, cwd=sync.ROOT, check=True)
        first = sync.OUTPUT.read_bytes()
        new = records(sync.OUTPUT, sync.PREFIX)
        after = sync.portfolio_snapshot(new)
        report = verify(archive, old, new, products, items, before, after)
        require(rss_path.read_bytes() == data, "RSS 원본 변경")
        subprocess.run(command, cwd=sync.ROOT, check=True)
        require(first == sync.OUTPUT.read_bytes(), "동일 RSS 재실행 불일치")
        require(rss_path.read_bytes() == data, "RSS 원본 변경")
        require(all(hashlib.sha256(path.read_bytes()).digest() == digest for path, digest in hashes.items()),
                "읽기 전용 파일 변경")
    except BaseException:
        sync.OUTPUT.write_bytes(original)
        raise
    summarize(report, hashlib.sha256(data).hexdigest(), first != original, items)


if __name__ == "__main__":
    require(len(sys.argv) == 2, "저장한 RSS XML 파일 하나를 지정하세요.")
    main(Path(sys.argv[1]).resolve())
