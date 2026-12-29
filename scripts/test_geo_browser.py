"""Read-only PR browser smoke test. Screenshots are review artifacts, never deployed."""
from pathlib import Path
import subprocess
import os
import importlib.util
spec=importlib.util.spec_from_file_location("geo",Path(__file__).with_name("build-geo.py"))
geo=importlib.util.module_from_spec(spec);spec.loader.exec_module(geo)
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/"geo-preview"
out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],cwd=ROOT,
                        stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ["GEO_CHROMIUM"],headless=True) if os.environ.get("GEO_CHROMIUM") else p.chromium.launch(channel="chrome",headless=True)
        for width,height in [(390,844),(1440,900)]:
            context=browser.new_context(viewport={"width":width,"height":height},java_script_enabled=False)
            # External images/scripts are not needed: this verifies the public HTML offline.
            context.route("**/*",lambda route:route.continue_() if route.request.url.startswith("http://127.0.0.1:8765/") else route.abort())
            page=context.new_page()
            for f in sorted((ROOT/"cases").rglob("index.html")):
                relative=f.relative_to(ROOT).parent.as_posix()
                response=page.goto("http://127.0.0.1:8765/"+relative+"/",wait_until="domcontentloaded")
                assert response and response.status==200,relative
                assert page.locator("h1").count()==1,relative
                if page.locator("html[data-form-page]").count():
                    assert page.locator("a.cta").first.get_attribute("href").startswith("/maru-color/")
                    assert page.locator("body").evaluate("(e)=>e.scrollWidth")<=width,(relative,width)
                    if relative in ("cases/forms","cases/form-wood-190","cases/form-tile-sq600"):
                        page.screenshot(path=out/f"{relative.replace('/','-')}-{width}.png")
                    continue
                if relative in ("cases/walls","cases/signiwall"):
                    name="벽장재" if relative=="cases/walls" else "동화 시그니월"
                    assert name in page.locator("h1").inner_text(),relative
                    assert page.locator("article").count()>=(60 if relative=="cases/walls" else 27),relative
                    assert page.locator("nav.region").count()==1,relative
                    assert page.locator("article a").first.get_attribute("href").startswith("https://blog.naver.com/chonginmaru/")
                    assert page.locator("body").evaluate("(e)=>e.scrollWidth")<=width,(relative,width)
                    for img in page.locator("article img:visible").all()[:3]:
                        img.scroll_into_view_if_needed()
                        assert img.evaluate("(el)=>el.decode().then(()=>el.naturalWidth>0).catch(()=>false)")
                    page.screenshot(path=out/f"{relative.replace('/','-')}-{width}.png")
                    continue
                assert page.locator("article").count()>=(1 if relative.split("/")[-1] in (geo.PRIORITY_KEYS|geo.CASE_LANDING_KEYS) else 3),relative
                assert page.locator("h2.case-heading").inner_text()=="시공사례"
                assert page.locator("nav.region > details").count()==1
                grouped=page.locator(".case-more").first
                if grouped.count():
                    assert not grouped.locator("article").first.is_visible()
                    grouped.locator("summary").click()
                    assert grouped.locator("article").first.is_visible()
                    grouped.locator("summary").click()
                if relative in ("cases","cases/seoul","cases/gyeonggi"):
                    areas=page.locator("#service-areas")
                    areas.locator("summary").click()
                    assert areas.locator("p").first.is_visible()
                    assert page.locator("body").evaluate("(e)=>e.scrollWidth")<=width,(relative,width)
                    areas.screenshot(path=out/f"{relative.replace('/','-')}-areas-{width}.png")
                    areas.locator("summary").click()
                    page.evaluate("window.scrollTo(0,0)")
                assert not page.locator("body").inner_text().count("확인된 시공 기록")
                assert not page.locator("body").inner_text().count("관리자 승인")
                assert page.locator("article a").first.get_attribute("href").startswith("https://blog.naver.com/chonginmaru/")
                assert page.locator("body").evaluate("(e)=>e.scrollWidth")<=width,(relative,width)
                if relative in ("cases","cases/seoul","cases/products","cases/songdo","cases/brand-hansol","cases/seoul-engineered","cases/gyeonggi","cases/gyeonggi-hardwood","cases/chungcheong","cases/gwangmyeong","cases/dongtan","cases/sejong","cases/seoul-gangnam","cases/cheonan","cases/cheongju"):
                    for img in page.locator("article img:visible").all()[:3]:
                        img.scroll_into_view_if_needed()
                        assert img.evaluate("(el)=>el.decode().then(()=>el.naturalWidth>0).catch(()=>false)")
                    page.evaluate("window.scrollTo(0,0)")
                    page.screenshot(path=out/f"{relative.replace('/','-')}-{width}.png")
                    if relative in ("cases/seoul","cases/gyeonggi","cases/seoul-gangnam","cases/dongtan"):
                        page.locator("h2.case-heading").evaluate("(el)=>el.scrollIntoView({block:'start'})")
                        page.screenshot(path=out/f"{relative.replace('/','-')}-gallery-{width}.png")
            page.goto("http://127.0.0.1:8765/",wait_until="domcontentloaded")
            assert page.locator('a[href="/cases/"]').count()==2
            assert page.locator("#portfolioGrid .portfolio-card").count()>0
            page.screenshot(path=out/f"home-{width}.png")
            guide=page.locator("#local-cases")
            required_links={"/cases/","/cases/songdo/","/cases/cheongna/","/cases/geomdan/","/cases/bupyeong/","/cases/yeongjong/","/cases/seoul/","/cases/gyeonggi/","/cases/bucheon/","/cases/siheung/","/cases/suwon/","/cases/walls/","/cases/signiwall/","/cases/chungcheong/","/cases/products/","#contact"}
            actual_links=guide.locator("nav a").evaluate_all("(els)=>els.map(e=>e.getAttribute('href'))")
            assert "/cases/#service-areas" in actual_links
            assert required_links.issubset(actual_links),(required_links-set(actual_links))
            assert len(actual_links)==len(set(actual_links)),actual_links
            assert guide.evaluate("(e)=>e.scrollWidth")<=width
            details=guide.locator(".local-case-more")
            assert not details.locator("a").first.is_visible()
            details.locator("summary").click()
            assert details.locator("a").first.is_visible()
            details.locator("summary").click()
            guide.scroll_into_view_if_needed()
            page.screenshot(path=out/f"home-link-{width}.png")
            for path in guide.locator("nav a[href^='/cases/']").evaluate_all("(els)=>els.map(e=>e.getAttribute('href'))"):
                assert (ROOT/path.split("#",1)[0].strip("/")/"index.html").exists(),path
            for private in ("price.html","stock.html","reply.html","internal-stats.html","leak-estimate.html","leak-dashboard.html","maru-color/case-admin.html","maru-color/case-approval-publish.html","maru-color/home-cover-admin.html"):
                page.goto("http://127.0.0.1:8765/"+private,wait_until="domcontentloaded")
                assert page.locator('meta[name="robots"]').get_attribute("content")=="noindex,nofollow",private
            print(f"{width}px: {len(list((ROOT/'cases').rglob('index.html')))} case pages, main link and 9 private noindex verified")
            context.close()
            context=browser.new_context(viewport={"width":width,"height":height},is_mobile=(width==390),has_touch=(width==390))
            context.route("**/*",lambda route:route.continue_() if route.request.url.startswith("http://127.0.0.1:8765/") else route.abort())
            page=context.new_page()
            page.goto("http://127.0.0.1:8765/maru-color/",wait_until="domcontentloaded")
            page.locator("#query").fill("스토리플로어")
            cards=page.locator("#gallery article")
            assert cards.count()==17,cards.count()
            for ident in (165000,190002):
                page.locator(f'article[data-id="{ident}"] .pickButton').click()
            page.locator("#openTray").click()
            summary=page.locator("#quoteItems").inner_text()
            assert all(x in summary for x in ("스토리플로어 165","스토리플로어 190","조슈아베이지")),summary
            page.locator("#quoteClose").click()
            for card in cards.all():
                img=card.locator(".picture img")
                img.scroll_into_view_if_needed()
                assert img.evaluate("(el)=>el.decode().then(()=>el.naturalWidth>0).catch(()=>false)")
            page.locator('a[href="/cases/products/"]').scroll_into_view_if_needed()
            page.screenshot(path=out/f"catalog-{width}.png")
            # Existing compare and selection UI, no real customer information or network writes.
            assert page.locator('a[href="/cases/products/"]').count()==1
            page.locator('a[href="/cases/products/"]').click()
            assert page.locator("h1").inner_text()=="브랜드·제품 전체 마루 시공사례"
            page.locator("nav.region > details > summary").click()
            page.locator('a[href="/cases/forms/"]').click()
            assert page.locator("h1").inner_text()=="마루 형태·폭·규격별 비교"
            for path,selector in (("form-wood-190",'#widths button[data-width="190"][aria-pressed="true"]'),
                                  ("form-tile-sq600",'#tileBands button[data-band="sq600"][aria-pressed="true"]'),
                                  ("form-dry-spc310",'#tileBands button[data-band="spc310"][aria-pressed="true"]'),
                                  ("form-hardwood-hw190",'#tileBands button[data-band="hw190"][aria-pressed="true"]')):
                page.goto("http://127.0.0.1:8765/cases/"+path+"/",wait_until="domcontentloaded")
                page.locator("a.cta").click()
                page.locator(selector).wait_for(state="visible",timeout=15000)
            print(f"{width}px: 4 exact catalogue filter destinations verified")
            print(f"{width}px: existing Storyfloor filtering, 2 product selection, quote dialog, 17 photos, product-case link verified")
            context.close()
        browser.close()
finally:
    server.terminate()
    server.wait()
