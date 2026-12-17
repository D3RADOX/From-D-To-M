from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1080,'height':850})
 page.on('pageerror',lambda e: print(e))
 page.add_init_script("window.requestAnimationFrame=f=>{window.nextFrame=f};window.advance=n=>{window.now??=performance.now();while(n--) nextFrame(now+=100)}")
 page.goto('http://127.0.0.1:3000')
 page.wait_for_timeout(300)
 page.keyboard.down('d')
 page.evaluate("advance(2)")
 page.keyboard.up('d')
 page.keyboard.press('Space')
 page.evaluate("advance(1)")
 page.wait_for_timeout(100)
 print(page.locator('#score').inner_text())
 assert page.locator('#score').inner_text()=='00100'
 page.keyboard.press("Shift")
 page.evaluate("advance(1)")
 assert page.locator("#dash.cooling").count()==1
 page.keyboard.press('p')
 assert page.locator('#overlay').is_visible()
 page.locator('#restart').dispatch_event('click')
 page.evaluate("advance(905)")
 page.wait_for_selector('#overlay',timeout=100000)
 assert page.locator('#best').inner_text()=='100'
 page.locator('#restart').dispatch_event('click')
 assert page.locator('#score').inner_text()=='00000'
 page.set_viewport_size({'width':390,'height':844})
 page.reload()
 page.wait_for_timeout(200)
 assert page.locator('#best').inner_text()=='100'
 assert page.evaluate('document.body.scrollWidth<=390')
 rect=page.locator("[data-key=arrowleft]").bounding_box(); page.mouse.click(rect["x"]+10,rect["y"]+10)
 page.evaluate("advance(12)")
 assert page.locator('#clock').inner_text()!='1:30'
 print('Browser checks passed')
