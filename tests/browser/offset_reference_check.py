"""Optional local Chromium behavior check; no runtime dependency.

PRAXIS_CHROMIUM=/usr/bin/chromium python tests/browser/offset_reference_check.py
"""
import hashlib
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

data = (Path(__file__).resolve().parents[2] / 'catalog/examples/offset-creative-portfolio.html').read_bytes()
assert hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == '6ecf24e3dd15abdd7ff07cd852ddcd2f1a53fa1d'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PRAXIS_CHROMIUM'),
                                 args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1440,'height':900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(data.decode())
    stage = page.locator('#stage')
    page.evaluate('window.scrollTo({top:600,behavior:"instant"})')
    page.wait_for_timeout(100)
    assert stage.evaluate("e=>e.style.getPropertyValue('--shift')") != '0px'
    assert page.locator('#progress').evaluate('e=>e.style.transform') != 'scaleX(0)'
    page.locator('[data-filter=identity]').click()
    assert page.locator('#projects article:visible').count() == 2
    assert page.locator('#result').inner_text() == '2 projects shown'
    tile = page.locator('.project:visible').first
    tile.focus()
    page.keyboard.press('Enter')
    assert page.locator('#detail').is_visible()
    assert page.locator('#detail-title').inner_text() == 'SOL / Field record'
    assert page.locator('#detail-art').evaluate('e=>e.getAnimations().length') == 1
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(150)
    assert page.locator('#detail-art').evaluate('e=>e.getAnimations().length') == 0
    assert stage.evaluate("e=>e.style.getPropertyValue('--shift')") == '0px'
    assert page.locator('#progress').is_hidden()
    page.keyboard.press('Escape')
    page.wait_for_timeout(100)
    assert tile.evaluate('e=>e===document.activeElement')
    assert not errors, errors
    mobile = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    mobile.set_content(data.decode())
    assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth')
    mobile.locator('[data-filter=digital]').tap()
    assert mobile.locator('#projects article:visible').count() == 2
    mobile.locator('.project:visible').first.tap()
    assert mobile.locator('#detail').is_visible()
    mobile.locator('#close').tap()
    assert not mobile.locator('#detail').is_visible()
    nojs = browser.new_page(java_script_enabled=False)
    nojs.set_content(data.decode())
    assert nojs.locator('#projects article:visible').count() == 4
    assert nojs.locator('#filters').is_hidden()
    assert nojs.locator('.project:disabled').count() == 4
    browser.close()
print('PASS: OFFSET scroll, filter, keyboard modal, live motion preference, touch, no-JS')
