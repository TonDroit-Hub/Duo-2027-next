"""v1.0 home, profile shortcuts, navigation dock, responsive layout and cache."""
import os
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
from navigation import open_secondary
URL=os.environ.get('DUO_URL','http://127.0.0.1:4173/')
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH'))
    for w,h in [(375,812),(390,844)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,timezone_id='America/Toronto')
        page=ctx.new_page();page.clock.set_fixed_time(datetime(2027,1,4,12,tzinfo=ZoneInfo('America/Toronto')))
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(URL);expect(page.get_by_text('v1.0.1',exact=True)).to_be_visible()
        expect(page.get_by_role('heading',name='Un jour à la fois.')).to_be_visible()
        expect(page.get_by_role('heading',name='Haut du corps',exact=True)).to_be_visible()
        nav=page.get_by_role('navigation',name='Navigation principale');expect(nav.get_by_role('button')).to_have_count(5)
        assert page.locator('.brand img').evaluate('(img)=>img.complete&&img.naturalWidth===192')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.environ.get('DUO_SCREENSHOT_DIR'):page.screenshot(path=f"{os.environ['DUO_SCREENSHOT_DIR']}/home-{w}.png")
        page.get_by_role('button',name='Commencer ma séance').click()
        expect(page.get_by_label('Date de séance')).to_have_value('2027-01-04')
        expect(page.get_by_role('button',name='Monsieur',exact=True)).to_have_attribute('aria-pressed','true')
        page.get_by_role('button',name='Madame',exact=True).click()
        expect(page.get_by_role('heading',name='Madame',exact=True)).to_be_visible()
        page.get_by_role('button',name='Monsieur',exact=True).click()
        expect(page.get_by_role('heading',name='Monsieur',exact=True)).to_be_visible()
        assert page.get_by_role('button',name='Toi',exact=True).count()==0
        assert page.get_by_role('button',name='Ton épouse',exact=True).count()==0
        page.get_by_role('checkbox',name='Monsieur – Pompes murales – Série 1').check()
        nav.get_by_role('button',name='Accueil',exact=True).click()
        expect(page.get_by_role('button',name='Reprendre ma séance')).to_be_visible()
        expect(page.locator('.duo-today-item').first).to_contain_text('En cours')
        page.get_by_role('button',name='S’entraîner ensemble').click()
        expect(page.get_by_role('region',name='Séance guidée ensemble')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.environ.get('DUO_SCREENSHOT_DIR'):page.screenshot(path=f"{os.environ['DUO_SCREENSHOT_DIR']}/session-{w}.png")
        for name in ['Historique','Mesures','Progression','Exercices','Programme','Compte']:
            open_secondary(page,name)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
        nav.get_by_role('button',name='Bilan',exact=True).click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        ctx.set_offline(True);page.reload()
        expect(page.get_by_role('button',name='Reprendre ma séance')).to_be_visible()
        assert page.locator('.brand img').evaluate('(img)=>img.complete&&img.naturalWidth===192')
        assert not errors,errors
        ctx.close();print(f'PASS {w}x{h}: accueil, brouillon, mode ensemble, dock, pages secondaires, image et reprise hors ligne')
    browser.close()
