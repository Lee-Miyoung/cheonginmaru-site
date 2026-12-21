#!/usr/bin/env python3
"""Read public SmartEditor images only, for visual review of homepage covers.
Never writes repository data. Output is a local manifest and review previews.
Usage: python scripts/collect_home_covers.py OUTPUT_DIR POST [POST ...]
"""
import argparse
import concurrent.futures as cf
import hashlib
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen
from PIL import Image, ImageOps, ImageDraw

BLOG = 'https://blog.naver.com'
IMAGE_HOSTS = {'postfiles.pstatic.net', 'blogfiles.naver.net'}
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'

def safe_url(url, hosts):
    try:
        u = urlsplit(url)
        return u.scheme == 'https' and u.hostname in hosts and not u.username and not u.password and u.port in (None,443) and not re.search(r'[\s"<>\\]',url)
    except ValueError:
        return False

def fetch(url, hosts, limit):
    if not safe_url(url, hosts):
        raise ValueError('unexpected public host')
    with urlopen(Request(url, headers={'User-Agent':UA}), timeout=25) as res:
        if not safe_url(res.geturl(), hosts):
            raise ValueError('unexpected redirect')
        data = res.read(limit + 1)
        if len(data) > limit:
            raise ValueError('response too large')
        return data

class BlogParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.frame = ''
        self.urls = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'iframe' and a.get('id') == 'mainFrame':
            self.frame = a.get('src','')
        if tag == 'img' and 'se-image-resource' in a.get('class','').split():
            url = a.get('data-lazy-src') or a.get('src') or ''
            if safe_url(url, IMAGE_HOSTS) and url not in self.urls:
                self.urls.append(url)

def collect(post):
    if not re.fullmatch(r'\d{8,16}',post):
        raise ValueError('invalid post')
    url = BLOG + '/chonginmaru/' + post
    p = BlogParser()
    p.feed(fetch(url,{'blog.naver.com'},3_000_000).decode('utf-8'))
    if p.frame:
        frame = urljoin(url,p.frame)
        # frame must still refer to the requested public post.
        from urllib.parse import parse_qs
        q = parse_qs(urlsplit(frame).query)
        if q.get('blogId') != ['chonginmaru'] or q.get('logNo') != [post]:
            raise ValueError('frame post mismatch')
        p = BlogParser()
        p.feed(fetch(frame,{'blog.naver.com'},4_000_000).decode('utf-8'))
    if not p.urls:
        raise ValueError('no SmartEditor body images')
    if len(p.urls) > 80:
        raise ValueError('too many images; review separately')
    return p.urls

def inspect_one(url):
    try:
        data = fetch(url,IMAGE_HOSTS,15_000_000)
        im = Image.open(io.BytesIO(data))
        im.load()
        if min(im.size)<400: return None
        # Original file is retained unmodified. Thumbnails are local analysis only.
        return data, im, hashlib.sha256(data).hexdigest()
    except Exception:
        return None

def inspect_post(out,post):
    urls = collect(post)
    d=out/post
    d.mkdir(parents=True,exist_ok=True)
    result=[]
    with cf.ThreadPoolExecutor(max_workers=6) as pool:
        images = list(pool.map(inspect_one,urls))
    for i,(url,item) in enumerate(zip(urls,images),1):
        if not item: continue
        data,im,digest=item
        ext={'JPEG':'jpg','PNG':'png','WEBP':'webp'}.get(im.format)
        if not ext: continue
        f=f'{i}.{ext}'; (d/f).write_bytes(data)
        result.append({'index':i,'url':url,'file':f,'width':im.width,'height':im.height,'sha256':digest})
    # OCR is supplementary. The scheduled reviewer MUST view actual images
    # at sufficient resolution; missing OCR language or uncertain scene => review.
    for j in range(0,len(result),9):
        subset=result[j:j+9]; canvas=Image.new('RGB',(660,((len(subset)+2)//3)*190),'white')
        draw=ImageDraw.Draw(canvas)
        for k,e in enumerate(subset):
            im=ImageOps.exif_transpose(Image.open(d/e['file'])).convert('RGB')
            im.thumbnail((214,164)); x=(k%3)*220;y=(k//3)*190
            canvas.paste(im,(x+(220-im.width)//2,y)); draw.text((x+6,y+165),str(e['index']),fill='black')
        canvas.save(d/f'contact-{j//9+1}.jpg',quality=85)
    manifest={'post':post,'images':result,'sourceCount':len(urls),'unavailable':len(urls)-len(result)}
    (d/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    print(post,len(result),'/',len(urls),flush=True)
    return manifest

def main():
    p=argparse.ArgumentParser();p.add_argument('output',type=Path);p.add_argument('posts',nargs='+');a=p.parse_args()
    a.output.mkdir(parents=True,exist_ok=True)
    with cf.ThreadPoolExecutor(max_workers=3) as pool:
        futures={pool.submit(inspect_post,a.output,post):post for post in a.posts}
        failed=False
        for f in cf.as_completed(futures):
            try: f.result()
            except Exception as e:
                failed=True
                print(f'{futures[f]}: FAILED {e}',flush=True)
        if failed: raise SystemExit(1)
if __name__=='__main__':main()
