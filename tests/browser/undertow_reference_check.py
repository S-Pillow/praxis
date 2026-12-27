"""Optional local browser checks for UNDERTOW.
Requires installed Playwright and Pillow; use PRAXIS_CHROMIUM=/path/to/chromium
if a system Chromium is selected. No network or third-party page assets.
"""
import hashlib
import io
import json
import os
import statistics
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
data = (ROOT / 'catalog/examples/undertow-current-field.html').read_bytes()
assert hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == '78f99e38eef4d8a8cd4eb04d9bf8ae54b7b57f84'
html = data.decode()
results = {}


def diff(a, b):
    x = ImageChops.difference(Image.open(io.BytesIO(a)).convert('RGB'), Image.open(io.BytesIO(b)).convert('RGB'))
    # Exclude one-pixel rasterization edge caused by fractional screenshot clipping.
    x = x.crop((1, 1, x.width - 1, x.height - 1))
    return round(sum(x.convert('L').histogram()[1:]) / (x.width * x.height) * 100, 2)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PRAXIS_CHROMIUM'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1440, 'height': 1050}, device_scale_factor=1, reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(html)
    page.locator('#fieldCanvas').wait_for(state='visible')
    stage = page.locator('#stage')
    stage.scroll_into_view_if_needed()
    a = stage.screenshot()
    page.wait_for_timeout(500)
    b = stage.screenshot()
    results['animated_pixels_percent'] = diff(a, b)
    assert diff(a, b) > 10
    page.locator('#pause').click()
    a = stage.screenshot()
    page.wait_for_timeout(300)
    b = stage.screenshot()
    results['paused_pixels_percent'] = diff(a, b)
    assert diff(a, b) == 0
    page.locator('#ribbons').click()
    a = stage.screenshot()
    page.locator('#pulse').focus()
    page.keyboard.press('Enter')
    b = stage.screenshot()
    results['keyboard_pulse_pixels_percent'] = diff(a, b)
    assert diff(a, b) > 3
    page.locator('#strength').focus()
    page.keyboard.press('Home')
    assert page.locator('#value').inner_text() == '0%'
    page.keyboard.press('End')
    assert page.locator('#value').inner_text() == '100%'
    results['keyboard_range'] = 'PASS'
    page.locator('#reset').click()
    a = stage.screenshot()
    page.locator('#pulse').click()
    page.locator('#reset').click()
    b = stage.screenshot()
    assert diff(a, b) == 0
    results['deterministic_reset'] = 'PASS'
    page.locator('#pause').click()
    box = stage.bounding_box()
    page.mouse.move(box['x'] + box['width'] * .2, box['y'] + box['height'] * .5)
    page.wait_for_timeout(150)
    page.mouse.move(box['x'] + box['width'] * .8, box['y'] + box['height'] * .6)
    page.wait_for_timeout(150)
    results['pointer_motion_exercised'] = 'Animation active; isolated press tested below'
    page.locator('#pause').click()
    page.locator('#reset').click()
    a = stage.screenshot()
    page.mouse.click(box['x'] + box['width'] * .2, box['y'] + box['height'] * .5)
    b = stage.screenshot()
    results['pointer_pulse_pixels_percent'] = diff(a, b)
    assert diff(a, b) > 3
    page.locator('#reset').click()
    page.locator('#points').click()
    page.locator('#pause').click()
    stage.scroll_into_view_if_needed()
    intervals = page.evaluate("""()=>new Promise(resolve=>{let xs=[],last=performance.now();function f(t){xs.push(t-last);last=t;if(xs.length<61)requestAnimationFrame(f);else resolve(xs.slice(1))}requestAnimationFrame(f)})""")
    results['desktop_observed_raf_ms'] = {'median': round(statistics.median(intervals), 2), 'max': round(max(intervals), 2), 'samples': len(intervals)}
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("document.querySelector('#pause').getAttribute('aria-pressed')==='true'")
    a = stage.screenshot()
    page.wait_for_timeout(250)
    b = stage.screenshot()
    assert diff(a, b) == 0
    results['dynamic_reduced_motion'] = 'PASS'
    results['page_errors'] = errors
    assert not errors
    mob = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, device_scale_factor=2, reduced_motion='reduce')
    mob.set_content(html)
    mob.locator('#ribbons').tap()
    stage = mob.locator('#stage')
    stage.scroll_into_view_if_needed()
    a = stage.screenshot()
    stage.tap(position={'x': 100, 'y': 100})
    b = stage.screenshot()
    results['mobile_touch_pixels_percent'] = diff(a, b)
    assert diff(a, b) > 3
    assert mob.evaluate('document.documentElement.scrollWidth<=innerWidth')
    results['mobile_no_overflow'] = 'PASS'
    static = browser.new_page(java_script_enabled=False, viewport={'width': 1280, 'height': 800})
    static.set_content(html)
    assert static.locator('#fallback').is_visible() and static.locator('#controls').is_hidden()
    results['no_js_fallback'] = 'PASS'
    browser.close()

print(json.dumps(results, indent=2))
