#!/usr/bin/env python3
"""Read-only weekly check of the exact catalog download registry on production.
Never replaces an unverified product, and never commits a report to the site.
"""
import concurrent.futures, hashlib, json, pathlib, re, subprocess, tempfile
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen

SITE = "https://cheonginmaru.com"
MAX_BYTES = 180_000_000

def registry(html):
    match = re.search(r"\bconst\s+brands\s*=\s*", html)
    if not match:
        raise ValueError("brand registry not found")
    data, _ = json.JSONDecoder().raw_decode(html[match.end():])
    if not isinstance(data, list) or not data:
        raise ValueError("empty brand registry")
    return data

def downloads(data):
    rows = []
    for brand in data:
        for group, items in brand.get("catalogsByLabel", {}).items():
            for item in items:
                url = item.get("catalogUrl")
                if not url and item.get("file"):
                    url = SITE + "/catalogs/" + quote(item["file"], safe="/")
                if not url:
                    continue
                if urlparse(url).scheme != "https":
                    raise ValueError("non-HTTPS catalog URL: " + url)
                rows.append((brand["name"], group, item["productsDesc"], url))
    if not rows:
        raise ValueError("no catalog downloads found")
    return sorted(rows)

def verify(url):
    with tempfile.TemporaryDirectory() as tmp:
        file = pathlib.Path(tmp) / "catalog.pdf"
        cmd = ["curl", "--silent", "--show-error", "--fail", "--location",
               "--proto", "=https", "--proto-redir", "=https", "--max-redirs", "8",
               "--connect-timeout", "15", "--max-time", "150", "--retry", "1",
               "--retry-delay", "3", "--retry-max-time", "170",
               "--max-filesize", str(MAX_BYTES), "--output", str(file),
               "--write-out", "%{http_code}", url]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=340)
        output = {"http": result.stdout, "ok": False}
        if result.returncode or not file.exists():
            return dict(output, reason=(result.stderr.strip()[-350:] or "download failed"))
        size = file.stat().st_size
        with file.open("rb") as f:
            first=f.read(8)
            f.seek(max(0,size-4096)); last=f.read()
        if not first.startswith(b"%PDF-") or b"%%EOF" not in last:
            return dict(output, reason="not a complete PDF", bytes=size)
        info = subprocess.run(["pdfinfo", str(file)], capture_output=True, text=True, timeout=40)
        pages = re.search(r"^Pages:\s+(\d+)\s*$",info.stdout,re.M)
        if info.returncode or not pages or int(pages.group(1)) < 1:
            return dict(output, reason="PDF parse failed", bytes=size)
        with file.open("rb") as f:
            digest = hashlib.file_digest(f, "sha256").hexdigest()
        return dict(output, ok=True, bytes=size, pages=int(pages.group(1)), sha256=digest)

def main():
    source = downloads(registry(pathlib.Path("index.html").read_text(encoding="utf-8")))
    with urlopen(Request(SITE+"/", headers={"User-Agent":"CheonginmaruCatalogAudit/1.0","Cache-Control":"no-cache"}),timeout=40) as r:
        live = downloads(registry(r.read(5_000_000).decode("utf-8")))
    if live != source:
        raise RuntimeError("production catalog registry differs from latest checkout; do not deploy or assume links are current")
    urls=sorted({row[3] for row in live})
    checks={}
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        jobs={pool.submit(verify,url):url for url in urls}
        for future in concurrent.futures.as_completed(jobs):
            url=jobs[future]
            try: checks[url]=future.result()
            except Exception as exc: checks[url]={"ok":False,"reason":str(exc)}
    report=[dict(brand=b,group=g,product=p,url=u,**checks[u]) for b,g,p,u in live]
    pathlib.Path("catalog-audit.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    for row in report:
        print(("OK" if row["ok"] else "UNVERIFIED"),row["brand"],row["product"],row.get("pages",row.get("reason","")))
    failed=[row for row in report if not row["ok"]]
    print(f"Verified {len(report)-len(failed)}/{len(report)} catalog entries.")
    # A blocked host is not proof of permanent deletion. No writes or deletions.
    return int(bool(failed))

if __name__=="__main__":
    raise SystemExit(main())
