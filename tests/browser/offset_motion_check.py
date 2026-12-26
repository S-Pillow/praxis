"""Optional local Chromium playback regression; no browser dependency added.
PRAXIS_CHROMIUM=/usr/bin/chromium python tests/browser/offset_motion_check.py
"""
import hashlib
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

data = (Path(__file__).resolve().parents[2] / 'catalog/examples/offset-creative-portfolio.html').read_bytes()
assert hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == '2bb1e72d176bca642f4c0615cda6571564507eb7'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PRAXIS_CHROMIUM'), args=['--no-sandbox'])
    for js in (True, False):
        page = browser.new_page(viewport={'width':1280,'height':900},
                                java_script_enabled=js, reduced_motion='no-preference')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_content(data.decode())
        ring = page.locator('.stage-mark i').nth(1)
        stage = page.locator('#stage')
        toggle = page.locator('#motion-toggle')
        def matrix():
            return ring.evaluate('e=>getComputedStyle(e).transform')
        first = matrix()
        page.wait_for_timeout(650)
        assert first != matrix()
        toggle.uncheck()
        page.wait_for_timeout(100)
        first = matrix()
        page.wait_for_timeout(450)
        assert first == matrix()
        toggle.check()
        page.wait_for_timeout(400)
        assert first != matrix()
        if js:
            first = stage.evaluate("e=>getComputedStyle(e).getPropertyValue('--shift')")
            page.evaluate("window.scrollTo({top:650,behavior:'instant'})")
            page.wait_for_timeout(200)
            assert first != stage.evaluate("e=>getComputedStyle(e).getPropertyValue('--shift')")
            first = stage.screenshot()
            page.wait_for_timeout(950)
            assert first != stage.screenshot()
            page.locator('[data-filter=digital]').click()
            assert page.locator('#projects article:visible').count() == 2
            tile = page.locator('#projects article:visible .project').first
            tile.click()
            assert page.locator('#detail').is_visible()
            page.keyboard.press('Escape')
            assert tile.evaluate('e=>e===document.activeElement')
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_timeout(200)
        assert not toggle.is_visible()
        assert page.locator('.motion-reduced').is_visible()
        first = matrix()
        page.wait_for_timeout(400)
        assert first == matrix()
        assert stage.evaluate("e=>getComputedStyle(e,'::before').transform") == 'none'
        assert not errors, errors
        page.close()
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page.set_content(data.decode())
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('.motion-label').tap()
    assert not page.locator('#motion-toggle').is_checked()
    page.locator('.motion-label').tap()
    assert page.locator('#motion-toggle').is_checked()
    browser.close()
print('PASS: visible ring movement, pause/resume, script-free playback, reduced motion, scroll, gallery, touch')
