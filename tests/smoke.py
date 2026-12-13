"""Brauzer smoke testi: telefon ölçüsündə açır, kisəyə toxunur, sürüşdürüb birləşdirir, ekran şəkli çəkir.

İşlətmək (prototip qovluğunda):
  python3 -m http.server 8080 &
  uv run --with playwright python tests/smoke.py http://localhost:8080/ /tmp/bagca.png
"""
import sys

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080/"
shot = sys.argv[2] if len(sys.argv) > 2 else "/tmp/bagca.png"
errors = []

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.goto(url)
    page.wait_for_selector(".cell.gen")

    energy0 = int(page.inner_text("#energy"))
    gen = page.locator(".cell.gen").first
    for _ in range(4):
        gen.click()
    assert int(page.inner_text("#energy")) == energy0 - 4, "enerji azalmadı"

    # İlk iki toxumu (0 və 1-ci xana) sürüşdürüb birləşdir.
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

    page.locator("#btnShop").click()
    page.wait_for_selector("#sheet:not(.hidden)")
    page.locator("#sheetClose").click()

    page.screenshot(path=shot)
    b.close()

if errors:
    print("JS xətaları:", errors)
    sys.exit(1)
print("smoke ok", shot)
