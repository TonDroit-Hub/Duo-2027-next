"""Functional progression workflow, synthetic fixtures only."""
import os,json,tempfile
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
URL=os.environ.get('DUO_URL','http://127.0.0.1:4173/')
def session(date,p,day,name,n,target,feel='Facile',technique='Propre'):
    return {'date':date,'p':p,'day':day,'feel':'Adapté','done':n,'total':n,'actual':[{'name':name,'sets':[target]*n,'completedSets':[True]*n,'skipped':[],'feedback':{'feel':feel,'technique':technique}}]}
# v0.5-compatible history. Additional exercise in A's Monday has discomfort.
a1=session('2027-01-04','A',1,'Pompes murales',3,12)
a1['actual'].append({'name':'Squats contrôlés','sets':[4,None],'completedSets':[True,False],'skipped':[1],'feedback':{'feel':'Inconfort','technique':'À améliorer'}})
a2=session('2027-01-07','A',4,'Pompes murales',2,12)
b=session('2027-01-07','B',4,'Pompes murales',3,8,'Difficile')
fixture={'sessions':{},'actual':{},'completed':{'2027-01-04A':a1,'2027-01-07A':a2,'2027-01-07B':b},'measures':[]}
with sync_playwright() as pw:
    kwargs={'headless':True}
    if os.environ.get('CHROMIUM_PATH'):kwargs['executable_path']=os.environ['CHROMIUM_PATH']
    browser=pw.chromium.launch(**kwargs)
    for width,height in [(375,812),(390,844)]:
        ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,timezone_id='America/Toronto',accept_downloads=True)
        page=ctx.new_page();errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.clock.set_fixed_time(datetime(2027,1,7,12,tzinfo=ZoneInfo('America/Toronto')))
        page.goto(URL)
        expect(page.get_by_text('v0.8',exact=True)).to_be_visible()
        page.get_by_role('button',name='Programme',exact=True).click()
        with tempfile.TemporaryDirectory() as tmp:
            f=Path(tmp)/'legacy.json';f.write_text(json.dumps(fixture))
            page.get_by_label('Restaurer une sauvegarde JSON').set_input_files(str(f))
            expect(page.get_by_role('status')).to_contain_text('Sauvegarde restaurée')
        assert page.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")==fixture
        page.get_by_role('button',name='Progression',exact=True).click()
        pump=page.get_by_role('region',name='Pompes murales',exact=True)
        expect(pump).to_contain_text('Progression possible')
        expect(pump).to_contain_text('3 × 13 répétitions')
        squat=page.get_by_role('region',name='Squats contrôlés',exact=True)
        expect(squat).to_contain_text('À réévaluer')
        expect(squat.get_by_role('button',name='Confirmer la progression')).to_have_count(0)
        pump.get_by_text('Voir les séances prises en compte').click()
        expect(pump.get_by_text('2027-01-04',exact=True)).to_be_visible()
        if os.environ.get('DUO_SCREENSHOT'):page.screenshot(path=os.environ['DUO_SCREENSHOT'])
        pump.get_by_role('button',name='Confirmer la progression').click()
        expect(pump).to_contain_text('Modification planifiée')
        expect(pump).to_contain_text('2027-01-08')
        page.get_by_role('button',name='Ton épouse',exact=True).click()
        expect(pump).to_contain_text('Allègement proposé')
        expect(pump).to_contain_text('3 × 7 répétitions')
        pump.get_by_role('button',name='Confirmer l’allègement').click()
        expect(pump).to_contain_text('Modification planifiée')
        pump.get_by_role('button',name='Annuler la modification planifiée').click()
        expect(pump).to_contain_text('Allègement proposé')
        data=page.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")
        assert data['completed']==fixture['completed'] and len(data['progressionChanges'])==1
        page.clock.set_fixed_time(datetime(2027,1,11,12,tzinfo=ZoneInfo('America/Toronto')))
        page.reload()
        page.get_by_label('Jour',exact=True).select_option('1')
        page.get_by_role('button',name='Ensemble',exact=True).click()
        guide=page.get_by_role('region',name='Séance guidée ensemble')
        panels=guide.locator('.person-panel')
        expect(panels.nth(0)).to_contain_text('13 répétitions')
        expect(panels.nth(1)).to_contain_text('8 répétitions')
        panels.nth(0).get_by_role('spinbutton').fill('13')
        panels.nth(0).get_by_role('button',name='Valider série').click()
        panels.nth(1).get_by_role('spinbutton').fill('8')
        panels.nth(1).get_by_role('button',name='Valider série').click()
        guide.get_by_role('button',name='Bilan',exact=True).click()
        guide.get_by_role('button',name='Enregistrer les deux séances').click()
        expect(page.get_by_role('status')).to_contain_text('Les deux séances')
        data=page.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")
        assert data['prescriptions']['2027-01-11A'][0][2]==13
        assert data['prescriptions']['2027-01-11B'][0][2]==8
        assert data['completed']['2027-01-11A']['actual'][0]['prescribed']=={'sets':3,'target':13}
        assert data['completed']['2027-01-04A']==fixture['completed']['2027-01-04A']
        page.get_by_role('button',name='Historique',exact=True).click()
        expect(page.get_by_text('Objectif enregistré : 3 × 13 répétitions',exact=True)).to_be_visible()
        page.get_by_role('button',name='Progression',exact=True).click()
        expect(pump).to_contain_text('Il manque') # Nouvelle séance partielle : pas de nouvelle hausse.
        page.get_by_role('button',name='Programme',exact=True).click()
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        expect(page.get_by_text('Hors ligne : prêt après mise en cache')).to_be_visible()
        with tempfile.TemporaryDirectory() as tmp:
            with page.expect_download() as dl:page.get_by_role('button',name='Exporter mes données').click()
            f=Path(tmp)/'backup.json';dl.value.save_as(f)
            assert json.loads(f.read_text())==data
            page.get_by_label('Restaurer une sauvegarde JSON').set_input_files(str(f))
            expect(page.get_by_role('status')).to_contain_text('Sauvegarde restaurée')
        ctx.set_offline(True);page.reload()
        page.get_by_role('button',name='Progression',exact=True).click()
        expect(pump).to_contain_text('13 répétitions')
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        assert not errors,errors
        ctx.close();print(f'PASS {width}×{height}: historique v0.5, décisions, inconfort, plan ajusté, historique exact, export/import et hors ligne')
    browser.close()
