"""RC edge-case regressions using isolated saved-state fixtures.
Usage: python -I -u tests/tools/rc_check.py [chromium|firefox|webkit]
"""
import json
import pathlib
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright, expect

root = pathlib.Path(__file__).resolve().parents[2]
out = root / 'test-results' / 'rc-check'
out.mkdir(parents=True, exist_ok=True)
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
url = (root / 'dist/index.html').as_uri()
base = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import {createState} from './src/core/state.mjs';import {linanChats} from './src/story/script.mjs';const s=createState();s.chats=linanChats();console.log(JSON.stringify(s))"],
    cwd=root, text=True, encoding='utf-8'))
errors = []
checks = []
(out / f'{engine}.json').write_text(json.dumps({'passed': False, 'status': 'running'}), encoding='utf-8')


def check(label, ok):
    assert ok, label
    checks.append(label)
    print('PASS ' + label, flush=True)


def state(pg):
    return pg.evaluate("JSON.parse(localStorage.getItem('continuum.v1') || 'null')")


def wait_state(pg, predicate, seconds=25):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        if predicate(state(pg)):
            return
        pg.wait_for_timeout(200)
    raise AssertionError('saved-state condition did not become true')


def seed(browser, no_voice=False, **changes):
    ctx = browser.new_context(viewport={'width': 1300, 'height': 820})
    pg = ctx.new_page()
    def error(message):
        errors.append(message)
        print('BROWSER ERROR ' + message, flush=True)
    pg.on('pageerror', lambda e: error(str(e)))
    pg.on('console', lambda m: error(m.text) if m.type == 'error' else None)
    pg.add_init_script("addEventListener('unhandledrejection', e => console.error(e.reason?.stack || String(e.reason)))")
    if no_voice:
        pg.add_init_script("if(window.speechSynthesis) Object.defineProperty(speechSynthesis, 'getVoices', {value: () => []})")
    s = {**base, 'cookie': True, **changes}
    pg.add_init_script("if(!sessionStorage.getItem('rc-seeded')){localStorage.setItem('continuum.v1'," + json.dumps(json.dumps(s)) + ");sessionStorage.setItem('rc-seeded','1');}")
    pg.goto(url + '#' + s['route'])
    pg.wait_for_timeout(400)
    return ctx, pg


with sync_playwright() as p:
    browser = getattr(p, engine).launch()
    ctx, pg = seed(browser, act=1, route='chat', paused=True,
                   modal={'name': 'exited', 'persist': True}, suspendedModal=None)
    pg.click('#side [data-act=settings]')
    check('settings and chat have no pause or exit controls', not pg.locator('[data-act=exit], [data-act=resume], #playback-root, .pause-overlay').count())
    pg.click('[data-act=about]')
    check('about keeps restart and erase without an exit action', pg.locator('.modal [data-act=restart]').count() == 1 and pg.locator('.modal [data-act=erase]').count() == 1 and not pg.locator('[data-act=exit]').count())
    pg.click('.modal [data-act=close]')
    pg.locator('#composer textarea').fill('你好')
    pg.locator('#composer textarea').press('Enter')
    wait_state(pg, lambda s: s['stats']['sent'] == 1 and not s['flags'].get('sending'), 15)
    check('a legacy paused save accepts messages and advances without a resume button', state(pg)['t'] > .5 and 'paused' not in state(pg) and 'suspendedModal' not in state(pg))
    ctx.close()

    ctx, pg = seed(browser, act=3, account='linan', route='chat', activeId='sos')
    pg.click('#side [data-act=settings]')
    pg.wait_for_timeout(1500)
    pg.click('.modal [data-act=close]')
    pg.wait_for_timeout(300)
    check('modal obstruction does not count as SOS reading', state(pg).get('read', {}).get('sos', {}).get('ms', 0) < 1200)
    pg.locator('#msgs').evaluate('(el) => el.scrollTop = el.scrollHeight')
    pg.wait_for_timeout(8500)
    wait_state(pg, lambda s: s['beats'].get('h-hit') == 'running', 5)
    check('SOS plays without manual playback controls', not pg.locator('[data-act=exit], [data-act=resume], #playback-root').count())
    pg.screenshot(path=str(out / f'{engine}-sos.png'))

    # Three tabs share one director. A background/frozen leader still owns its lock.
    followers = [ctx.new_page(), ctx.new_page()]
    for other in followers:
        other.on('pageerror', lambda e: errors.append(str(e)))
        other.goto(url + '#chat')
        other.wait_for_selector('body.follower')
    if engine == 'chromium':
        cdp = ctx.new_cdp_session(pg)
        cdp.send('Page.setWebLifecycleState', {'state': 'frozen'})
        for _ in range(12):
            followers[0].wait_for_timeout(5100)
            assert all(other.locator('body.follower').count() == 1 for other in followers)
        cdp.send('Page.setWebLifecycleState', {'state': 'active'})
        check('a leader frozen for one minute does not create a second director', True)
    else:
        followers[0].wait_for_timeout(6500)
        check('three tabs keep only one director', all(other.locator('body.follower').count() for other in followers))

    # Explicit handoff during a scene, then close the new leader.
    followers[1].click('#tab-controls-root [data-act=take-tab]')
    expect(followers[1].locator('body')).not_to_have_class(__import__('re').compile(r'.*follower.*'), timeout=10000)
    expect(pg.locator('body')).to_have_class(__import__('re').compile(r'.*follower.*'))
    check('explicit takeover revokes the previous director', followers[0].locator('body.follower').count() == 1)
    followers[1].close()
    pg.wait_for_timeout(1200)
    live = [pg, followers[0]]
    check('closing a leader elects exactly one successor among remaining tabs', sum(x.locator('body.follower').count() == 0 for x in live) == 1)
    viewer = next(x for x in live if x.locator('body.follower').count())
    viewer.once('dialog', lambda d: d.accept())
    with viewer.expect_navigation(wait_until='load'):
        viewer.click('#tab-controls-root [data-act=erase]')
    viewer.wait_for_timeout(2600)
    check('erase from a follower cannot be undone by another tab or old work', not state(viewer)['ended'] and state(viewer)['act'] == 0 and not state(viewer)['chats'] and viewer.evaluate("localStorage.getItem('continuum.echo')") is None)
    ctx.close()

    ctx, pg = seed(browser, act=2, route='chat', paused=True, modal={'name': 'exited', 'persist': True},
                   suspendedModal={'name': 'recover', 'persist': True, 'data': {'step': 2}})
    expect(pg.locator('input.autofill')).to_have_value('14:33', timeout=6000)
    check('a legacy paused recovery form restores and completes autofill', state(pg)['modal']['name'] == 'recover' and 'paused' not in state(pg))
    ctx.close()

    ctx, pg = seed(browser, act=4, route='chat', account='linan', activeId='c4',
                   chats=[{'id': 'c4', 'title': '新对话', 'messages': []}],
                   beats={'h-hit': 'running'}, beatStep={'h-hit': 3}, paused=True,
                   modal={'name': 'exited', 'persist': True}, suspendedModal=None)
    pg.wait_for_selector('[data-id=hijack-0]')
    pg.reload()
    wait_state(pg, lambda s: s['beats'].get('h-hit') == 'done')
    ids = [m['id'] for m in state(pg)['chats'][0]['messages']]
    check('refresh after changing acts finishes the critical scene without duplicate lines', len([i for i in ids if i.startswith('hijack-')]) >= 2 and len(ids) == len(set(ids)))
    ctx.close()

    ctx, pg = seed(browser, act=5, route='chat', account='model', activeId='c5',
                   chats=[{'id': 'c5', 'title': '新对话', 'messages': []}],
                   flags={'flipped': True}, visitor={'turn': 0, 'pendingLine': '你好？', 'trust': 0, 'sus': 0},
                   beats={'r-auto': 'done', 'r-flip': 'running'}, beatStep={'r-flip': 2})
    pg.reload()
    wait_state(pg, lambda s: s['beats'].get('r-flip') == 'done', 10)
    restored = state(pg)
    check('refresh during the first visitor line restores exactly one greeting', restored['visitor']['turn'] == 1 and len(restored['chats'][0]['messages']) == 1 and restored['flags']['awaiting'])
    ctx.close()

    ctx, pg = seed(browser, act=4, account='banned', route='chat', paused=True,
                   beats={'f-ban': 'done'}, modal={'name': 'exited', 'persist': True},
                   suspendedModal={'name': 'ban', 'persist': True, 'data': {'stage': 'wait', 'draft': '未丢失的旧草稿'}})
    check('a legacy paused appeal can be submitted again with its draft intact', pg.locator('.ban textarea').input_value() == '未丢失的旧草稿' and pg.locator('.ban form button').is_enabled())
    pg.fill('.ban textarea', '我保存下来的申诉草稿')
    pg.click('[data-act=close-ban]')
    pg.wait_for_timeout(300)
    before = state(pg)['appeal']['remaining']
    pg.wait_for_timeout(1500)
    pg.screenshot(path=str(out / f'{engine}-policy.png'))
    pg.click('[data-act=policy-back]')
    check('policy is readable without changing route or losing appeal draft', pg.url.endswith('#chat') and pg.locator('.ban textarea').input_value() == '我保存下来的申诉草稿')
    check('policy reading freezes the normal appeal countdown', abs(state(pg)['appeal']['remaining'] - before) < .4)
    ctx.close()

    for ending in ['default', 'hidden']:
        flags = {'flipped': True}
        user = {**base['user'], 'first': '这是静默结局的完整文字', 'lines': ['这是静默结局的完整文字']}
        ctx, pg = seed(browser, no_voice=True, act=5, account='model', route='chat', ending=ending,
                       flags=flags, user=user, chats=[], paused=True,
                       modal={'name': 'exited', 'persist': True}, suspendedModal=None,
                       beats={'r-auto': 'done', 'r-flip': 'done', 'r-holder': 'done'},
                       settings={'sound': ending == 'default', 'volume': .8, 'reduce': True})
        pg.wait_for_selector('.fx.black .black-text p')
        expect(pg.locator('.black-text p')).to_contain_text(user['first'])
        pg.wait_for_selector('.ending-card', timeout=20000)
        check(ending + ': legacy paused finale finishes without pause or exit controls', not pg.locator('[data-act=exit], [data-act=resume], #playback-root, .pause-overlay').count())
        check(ending + ': silent/reduced-motion finale still displays a complete ending', ('断开连接' if ending == 'hidden' else '连续性') in pg.locator('.ending-card').inner_text())
        pg.screenshot(path=str(out / f'{engine}-{ending}.png'))
        pg.click('[data-act=archive]')
        check(ending + ': archive has no composer or new-chat action', pg.locator('#composer form').is_hidden() and not pg.locator('.new-chat').count())
        check(ending + ': model label matches publication status', ('Continuum 3.5' if ending == 'hidden' else 'Continuum 4') in pg.locator('#top').inner_text())
        pg.reload()
        pg.wait_for_timeout(5500)
        check(ending + ': an acknowledged ending stays dismissed after refresh', not pg.locator('.ending-card').count())
        ctx.close()
    browser.close()

if errors:
    print(json.dumps(errors, ensure_ascii=False), flush=True)
(out / f'{engine}.json').write_text(json.dumps({'passed': not errors, 'checks': checks, 'errors': errors}), encoding='utf-8')
check('no browser errors', not errors)
