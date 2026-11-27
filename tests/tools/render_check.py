"""Browser regressions for redraws. Run after npm run build.
Usage: python -I tests/tools/render_check.py [path/to/index.html]
"""
import json
import pathlib
import subprocess
import sys
from playwright.sync_api import sync_playwright, expect

root = pathlib.Path(__file__).resolve().parents[2]
target = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'dist/index.html'
out = root / 'test-results' / 'render-check'
out.mkdir(parents=True, exist_ok=True)
base = json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e',
     "import {createState} from './src/core/state.mjs';console.log(JSON.stringify(createState()))"],
    cwd=root, text=True, encoding='utf-8'))
errors, failures = [], []


def check(label, condition):
    print(('PASS ' if condition else 'FAIL ') + label, flush=True)
    if not condition:
        failures.append(label)


def page_for(browser, **overrides):
    state = {**base, 'paused': True, 'cookie': True, **overrides}
    ctx = browser.new_context(viewport={'width': 1300, 'height': 820})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.add_init_script('localStorage.setItem("continuum.v1", ' + json.dumps(json.dumps(state)) + ')')
    pg.goto(target.as_uri() + '?debug#' + state['route'])
    pg.wait_for_timeout(600)
    return ctx, pg


def chat_fixture():
    return [dict(id=f'c{i}', title=f'对话 {i}', owner='me', group='今天', messages=[
        dict(id=f'a{i}', role='assistant', text='这条回复应该留在原地。', status='done', think=['已有的思考'])
    ]) for i in range(35)]


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx, pg = page_for(browser, route='chat', act=1, chats=chat_fixture(), activeId='c0', memories=['第一条记忆', '第二条记忆', '第三条记忆'])
    pg.evaluate("""() => {
        window.historyNode = document.querySelector('.history');
        window.historyRows = [...document.querySelectorAll('.hist')];
        historyNode.scrollTop = 300;
        window.historyScroll = historyNode.scrollTop;
        window.historyAnimations = 0;
        historyNode.addEventListener('animationstart', () => historyAnimations++);
        document.querySelector('[data-chat=c1]').click();
    }""")
    pg.wait_for_timeout(100)
    check('sidebar keeps rows, scroll position and completed animations', pg.evaluate("""() =>
        historyNode === document.querySelector('.history') &&
        historyRows.every(n => n.isConnected) && historyNode.scrollTop === historyScroll &&
        historyAnimations === 0"""))

    pg.click('[data-act=settings]')
    pg.wait_for_timeout(300)
    pg.evaluate("""() => {
        window.dialog = document.querySelector('.modal');
        window.backdrop = document.querySelector('.modal-back');
        window.volume = document.querySelector('[data-pref=volume]');
        window.dialogAnimations = 0;
        backdrop.addEventListener('animationstart', () => dialogAnimations++);
    }""")
    pg.click('[data-act=pref-sound]')
    pg.wait_for_timeout(100)
    check('settings toggle keeps the dialog and controls mounted', pg.evaluate("""() =>
        dialog === document.querySelector('.modal') && backdrop.isConnected &&
        volume === document.querySelector('[data-pref=volume]') && dialogAnimations === 0"""))
    pg.click('[data-tab=memory]')
    check('settings tab keeps the dialog shell', pg.evaluate('dialog === document.querySelector(".modal")'))
    pg.wait_for_timeout(500)
    pg.evaluate("window.memoryRows = [...document.querySelectorAll('.mem li')]; window.memoryAnimations = 0; document.querySelector('.mem').addEventListener('animationstart', () => memoryAnimations++)")
    pg.locator('[data-act=forget]').first.click()
    pg.wait_for_timeout(100)
    check('deleting a memory preserves the remaining rows and their animations', pg.evaluate('memoryRows.slice(1).every(n => n.isConnected) && memoryAnimations === 0'))
    pg.screenshot(path=str(out / 'settings.png'))
    pg.click('.modal [data-act=close]')

    pg.locator('.think').evaluate('(el) => el.open = true')
    pg.evaluate("window.oldMessage = document.querySelector('.msg'); window.thought = document.querySelector('.think')")
    pg.fill('#composer textarea', '写一首诗')
    pg.press('#composer textarea', 'Enter')
    pg.wait_for_selector('.caret')
    pg.evaluate("window.cursor = document.querySelector('.caret'); window.streamingMessage = cursor.closest('.msg')")
    pg.wait_for_timeout(150)
    check('streaming updates keep the blinking caret mounted', pg.evaluate('cursor === document.querySelector(".caret")'))
    pg.wait_for_selector('.caret', state='detached', timeout=20000)
    check('new replies preserve earlier messages and expanded thoughts', pg.evaluate('oldMessage.isConnected && thought.isConnected && thought.open'))
    check('stream completion preserves its message container', pg.evaluate('streamingMessage.isConnected'))
    ctx.close()

    support = {**base['support'], 'open': True, 'messages': [
        {'who': 'Continuum 助手', 'text': f'此前的客服消息 {i}'} for i in range(24)]}
    ctx, pg = page_for(browser, support=support)
    pg.evaluate("window.panel = document.querySelector('.sp-panel'); window.bubble = document.querySelector('.sp-msg'); window.field = document.querySelector('.sp-input input')")
    pg.fill('.sp-input input', '你好')
    pg.press('.sp-input input', 'Enter')
    pg.wait_for_selector('.sp-msg.dots')
    pg.fill('.sp-input input', '这是一条尚未发送的草稿')
    pg.evaluate("document.querySelector('.sp-body').scrollTop = 0; window.supportScroll = document.querySelector('.sp-body').scrollTop")
    pg.wait_for_selector('.sp-msg.dots', state='detached')
    check('support replies keep panel, history, draft and focus', pg.evaluate("""() =>
        panel.isConnected && bubble.isConnected && field === document.activeElement &&
        field.value === '这是一条尚未发送的草稿'"""))
    check('support replies do not jump away from older messages', pg.evaluate('document.querySelector(".sp-body").scrollTop === supportScroll'))
    pg.screenshot(path=str(out / 'support.png'))
    ctx.close()

    # Account recovery must still autofill and transition after modal patching.
    ctx, pg = page_for(browser)
    pg.click('.site-actions [data-act=login]')
    pg.click('[data-act=device-continue]')
    pg.click('[data-act=login-linked]')
    pg.get_by_role('heading', name='你上一次登录是在哪台设备？').wait_for()
    pg.locator('.choice').first.click()
    expect(pg.locator('input.autofill')).to_have_value('14:33')
    pg.press('input.autofill', 'Enter')
    pg.click('[data-act=conflict][data-keep="0"]')
    pg.wait_for_selector('#side [data-chat=sos]')
    check('account recovery still autofills once and opens the restored chats', True)
    pg.evaluate("window.chatRows = [...document.querySelectorAll('.hist')]")
    follower = ctx.new_page()
    follower.on('pageerror', lambda e: errors.append(str(e)))
    follower.goto(target.as_uri() + '#chat')
    follower.wait_for_selector('body.follower #side')
    follower.evaluate("window.rows = [...document.querySelectorAll('.hist')]; window.composer = document.querySelector('#composer textarea')")
    pg.click('#side [data-chat=sos]')
    follower.wait_for_selector('.list[data-chat=sos]')
    check('peer presence and broadcasts preserve sidebar nodes and composer',
          pg.evaluate('chatRows.every(n => n.isConnected)') and
          follower.evaluate('rows.every(n => n.isConnected) && composer.isConnected'))

    # Exercise same-page content changes and return navigation on the follower.
    follower.evaluate("location.hash = '#pricing'")
    follower.wait_for_selector('.faq details')
    follower.locator('.faq details').first.evaluate('(el) => el.open = true')
    follower.evaluate("window.site = document.querySelector('.site'); window.faq = document.querySelector('.faq details'); window.header = document.querySelector('.site-header')")
    pg.click('[data-jump="4"]')
    follower.wait_for_selector('.plan-grid.tainted')
    check('same-page story updates preserve site shell and expanded FAQ', follower.evaluate('site.isConnected && header.isConnected && faq.isConnected && faq.open'))
    follower.evaluate("location.hash = '#home'")
    follower.wait_for_selector('.hero')
    follower.evaluate("location.hash = '#chat'")
    follower.wait_for_selector('#composer textarea')
    follower.evaluate("location.hash = '#pricing'")
    follower.wait_for_selector('.plan-grid.tainted')
    check('site/chat navigation renders the correct page after cached updates', True)
    follower.set_viewport_size({'width': 390, 'height': 844})
    follower.screenshot(path=str(out / 'mobile-pricing.png'))
    ctx.close()
    browser.close()

check('no browser errors', not errors)
for error in errors:
    print(error)
if failures:
    raise SystemExit(f'{len(failures)} rendering regressions')
