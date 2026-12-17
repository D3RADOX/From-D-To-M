"""Run against the local server with Chromium and Python Playwright."""
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""
        window.requestAnimationFrame = f => window.frame = f
        window.tick = n => {
            window.now ??= performance.now()
            while(n--) frame(now += 20)
        }
    """)
    session = page.context.new_cdp_session(page)

    def point(selector, identifier):
        rect = page.locator(selector).bounding_box()
        return dict(x=rect['x']+rect['width']/2, y=rect['y']+rect['height']/2, id=identifier)

    def touch(kind, *points):
        session.send('Input.dispatchTouchEvent', dict(type='touch'+kind, touchPoints=list(points)))

    for w,h in [(1024,768),(768,1024),(1180,820),(820,1180),(390,844),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.goto('http://127.0.0.1:3000')
        assert page.evaluate('document.body.scrollWidth<=innerWidth && document.body.scrollHeight<=innerHeight'), (w,h)
        right = point('[data-key=arrowright]',1)
        smack = point('#smack',2)
        up = point('[data-key=arrowup]',1)
        touch('Start',right)
        page.evaluate('tick(10)')
        touch('Start',right,smack)
        page.evaluate('tick(5)')
        assert page.inner_text('#score')=='00100', (w,h)
        touch('End',right)
        touch('Move',dict(right,y=up['y']))
        assert page.locator('#pad .active').count()==2
        touch('End')
        assert page.locator('#pad .active').count()==0
        dash = point("#dash",3)
        touch("Start",right)
        touch("Start",right,dash)
        page.evaluate("tick(4)")
        assert page.locator("#dash.cooling").count()==1
        touch("End")
        page.evaluate("tick(65)")
        assert page.inner_text("#dash")=="DASH"
        assert not errors, errors
        print(w,h,'passed')
