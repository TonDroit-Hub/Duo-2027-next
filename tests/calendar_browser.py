"""Annual schedule and storage smoke tests, using synthetic data only."""
import os,json,re
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
URL=os.environ.get('DUO_URL','http://127.0.0.1:4173/')
with sync_playwright() as pw:
    args={'headless':True}
    if os.environ.get('CHROMIUM_PATH'): args['executable_path']=os.environ['CHROMIUM_PATH']
    browser=pw.chromium.launch(**args)
    for width,height in [(375,812),(390,844)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,timezone_id='America/Toronto')
        page=ctx.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.clock.set_fixed_time(datetime(2027,1,30,12,tzinfo=ZoneInfo('America/Toronto')))
        page.goto(URL)
        expect(page.get_by_text('v0.7',exact=True)).to_be_visible()
        page.get_by_role('button',name='Calendrier',exact=True).click()
        expect(page.get_by_role('heading',name='Janvier 2027',exact=True)).to_be_visible()
        assert page.locator('.calendar-day').count()==31
        expect(page.get_by_role('button',name='Mois précédent')).to_be_disabled()
        page.get_by_role('button',name='Mois suivant').click()
        assert page.locator('.calendar-day').count()==28
        page.get_by_role('button',name='Mois précédent').click()
        day=page.get_by_role('button',name=re.compile('^2027-01-30 – Cardio doux'))
        day.click()
        expect(page.get_by_role('heading',name='Cardio doux',exact=True)).to_be_visible()
        if os.environ.get('DUO_SCREENSHOT'):page.screenshot(path=os.environ['DUO_SCREENSHOT'])
        page.get_by_role('button',name='Ouvrir la séance').click()
        expect(page.get_by_label('Date de séance')).to_have_value('2027-01-30')
        expect(page.get_by_role('heading',name='Marche sur place')).to_be_visible()
        page.get_by_role('button',name='Ensemble',exact=True).click()
        guide=page.get_by_role('region',name='Séance guidée ensemble')
        expect(guide.locator('.person-panel').nth(0)).to_contain_text('Marche sur place')
        for panel in guide.locator('.person-panel').all():
            panel.get_by_role('spinbutton').fill('60')
            panel.get_by_role('button',name='Valider série').click()
        guide.get_by_role('button',name='Bilan',exact=True).click()
        guide.get_by_role('button',name='Enregistrer les deux séances').click()
        expect(page.get_by_role('status')).to_contain_text('Les deux séances')
        data=page.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")
        assert data['schedule']=={'2027-01-30A':'2027-v1','2027-01-30B':'2027-v1'}
        assert data['completed']['2027-01-30A']['actual'][0]['name']=='Marche sur place'
        page.get_by_role('button',name='Historique',exact=True).click()
        expect(page.get_by_text(re.compile('Cardio doux — 1/7 séries'))).to_have_count(2)
        page.get_by_role('button',name='Calendrier',exact=True).click()
        expect(day).to_have_accessible_name(re.compile('Toi : partielle, Ton épouse : partielle'))
        page.get_by_role('button',name=re.compile('^2027-01-31 – Récupération')).click()
        expect(page.get_by_text('Bilan mensuel facultatif',exact=True)).to_be_visible()
        page.get_by_role('button',name=re.compile('^2027-01-25 – Haut du corps')).click()
        page.get_by_role('button',name='Ouvrir la séance').click()
        expect(page.get_by_label('Date de séance')).to_have_value('2027-01-25')
        expect(page.get_by_role('heading',name='Haut du corps · allégé',exact=True)).to_be_visible()
        page.get_by_role('button',name='Toi',exact=True).click()
        expect(page.get_by_role('checkbox',name='Toi – Pompes murales – Série 3',exact=True)).to_have_count(0)
        page.get_by_role('button',name='Programme',exact=True).click()
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        expect(page.get_by_text('Hors ligne : prêt après mise en cache')).to_be_visible()
        ctx.set_offline(True);page.reload()
        page.get_by_role('button',name='Calendrier',exact=True).click()
        expect(day).to_have_accessible_name(re.compile('Toi : partielle, Ton épouse : partielle'))
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        assert not errors,errors
        ctx.close(); print(f'PASS {width}×{height}: mois, dates, semaine allégée, duo, historique, bilan, calendrier hors ligne')
    browser.close()
