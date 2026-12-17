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

    # Install a deterministic encounter in the test page only.
    if len(sys.argv)==1:
        from pathlib import Path
        script = Path('game.js').read_text() + """
        window.encounter=()=>{
            Object.assign(g,{x:220,y:126,chain:3,combo:2})
            Object.assign(g.people[3],{x:240,y:126})
        }
        """
        page.route('**/game.js',lambda r:r.fulfill(body=script,content_type='text/javascript'))
        page.reload()
        page.evaluate("""()=>{
            const draw=CanvasRenderingContext2D.prototype.fillText
            window.words=new Set()
            CanvasRenderingContext2D.prototype.fillText=function(...args){
                words.add(args[0])
                return draw.apply(this,args)
            }
            encounter()
        }""")
        page.keyboard.press('Space')
        page.evaluate('run(10,20)')
        assert page.inner_text('#score')=='00450'
        assert page.evaluate("words.has('KAPOW!') && words.has('CRASH!')")
        assert not errors, errors
        print('Third strike and display collision passed')
