"""Verify v0.6 -> v0.7 on the same origin. Requires two built output folders."""
import os,threading,tempfile
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright,expect
old=Path(os.environ.get('DUO_OLD_OUT','../duo-2027-v06/out')).resolve()
new=Path(os.environ.get('DUO_NEW_OUT','out')).resolve()
assert (old/'sw.js').is_file() and (new/'sw.js').is_file()
with tempfile.TemporaryDirectory() as tmp:
    link=Path(tmp)/'current';link.symlink_to(old,target_is_directory=True)
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(link),**kw)
        def log_message(self,*args):pass
        def end_headers(self):
            self.send_header('Cache-Control','no-cache');super().end_headers()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        args={'headless':True}
        if os.environ.get('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
        browser=pw.chromium.launch(**args)
        ctx=browser.new_context(viewport={'width':375,'height':812},is_mobile=True,has_touch=True,timezone_id='America/Toronto')
        page=ctx.new_page()
        page.clock.set_fixed_time(datetime(2027,1,30,12,tzinfo=ZoneInfo('America/Toronto')))
        page.goto(url)
        expect(page.get_by_text('v0.6',exact=True)).to_be_visible()
        page.get_by_label('Toi – Pompes inclinées ou murales – Série 1',exact=True).check()
        page.get_by_label('Toi – Pompes inclinées ou murales – Réalisé, série 1',exact=True).fill('10')
        data=page.evaluate("localStorage.getItem('duo2027-v1')")
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        link.unlink();link.symlink_to(new,target_is_directory=True)
        page.evaluate('async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()}')
        expect(page.get_by_text('Une mise à jour est prête.')).to_be_visible(timeout=15000)
        page.get_by_role('button',name='Recharger').click()
        expect(page.get_by_text('v0.7',exact=True)).to_be_visible()
        assert page.evaluate("localStorage.getItem('duo2027-v1')")==data
        expect(page.get_by_label('Toi – Pompes inclinées ou murales – Série 1',exact=True)).to_be_checked()
        expect(page.get_by_label('Toi – Pompes inclinées ou murales – Réalisé, série 1',exact=True)).to_have_value('10')
        expect(page.get_by_text('Ancienne séance conservée à l’identique',exact=False)).to_be_visible()
        ctx.set_offline(True);page.reload()
        page.get_by_role('button',name='Calendrier',exact=True).click()
        expect(page.get_by_role('heading',name='Janvier 2027')).to_be_visible()
        assert page.evaluate("localStorage.getItem('duo2027-v1')")==data
        browser.close()
    server.shutdown()
print('PASS: mise à jour v0.6 → v0.7, conservation exacte du brouillon de samedi, nouveau cache et calendrier hors ligne')
