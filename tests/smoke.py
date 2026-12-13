"""Brauzer smoke testi (v4): telefon ölçüsündə giriş → oyun → merge → sifariş → bağ → dekor → mərhələ.

İşlətmək (prototip qovluğunda):
  python3 -m http.server 8090 &
  uv run --with playwright python tests/smoke.py http://localhost:8090/ /tmp/bagca
Ekran şəkilləri: /tmp/bagca-1-login.png, -2-game.png, -3-garden.png, -4-stage.png, -5-shop.png
"""
import sys

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8090/"
shot = sys.argv[2] if len(sys.argv) > 2 else "/tmp/bagca"
errors = []
width = int(sys.argv[3]) if len(sys.argv) > 3 else 390
height = int(sys.argv[4]) if len(sys.argv) > 4 else 844

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": width, "height": height}, device_scale_factor=2, has_touch=True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.goto(url)
    page.wait_for_selector("#loginScene .bg")
    page.wait_for_timeout(700)
    page.wait_for_timeout(400)
    page.screenshot(path=f"{shot}-1-login.png")

    # Adla daxil ol.
    page.fill("#nameInput", "İlkin")
    page.click("#loginForm button")
    page.wait_for_selector("#app:not(.hidden) .cell.gen")
    page.wait_for_timeout(1800)
    if page.locator("#sheet:not(.hidden)").count():
        page.click("#sheetHandle")

    energy0 = int(page.inner_text("#energy"))
    gen = page.locator(".cell.gen").first
    for _ in range(4):
        gen.click()
        page.wait_for_timeout(120)
    assert int(page.inner_text("#energy")) == energy0 - 4, "enerji azalmadı"

    def center(i):
        box = page.locator(f'.cell[data-i="{i}"]').bounding_box()
        return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    x0, y0 = center(0)
    x1, y1 = center(1)
    page.mouse.move(x0, y0)
    page.mouse.down()
    page.mouse.move((x0 + x1) / 2, y0, steps=4)
    page.mouse.move(x1, y1, steps=4)
    page.mouse.up()
    lv = page.inner_text('.cell[data-i="1"] .lv')
    assert lv == "2", f"merge olmadı, səviyyə: {lv}"

    # Hazır sifariş varsa göndər.
    ready = page.locator(".order .send.ready")
    coins0 = int(page.evaluate("JSON.parse(localStorage.getItem('sb2-save-'+localStorage.getItem('sb2-last'))).coins"))
    if ready.count():
        ready.first.click()
        page.wait_for_timeout(1200)
        coins1 = int(page.evaluate("JSON.parse(localStorage.getItem('sb2-save-'+localStorage.getItem('sb2-last'))).coins"))
        assert coins1 > coins0, "sifariş pul vermədi"
    page.wait_for_timeout(500)
    page.wait_for_timeout(400)
    page.screenshot(path=f"{shot}-2-game.png")

    assert page.locator('#board').bounding_box()['width'] >= width - 20, 'lövhə dardır'
    assert page.locator('.portrait').first.get_attribute('aria-label'), 'portret təsviri yoxdur'

    # Pul ver və bağda dekor qoy.
    page.reload()
    page.wait_for_selector("#profiles [data-id]")
    page.evaluate(
        """() => { const k='sb2-save-'+localStorage.getItem('sb2-last'); const s=JSON.parse(localStorage.getItem(k)); s.coins=500; localStorage.setItem(k, JSON.stringify(s)); }"""
    )
    page.locator("#profiles [data-id]").first.click()
    page.wait_for_selector("#app:not(.hidden)")
    page.wait_for_timeout(1400)
    page.click("#btnGarden")
    page.wait_for_selector("#gardenView:not(.hidden) .slot.empty")
    n0 = page.locator("#gvScene .decor").count()
    page.locator("#gvScene .slot.empty").first.click()
    page.wait_for_selector("#sheet:not(.hidden) [data-opt]")
    page.locator("#sheet [data-opt]:not([disabled])").first.click()
    page.wait_for_timeout(1300)
    assert page.locator("#gvScene .decor").count() == n0 + 1, "dekor qoyulmadı"
    page.wait_for_timeout(400)
    page.screenshot(path=f"{shot}-3-garden.png")
    page.click("#gvClose")

    page.click("#btnStage")
    page.wait_for_selector("#sheet:not(.hidden) .goal")
    page.wait_for_timeout(400)
    page.screenshot(path=f"{shot}-4-stage.png")
    page.click("#sheetHandle")
    page.click("#btnShop")
    page.wait_for_selector("#sheet:not(.hidden) [data-chain]")
    page.wait_for_timeout(400)
    page.screenshot(path=f"{shot}-5-shop.png")
    # Paneli kənara toxunaraq, tutacaqla və aşağı sürüşdürərək bağla.
    page.mouse.click(10, 20)
    page.wait_for_timeout(450)
    assert page.locator('#sheet').evaluate("e=>e.classList.contains('hidden')")
    page.click('#dailyBtn')
    page.click('#dailyClaim')
    page.click('#dailyBtn')
    assert page.locator('#dailyClaim').is_disabled()
    page.wait_for_timeout(400)
    page.screenshot(path=f"{shot}-6-daily.png")
    page.click('#sheetHandle')
    page.wait_for_timeout(450)
    page.click('#btnShop')
    page.wait_for_timeout(450)
    box=page.locator('#sheetHandle').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+10
    cdp=page.context.new_cdp_session(page)
    pt=lambda yy:[{'x':x,'y':yy}]
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pt(y)})
    for i in range(1,12): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':pt(y+i*12)})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_timeout(500)
    assert page.locator('#sheet').evaluate("e=>e.classList.contains('hidden')")
    assert page.locator('#app').evaluate('e=>e.scrollHeight <= e.clientHeight+1'), 'oyun ekrandan daşır'
    assert page.locator('.order .msg').first.evaluate("e=>getComputedStyle(e).whiteSpace==='normal'")
    page.locator('.order .msg').first.evaluate("e=>e.textContent='Uzun müştəri mesajı. '.repeat(40)")
    assert page.locator('.order .msg').first.evaluate('e=>e.scrollHeight > e.clientHeight && e.scrollWidth <= e.clientWidth+1')
    page.wait_for_timeout(400)
    page.screenshot(path=f"{shot}-7-long-message.png")
    b.close()

if errors:
    print("JS xətaları:", errors)
    sys.exit(1)
print("smoke ok", shot)
