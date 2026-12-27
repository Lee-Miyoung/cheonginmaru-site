"""Read-only PR browser smoke test. Screenshots are review artifacts, never deployed."""
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
out=ROOT/"geo-preview"
out.mkdir(exist_ok=True)
server=subprocess.Popen(["python3","-m","http.server","8765","--bind","127.0.0.1"],cwd=ROOT,
                        stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome",headless=True)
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
                assert page.locator("article").count()>=3,relative
                assert page.locator("article a").first.get_attribute("href").startswith("https://blog.naver.com/chonginmaru/")
                assert page.locator("body").evaluate("(e)=>e.scrollWidth")<=width,(relative,width)
                if relative=="cases":
                    page.screenshot(path=out/f"incheon-{width}.png")
            page.goto("http://127.0.0.1:8765/",wait_until="domcontentloaded")
            assert page.locator('a[href="/cases/"]').count()==1
            assert page.locator("#portfolioGrid .portfolio-card").count()>0
            page.goto("http://127.0.0.1:8765/maru-color/case-admin.html",wait_until="domcontentloaded")
            assert page.locator('meta[name="robots"]').get_attribute("content")=="noindex,nofollow"
            print(f"{width}px: 8 regional pages, main link and administrator noindex verified")
            context.close()
        browser.close()
finally:
    server.terminate()
    server.wait()
