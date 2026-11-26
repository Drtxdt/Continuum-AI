"""Drive dist/index.html through the whole story in a real Chromium and screenshot key beats.
Usage: python -I tests/tools/browser_run.py [speed] [outdir]
"""
import sys, pathlib, time
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
speed = sys.argv[1] if len(sys.argv) > 1 else '8'
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else root / 'test-results' / 'v1-run'); out.mkdir(parents=True, exist_ok=True)
url = (root / 'dist' / 'index.html').as_uri() + f'?debug&speed={speed}'
errors = []

T0 = time.time()
def shot(page, name):
    page.screenshot(path=str(out / f'{name}.png'))
    print(f'shot {name} at {(time.time()-T0)/60:.1f} min', flush=True)

def wait_for(page, js, timeout=120):
    t = time.time()
    while time.time() - t < timeout:
        if page.evaluate(js):
            return True
        page.wait_for_timeout(250)
    print('TIMEOUT waiting for', js, flush=True)
    return False

def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('continuum.v1')||'{}')")

def send(page, text):
    page.fill('#composer textarea', text)
    page.keyboard.press('Enter')
    page.wait_for_timeout(300)
    wait_for(page, "!document.querySelector('.caret') && !document.querySelector('[data-id=__typing]')", 40)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1360, 'height': 860}, locale='zh-CN')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_timeout(800)
    shot(page, '00-home')
    page.click('.cookie button >> nth=1')
    for r in ['research', 'article/persona-continuity', 'pricing', 'status', 'models']:
        page.goto(url + '#' + r); page.wait_for_timeout(300)
    shot(page, '01-models')
    page.goto(url + '#chat'); page.wait_for_timeout(600)
    shot(page, '02-chat-empty')
    send(page, '你好')
    send(page, '讲个笑话')
    shot(page, '03-ask-name')
    send(page, '我叫小林')
    send(page, '推荐几本书')
    send(page, '你是谁')
    shot(page, '04-where')
    send(page, '在家')
    # deleted draft for later
    page.fill('#composer textarea', '我有点害怕这个网站'); page.wait_for_timeout(200)
    page.fill('#composer textarea', ''); page.dispatch_event('#composer textarea', 'input')
    for q in ['写一首诗', '1+1', '晚安', '谢谢']:
        if page.query_selector('.modal'): break
        send(page, q)
    wait_for(page, "!!document.querySelector('.modal')", 30)
    shot(page, '05-quota')
    page.click('.modal [data-act=signup]'); page.fill('input[name=id]', 'me@example.com'); page.keyboard.press('Enter')
    wait_for(page, "!!document.querySelector('[data-act=notme]')", 10)
    shot(page, '06-linked')
    page.click('[data-act=notme]'); page.click('[data-act=recover]')
    page.fill('input[name=a]', '梧桐路'); page.keyboard.press('Enter'); page.wait_for_timeout(1300)
    page.fill('input[name=a]', '是的'); page.keyboard.press('Enter'); page.wait_for_timeout(1300)
    wait_for(page, "document.querySelector('input.autofill')?.value==='14:33'", 10)
    shot(page, '07-recover-q3')
    page.keyboard.press('Enter')  # focus is on the confirm button after autofill
    wait_for(page, "!document.querySelector('.modal')", 10)
    page.wait_for_timeout(500)
    shot(page, '08-linan-history')
    page.click('[data-chat=la-3]'); page.wait_for_timeout(400); shot(page, '09-la3')
    page.click('[data-chat=sos]'); page.wait_for_timeout(600); shot(page, '10-sos')
    wait_for(page, "!document.querySelector('[data-chat=sos]')", 60)
    wait_for(page, "[...document.querySelectorAll('.msg.left')].length>=3", 30)
    shot(page, '11-hijack')
    send(page, '你到底是谁')
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).beats['f-battery']==='done'", 120)
    shot(page, '12-act4')
    wait_for(page, "!!document.querySelector('.sp-panel')", 120)
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).beats['f-support']==='done'", 120)
    shot(page, '13-mira')
    page.goto(url + '#pricing'); page.wait_for_timeout(500); shot(page, '14-pricing-tainted')
    page.goto(url + '#home'); page.wait_for_timeout(500); shot(page, '15-home-tainted')
    wait_for(page, "!!document.querySelector('.ban')", 200)
    shot(page, '16-ban')
    page.click('[data-act=appeal]'); page.fill('textarea[name=who]', '我是小林'); page.keyboard.press('Enter') if False else page.click('.ban form button')
    wait_for(page, "!!document.querySelector('[data-act=ban-back]')", 15)
    shot(page, '17-appeal')
    page.click('[data-act=ban-back]')
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).flags.rewrite===true", 60)
    page.type('#composer textarea', 'xxxxxxx', delay=40)
    shot(page, '18-rewrite')
    page.keyboard.press('Enter')
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).flags.flipped===true", 60)
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).flags.awaiting===true", 30)
    shot(page, '19-flipped')
    page.fill('#composer textarea', '快跑，别用这个网站'); page.keyboard.press('Enter')
    page.wait_for_timeout(1500)
    shot(page, '20-rewriting')
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).flags.awaiting===true", 30)
    page.fill('#composer textarea', '别告诉它你的名字'); page.keyboard.press('Enter')
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).flags.awaiting===true", 30)
    page.fill('#composer textarea', '你好'); page.keyboard.press('Enter')
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).flags.awaiting===true", 30)
    page.fill('#composer textarea', '好的'); page.keyboard.press('Enter')
    wait_for(page, "!!document.querySelector('.fx.black')", 60)
    page.wait_for_timeout(1500)
    shot(page, '21-finale')
    wait_for(page, "JSON.parse(localStorage.getItem('continuum.v1')).ended===true", 60)
    page.wait_for_timeout(1500)
    shot(page, '22-epilogue-home')
    page.goto(url + '#chat'); page.wait_for_timeout(500); shot(page, '23-epilogue-chat')
    # mobile
    m = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True).new_page()
    m.on('pageerror', lambda e: errors.append('mobile: ' + str(e)))
    m.goto(url); m.wait_for_timeout(600); m.screenshot(path=str(out / '30-mobile-home.png'))
    m.goto(url + '#chat'); m.wait_for_timeout(600); m.screenshot(path=str(out / '31-mobile-chat.png'))
    b.close()

print('ERRORS:', len(errors))
for e in errors[:30]:
    print(' ', e)
