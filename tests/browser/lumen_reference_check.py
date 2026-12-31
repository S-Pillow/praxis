"""Optional local browser reproduction; no installed runtime dependency.
PRAXIS_CHROMIUM=/usr/bin/chromium python tests/browser/lumen_reference_check.py
"""
import hashlib
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

data = (Path(__file__).resolve().parents[2] / 'catalog/examples/lumen-product-showcase.html').read_bytes()
assert hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == '2fc22077b7b9b984ef0b2cc03acc83a353fdd8da'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PRAXIS_CHROMIUM'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1280,'height':900}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(data.decode())
    assert page.locator('#controls').is_visible()
    page.locator('[data-finish=rose]').click()
    assert page.locator('[data-finish=rose]').get_attribute('aria-pressed') == 'true'
    assert set(page.locator('.shade').evaluate_all('all=>all.map(e=>getComputedStyle(e).fill)')) == {'rgb(177, 139, 137)'}
    assert page.locator('.mini').evaluate("e=>getComputedStyle(e).getPropertyValue('--shell').trim()") == '#b18b89'
    page.locator('#brightness').focus()
    page.keyboard.press('Home')
    assert page.locator('#level').inner_text() == '0%'
    assert set(page.locator('.beam, .glow').evaluate_all('all=>all.map(e=>getComputedStyle(e).opacity)')) == {'0'}
    page.locator('[data-tone=neutral]').click()
    assert page.locator('[data-tone=neutral]').get_attribute('aria-pressed') == 'true'
    page.locator('#reset').click()
    assert page.locator('#level').inner_text() == '65%'
    tile = page.locator('[data-detail="1"]')
    tile.focus()
    page.keyboard.press('Enter')
    assert page.locator('#detail').is_visible()
    assert page.locator('#detail-title').inner_text() == 'Finish / soft color'
    assert page.locator('#detail-art').evaluate('e=>e.getAnimations().length') == 0
    page.keyboard.press('Escape')
    assert tile.evaluate('e=>e===document.activeElement')
    page.emulate_media(reduced_motion='no-preference')
    tile.click()
    assert page.locator('#detail-art').evaluate('e=>e.getAnimations().length') == 1
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(80)
    assert page.locator('#detail-art').evaluate('e=>e.getAnimations().length') == 0
    page.keyboard.press('Escape')
    assert not errors, errors
    touch = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    touch.set_content(data.decode())
    touch.locator('[data-finish=rose]').tap()
    assert touch.locator('[data-finish=rose]').get_attribute('aria-pressed') == 'true'
    touch.locator('[data-detail="0"]').tap()
    assert touch.locator('#detail').is_visible()
    touch.locator('#close').tap()
    assert not touch.locator('#detail').is_visible()
    assert touch.evaluate('document.documentElement.scrollWidth<=innerWidth')
    nojs = browser.new_page(java_script_enabled=False)
    nojs.set_content(data.decode())
    assert nojs.locator('#title').is_visible() and nojs.locator('#controls').is_hidden()
    assert nojs.locator('[data-detail="0"]').is_disabled()
    browser.close()
print('PASS: LUMEN controls, synchronized preview, keyboard, modal, reduced motion, touch, no-JS')
