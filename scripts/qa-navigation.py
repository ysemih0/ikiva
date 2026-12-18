#!/usr/bin/env python3
"""Exercise public home ↔ private İkiva with a disposable SQLite server and Chromium."""
from contextlib import ExitStack
from importlib.util import module_from_spec, spec_from_file_location
import os
from pathlib import Path
import secrets
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

spec = spec_from_file_location("qa_responsive", Path(__file__).with_name("qa-responsive.py"))
qa = module_from_spec(spec)
spec.loader.exec_module(qa)

PORT = 8807
qa.ORIGIN = f"http://127.0.0.1:{PORT}"
expect = qa.expect


def action(page, name, scope=None):
    """Match either a link or a button by its accessible name."""
    region = scope or page
    return region.get_by_role("button", name=name, exact=True).or_(
        region.get_by_role("link", name=name, exact=True)
    )


def profile_ids(db):
    with sqlite3.connect("file:" + db + "?mode=ro", uri=True) as conn:
        return {row[0] for row in conn.execute("SELECT id FROM people")}


def landing(page, width):
    expect(page.locator(".ik-intro")).to_be_visible()
    expect(page.locator(".testbar")).to_have_count(0)
    qa.no_overflow(page, f"{width}px landing")


def assessment(page):
    expect(page.locator(".testbar .count")).to_be_visible()


def guest_navigation(browser, db, width, height):
    mobile = width < 768
    with browser.new_context(
        viewport={"width": width, "height": height}, locale="tr-TR",
        has_touch=mobile, is_mobile=mobile, user_agent=qa.ANDROID if mobile else None,
    ) as context:
        page = context.new_page()
        page.set_default_timeout(7000)
        operations = []
        errors = []

        def observe(req):
            if urlsplit(req.url).path == "/api" and req.method == "POST":
                operations.append(req.post_data_json["op"])

        page.on("request", observe)
        page.on("pageerror", lambda error: errors.append(str(error)))
        before = profile_ids(db)
        nickname = f"Yerel Akış {width}"
        qa.prepare(page, nickname)
        users = profile_ids(db)
        assert len(users - before) == 1
        question = page.locator(".testbar .count")
        expect(question).to_have_text("1/40")
        expect(page.get_by_role("progressbar")).to_have_attribute("aria-valuenow", "1")
        expect(page.locator(".testfoot button")).to_be_disabled()
        preferences = action(page, "Karşımdakinden beklentim · isteğe bağlı")
        expect(preferences).to_have_attribute("aria-expanded", "false")
        expect(page.locator("#test-preferences")).to_be_hidden()
        preferences.press("Enter")
        expect(page.locator("#test-preferences")).to_be_visible()
        own = page.locator(".qa .chips button").first
        own.click()
        page.locator(".testfoot button").click()
        expect(question).to_have_text("2/40")
        action(page, "Önceki soru").click()
        expect(own).to_have_attribute("aria-pressed", "true")
        page.locator(".testfoot button").click()
        expect(question).to_have_text("2/40")
        title = page.locator(".qa h2").inner_text()

        # Leave directly from an in-progress assessment, without waiting for autosave.
        def fail(op):
            def intercept(route):
                request = route.request
                if request.method == "POST" and request.post_data_json["op"] == op:
                    route.abort()
                else:
                    route.continue_()
            return intercept

        if mobile:
            fail_save = fail("save")
            page.route("**/api", fail_save)
            action(page, "Ana sayfa").click()
            expect(page.get_by_text("Bağlantı sorunu.", exact=True)).to_be_visible()
            assessment(page)
            page.unroute("**/api", fail_save)
        action(page, "Ana sayfa").click()
        landing(page, width)
        if mobile:
            fail_me = fail("me")
            page.route("**/api", fail_me)
            page.reload()
            retry = action(page, "Tekrar dene")
            expect(retry).to_be_visible()
            expect(page.locator(".join")).to_have_count(0)
            page.unroute("**/api", fail_me)
            retry.click()
        else:
            page.reload()
        landing(page, width)
        expect(page.locator(".ik-head").get_by_role("button", name="Devam et", exact=True)).to_be_visible()
        expect(action(page, "Atlasım", page.locator(".ik-intro"))).to_be_visible()
        expect(page.locator(".ik-head").get_by_role("button", name="Kayıt ol", exact=True)).to_have_count(0)
        after = qa.call(page, "me")
        assert after["p"]["name"] == nickname and not after["username"]
        saved = after["p"]["answers"]["2-0"]["x"]
        assert saved == 1

        action(page, "Devam et", page.locator(".ik-head")).click()
        assessment(page)
        expect(question).to_have_text("2/40")
        expect(page.locator(".qa h2")).to_have_text(title)

        # The logo must land on the public homepage, not restore the guest route.
        page.get_by_role("button", name="Kapat", exact=True).click()
        expect(page.locator(".atlas")).to_be_visible()
        page.get_by_role("link", name="ikiva ana sayfa").first.click()
        landing(page, width)
        page.go_back()
        expect(page.locator(".atlas")).to_be_visible()
        page.go_forward()
        landing(page, width)

        # Returning from the methodology page keeps the public page and the same session.
        page.locator(".ik-intro").get_by_role("link", name="Bilimsel yöntem").click()
        expect(page.locator(".ik-method")).to_be_visible()
        page.get_by_role("link", name="Ana sayfaya dön ↗", exact=True).click()
        landing(page, width)

        # Selecting the card from an existing session should not create a second guest.
        action(page, "Uyum kartıma git").click()
        expect(page.locator(".join")).to_have_count(0)
        assessment(page)
        expect(question).to_have_text("1/38")
        page.get_by_role("button", name="Kapat", exact=True).click()
        expect(page.locator(".atlas")).to_be_visible()
        expect(page.get_by_role("button", name="Davet bağlantısı oluştur")).to_have_count(0)
        for label in ("Keşfet", "Mesajlar", "Profil", "Atlas"):
            qa.nav(page, label)
            expect(page.locator(".tabbar").get_by_role("button", name=label, exact=True)).to_have_attribute("aria-current", "page")
            qa.no_overflow(page, f"{width}px {label}")
        page.get_by_role("link", name="ikiva ana sayfa").first.click()
        landing(page, width)
        action(page, "Atlasım", page.locator(".ik-intro")).click()
        expect(page.locator(".atlas")).to_be_visible()
        assert profile_ids(db) == users
        assert qa.call(page, "me")["p"]["answers"]["2-0"]["x"] == saved
        assert operations.count("guest") == 1, operations
        assert not {"delete", "logout", "claim", "signup", "login", "recover"} & set(operations), operations
        assert not errors, errors
        print(f"PASS {width}px: guest home/reload/resume, brand, back/forward, science return, card, social navigation; same profile and answer.", flush=True)


def registered_navigation(browser, db):
    with browser.new_context(viewport={"width": 390, "height": 844}, locale="tr-TR") as context:
        page = context.new_page()
        page.set_default_timeout(7000)
        page.goto(qa.ORIGIN + "/kayit")
        password = secrets.token_urlsafe(15)
        page.locator("[name=username]").fill("yerel_kayit_yonu")
        page.locator("[name=password]").fill(password)
        page.locator("[name=age]").fill("29")
        page.locator("[name=terms]").check()
        page.locator("[name=informed]").check()
        page.wait_for_timeout(1550)
        page.get_by_role("button", name="Hesabı aç", exact=True).click()
        expect(page.get_by_role("heading", name="Kurtarma anahtarını sakla")).to_be_visible()
        page.get_by_role("button", name="Kaydettim, devam et", exact=True).click()
        assessment(page)
        expect(page.locator("input[list=cities]")).to_have_count(0)
        users = profile_ids(db)

        action(page, "Ana sayfa").click()
        landing(page, 390)
        header = page.locator(".ik-head")
        header.get_by_role("button", name="English", exact=True).click()
        expect(page.locator("html")).to_have_attribute("lang", "en")
        landing(page, 390)
        page.reload()
        expect(page.locator("html")).to_have_attribute("lang", "en")
        landing(page, 390)
        assert qa.call(page, "me")["username"] == "yerel_kayit_yonu"
        # Toggling language and refreshing must not expose a logged-out header or force re-entry.
        assert not header.get_by_role("button", name="Sign in", exact=True).is_visible()
        header.get_by_role("button", name="Türkçe", exact=True).click()
        action(page, "Devam et", header).click()
        assessment(page)
        action(page, "Kapat").click()
        expect(page.locator(".atlas")).to_be_visible()
        expect(page.get_by_role("heading", name="Düşünme tarzın")).to_have_count(0)
        qa.nav(page, "Keşfet")
        action(page, "Keşfe çık").click()
        expect(page.get_by_text("Seni tanıyalım.")).to_be_visible()
        low = page.get_by_role("spinbutton", name="En düşük yaş")
        high = page.get_by_role("spinbutton", name="En yüksek yaş")
        low.fill("41")
        high.fill("30")
        expect(page.get_by_role("status")).to_contain_text("yaş aralığı seç")
        expect(action(page, "Devam")).to_be_disabled()
        high.fill("45")
        expect(action(page, "Devam")).to_be_enabled()
        page.locator("input[list=cities]").fill("İzmir")
        action(page, "Ana sayfa").click()
        action(page, "Devam et", header).click()
        expect(low).to_have_value("41")
        expect(page.locator("input[list=cities]")).to_have_value("İzmir")
        action(page, "Şimdilik yalnızca atlasım").click()
        expect(page.locator(".atlas")).to_be_visible()
        assert not qa.call(page, "me")["p"]["visible"]
        assert profile_ids(db) == users
        print("PASS 390px: existing account, public home, EN locale + reload and TR resume preserve setup and session.", flush=True)


def conversion(browser, db):
    with browser.new_context(viewport={"width": 375, "height": 667}, locale="tr-TR") as context:
        page = context.new_page()
        qa.prepare(page, "Yerel Kalıcı")
        page.locator(".qa .chips button").first.click()
        action(page, "Ana sayfa").click()
        landing(page, 375)
        users = profile_ids(db)
        action(page, "Kalıcı hesaba geç", page.locator(".ik-foot")).click()
        form = page.locator("form").filter(has=page.locator("[name=username]"))
        form.get_by_label("Kullanıcı adı", exact=True).fill("yerel_kalici")
        form.get_by_label("Şifre", exact=True).fill(secrets.token_urlsafe(15))
        action(page, "Hesap oluştur", form).click()
        expect(page.get_by_role("heading", name="Kurtarma anahtarını sakla")).to_be_visible()
        action(page, "Kaydettim, devam et").click()
        me = qa.call(page, "me")
        assert me["username"] == "yerel_kalici" and me["p"]["answers"]["2-0"]["x"] == 1
        assert profile_ids(db) == users
        print("PASS 375px: guest conversion from Home retains the profile, answer and username/password recovery.", flush=True)


def assessment_and_discovery(browser):
    with browser.new_context(viewport={"width": 390, "height": 844}, locale="tr-TR") as context:
        page = context.new_page()
        page.set_default_timeout(7000)
        qa.prepare(page, "Yerel Mod")
        qa.seed(page)
        qa.nav(page, "Keşfet")
        action(page, "Keşfe çık").click()
        action(page, "Keşfe çık").click()
        expect(page.get_by_text("Şimdilik bu kadar.")).to_be_visible()
        assert qa.call(page, "me")["p"]["visible"]
        action(page, "Ana sayfa").click()
        landing(page, 390)
        page.reload()
        action(page, "Devam et", page.locator(".ik-head")).click()
        expect(page.get_by_text("Şimdilik bu kadar.")).to_be_visible()
        qa.nav(page, "Atlas")
        expect(page.get_by_role("button", name="Atlas kartını indir", exact=True)).to_be_visible()
        page.locator("summary").get_by_text("Atlasını genişlet", exact=False).click()
        page.locator("details").get_by_role("button", name="Düşünme tarzı", exact=False).first.click()
        progress = page.get_by_role("progressbar")
        expect(progress).to_have_attribute("aria-valuenow", "1")
        action(page, "English").click()
        expect(page.locator("html")).to_have_attribute("lang", "en")
        page.locator(".qa .scale button").first.press("Enter")
        expect(page.get_by_role("heading", level=2)).to_have_count(1)
        page.wait_for_timeout(330)
        expect(progress).to_have_attribute("aria-valuenow", "1")  # no timed page change
        current = int(progress.get_attribute("aria-valuenow"))
        total = int(progress.get_attribute("aria-valuemax"))
        for step in range(current, total + 1):
            expect(progress).to_have_attribute("aria-valuenow", str(step))
            if step > current:
                page.locator(".qa .scale button").first.click()
            footer = page.locator(".testfoot").get_by_role("button")
            expect(footer).to_have_text("Next" if step < total else "See my results")
            footer.click()
        expect(page.get_by_role("heading", name="My atlas", exact=True)).to_be_visible()
        expect(page.locator("#at-zihin")).to_be_visible()
        assert qa.call(page, "me")["p"]["visible"]
        qa.no_overflow(page, "EN module results")
        print("PASS 390px: live discovery survives Home/reload; EN module stays put until Next, then produces Atlas result.", flush=True)


def incoming_invitation(browser, db):
    viewport = {"width": 390, "height": 844}
    with browser.new_context(viewport=viewport, locale="tr-TR") as sender:
        page = sender.new_page()
        page.set_default_timeout(7000)
        qa.prepare(page, "Yerel Davet Eden")
        action(page, "Kapat").click()
        action(page, "Karşılaştırma daveti oluştur").click()
        page.get_by_role("radio", name="Birlikte üretmek", exact=False).click()
        expect(action(page, "Davet bağlantısı oluştur")).to_be_disabled()
        action(page, "Eksik soruları yanıtla").click()
        for i in range(4):
            expect(page.locator(".count")).to_have_text(f"{i+1}/4")
            page.locator(".qa .scale button").nth(2).click()
            page.locator(".testfoot button").click()
        expect(page.get_by_role("radio", name="Birlikte üretmek", exact=False)).to_have_attribute("aria-checked", "true")
        expect(action(page, "Eksik soruları yanıtla")).to_have_count(0)
        action(page, "Davet bağlantısı oluştur").click()
        field = page.get_by_role("textbox", name="Davet bağlantısı")
        expect(field).to_be_visible()
        invitation = field.input_value()
        assert invitation.startswith(qa.ORIGIN + "/#davet=")

        with browser.new_context(viewport=viewport, locale="tr-TR") as receiver:
            guest = receiver.new_page()
            guest.set_default_timeout(7000)
            profiles = profile_ids(db)
            guest.goto(invitation)
            expect(guest.get_by_role("heading", name="Karşılaştırma davetin var")).to_be_visible()
            guest.get_by_role("button", name="Geri", exact=True).click()
            landing(guest, 390)
            guest.go_back()
            expect(guest.get_by_role("heading", name="Karşılaştırma davetin var")).to_be_visible()
            assert guest.url == invitation
            guest.reload()
            expect(guest.get_by_role("heading", name="Karşılaştırma davetin var")).to_be_visible()
            guest.locator("[name=name]").fill("Yerel Davet Alan")
            guest.locator("[name=age]").fill("29")
            guest.locator("[name=terms]").check()
            guest.locator("[name=informed]").check()
            guest.wait_for_timeout(1550)
            action(guest, "Başla", guest.locator("form")).click()
            expect(guest.get_by_role("heading", name="Karşılaştırma davetin var")).to_be_visible()
            expect(action(guest, "Eksik soruları yanıtla")).to_be_visible()
            expect(action(guest, "Kabul et, raporu birlikte görelim")).to_have_count(0)
            expect(action(guest, "Davet bağlantısı oluştur")).to_have_count(0)
            assert len(profile_ids(db) - profiles) == 1
            print("PASS 390px: anonymous deep link survives Home/back/reload and opens only recipient assessment.", flush=True)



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
            for width, height in ((320, 568), (1280, 800)):
                guest_navigation(browser, db, width, height)
            registered_navigation(browser, db)
            conversion(browser, db)
            assessment_and_discovery(browser)
            incoming_invitation(browser, db)
            browser.close()


if __name__ == "__main__":
    main()
