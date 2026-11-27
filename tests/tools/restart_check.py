"""Check real reload/pagehide behavior after restart and erase.
Usage: python -I tests/tools/restart_check.py [path/to/index.html]
"""
import json
import pathlib
import subprocess
import sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
target = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'dist/index.html'
base = json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e',
     "import {createState} from './src/core/state.mjs';console.log(JSON.stringify(createState()))"],
    cwd=root, text=True, encoding='utf-8'))
echo = {'text': '上一轮留下的警告', 'name': '测试者', 'failed': False}
errors, failures = [], []


def check(label, ok):
    print(('PASS ' if ok else 'FAIL ') + label, flush=True)
    if not ok:
        failures.append(label)


def saved(pg):
    return pg.evaluate("JSON.parse(localStorage.getItem('continuum.v1') || 'null')")


with sync_playwright() as p:
    browser = p.chromium.launch()
    cases = [('default', 'restart', 'home'), ('hidden', 'restart', 'home'),
             ('default', 'erase', 'chat')]
    for ending, action, route in cases:
        ctx = browser.new_context(viewport={'width': 1300, 'height': 820})
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        state = {**base, 'act': 6, 'ended': True, 'ending': ending, 'endings': 1,
                 'route': route, 'echo': echo, 'cookie': True}
        # Seed only the first document; the tested reload must read the real save.
        pg.add_init_script("""if (!sessionStorage.getItem('restart-fixture')) {
            localStorage.setItem('continuum.v1', STATE);
            localStorage.setItem('continuum.echo', ECHO);
            sessionStorage.setItem('restart-fixture', '1');
        }""".replace('STATE', json.dumps(json.dumps(state))).replace('ECHO', json.dumps(json.dumps(echo))))
        pg.goto(target.as_uri() + '#' + route)
        if action == 'erase':
            pg.click('[data-act=settings]')
            pg.click('[data-act=about]')
            button = pg.locator('.modal [data-act=erase]')
        else:
            button = pg.locator('footer [data-act=restart]')

        # Cancelling must leave the completed save and current document intact.
        pg.evaluate('window.beforeRestart = document.documentElement')
        pg.once('dialog', lambda d: d.dismiss())
        button.click()
        check(f'{ending}/{action}: cancel preserves the completed run',
              saved(pg)['ended'] and pg.evaluate('beforeRestart === document.documentElement'))

        pg.evaluate("""addEventListener('pagehide', () => {
            sessionStorage.setItem('save-at-pagehide', localStorage.getItem('continuum.v1') || 'null');
        })""")
        pg.once('dialog', lambda d: d.accept())
        with pg.expect_navigation(wait_until='load'):
            button.click()
        check(f'{ending}/{action}: pagehide does not restore the deleted save',
              pg.evaluate("sessionStorage.getItem('save-at-pagehide')") == 'null')
        pg.wait_for_timeout(2200)  # Cross one autosave tick in the new document.
        fresh = saved(pg)
        check(f'{ending}/{action}: reload starts a clean run at home',
              fresh is not None and fresh['act'] == 0 and not fresh['ended'] and
              fresh['ending'] is None and fresh['endings'] == 0 and
              fresh['user']['first'] is None and not fresh['chats'] and pg.url.endswith('#home') and
              pg.locator('.hero h1').inner_text() == '认识 Continuum 3.5')
        check(f'{ending}/{action}: previous-run echo follows the chosen action',
              pg.evaluate("JSON.parse(localStorage.getItem('continuum.echo') || 'null')") ==
              (echo if action == 'restart' else None))
        pg.reload()
        check(f'{ending}/{action}: another reload still reads the new run',
              not saved(pg)['ended'] and saved(pg)['act'] == 0)
        ctx.close()
    browser.close()

check('no browser errors', not errors)
for error in errors:
    print(error)
if failures:
    raise SystemExit(f'{len(failures)} restart regressions')
