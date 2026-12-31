"""Two device browser integration with a mocked Supabase HTTP API.
Real SDK, static app, service worker, network/offline, localStorage and compare-and-swap.
The schema itself is independently tested in schema-integration.mjs.
"""
import os,json,base64,re,copy,tempfile
from pathlib import Path
from datetime import datetime,timezone
from zoneinfo import ZoneInfo
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright,expect
from navigation import open_secondary
URL=os.environ.get('DUO_URL','http://127.0.0.1:4174/')
A='a0000000-0000-4000-8000-000000000001';B='b0000000-0000-4000-8000-000000000002';C='c0000000-0000-4000-8000-000000000003';D='d0000000-0000-4000-8000-000000000004'
emails={'a@example.test':A,'b@example.test':B,'c@example.test':C}
fixed=datetime(2027,1,4,12,tzinfo=ZoneInfo('America/Toronto'))
expiry=int(datetime(2027,1,5,tzinfo=timezone.utc).timestamp())
payload={'sessions':{},'actual':{},'completed':{},'measures':[]}
remote={'id':D,'revision':0,'payload':payload,'updated_at':'2027-01-04T17:00:00Z'}
tokens={};writes=[];requests=[]
def b64(o):return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
def auth(uid,email):
    user={'id':uid,'aud':'authenticated','role':'authenticated','email':email,'app_metadata':{'provider':'email'},'user_metadata':{},'created_at':'2027-01-01T00:00:00Z','email_confirmed_at':'2027-01-01T00:00:00Z'}
    tok=b64({'alg':'HS256','typ':'JWT'})+'.'+b64({'sub':uid,'exp':expiry,'iat':expiry-86400,'role':'authenticated','aud':'authenticated'})+'.c2ln'
    tokens[tok]=uid
    return {'access_token':tok,'token_type':'bearer','expires_in':3600,'expires_at':expiry,'refresh_token':'refresh-'+uid,'user':user}
def api(route):
    req=route.request;parsed=urlparse(req.url);path=parsed.path;requests.append(path)
    headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-expose-headers':'content-range','content-type':'application/json'}
    def send(value,status=200):route.fulfill(status=status,headers=headers,body=json.dumps(value))
    if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers,body='')
    if path=='/auth/v1/token':
        body=req.post_data_json
        if 'email' in body and body['email'] in emails and body['password']=='test-password-123':return send(auth(emails[body['email']],body['email']))
        if 'refresh_token' in body:
            uid=body['refresh_token'].replace('refresh-','');email=next((e for e,v in emails.items() if v==uid),'')
            if email:return send(auth(uid,email))
        return send({'error':'invalid_grant','error_description':'Invalid credentials'},400)
    if path=='/auth/v1/logout':return send({})
    uid=tokens.get(req.headers.get('authorization','').replace('Bearer ',''))
    if path=='/rest/v1/duo_members':return send([{'user_id':uid,'duo_id':D,'profile':'A' if uid==A else 'B'}] if uid in [A,B] else [])
    if path=='/rest/v1/duo_workspaces':return send([remote] if uid in [A,B] else [])
    if path=='/rest/v1/rpc/duo_save':
        if uid not in [A,B]:return send({'code':'42501','message':'denied'},403)
        body=req.post_data_json
        if body['p_revision']!=remote['revision']:return send([])
        remote['revision']+=1;remote['payload']=copy.deepcopy(body['p_payload']);writes.append(uid)
        return send([remote])
    return send({'message':'unmocked '+path},404)

def open_device(browser,width,height,initial):
    ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,timezone_id='America/Toronto',accept_downloads=True)
    ctx.route('https://duo-test.supabase.co/**',api)
    page=ctx.new_page();page.clock.set_fixed_time(fixed)
    page.on('dialog',lambda d:d.accept())
    if initial:page.add_init_script("if (!localStorage.getItem('duo2027-v1'))localStorage.setItem('duo2027-v1',"+json.dumps(json.dumps(initial))+");")
    page.goto(URL);expect(page.get_by_text('v1.0.1',exact=True)).to_be_visible()
    return ctx,page
def account(page):
    open_secondary(page,'Compte')
def login(page,email):
    account(page);page.get_by_label('Adresse e-mail').fill(email);page.get_by_label('Mot de passe').fill('test-password-123');page.get_by_role('button',name='Se connecter',exact=True).click()
def sync_now(page):
    account(page)
    page.get_by_role('button',name='Synchroniser maintenant').click(timeout=12000)
    expect(page.locator('.sync-notice')).to_have_text('Synchronisé',timeout=15000)
def set_rep(page,person,value):
    page.get_by_role('button',name='Séance',exact=True).click()
    page.get_by_role('button',name=person,exact=True).click()
    page.get_by_label(person+' – Pompes murales – Réalisé, série 1',exact=True).fill(str(value))
def rep(page,person,value):
    page.get_by_role('button',name='Séance',exact=True).click();page.get_by_role('button',name=person,exact=True).click()
    expect(page.get_by_label(person+' – Pompes murales – Réalisé, série 1',exact=True)).to_have_value(str(value))
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH'))
    legacy={'sessions':{'2027-01-04A0':[True]},'actual':{'2027-01-04A0:0':11},'completed':{},'measures':[]}
    ctx1,p1=open_device(browser,375,812,legacy)
    ctx2,p2=open_device(browser,390,844,None)
    login(p1,'a@example.test')
    expect(p1.get_by_role('heading',name='Activer votre espace privé')).to_be_visible()
    assert remote['revision']==0 # No cloud upload before explicit confirmation.
    p1.get_by_role('button',name='Fusionner mes données locales').click()
    expect(p1.locator('.sync-notice')).to_have_text('Synchronisé',timeout=15000)
    assert remote['payload']['actual']['2027-01-04A0:0']==11
    assert p1.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")==legacy
    login(p2,'b@example.test');p2.get_by_role('button',name='Récupérer uniquement le duo').click()
    expect(p2.locator('.sync-notice')).to_have_text('Synchronisé',timeout=15000)
    p2.get_by_role('navigation').get_by_role('button',name='Accueil',exact=True).click()
    expect(p2.locator('.hero-top')).to_contain_text('Madame')
    p2.get_by_role('button',name='Commencer ma séance').click()
    expect(p2.get_by_role('button',name='Madame',exact=True)).to_have_attribute('aria-pressed','true')
    rep(p2,'Monsieur',11)
    # Offline independent changes; merge by profile, preserving frozen targets.
    ctx1.set_offline(True);ctx2.set_offline(True)
    set_rep(p1,'Monsieur',12);set_rep(p2,'Madame',7)
    p1.reload();rep(p1,'Monsieur',12) # local copy usable offline after reopening.
    ctx1.set_offline(False);sync_now(p1)
    ctx2.set_offline(False);sync_now(p2);sync_now(p1);rep(p1,'Madame',7)
    assert remote['payload']['actual']['2027-01-04A0:0']==12
    assert remote['payload']['actual']['2027-01-04B0:0']==7
    # Conflicting edits on the same profile/day.
    ctx1.set_offline(True);ctx2.set_offline(True);set_rep(p1,'Monsieur',13);set_rep(p2,'Monsieur',14)
    ctx1.set_offline(False);sync_now(p1)
    ctx2.set_offline(False);account(p2)
    expect(p2.get_by_role('heading',name='Modifications concurrentes')).to_be_visible(timeout=15000)
    assert remote['payload']['actual']['2027-01-04A0:0']==13
    p2.get_by_role('button',name='Conserver ma version des conflits').click()
    expect(p2.locator('.sync-notice')).to_have_text('Synchronisé',timeout=15000)
    assert remote['payload']['actual']['2027-01-04A0:0']==14
    sync_now(p1);rep(p1,'Monsieur',14)
    # v0.9: privately import synthetic baseline on one device, fetch on the second,
    # and merge follow-up assessments on the same day but different profiles.
    def open_tests(page,person):
        page.get_by_role('navigation',name='Navigation principale').get_by_role('button',name='Bilan',exact=True).click()
        page.get_by_role('button',name=person,exact=True).click()
        page.locator('.dash-tabs').get_by_role('button',name='Tests',exact=True).click()
    open_tests(p1,'Monsieur')
    with tempfile.TemporaryDirectory() as tmp:
        f=Path(tmp)/'baseline.json';f.write_text(json.dumps({'format':'duo2027-initial-tests-v1','profiles':{'A':{'period':'2026-12','values':{'wall':{'value':9}}},'B':{'period':'2026-12','values':{'wall':{'value':6}}}}}))
        p1.get_by_label('Importer les repères initiaux',exact=True).set_input_files(str(f))
        expect(p1.get_by_text('Repères initiaux importés.')).to_be_visible()
    sync_now(p1);sync_now(p2)
    open_tests(p2,'Madame')
    expect(p2.locator('.baseline-row').first).to_contain_text('6 rép.')
    ctx1.set_offline(True);ctx2.set_offline(True)
    for page,person,value in [(p1,'Monsieur','12'),(p2,'Madame','8')]:
        open_tests(page,person)
        page.get_by_role('button',name='Saisir un test de suivi').click()
        page.get_by_label('Pompes au mur (rép.)',exact=True).fill(value)
        page.get_by_role('button',name='Enregistrer le test de suivi').click()
        expect(page.get_by_text('Test de suivi enregistré.')).to_be_visible()
    ctx1.set_offline(False);sync_now(p1)
    ctx2.set_offline(False);sync_now(p2);sync_now(p1)
    assert remote['payload']['retests']['2027-01-04A']['values']['wall']==12
    assert remote['payload']['retests']['2027-01-04B']['values']['wall']==8
    open_tests(p1,'Madame')
    expect(p1.locator('.baseline-row').first).to_contain_text('+2 rép.')
    # An unauthorized third account cannot activate a workspace.
    ctx3,p3=open_device(browser,375,812,None);login(p3,'c@example.test')
    expect(p3.get_by_text('Compte non rattaché à un duo.',exact=False)).to_be_visible(timeout=15000)
    assert not p3.evaluate("localStorage.getItem('duo2027-active-cloud-v1')")
    # Logout exposes only the original local store. Cloud is unaffected.
    account(p1);p1.get_by_role('button',name='Déconnecter cet appareil').click()
    expect(p1.get_by_role('heading',name='Retrouver votre duo')).to_be_visible()
    rep(p1,'Monsieur',11)
    assert remote['payload']['actual']['2027-01-04A0:0']==14
    assert p1.evaluate("localStorage.getItem('duo2027-active-cloud-v1')") is None
    assert p1.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert p2.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    browser.close()
print('PASS: SDK réel + API simulée, deux appareils, adhésion volontaire, migration non destructive, offline/reload, fusion, conflit, repères privés, tests de suivi fusionnés, tiers refusé et déconnexion.')
