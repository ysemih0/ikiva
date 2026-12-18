#!/usr/bin/env python3
"""Regression checks for recovery, Atlas wayfinding and interrupted chat."""
from contextlib import ExitStack
from importlib.machinery import SourceFileLoader
import os
from pathlib import Path
import secrets
import subprocess
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

qa = SourceFileLoader(
    "responsive_qa", str(Path(__file__).with_name("qa-responsive.py"))
).load_module()


def recovery(browser):
    with browser.new_context(
        viewport={"width": 320, "height": 568},
        locale="tr-TR", is_mobile=True, has_touch=True,
    ) as context:
        page = context.new_page()
        page.set_default_timeout(7000)
        page.add_init_script(
            "Object.defineProperty(navigator,'clipboard',{value:{"
            "writeText:()=>Promise.reject(new Error('blocked'))}});"
        )
        page.goto(qa.ORIGIN + "/kayit")
        page.locator("[name=username]").fill("yerel_test")
        page.locator("[name=password]").fill(secrets.token_urlsafe(15))
        page.locator("[name=age]").fill("29")
        page.locator("[name=terms]").check()
        page.locator("[name=informed]").check()
        page.wait_for_timeout(1600)
        page.locator("form").get_by_role("button", name="Hesabı aç", exact=True).click()
        key_field = page.get_by_role("textbox", name="Kurtarma anahtarı", exact=True)
        expect(key_field).to_be_visible()
        key = key_field.input_value()
        assert len(key) == 64
        page.get_by_role("button", name="Anahtarı kopyala").click()
        expect(page.get_by_role("status")).to_contain_text("Seçili anahtarı kopyala")
        expect(key_field).to_be_focused()
        assert key_field.evaluate("(f) => f.selectionStart === 0 && f.selectionEnd === 64")
        qa.no_overflow(page, "recovery card")
        page.get_by_role("button", name="Kaydettim, devam et").click()
        qa.call(page, "logout")
        page.goto(qa.ORIGIN)
        page.locator(".ik-head").get_by_role("button", name="Giriş yap", exact=True).click()
        page.get_by_role("button", name="Şifremi unuttum", exact=True).click()
        page.locator("[name=username]").fill("yerel_test")
        page.locator("[name=recovery]").fill(key)
        new_secret = secrets.token_urlsafe(15)
        page.locator("[name=password]").fill(new_secret)
        page.get_by_role("button", name="Şifreyi değiştir", exact=True).click()
        expect(page.get_by_role("heading", name="Kurtarma anahtarını sakla")).to_be_visible()
        assert key_field.input_value() != key
        page.get_by_role("button", name="Kaydettim, devam et").click()
        expect(page.locator("form [name=username]")).to_be_visible()
        expect(page.locator("form [name=recovery]")).to_have_count(0)
        page.locator("[name=username]").fill("yerel_test")
        page.locator("[name=password]").fill(new_secret)
        page.locator("form").get_by_role("button", name="Giriş yap", exact=True).click()
        expect(page.get_by_text("Seni tanıyalım.", exact=True)).to_be_visible()
        assert qa.call(page, "me")["username"] == "yerel_test"
        print("PASS 320px recovery: clipboard fallback, no overflow, reset and login", flush=True)


def atlas_and_chat(browser):
    with ExitStack() as stack:
        def fresh(name, width=390):
            context = stack.enter_context(browser.new_context(
                viewport={"width": width, "height": 844},
                locale="tr-TR", is_mobile=width < 768, has_touch=width < 768,
            ))
            page = context.new_page()
            page.set_default_timeout(7000)
            qa.prepare(page, name)
            qa.seed(page)
            return page

        page = fresh("Yerel Atlas", 320)
        legend = page.locator("details.legend")
        assert legend.get_attribute("open") is None
        legend.locator("summary").click()
        expect(legend.get_by_text("Hepsi gruplar üzerine", exact=False)).to_be_visible()
        page.locator(".areanav").get_by_role("button", name="Kişilik", exact=True).press("Enter")
        expect(page.locator("#at-kisilik h3")).to_be_focused()
        catalog = page.locator("details").filter(
            has=page.locator("summary").get_by_text("Atlasını genişlet", exact=True),
        )
        assert catalog.get_attribute("open") is None
        catalog.locator("summary").click()
        expect(catalog.get_by_text("Hepsi isteğe bağlı", exact=False)).to_be_visible()
        qa.no_overflow(page, "Atlas disclosures")
        print("PASS 320px Atlas: disclosures, keyboard focus, no overflow", flush=True)

        a, b = fresh("Yerel A"), fresh("Yerel B", 1280)
        qa.setup_friend(a)
        qa.setup_friend(b)
        expect(b.locator(".cardwrap")).to_contain_text("Yerel A")
        b.get_by_role("button", name="İlgileniyorum").click()
        a.get_by_role("button", name="Yeniden bak").click()
        expect(a.locator(".cardwrap")).to_contain_text("Yerel B")
        a.get_by_role("button", name="İlgileniyorum").click()
        a.locator(".matchlayer .primary").click()
        expect(a.get_by_text("Henüz mesaj yok.", exact=False)).to_be_visible()
        composer = a.get_by_role("textbox", name="Mesaj", exact=True)
        composer.fill("Yerel taslak")

        def fail_read(route):
            if (route.request.post_data_json or {}).get("op") == "messages":
                route.abort()
            else:
                route.continue_()

        a.route("**/api", fail_read)
        a.evaluate("window.dispatchEvent(new Event('ikiva-refresh'))")
        retry = a.get_by_role("button", name="Tekrar dene", exact=True)
        expect(retry).to_be_visible()
        expect(composer).to_have_value("Yerel taslak")
        a.unroute("**/api", fail_read)
        retry.click()
        expect(retry).not_to_be_visible()
        expect(composer).to_have_value("Yerel taslak")
        a.get_by_role("button", name="Gönder", exact=True).click()
        expect(a.locator(".bubble.mine")).to_contain_text("Yerel taslak")
        print("PASS mobile + desktop match; read error keeps chat draft, retry and send work", flush=True)


def main():
    port = os.environ.get("IKIVA_QA_PORT", "8796")
    qa.ORIGIN = f"http://127.0.0.1:{port}"
    with TemporaryDirectory(prefix="ikiva-recovery-chat-") as work, sync_playwright() as pw, ExitStack() as stack:
        db = str(Path(work) / "test.sqlite")
        subprocess.run(["node", "server/migrate.mjs", db], cwd=qa.ROOT, check=True, stdout=subprocess.DEVNULL)
        env = {
            **os.environ, "DB_FILE": db, "PORT": port,
            "STATIC_DIR": str(qa.ROOT / "dist"), "PUBLIC_SCHEME": "http",
            "RATE_LIMITS": "off", "QA_ONLY": "isolated",
            "AUTH_PEPPER": secrets.token_hex(32), "MODERATOR_HASH": secrets.token_hex(32),
        }
        server = qa.start(stack, ["node", "server/node.mjs"], env=env)
        qa.healthy(server, qa.ORIGIN)
        chromium = os.environ.get("IKIVA_CHROMIUM")
        browser = pw.chromium.launch(**({"executable_path": chromium} if chromium else {}))
        stack.callback(browser.close)
        recovery(browser)
        atlas_and_chat(browser)


if __name__ == "__main__":
    main()

