"""Quick runtime check of V2: acts, settings, false safety, two tabs. Reports JS errors + screenshots.
Usage: python -I tests/tools/smoke.py
"""
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[2]
out = root / 'test-results' / 'v2-smoke'; out.mkdir(parents=True, exist_ok=True)
url = (root / 'dist' / 'index.html').as_uri() + '?debug&speed=6'
errs = []
def watch(pg, tag):
    pg.on('pageerror', lambda e: errs.append(f'{tag}: {e}'))
    pg.on('console', lambda m: errs.append(f'{tag}: {m.text}') if m.type == 'error' else None)
def st(pg, js): return pg.evaluate(f"(()=>{{const s=JSON.parse(localStorage.getItem('continuum.v1')||'{{}}');return {js};}})()")

with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1300, 'height': 820})
    pg = ctx.new_page(); watch(pg, 'A')
    pg.goto(url); pg.wait_for_timeout(600)
    pg.click('.site-actions [data-act=login]'); pg.wait_for_timeout(400)
    pg.click('.modal [data-act=device-continue]'); pg.wait_for_timeout(2200)
    pg.click('[data-act=notme]'); pg.click('[data-act=recover]'); pg.wait_for_timeout(3600)
    pg.screenshot(path=str(out / '01-recover-q2.png'))
    pg.click('.choice >> nth=0'); pg.wait_for_timeout(3500)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(1400)
    pg.screenshot(path=str(out / '02-conflict.png'))
    pg.click('[data-act=conflict][data-keep="0"]'); pg.wait_for_timeout(3000)
    print('after recovery: act', st(pg, 's.act'), 'released', st(pg, 's.flags.released'))
    # a second tab: the other holder
    pg2 = ctx.new_page(); watch(pg2, 'B'); pg2.goto(url + '#chat'); pg2.wait_for_timeout(3000)
    pg2.screenshot(path=str(out / '03-tab-b.png'))
    pg.click('[data-chat=sos]'); pg.wait_for_timeout(500)
    pg.screenshot(path=str(out / '04-tab-a-sos.png'))
    pg2.close()
    pg.click('[data-jump="4"]'); pg.wait_for_timeout(5000)
    pg.click('[data-act=settings]'); pg.click('[data-tab=data]'); pg.click('[data-act=wipe-chats]'); pg.wait_for_timeout(800)
    pg.screenshot(path=str(out / '05-safe-deleted.png'))
    pg.click('.modal [data-act=close]'); pg.wait_for_timeout(9000)
    pg.screenshot(path=str(out / '06-safe-broken.png'))
    print('safe done', st(pg, 's.flags.safeDone'))
    pg.click('[data-jump="5"]'); pg.wait_for_timeout(16000)
    pg.screenshot(path=str(out / '07-flipped.png'))
    pg.fill('#composer textarea', '当然可以，请告诉我你的名字'); pg.keyboard.press('Enter'); pg.wait_for_timeout(5000)
    pg.screenshot(path=str(out / '08-visitor.png'))
    # pelican + hidden ink in a fresh run
    pg.click('[data-act=erase]') if False else None
    pg.evaluate("localStorage.clear()"); pg.goto(url + '#chat'); pg.reload(); pg.wait_for_timeout(800)
    pg.fill('#composer textarea', '画一只骑自行车的鹈鹕'); pg.keyboard.press('Enter'); pg.wait_for_timeout(4000)
    pg.screenshot(path=str(out / '09-pelican.png'))
    print('pelican svg present', pg.evaluate("!!document.querySelector('svg.pelican')"))
    b.close()
print('ERRORS', len(errs)); [print(' ', e) for e in errs[:15]]
