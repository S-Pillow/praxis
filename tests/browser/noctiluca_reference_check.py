"""Optional local rendered-frame and interaction checks.
PRAXIS_CHROMIUM=/usr/bin/chromium python tests/browser/noctiluca_reference_check.py
"""
import hashlib
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

data = (Path(__file__).resolve().parents[2] / 'catalog/examples/noctiluca-observatory.html').read_bytes()
assert hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == 'c4c041848a13a658a0fdf9f554f09bd429924766'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PRAXIS_CHROMIUM'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1280,'height':900}, reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(data.decode())
    page.locator('#field').scroll_into_view_if_needed()
    page.wait_for_timeout(350)
    before = page.locator('#viewport').screenshot()
    transform = page.locator('#near-layer').get_attribute('transform')
    page.evaluate('window.scrollTo({top:document.querySelector("#focus-story").offsetTop-250,behavior:"instant"})')
    page.wait_for_timeout(300)
    assert transform != page.locator('#near-layer').get_attribute('transform')
    assert before != page.locator('#viewport').screenshot()
    page.locator('[data-view="0"]').click()
    assert page.locator('#follow').get_attribute('aria-pressed') == 'false'
    assert page.locator('#near-layer').get_attribute('transform') == 'translate(0 0) scale(1)'
    page.locator('[data-view="2"]').click()
    assert page.locator('#scene-name').inner_text() == '03 / FOCUS'
    page.locator('#viewport').hover(position={'x':100,'y':100})
    assert page.locator('#light').get_attribute('cx') != '470'
    page.locator('#reset').click()
    assert page.locator('#light').get_attribute('cx') == '470'
    page.locator('#intensity').focus()
    page.keyboard.press('Home')
    assert page.locator('#illumination').get_attribute('opacity') == '0'
    page.keyboard.press('End')
    assert page.locator('#illumination').get_attribute('opacity') == '1'
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(100)
    assert page.locator('#reduced').is_visible() and page.locator('#follow').is_disabled()
    before = page.locator('#near-layer').get_attribute('transform')
    page.evaluate('window.scrollTo(0,0)')
    page.wait_for_timeout(200)
    assert page.locator('#near-layer').get_attribute('transform') == before
    assert not errors, errors
    mobile = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    mobile.set_content(data.decode())
    mobile.locator('[data-view="2"]').tap()
    assert mobile.locator('#scene-name').inner_text() == '03 / FOCUS'
    assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth')
    nojs = browser.new_page(java_script_enabled=False)
    nojs.set_content(data.decode())
    assert nojs.locator('#controls').is_hidden() and nojs.locator('#focus-story').is_visible()
    browser.close()
print('PASS: scroll frames, manual views, pointer light, keyboard range, reduced motion, mobile, no JS')
