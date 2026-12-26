"""Optional local Chromium validation, no runtime or CI browser dependency.

Run with an existing Playwright installation and Chromium executable:
    PRAXIS_CHROMIUM=/path/to/chromium python tests/browser/p1_reference_check.py
"""
import hashlib
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

p = Path(__file__).resolve().parents[2] / 'catalog/examples/p1-interactions.html'
data = p.read_bytes()
assert hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == 'a2a68b9137745fe86ec53177b117cef33e5f8f2d'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('PRAXIS_CHROMIUM'),
                                 args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1000,'height':900})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(data.decode())
    t = page.locator('#caption-toggle')
    caption = page.locator('#caption')
    assert caption.is_hidden() and t.get_attribute('aria-expanded') == 'false'
    page.locator('#card .art').hover()
    assert caption.is_visible() and t.get_attribute('aria-expanded') == 'true'
    page.keyboard.press('Escape')
    assert caption.is_hidden()
    page.mouse.move(970,50)
    t.focus()
    page.keyboard.press('Enter')
    assert caption.is_visible()
    page.keyboard.press('Escape')
    assert caption.is_hidden() and t.evaluate('(el)=>el===document.activeElement')
    page.locator('#replay').click()
    assert page.locator('.glyph').count() == 23
    assert page.locator('[data-visual]').get_attribute('aria-hidden') == 'true'
    assert page.locator('#original').inner_text() == 'Make the next detail count.'
    m = page.locator('#magnet')
    m.scroll_into_view_if_needed()
    b = m.bounding_box()
    page.mouse.move(b['x']+b['width']-4,b['y']+b['height']/2)
    x = float(m.evaluate("e=>parseFloat(e.style.getPropertyValue('--x'))"))
    assert 0 < x <= 6 and m.bounding_box() == b
    page.mouse.move(970,50)
    assert m.evaluate("e=>e.style.getPropertyValue('--x')") == '0px'
    m.focus()
    page.keyboard.press('Space')
    assert page.locator('#status').inner_text() == 'Activated 1 time.'
    page.emulate_media(reduced_motion='reduce')
    page.locator('[data-visual]').wait_for(state='detached')
    assert page.locator('#replay').is_hidden()
    m.scroll_into_view_if_needed()
    b = m.bounding_box()
    page.mouse.move(b['x']+b['width']-4,b['y']+b['height']/2)
    assert m.evaluate("e=>e.style.getPropertyValue('--x')") == '0px'
    assert not errors, errors
    touch = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    touch.set_content(data.decode())
    touch.locator('#caption-toggle').tap()
    assert touch.locator('#caption').is_visible()
    touch.locator('#caption-toggle').tap()
    assert touch.locator('#caption').is_hidden()
    touch.locator('#magnet').tap()
    assert touch.locator('#status').inner_text() == 'Activated 1 time.'
    assert touch.evaluate('document.documentElement.scrollWidth <= innerWidth')
    nojs = browser.new_page(java_script_enabled=False)
    nojs.set_content(data.decode())
    assert nojs.locator('#caption').is_visible() and nojs.locator('#original').is_visible()
    assert nojs.locator('#caption-toggle').is_hidden()
    browser.close()
print('PASS: P1 pointer, Escape, keyboard, masked glyphs, bounded motion, reduced motion, touch, no-JS, no page errors')
