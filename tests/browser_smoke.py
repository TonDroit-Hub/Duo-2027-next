"""Optional browser smoke tests. Run against npm run preview.
Requires Python Playwright; set CHROMIUM_PATH if using a system Chromium.
No personal data is used: fixture below is synthetic v0.3-compatible test data.
"""
import os,json,time,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

URL=os.environ.get("DUO_URL","http://127.0.0.1:4173/")
baseline={"sessions":{"2027-01-04A0":[True,None,False]},"actual":{"2027-01-04A0:0":12},"completed":{"2027-01-04A":{"date":"2027-01-04","p":"A","day":1,"feel":"Adapté","done":1,"total":9,"actual":[{"name":"Pompes murales","sets":[12,None,None]}]}},"measures":[{"date":"2027-01-04","p":"B","w":"75","waist":""}]}
with sync_playwright() as pw:
    kwargs={"headless":True}
    if os.environ.get("CHROMIUM_PATH"): kwargs["executable_path"]=os.environ["CHROMIUM_PATH"]
    browser=pw.chromium.launch(**kwargs)
    for width,height in [(375,812),(390,844)]:
        context=browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,timezone_id="America/Toronto",accept_downloads=True)
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("dialog",lambda dialog:dialog.accept())
        page.goto(URL)
        page.get_by_role("button",name="Programme",exact=True).click()
        # Restore a synthetic v0.3 export.
        with tempfile.TemporaryDirectory() as tmp:
            f=Path(tmp)/"legacy.json";f.write_text(json.dumps(baseline))
            page.get_by_label("Restaurer une sauvegarde JSON").set_input_files(str(f))
            expect(page.get_by_role("status")).to_contain_text("Sauvegarde restaurée")
            assert page.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")==baseline
            page.get_by_role("button",name="Historique",exact=True).click()
            expect(page.get_by_text("2027-01-04 · Toi")).to_be_visible()
            expect(page.get_by_text("Pompes murales : 12 / — / —")).to_be_visible()
            page.get_by_role("button",name="Mesures",exact=True).click()
            expect(page.get_by_text("75 kg")).to_be_visible()
            page.get_by_label("Poids (kg)").fill("97.5")
            page.get_by_label("Tour de taille (cm)").fill("100")
            page.get_by_role("button",name="Enregistrer",exact=True).click()
            expect(page.get_by_text("97.5 kg / 100 cm")).to_be_visible()
            page.get_by_role("button",name="Séance",exact=True).click()
            page.get_by_label("Jour",exact=True).select_option("1")
            page.get_by_role("button",name="Ensemble",exact=True).click()
            page.get_by_role("button",name="Liste complète",exact=True).click()
            expect(page.get_by_role("heading",name="Toi",exact=True)).to_be_visible()
            expect(page.get_by_role("heading",name="Ton épouse",exact=True)).to_be_visible()
            check=page.get_by_role("checkbox",name="Toi – Pompes murales – Série 1",exact=True)
            check.check()
            page.get_by_role("spinbutton",name="Toi – Pompes murales – Réalisé, série 1",exact=True).fill("11")
            page.get_by_role("checkbox",name="Ton épouse – Pompes murales – Série 1",exact=True).check()
            page.get_by_role("spinbutton",name="Ton épouse – Pompes murales – Réalisé, série 1",exact=True).fill("7")
            page.get_by_role("button",name="Technique et variantes").first.click()
            expect(page.get_by_role("heading",name="Exécution")).to_be_visible()
            page.get_by_role("button",name="← Retour").click()
            expect(check).to_be_checked()
            expect(page.get_by_role("spinbutton",name="Toi – Pompes murales – Réalisé, série 1",exact=True)).to_have_value("11")
            page.get_by_role("button",name="Terminer la séance").first.click()
            expect(page.get_by_role("status")).to_contain_text("Séance enregistrée")
            page.get_by_role("button",name="Terminer la séance").last.click()
            expect(page.get_by_role("status")).to_contain_text("Ton épouse")
            page.get_by_role("button",name="60 s",exact=True).click()
            page.wait_for_timeout(1250)
            assert page.get_by_label("Temps de repos").inner_text() in ("0:59","0:58")
            page.get_by_role("button",name="Historique",exact=True).click()
            expect(page.get_by_text("Pompes murales : 11 / — / —")).to_be_visible()
            expect(page.get_by_text("Pompes murales : 7 / — / —")).to_be_visible()
            page.get_by_role("button",name="Exercices",exact=True).click()
            expect(page.locator(".lib-list button")).to_have_count(17)
            page.get_by_role("button",name="Programme",exact=True).click()
            with page.expect_download() as dl:
                page.get_by_role("button",name="Exporter mes données").click()
            exported=Path(tmp)/"new.json";dl.value.save_as(exported)
            saved=json.loads(exported.read_text())
            assert len(saved["completed"])>=3 and len(saved["measures"])==2
            bad=Path(tmp)/"bad.json";bad.write_text('{"sessions":[]}')
            page.get_by_label("Restaurer une sauvegarde JSON").set_input_files(str(bad))
            expect(page.get_by_role("status")).to_contain_text("invalide")
            assert page.evaluate("JSON.parse(localStorage.getItem('duo2027-v1'))")==saved
            page.wait_for_function("navigator.serviceWorker.controller !== null")
            expect(page.get_by_text("Hors ligne : prêt après mise en cache")).to_be_visible()
            context.set_offline(True)
            page.close()
            page=context.new_page()
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(URL)
            page.get_by_role("button",name="Historique",exact=True).click()
            expect(page.get_by_text("Pompes murales : 11 / — / —")).to_be_visible()
            expect(page.get_by_text("Pompes murales : 7 / — / —")).to_be_visible()
            page.get_by_role("button",name="Mesures",exact=True).click()
            expect(page.get_by_text("97.5 kg / 100 cm")).to_be_visible()
            page.get_by_role("button",name="Séance",exact=True).click()
            page.get_by_label("Jour",exact=True).select_option("1")
            expect(page.get_by_role("spinbutton",name="Toi – Pompes murales – Réalisé, série 1",exact=True)).to_have_value("11")
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            assert not errors,errors
            if os.environ.get("DUO_SCREENSHOT"): page.screenshot(path=os.environ["DUO_SCREENSHOT"],full_page=False)
        context.close()
        print(f"PASS {width}×{height} : import, profils, séries, fiches, historique, mesures, timer, export et réouverture hors ligne")
    browser.close()
