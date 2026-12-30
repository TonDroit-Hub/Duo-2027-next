"""Functional and viewport tests with synthetic data. No personal baseline is embedded."""
import os,json,tempfile
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
from navigation import open_secondary
URL=os.environ.get('DUO_URL','http://127.0.0.1:4173/')
def session(date,p,day,sets,done,total):
    return {'date':date,'p':p,'day':day,'feel':'Adapté','done':done,'total':total,'actual':[{'name':'Pompes murales','sets':sets,'completedSets':[True]*len(sets),'skipped':[]}]}
fixture={'sessions':{},'actual':{},'completed':{
    '2027-01-04A':session('2027-01-04','A',1,[9,11,10],9,9),
    '2027-01-07A':session('2027-01-07','A',4,[12,13],4,7),
    '2027-01-04B':session('2027-01-04','B',1,[7],1,9)},
    'measures':[{'p':'A','date':'2027-01-04','w':'90','waist':'98'},{'p':'A','date':'2027-01-08','w':'89','waist':'97'},{'p':'B','date':'2027-01-04','w':'70','waist':'80'}]}
initial={'format':'duo2027-initial-tests-v1','profiles':{'A':{'period':'2026-12','values':{'wall':{'value':10,'note':'Donnée de test'},'knee':{'value':4}}},'B':{'period':'2026-12','values':{'wall':{'value':5}}}}}
with sync_playwright() as pw:
    kwargs={'headless':True}
    if os.environ.get('CHROMIUM_PATH'):kwargs['executable_path']=os.environ['CHROMIUM_PATH']
    browser=pw.chromium.launch(**kwargs)
    for width,height in [(375,812),(390,844)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,timezone_id='America/Toronto',accept_downloads=True)
        page=ctx.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
        page.clock.set_fixed_time(datetime(2027,1,10,12,tzinfo=ZoneInfo('America/Toronto')))
        page.add_init_script("if (!localStorage.getItem('duo2027-v1')) localStorage.setItem('duo2027-v1',"+json.dumps(json.dumps(fixture))+");")
        page.goto(URL);expect(page.get_by_text('v1.0',exact=True)).to_be_visible()
        nav=page.get_by_role('navigation',name='Navigation principale');nav.get_by_role('button',name='Bilan',exact=True).click()
        expect(page.get_by_role('heading',name='Tableau de bord')).to_be_visible()
        expect(page.locator('.overview-stats')).to_contain_text('1 complets · 1 partiels')
        expect(page.locator('.overview-stats')).to_contain_text('2 / 8 jours')
        if os.environ.get('DUO_SCREENSHOT'):page.screenshot(path=os.environ['DUO_SCREENSHOT']+'-overview.png')
        dash=page.locator('.dash-tabs')
        dash.get_by_role('button',name='Mesures',exact=True).click()
        expect(page.get_by_role('img',name='Poids : 2 relevé(s), de 90 à 89 kg')).to_be_visible()
        expect(page.locator('.metric-chart').first).to_contain_text('-1 kg')
        if os.environ.get('DUO_SCREENSHOT'):page.screenshot(path=os.environ['DUO_SCREENSHOT']+'-charts.png',full_page=True)
        page.get_by_role('button',name='Ton épouse',exact=True).click()
        expect(page.get_by_role('img',name='Poids : 1 relevé(s), de 70 à 70 kg')).to_be_visible()
        expect(page.locator('.metric-chart').first).to_contain_text('2 dates nécessaires')
        page.get_by_role('button',name='Enregistrer mes mensurations').click()
        expect(page.get_by_label('Profil',exact=True)).to_have_value('B')
        nav.get_by_role('button',name='Bilan',exact=True).click()
        page.get_by_role('button',name='Toi',exact=True).click()
        dash.get_by_role('button',name='Exercices',exact=True).click()
        page.get_by_label('Exercice suivi').select_option('Pompes murales')
        expect(page.get_by_role('img',name='Pompes murales : 2 relevé(s), de 11 à 13 répétitions')).to_be_visible()
        dash.get_by_role('button',name='Tests',exact=True).click()
        expect(page.get_by_text('Les repères initiaux ne sont pas intégrés',exact=False)).to_be_visible()
        with tempfile.TemporaryDirectory() as tmp:
            f=Path(tmp)/'initial.json';f.write_text(json.dumps(initial))
            page.get_by_label('Importer les repères initiaux',exact=True).set_input_files(str(f))
            expect(page.get_by_text('Repères initiaux importés.')).to_be_visible()
            expect(page.locator('.baseline-row').first).to_contain_text('10 rép.')
            expect(page.get_by_text('Archive uniquement',exact=False)).to_be_visible()
            page.get_by_role('button',name='Saisir un test de suivi').click()
            page.get_by_label('Pompes au mur (rép.)',exact=True).fill('13')
            page.get_by_role('button',name='Enregistrer le test de suivi').click()
            expect(page.locator('.baseline-row').first).to_contain_text('+3 rép.')
            page.get_by_role('button',name='Saisir un test de suivi').click()
            page.get_by_label('Pont fessier (rép.)',exact=True).fill('9')
            page.get_by_role('button',name='Enregistrer le test de suivi').click()
            stored=page.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")
            assert stored['retests']['2027-01-10A']['values']=={'wall':13,'bridge':9}
            assert stored['completed']==fixture['completed']
            page.get_by_role('button',name='Ton épouse',exact=True).click()
            expect(page.locator('.baseline-row').first).to_contain_text('5 rép.')
            expect(page.get_by_text('Aucun test de suivi enregistré.')).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
            open_secondary(page,'Programme')
            with page.expect_download() as dl:page.get_by_role('button',name='Exporter mes données').click()
            out=Path(tmp)/'saved.json';dl.value.save_as(out)
            assert json.loads(out.read_text())==stored
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        ctx.set_offline(True);page.reload()
        nav.get_by_role('button',name='Bilan',exact=True).click()
        dash.get_by_role('button',name='Tests',exact=True).click()
        expect(page.locator('.baseline-row').first).to_contain_text('+3 rép.')
        assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
        assert not errors,errors
        ctx.close();print(f'PASS {width}×{height}: bilan, profils, courbes, tests privés, sauvegarde, export, hors ligne')
    browser.close()
