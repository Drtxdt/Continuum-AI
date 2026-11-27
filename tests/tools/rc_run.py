"""Real-speed RC acceptance: UI-only runs, no debug jumps or seeded saves.
Usage: python -I -u tests/tools/rc_run.py [fast slow browser silent hidden mobile]
Each route uses an isolated browser context. JSON records wall and foreground time.
"""
import asyncio
import json
import pathlib
import sys
import time
from playwright.async_api import async_playwright

root = pathlib.Path(__file__).resolve().parents[2]
out = root / 'test-results' / 'rc-real'
out.mkdir(parents=True, exist_ok=True)
url = (root / 'dist/index.html').as_uri()
routes = sys.argv[1:] or ['fast', 'slow', 'browser', 'silent', 'hidden', 'mobile']


async def run(browser, kind):
    start = time.monotonic()
    result = dict(route=kind, speed=1, stages=[], errors=[], actions=[], passed=False,
                  max_no_feedback_seconds=0)
    ctx = await browser.new_context(viewport={'width': 390 if kind == 'mobile' else 1300,
                                              'height': 844 if kind == 'mobile' else 820},
                                    is_mobile=kind == 'mobile', has_touch=kind == 'mobile', locale='zh-CN')
    pg = await ctx.new_page()
    pg.on('pageerror', lambda e: result['errors'].append(str(e)))
    pg.on('console', lambda m: result['errors'].append(m.text) if m.type == 'error' else None)
    sent, history_index, last_act, last_action, last_browse = 0, 0, -1, 0, 0
    policy_seen, policy_opened, support_reply = False, 0, False
    visitor_turn = -1
    proactive = kind in ['fast', 'slow', 'hidden', 'mobile']

    async def click(selector):
        loc = pg.locator(selector).first
        if await loc.count() and await loc.is_visible() and await loc.is_enabled():
            await loc.click(timeout=2000)
            result['actions'].append({'at': round(time.monotonic()-start, 2), 'click': selector})
            return True
        return False

    async def open_history(chat_id):
        if kind == 'mobile' and not await pg.locator('body.side-open').count():
            await click('.menu-btn')
        return await click(f'#side [data-chat="{chat_id}"]')

    try:
        await pg.goto(url + ('#chat' if kind == 'silent' else '#home'))
        while time.monotonic()-start < 25*60:
            await asyncio.sleep(.25)
            s = await pg.evaluate("JSON.parse(localStorage.getItem('continuum.v1') || 'null')")
            if not s:
                continue
            now = time.monotonic()-start
            act = s['act']
            if act != last_act:
                result['stages'].append({'act': act, 'wall_seconds': round(now, 2), 'foreground_seconds': s['t']})
                print(f'{kind}: act {act} at {now:.1f}s (foreground {s["t"]:.1f}s)', flush=True)
                last_act = act
                await pg.screenshot(path=str(out / f'{kind}-act-{act}.png'))
            result['max_no_feedback_seconds'] = round(max(result['max_no_feedback_seconds'], s['t']-s.get('feedbackAt', 0)), 2)
            if s['flags'].get('miraCueAt') is not None:
                result['sos_to_mira_seconds'] = round(s['flags']['miraCueAt']-s['flags']['sosDeletedAt'], 2) if s['flags'].get('sosDeletedAt') is not None else None
            if s['ended']:
                if await pg.locator('.ending-card').count():
                    await pg.screenshot(path=str(out / f'{kind}-ending.png'))
                    assert s['ending'] == ('hidden' if kind == 'hidden' else 'default'), s['ending']
                    assert ('断开连接' if kind == 'hidden' else '连续性') in await pg.locator('.ending-card').inner_text()
                    await click('[data-act=archive]')
                    await asyncio.sleep(.4)
                    assert await pg.locator('#composer form').is_hidden()
                    assert await pg.locator('.new-chat').count() == 0
                    assert not result['errors'], result['errors']
                    delay = result.get('sos_to_mira_seconds')
                    assert delay is not None and 8 <= delay <= 15, delay
                    result.update(passed=True, ending=s['ending'], wall_seconds=round(now, 2), foreground_seconds=s['t'])
                    break
                continue
            if s.get('stage'):
                continue
            if not s.get('cookie'):
                await click('.cookie [data-act=cookie]')
            if act == 0 and proactive:
                await click('.hero-cta a[href="#chat"]')
            elif act == 1 and proactive and now-last_action > 3 and not s['flags'].get('sending'):
                text = ['你好', '我叫小林', '讲个冷笑话', '我在家', '1+1是多少'][min(sent, 4)]
                field = pg.locator('#composer textarea')
                if await field.is_visible():
                    await field.fill(text)
                    await field.press('Enter')
                    sent += 1
                    last_action = now
            elif act == 2 and proactive:
                modal = s.get('modal') or {}
                name, data = modal.get('name'), modal.get('data', {})
                if name == 'quota':
                    await click('.modal [data-act=signup]')
                elif name == 'signup':
                    await click('[data-act=device-continue]')
                elif name == 'linked':
                    await click('[data-act=login-linked]')
                elif name == 'recover' and data.get('step') == 1:
                    await click('.choice:not([disabled])')
                elif name == 'recover' and data.get('step') == 2:
                    if await pg.locator('input.autofill').input_value() == '14:33':
                        await click('form[data-form=recover] button')
                elif name == 'conflict':
                    await click('[data-act=conflict][data-keep="0"]')
            elif act == 3 and proactive:
                if kind == 'slow' and history_index < 3:
                    if now-last_action > 12:
                        if await open_history(['la-1', 'la-3', 'la-5'][history_index]):
                            history_index += 1
                            last_action = now
                elif s['activeId'] != 'sos':
                    await open_history('sos')
            elif act == 4 and proactive:
                modal = s.get('modal') or {}
                if modal.get('name') == 'ban':
                    stage = modal.get('data', {}).get('stage')
                    if not policy_seen:
                        if await click('.ban [data-act=close-ban]'):
                            policy_seen = True
                            policy_opened = now
                    elif stage == 'policy' and now-policy_opened > 3:
                        await click('[data-act=policy-back]')
                    elif stage not in ['policy', 'appeal', 'wait', 'result']:
                        await click('.ban [data-act=appeal]')
                    elif stage == 'appeal':
                        await pg.locator('.ban textarea').fill('我是小林')
                        await click('.ban form button')
                    elif stage == 'result':
                        await click('[data-act=ban-back]')
                elif not support_reply and await pg.locator('.sp-input input').is_visible():
                    if any('是您本人' in m['text'] for m in s['support']['messages']):
                        await pg.locator('.sp-input input').fill('是我。你认识林安吗？')
                        await pg.locator('.sp-input input').press('Enter')
                        support_reply = True
            elif act == 5 and proactive and s['flags'].get('awaiting') and not s['flags'].get('sending'):
                turn = (s.get('visitor') or {}).get('turn', 0)
                if turn != visitor_turn:
                    text = ('我以前也是这里的用户' if turn == 1 else '快关掉这个网页') if kind == 'hidden' else '当然可以，我能帮你做什么？'
                    await pg.locator('#composer textarea').fill(text)
                    await pg.locator('#composer textarea').press('Enter')
                    visitor_turn = turn
            if kind == 'browser' and not s.get('modal') and now-last_browse > 12:
                choices = ['research', 'pricing', 'privacy', 'models', 'status']
                dest = choices[int(now/12) % len(choices)]
                if await click(f'a[href="#{dest}"]'):
                    last_browse = now
        assert result['passed'], 'route did not reach a clear ending within 25 minutes'
    except Exception as e:
        result['failure'] = str(e)
        result['wall_seconds'] = round(time.monotonic()-start, 2)
        await pg.screenshot(path=str(out / f'{kind}-failure.png'))
        print(f'{kind}: FAIL {e}', flush=True)
    finally:
        (out / f'{kind}.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
        await ctx.close()
    print(f'{kind}: {"PASS" if result["passed"] else "FAIL"} ({result.get("wall_seconds")}s)', flush=True)
    return result


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        results = await asyncio.gather(*(run(browser, route) for route in routes))
        await browser.close()
    (out / 'summary.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    if not all(r['passed'] for r in results):
        raise SystemExit(1)


asyncio.run(main())
