"""Controlled-clock browser regressions. Serve the game on port 3000."""
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    if len(sys.argv)>1:
        page.route('http://127.0.0.1:3000/', lambda r: r.fulfill(path=sys.argv[1],content_type='text/html'))
    page.add_init_script("""
        localStorage.merryBest='Infinity'
        window.requestAnimationFrame = f => window.frame = f
        window.run = (n,ms) => {
            window.now ??= performance.now()
            while(n--) frame(now+=ms)
        }
    """)
    page.goto('http://127.0.0.1:3000/')
    results = {}
    results['invalid record ignored'] = page.inner_text('#best')=='0'
    page.evaluate('run(1,0)')
    page.keyboard.down('d')
    page.evaluate('run(10,20)')
    page.keyboard.up('d')
    for _ in range(10):
        page.keyboard.press('Space')
    page.evaluate('run(10,20)')
    results['burst input scores once'] = page.inner_text('#score')=='00100'
    page.evaluate('run(40,250)')
    results['4 FPS clock'] = page.inner_text('#clock')=='1:20'
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    clock = page.inner_text('#clock')
    page.evaluate('run(10,500)')
    results['blur freezes round'] = page.is_visible('#overlay') and page.inner_text('#clock')==clock
    page.keyboard.press('p')
    page.evaluate('run(800,100)')
    results['ends on time'] = page.is_visible('#overlay')
    page.evaluate('run(100,100)')
    page.keyboard.press('Enter')
    results['restart clears round'] = page.inner_text('#score')=='00000' and page.inner_text('#clock')=='1:30'
    print(results)
    assert all(results.values()) and not errors, errors
