"""Quick runtime check: jump through every act via the debug panel and report JS errors."""
import pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[2];url=(root/'dist'/'index.html').as_uri()+'?debug&speed=6'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1300,'height':820})
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(url);pg.wait_for_timeout(500)
    pg.click('.site-actions [data-act=login]');pg.wait_for_timeout(500);pg.screenshot(path=str(root/'test-results'/'smoke-login.png'))
    pg.click('.modal [data-act=close]');pg.goto(url+'#pricing');pg.wait_for_timeout(300);pg.click('[data-plan=Pro]',force=True);pg.wait_for_timeout(300)
    for a in [3,4,5]:
        pg.click(f'[data-jump="{a}"]');pg.wait_for_timeout(9000);pg.screenshot(path=str(root/'test-results'/f'smoke-act{a}.png'))
    pg.goto(url+'#home');pg.wait_for_timeout(400);pg.screenshot(path=str(root/'test-results'/'smoke-home.png'))
    b.close()
print('ERRORS',len(errs));[print(' ',e) for e in errs[:10]]
