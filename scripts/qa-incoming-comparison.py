#!/usr/bin/env python3
"""Exercise isolated incoming comparison flows in Chromium."""
from contextlib import ExitStack
from importlib.util import module_from_spec, spec_from_file_location
import os
from pathlib import Path
import secrets
import subprocess
from tempfile import TemporaryDirectory

spec = spec_from_file_location("qa_responsive", Path(__file__).with_name("qa-responsive.py"))
qa = module_from_spec(spec)
spec.loader.exec_module(qa)

PORT = 8812
qa.ORIGIN = f"http://127.0.0.1:{PORT}"
expect = qa.expect


def action(page, name, scope=None):
    """Match either a link or a button by its accessible name."""
    region = scope or page
    return region.get_by_role("button", name=name, exact=True).or_(
        region.get_by_role("link", name=name, exact=True)
    )


def no_sender_controls(page):
    for label in ("Davet bağlantısı oluştur", "Bağlantıyı kopyala"):
        expect(action(page, label)).to_have_count(0)
    expect(page.get_by_role("textbox", name="Davet bağlantısı")).to_have_count(0)


def save_answers(page, keys):
    r = qa.call(page, "me")
    qa.call(page, "save", p={**r["p"], "answers": {k: {"x": 3 + i % 2} for i,k in enumerate(keys)}}, rev=r["rev"])
    page.reload()
    action(page, "Kapat").click()
    expect(page.locator(".atlas")).to_be_visible()


def comparison(browser, width, complete, insufficient=False):
    with browser.new_context(viewport={"width": 1280, "height": 800}, locale="tr-TR") as sender:
        originator = sender.new_page()
        qa.prepare(originator, "Yerel Davet Eden")
        if insufficient:
            save_answers(originator, ["13-6", "13-7", "13-9", "13-10"])
        else:
            qa.seed(originator)
        action(originator, "Karşılaştırma daveti oluştur").click()
        originator.get_by_role("radio", name="Birlikte üretmek", exact=False).click()
        action(originator, "Davet bağlantısı oluştur").click()
        field = originator.get_by_role("textbox", name="Davet bağlantısı")
        expect(field).to_be_visible()
        invitation = field.input_value()
        assert invitation.startswith(qa.ORIGIN + "/#davet=")

        with browser.new_context(
            viewport={"width": width, "height": 844}, locale="tr-TR",
            has_touch=width < 768, is_mobile=width < 768,
        ) as receiver:
            page = receiver.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            password = secrets.token_urlsafe(15)
            if complete:
                qa.prepare(page, "Yerel Davet Alan")
                if insufficient:
                    save_answers(page, ["13-0", "13-1", "13-2", "13-3", "13-4", "13-5", "13-9", "13-10"])
                else:
                    qa.seed(page)
                    qa.nav(page, "Profil")
                    action(page, "Kalıcı hesaba geç").click()
                    page.locator("[name=username]").fill("davet_alici")
                    page.locator("[name=password]").fill(password)
                    action(page, "Hesap oluştur").click()
                    action(page, "Kaydettim, devam et").click()
                    action(page, "Çıkış yap").click()
                    expect(page.locator(".ik-intro")).to_be_visible()
            page.goto(invitation)
            if complete and not insufficient:
                action(page, "Giriş yap veya kayıt ol").click()
                page.locator("[name=username]").fill("davet_alici")
                page.locator("[name=password]").fill(password)
                action(page, "Giriş yap", page.locator("form")).click()
            if not complete:
                expect(page.get_by_role("heading", name="Karşılaştırma davetin var")).to_be_visible()
                no_sender_controls(page)
                page.locator("[name=name]").fill("Yerel Davet Alan")
                page.locator("[name=age]").fill("29")
                page.locator("[name=terms]").check()
                page.locator("[name=informed]").check()
                page.wait_for_timeout(1550)
                action(page, "Başla", page.locator("form")).click()

            heading = page.get_by_role("heading", name="Karşılaştırma davetin var")
            accept = action(page, "Kabul et, raporu birlikte görelim")
            assess = action(page, "Eksik soruları yanıtla")
            expect(heading).to_be_visible()
            no_sender_controls(page)
            if complete:
                expect(assess).to_have_count(0)
            else:
                if accept.count():
                    expect(accept).to_be_disabled()
                assess.click()
                count = page.locator(".testbar .count")
                expect(count).to_have_text("1/4")
                page.go_back()
                expect(heading).to_be_visible()
                no_sender_controls(page)
                assess.click()
                expect(count).to_have_text("1/4")
                page.locator(".testbar").get_by_role("button", name="English", exact=True).click()
                expect(page.locator("html")).to_have_attribute("lang", "en")
                page.reload()
                expect(count).to_have_text("1/4")
                page.locator(".testbar").get_by_role("button", name="Türkçe", exact=True).click()
                expect(page.locator("html")).to_have_attribute("lang", "tr")
                for n in range(1, 5):
                    expect(count).to_have_text(f"{n}/4")
                    no_sender_controls(page)
                    page.locator(".qa .scale button").nth(2).click()
                    page.locator(".testfoot button").click()
                expect(heading).to_be_visible()
            expect(accept).to_be_enabled()
            accept.click()
            report = page.get_by_role("heading", name="Uyum raporunuz")
            expect(report).to_be_visible()
            no_sender_controls(page)
            expect(originator.get_by_role("heading", name="Uyum raporunuz")).to_be_visible(timeout=15000)
            expect(action(originator, "Karşılaştırmayı onayla")).to_have_count(0)
            page.reload()
            expect(report).to_be_visible()
            originator.reload()
            expect(originator.get_by_role("heading", name="Uyum raporunuz")).to_be_visible()
            insufficient_notice = page.get_by_text("İkinizin ortak yanıtları henüz genel bir uyum özeti için yeterli değil.")
            if insufficient:
                expect(insufficient_notice).to_be_visible()
                expect(page.get_by_text("Genel örtüşme", exact=False)).to_have_count(0)
                expect(action(originator, "Eksik soruları yanıtla")).to_have_count(0)
                assess.click()
                for i in range(2):
                    expect(page.locator(".count")).to_have_text(f"{i+1}/2")
                    page.locator(".qa .scale button").first.click()
                    page.locator(".testfoot button").click()
                for side in (page, originator):
                    expect(side.get_by_text("Genel örtüşme", exact=False)).to_be_visible(timeout=16000)
                    expect(action(side, "Eksik soruları yanıtla")).to_have_count(0)
            else:
                expect(insufficient_notice).to_have_count(0)
                expect(page.get_by_text("Genel örtüşme", exact=False)).to_be_visible()
            no_sender_controls(page)
            qa.no_overflow(page, "incoming comparison")
            assert not errors, errors
            print(f"PASS {width}px: incoming assessment readiness, explicit acceptance, instant two-sided results, reload.", flush=True)


def romantic(browser):
    """Reproduce two fully answered profiles, no optional preferences, no value ranking."""
    with browser.new_context(viewport={"width": 390, "height": 844}, locale="tr-TR",
                             has_touch=True, is_mobile=True) as a, browser.new_context(
        viewport={"width": 320, "height": 568}, locale="tr-TR",
        has_touch=True, is_mobile=True,
    ) as b:
        sender, receiver = a.new_page(), b.new_page()
        def shot(page, name):
            if os.getenv("IKIVA_QA_SHOTS"):
                page.screenshot(path=str(Path(os.environ["IKIVA_QA_SHOTS"]) / (name + ".png")), full_page=True)
        for page, name in [(sender, "Ada"), (receiver, "Ege")]:
            qa.prepare(page, name)
            qa.seed(page)
            expect(page.get_by_text("On değeri de yanıtladın.", exact=False)).to_be_visible()
            expect(action(page, "Temel değerlendirmeye devam et")).to_have_count(0)
        action(sender, "Karşılaştırma daveti oluştur").click()
        sender.get_by_role("radio").first.click()
        expect(action(sender, "Eksik soruları yanıtla")).to_have_count(0)
        action(sender, "Davet bağlantısı oluştur").click()
        invitation = sender.get_by_role("textbox", name="Davet bağlantısı").input_value()
        receiver.goto(invitation)
        expect(action(receiver, "Eksik soruları yanıtla")).to_have_count(0)
        action(receiver, "Kabul et, raporu birlikte görelim").click()
        for page in [receiver, sender]:
            expect(page.get_by_text("Ortak yanıtlarınız", exact=True)).to_be_visible(timeout=16000)
            expect(page.locator(".themes strong")).to_have_count(5)
            expect(action(page, "Eksik soruları yanıtla")).to_have_count(0)
            expect(page.locator(".meter")).to_have_count(0)
            expect(page.get_by_text("Veri kapsamı 0/100")).to_have_count(0)
            qa.no_overflow(page, "romantic results with no preferences")
        sender.locator(".themes summary").first.click()
        expect(sender.locator(".themes details").first.locator("p")).to_be_visible()
        shot(sender, "report-fixed")
        action(receiver, "Senaryoları aç").click()
        practice = receiver.locator(".practice")
        before = qa.call(receiver, "me")
        practice.locator(".choice").first.click()
        prompt = practice.locator("label").inner_text()
        practice.locator(".choice").last.click()
        assert practice.locator("label").inner_text() != prompt
        practice.locator("textarea").fill("Not yalnızca bu ekranda")
        practice.locator(".choice").first.click()
        expect(practice.locator("textarea")).to_have_value("")
        practice.locator(".choice").last.click()
        expect(practice.locator("textarea")).to_have_value("Not yalnızca bu ekranda")
        qa.no_overflow(receiver, "scenario")
        shot(receiver, "scenario")
        for i in range(2):
            action(receiver, "Sonraki durum").click()
            practice.locator(".choice").nth(i).click()
        action(receiver, "Özetimi gör").click()
        expect(practice.get_by_text("Not yalnızca bu ekranda")).to_be_visible()
        assert qa.call(receiver, "me")["rev"] == before["rev"]
        for page in [receiver, sender]:
            saved = qa.call(page, "me")["p"]["answers"]
            action(page, "Beklentilerimi ekle (9)").click()
            for index in range(9):
                expect(page.locator(".testbar .count")).to_have_text(f"{index+1}/9")
                expect(page.locator(".qa .chips")).to_have_count(1)
                if not index:
                    page.reload()
                    expect(page.locator(".qa .chips")).to_have_count(1)
                page.locator("#test-preferences .chip").nth(0 if index < 3 else 3).click()
                page.locator(".testfoot button").click()
            expect(page.locator(".themes")).to_be_visible()
            expect(action(page, "Eksik soruları yanıtla")).to_have_count(0)
            after = qa.call(page, "me")["p"]["answers"]
            assert all(after[k]["x"] == r["x"] for k, r in saved.items())
            assert sum(bool(r.get("want")) for r in after.values()) == 9
        for page in [sender, receiver]:
            expect(page.get_by_text("Uyum endeksi 100/100")).to_be_visible(timeout=15000)
            expect(page.locator(".meter")).to_have_count(4)
            qa.no_overflow(page, "romantic score")
        shot(sender, "report-scored")
        receiver.goto(invitation.replace("/#davet=", "/en#davet="))
        expect(receiver.get_by_text("Your shared answers", exact=True)).to_be_visible()
        expect(receiver.locator(".themes strong").first).to_contain_text("Similar tendencies")
        qa.no_overflow(receiver, "English romantic results")
        sender.goto(invitation)
        action(sender, "Davetlerim ve sonuçlarım").click()
        expect(sender.get_by_text("Uyum endeksi 100/100")).to_be_visible()
        action(sender, "Geri").click()
        action(sender, "Davetlerim ve sonuçlarım").click()
        expect(sender.get_by_text("Uyum endeksi 100/100")).to_be_visible()
        receiver.on("dialog", lambda d: d.accept())
        action(receiver, "Cancel invitation").click()
        expect(sender.get_by_text("Henüz etkin davetin yok.")).to_be_visible(timeout=16000)
        print("PASS 390/320px: completed self answers, qualitative report, scenarios, preferences only, score, own link, Atlas, revocation.", flush=True)


def skipped(browser):
    with browser.new_context(viewport={"width": 375, "height": 667}, locale="tr-TR",
                             is_mobile=True, has_touch=True) as context:
        page = context.new_page()
        qa.prepare(page, "Deniz")
        qa.seed(page)
        profile = qa.call(page, "me")
        p = profile["p"]
        for k in ["2-1", "5-5", "7-1", "7-3"]:
            del p["answers"][k]
        qa.call(page, "save", p=p, rev=profile["rev"])
        page.reload()
        action(page, "Temel değerlendirmeye devam et").click()
        expect(page.locator(".count")).to_have_text("1/2")
        expect(page.locator(".qa h2")).to_have_text("Evlilik")
        page.locator(".testfoot button").click()
        expect(page.locator(".qa h2")).to_have_text("Alkol kullanmak")
        page.locator(".qa .chips").first.locator("button").first.click()
        page.locator(".testfoot button").click()
        action(page, "Temel değerlendirmeye devam et").click()
        expect(page.locator(".count")).to_have_text("1/1")
        expect(page.locator(".qa h2")).to_have_text("Evlilik")
        page.locator(".qa .chips").first.locator("button").first.click()
        action(page, "Kapat").click()
        expect(page.locator(".atlas")).to_be_visible()
        expect(action(page, "Temel değerlendirmeye devam et")).to_have_count(0)
        page.locator("summary").get_by_text("Atlasını genişlet", exact=False).click()
        page.locator("details").get_by_role("button", name="Temel değerlendirme", exact=False).first.click()
        expect(page.locator(".qa h2")).to_have_text("İlişki amacı")
        action(page, "Kapat").click()
        page.locator("summary").get_by_text("Atlasını genişlet", exact=False).click()
        page.locator("details").get_by_role("button", name="Düşünme tarzı", exact=False).first.click()
        expect(page.locator(".count")).to_have_text("1/2")
        action(page, "English").click()
        for i in range(2):
            expect(page.locator(".count")).to_have_text(f"{i+1}/2")
            page.locator(".qa .scale button").first.press("Enter")
            page.locator(".testfoot button").press("Enter")
        expect(page.locator(".atlas")).to_be_visible()
        practice = page.locator(".practice")
        for button in range(4):
            practice.locator(".modepick button").nth(button).click()
            practice.locator(".choice").first.press("Enter")
            expect(practice.locator("textarea")).to_be_visible()
            qa.no_overflow(page, "EN practice")
            action(page, "Other topics").click()
        print("PASS 375px: skipped items, saved items after gaps, close at completion, English keyboard and all scenario modes.", flush=True)


def main():
    with TemporaryDirectory(prefix="ikiva-navigation-") as tmp, ExitStack() as stack:
        db = str(Path(tmp) / "test.sqlite")
        subprocess.run(["node", "server/migrate.mjs", db], cwd=qa.ROOT, check=True, stdout=subprocess.DEVNULL)
        env = {
            **os.environ, "DB_FILE": db, "PORT": str(PORT), "STATIC_DIR": "dist",
            "PUBLIC_SCHEME": "http", "RATE_LIMITS": "off", "QA_ONLY": "isolated",
            "AUTH_PEPPER": secrets.token_hex(32), "MODERATOR_HASH": secrets.token_hex(32),
        }
        server = qa.start(stack, ["node", "server/node.mjs"], env=env)
        qa.healthy(server, qa.ORIGIN)
        with qa.sync_playwright() as pw:
            browser = pw.chromium.launch(
                **({"executable_path": os.environ["IKIVA_CHROMIUM"]} if "IKIVA_CHROMIUM" in os.environ else {})
            )
            romantic(browser)
            skipped(browser)
            for width, complete in ((390, False), (1280, True)):
                comparison(browser, width, complete)
            comparison(browser, 390, True, insufficient=True)
            browser.close()


if __name__ == "__main__":
    main()
