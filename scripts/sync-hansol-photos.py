"""Register verified Hansol product photos missing from the partner price page."""
import concurrent.futures
import html
import io
import json
import os
import re
import sys
import urllib.request
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urljoin, urlsplit

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / 'price.html'
TEST_PAGE = 'https://cheonginmaru.com/price.html'
HOSTS = {'hansolhomedeco.co.kr', 'www.hansolhomedeco.co.kr'}
DETAIL_PATH = '/extension/deco/product/index.do'


def read(url, limit=16_000_000):
    with urllib.request.urlopen(url, timeout=20) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError('Response exceeds size limit')
    return data


def normalize(name):
    return re.sub(r'\s+|\(?\bnew\b\)?', '', name, flags=re.I)


def photo(job):
    product_id, model, detail = job
    try:
        page = read(detail).decode('utf-8', 'replace')
        title = re.search(r'<h2 class="h2_tit">\s*([^<]+)', page)
        if not title or normalize(html.unescape(title[1])) != normalize(model):
            return product_id, None
        block = re.search(r"""id=["']detail_""" + product_id + r"""["']>(.*?)</div>""", page, re.S)
        source = re.search(r'<img\b[^>]*\bsrc="([^"]+)"', block[1]) if block else None
        if not source:
            return product_id, None
        url = urljoin(detail, html.unescape(source[1]))
        parts = urlsplit(url)
        if parts.scheme != 'https' or parts.hostname not in HOSTS or parts.username or parts.password:
            return product_id, None
        with Image.open(io.BytesIO(read(url))) as original:
            image = ImageOps.exif_transpose(original).convert('RGB')
            image.thumbnail((1000, 1000), Image.Resampling.LANCZOS)
            output = io.BytesIO()
            image.save(output, format='WEBP', quality=86)
        return product_id, output.getvalue()
    except (ValueError, OSError, SyntaxError):
        return product_id, None


def main():
    page = PAGE.read_text()
    match = re.search(r'const HANSOL_PRODUCT_IMAGES = (\{.*?\});', page, re.S)
    registered = json.loads(match[1])
    approved_page = read(TEST_PAGE + '?t=test').decode()
    feed = re.search(r"""const FEED_URL\s*=\s*['"]([^'"]+)""", approved_page)[1]
    if urlsplit(feed).scheme != 'https' or urlsplit(feed).hostname != 'script.google.com':
        raise ValueError('Unexpected feed host')
    query = urlencode({'t': os.getenv('HANSOL_PHOTO_FEED_TOKEN') or 'test', 'nocache': 1})
    rows = json.loads(read(feed + '?' + query))['productLinks']

    jobs = {}
    conflicts = set()
    for row in rows:
        brand, model = row.get('brand'), row.get('model')
        if '한솔' not in str(brand) or not isinstance(model, str) or not model.strip():
            continue
        for url in row.get('photo', []):
            parts = urlsplit(url)
            if parts.scheme != 'https' or parts.hostname not in HOSTS or parts.username or parts.password or parts.path != DETAIL_PATH:
                continue
            product_id = parse_qs(parts.query).get('prdId', [''])[0]
            if not re.fullmatch(r'PRD\d{17}', product_id):
                continue
            existing = registered.get(product_id, '')
            if existing.startswith('/images/hansol-products/') and (ROOT / existing.lstrip('/')).is_file():
                continue
            if product_id in jobs and normalize(jobs[product_id][1]) != normalize(model):
                conflicts.add(product_id)
            jobs[product_id] = (product_id, model, url)

    added = 0
    unresolved = len(conflicts)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        for product_id, data in pool.map(photo, (job for key, job in jobs.items() if key not in conflicts)):
            if not data:
                unresolved += 1
                continue
            path = Path('images/hansol-products') / (product_id + '.webp')
            (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
            (ROOT / path).write_bytes(data)
            registered[product_id] = '/' + path.as_posix()
            added += 1
    if added:
        updated = json.dumps(registered, indent=2, ensure_ascii=False)
        PAGE.write_text(page[:match.start(1)] + updated + page[match.end(1):])
    print(f'Added {added} photos. Unverified: {unresolved}.')


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        sys.exit(f'Hansol photo sync failed: {type(error).__name__}')
