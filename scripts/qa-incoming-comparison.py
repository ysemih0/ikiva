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
            pending = page.get_by_text("Onun onayı bekleniyor.")
            expect(pending).to_be_visible()
            no_sender_controls(page)
            page.reload()
            expect(pending).to_be_visible()
            no_sender_controls(page)

            originator.reload()
            action(originator, "Karşılaştırmayı onayla").click()
            report = page.get_by_role("heading", name="Uyum raporunuz")
            expect(report).to_be_visible(timeout=15000)
            insufficient_notice = page.get_by_text("İkinizin ortak yanıtları henüz genel bir uyum özeti için yeterli değil.")
            if insufficient:
                expect(insufficient_notice).to_be_visible()
                expect(page.get_by_text("Genel örtüşme", exact=False)).to_have_count(0)
            else:
                expect(insufficient_notice).to_have_count(0)
                expect(page.get_by_text("Genel örtüşme", exact=False)).to_be_visible()
            no_sender_controls(page)
            qa.no_overflow(page, "incoming comparison")
            assert not errors, errors
            print(f"PASS {width}px: incoming assessment readiness, explicit acceptance, sender approval, recipient report.", flush=True)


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
            for width, complete in ((390, False), (1280, True)):
                comparison(browser, width, complete)
            comparison(browser, 390, True, insufficient=True)
            browser.close()


if __name__ == "__main__":
    main()
