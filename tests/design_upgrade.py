"""Preserve the v0.9 local and connected envelopes during a same-origin update."""
import os,threading,tempfile,json
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
old=Path(os.environ.get('DUO_OLD_OUT','../duo-2027-v09/out')).resolve()
new=Path(os.environ.get('DUO_NEW_OUT','out')).resolve()
assert (old/'sw.js').is_file() and (new/'sw.js').is_file()
member={'userId':'a0000000-0000-4000-8000-000000000001','duoId':'d0000000-0000-4000-8000-000000000004','profile':'A'}
key='duo2027-cloud-v1:'+member['userId']+':'+member['duoId']
base={'sessions':{},'actual':{},'completed':{},'measures':[]}
data={**base,'sessions':{'2027-01-04A0':[True]},'actual':{'2027-01-04A0:0':11},'measures':[{'p':'A','date':'2027-01-04','w':'90','waist':'99'}]}
cache={'version':1,'member':member,'revision':4,'base':base,'data':data}
values={'duo2027-v1':json.dumps(base),'duo2027-active-cloud-v1':json.dumps(member),key:json.dumps(cache)}
with tempfile.TemporaryDirectory() as tmp:
    link=Path(tmp)/'current';link.symlink_to(old,target_is_directory=True)
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(link),**kw)
        def log_message(self,*args):pass
        def end_headers(self):self.send_header('Cache-Control','no-cache');super().end_headers()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROMIUM_PATH'))
        ctx=browser.new_context(viewport={'width':375,'height':812},is_mobile=True,has_touch=True,timezone_id='America/Toronto')
        ctx.route('https://duo-test.supabase.co/**',lambda route:route.abort())
        page=ctx.new_page();page.clock.set_fixed_time(datetime(2027,1,4,12,tzinfo=ZoneInfo('America/Toronto')))
        for k,v in values.items():page.add_init_script("if(!localStorage.getItem("+json.dumps(k)+"))localStorage.setItem("+json.dumps(k)+","+json.dumps(v)+")")
        page.goto(url);expect(page.get_by_text('v0.9',exact=True)).to_be_visible()
        expect(page.get_by_label('Toi – Pompes murales – Réalisé, série 1',exact=True)).to_have_value('11')
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        link.unlink();link.symlink_to(new,target_is_directory=True)
        page.evaluate('async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}')
        expect(page.get_by_text('Une mise à jour est prête.')).to_be_visible(timeout=15000)
        page.get_by_role('button',name='Recharger').click()
        expect(page.get_by_text('v1.0',exact=True)).to_be_visible()
        for k,v in values.items():assert page.evaluate('(k)=>localStorage.getItem(k)',k)==v
        ctx.set_offline(True);page.reload()
        expect(page.get_by_role('heading',name='Un jour à la fois.')).to_be_visible()
        expect(page.get_by_role('button',name='Reprendre ma séance')).to_be_visible()
        assert page.locator('.brand img').evaluate('(img)=>img.complete&&img.naturalWidth===192')
        page.get_by_role('button',name='Reprendre ma séance').click()
        expect(page.get_by_label('Toi – Pompes murales – Réalisé, série 1',exact=True)).to_have_value('11')
        page.get_by_role('navigation',name='Navigation principale').get_by_role('button',name='Bilan',exact=True).click()
        expect(page.get_by_text('90 kg',exact=True)).to_be_visible()
        for k,v in values.items():assert page.evaluate('(k)=>localStorage.getItem(k)',k)==v
        browser.close()
    server.shutdown()
print('PASS: migration v0.9 → v1.0, enveloppe du duo non synchronisée et copie locale préservées exactement; tableau de bord hors ligne.')
