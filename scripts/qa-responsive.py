#!/usr/bin/env python3
"""Optional browser QA. Only starts a loopback app, with a disposable database."""
import argparse
from contextlib import ExitStack
import os
from pathlib import Path
import secrets
import ssl
import subprocess
from tempfile import TemporaryDirectory
from time import monotonic, sleep
from urllib.error import URLError
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://127.0.0.1:8791"
SIZES = [(320, 568), (375, 667), (390, 844), (430, 932), (768, 1024), (1280, 800)]
MODES = ["Arkadaşlık", "Entelektüel", "Birlikte üretmek"]
ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"


def nav(page, label):
    page.locator(".tabbar").get_by_role("button", name=label, exact=True).click()


def lens(page, label):
    page.evaluate("window.scrollTo(0, 0)")
    page.locator(".modetabs").get_by_role("button", name=label, exact=True).click()


def no_overflow(page, label):
    width = page.evaluate("document.documentElement.clientWidth")
    scroll = page.evaluate("document.documentElement.scrollWidth")
    assert scroll <= width + 1, (label, width, scroll)


def viewport_button(page, button):
    point = button.bounding_box()
    tabbar = page.locator(".tabbar").bounding_box()
    height = page.evaluate("innerHeight")
    assert point and point["y"] >= 0
    if tabbar and page.evaluate("getComputedStyle(document.querySelector('.tabbar')).position") == "fixed":
        height = tabbar["y"]
    assert point["y"] + point["height"] <= height + 1, (point, height)
    return point, height


def prepare(page, name):
    page.goto(ORIGIN)
    page.locator(".ik-actions > button").click()
    expect(page.get_by_role("heading", name="Hemen başla.")).to_be_visible()
    page.locator("[name=name]").fill(name)
    page.locator("[name=age]").fill("29")
    page.locator("[name=terms]").check()
    page.locator("[name=informed]").check()
    # The server rejects registration challenges younger than 1.5 seconds.
    page.wait_for_timeout(1550)
    page.get_by_role("button", name="Başla", exact=True).click()
    # Guest self-assessment does not require social/discovery settings such as city.
    expect(page.locator(".test")).to_be_visible()


def call(page, op, **fields):
    return page.evaluate(
        """async (body) => {
          const response = await fetch('/api', {
            method: 'POST', headers: {'content-type':'application/json', 'x-ikiva':'1'},
            body: JSON.stringify(body),
          });
          const data = await response.json();
          if (!response.ok) throw Error(body.op + ': ' + data.error);
          return data;
        }""",
        {"op": op, **fields},
    )


def seed(page):
    # Only exercised against our disposable SQLite instance; no production requests.
    profile = call(page, "me")
    keys = subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import {sections} from './core/tr.mjs';console.log(JSON.stringify(sections.map(x=>x.length)))"],
        cwd=ROOT, text=True,
    )
    import json
    answers = {
        f"{g}-{i}": {"x": 1 if g == 2 else 4}
        for g, count in enumerate(json.loads(keys)) for i in range(count) if (g, i) != (2, 3)
    }
    call(page, "save", p={**profile["p"], "city": "Kocaeli", "answers": answers}, rev=profile["rev"])
    page.reload()
    expect(page.locator(".testbar")).to_be_visible()
    page.locator(".testbar").get_by_role("button", name="Kapat", exact=True).click()
    expect(page.locator(".atlas")).to_be_visible()


def surface(page, width):
    page.goto(ORIGIN)
    login = page.locator(".ik-head .outline")
    expect(login).to_be_visible()
    register = page.locator(".ik-head").get_by_role("button", name="Kayıt ol", exact=True)
    expect(register).to_be_visible()
    expect(page.locator(".ik-head").get_by_role("link", name="Bilimsel yöntem")).to_have_count(0)
    expect(page.locator(".ik-intro").get_by_role("link", name="Bilimsel yöntem")).to_have_attribute("href", "/bilim")
    register.click()
    expect(page.locator("form").get_by_label("Kullanıcı adı", exact=True)).to_be_visible()
    expect(page.locator('input[name="email"]')).to_have_count(0)
    expect(page.get_by_role("heading", name="Kayıt olmadan kullan")).to_be_visible()
    page.get_by_role("button", name="Geri", exact=True).click()
    lines = login.evaluate("""node => {
      const text = document.createRange();
      text.selectNodeContents(node);
      return text.getClientRects().length;
    }""")
    assert lines == 1, (width, lines)
    no_overflow(page, "TR landing")
    page.locator(".ik-head").get_by_role("button", name="English", exact=True).click()
    expect(page.locator("html")).to_have_attribute("lang", "en")
    assert page.url == ORIGIN + "/en", page.url
    no_overflow(page, "EN landing")
    page.locator(".ik-head").get_by_role("button", name="Türkçe", exact=True).click()
    expect(page.locator("html")).to_have_attribute("lang", "tr")
    assert page.url == ORIGIN + "/", page.url
    if width in (320, 390):
        page.get_by_role("button", name="İkiva’yı yükle", exact=True).click()
        dialog = page.get_by_role("dialog")
        expect(dialog).to_be_visible()
        expect(dialog).to_contain_text("Ana")
        page.keyboard.press("Escape")
        expect(dialog).not_to_be_visible()
    if width == 320:
        page.locator(".ik-foot").get_by_role("button", name="Hesap aç", exact=True).click()
        expect(page.get_by_role("heading", name="Hesap aç.")).to_be_visible()
        assert page.evaluate("scrollY") == 0
        no_overflow(page, "register")


def setup_checks(page):
    nav(page, "Keşfet")
    for mode in MODES:
        lens(page, mode)
        form = page.locator("main section.panel").first
        share = form.locator("input[type=checkbox]").last
        submit = form.get_by_role("button", name="Bu modda görün", exact=True)
        expect(share).not_to_be_checked()
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        point, limit = viewport_button(page, submit)
        if page.viewport_size["width"] == 320:
            print(f"  320px {mode}: action bottom {point['y'] + point['height']:.0f}, visible limit {limit:.0f}", flush=True)
        no_overflow(page, mode)
        expect(submit).to_be_disabled()
        share.check()
        expect(submit).to_be_enabled()
        if mode == MODES[0]:
            min_age = form.get_by_role("spinbutton").first
            min_age.fill("")
            expect(submit).to_be_disabled()
            expect(form.get_by_role("status")).to_contain_text("yaş aralığı seç")
            min_age.fill("19")
            expect(submit).to_be_enabled()
    lens(page, MODES[0])
    expect(page.locator("main section.panel input[type=checkbox]").last).not_to_be_checked()


def checkout(page, width, name):
    prepare(page, name)
    if width == 320:
        page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
        assert page.evaluate("scrollY") > 0
        page.locator(".qa .chips button").first.click()
        page.locator(".testfoot button").click()
        expect(page.locator(".count")).to_have_text("2/40")
        assert page.evaluate("scrollY") == 0
        expect(page.locator(".qa h2")).to_be_focused()
    page.locator(".testbar").get_by_role("button", name="Kapat", exact=True).click()
    later = page.get_by_role("button", name="Şimdilik sadece profilim", exact=True)
    if later.is_visible():
        later.click()
    setup_checks(page)
    nav(page, "Profil")
    bio = page.locator("textarea[maxlength='400']")
    bio.fill("Yerel taslak")
    nav(page, "Atlas")
    nav(page, "Profil")
    expect(bio).to_have_value("Yerel taslak")
    bio.locator("xpath=ancestor::form").get_by_role("button", name="Kaydet", exact=True).click()
    expect(page.get_by_role("status")).to_have_text("Kaydedildi.")
    assert call(page, "me")["p"]["bio"] == "Yerel taslak"
    page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)")
    if width >= 960:
        assert page.locator(".tabbar").bounding_box()["y"] >= 0
    nav(page, "Mesajlar")
    expect(page.get_by_text("İkiniz de beğendiğinizde sohbet burada açılır.")).to_be_visible()
    page.set_viewport_size({"width": 1024 if width < 960 else 390, "height": 620})
    nav(page, "Keşfet")
    no_overflow(page, "resize")


def setup_friend(page):
    nav(page, "Keşfet")
    lens(page, MODES[0])
    page.locator("main section.panel input[type=checkbox]").last.check()
    page.get_by_role("button", name="Bu modda görün", exact=True).click()


def registration(browser):
    with browser.new_context(viewport={"width": 320, "height": 568}, locale="tr-TR") as context:
        page = context.new_page()
        page.set_default_timeout(7000)
        page.goto(ORIGIN + "/kayit")
        page.locator("[name=username]").fill("yerel_test")
        password = secrets.token_urlsafe(15)
        page.locator("[name=password]").fill(password)
        page.locator("[name=age]").fill("29")
        page.locator("[name=terms]").check()
        page.locator("[name=informed]").check()
        page.wait_for_timeout(1550)
        page.get_by_role("button", name="Hesabı aç", exact=True).click()
        expect(page.get_by_role("heading", name="Kurtarma anahtarını sakla")).to_be_visible()
        page.get_by_role("button", name="Kaydettim, devam et", exact=True).click()
        expect(page.locator(".testbar")).to_be_visible()
        expect(page.locator("input[list=cities]")).to_have_count(0)
        call(page, "logout")
        page.goto(ORIGIN)
        page.locator(".ik-head .outline").click()
        page.locator("[name=username]").fill("yerel_test")
        page.locator("[name=password]").fill(password)
        page.locator("form").get_by_role("button", name="Giriş yap", exact=True).click()
        expect(page.locator(".testbar")).to_be_visible()
        expect(page.locator("input[list=cities]")).to_have_count(0)
        print("PASS registered signup, recovery key, login at 320px", flush=True)


def interactions(browser):
    a, b = [browser.new_context(
        viewport={"width": 390, "height": 844}, locale="tr-TR",
        has_touch=True, is_mobile=True, user_agent=ANDROID,
    ) for _ in range(2)]
    pa, pb = a.new_page(), b.new_page()
    for page in (pa, pb):
        page.set_default_timeout(7000)
    def fail_read(route):
        if (route.request.post_data_json or {}).get("op") == "matches":
            route.abort()
        else:
            route.continue_()
    try:
        prepare(pa, "Yerel Ada")
        seed(pa)
        setup_friend(pa)
        expect(pa.get_by_text("Şimdilik bu kadar.")).to_be_visible()
        prepare(pb, "Yerel Bora")
        seed(pb)
        setup_friend(pb)
        expect(pb.get_by_text("Yerel Ada", exact=False).first).to_be_visible()
        # Focus on the mode navigation must never pass or like the current card.
        pb.locator(".modetabs").get_by_role("button", name="Arkadaşlık", exact=False).focus()
        pb.keyboard.press("ArrowLeft")
        expect(pb.locator(".cardwrap")).to_be_visible()
        pb.get_by_role("button", name="İlgileniyorum").click()
        pa.get_by_role("button", name="Yeniden bak").click()
        expect(pa.locator(".cardwrap")).to_contain_text("Yerel Bora")
        pa.get_by_role("button", name="İlgileniyorum").click()
        expect(pa.locator(".matchlayer")).to_be_visible()
        pa.locator(".matchlayer .primary").click()
        composer = pa.get_by_role("textbox", name="Mesaj", exact=True)
        composer.fill("Yerel sohbet duman testi")
        pa.set_viewport_size({"width": 390, "height": 420})
        assert composer.bounding_box()["y"] + composer.bounding_box()["height"] <= 420
        pa.get_by_role("button", name="Gönder", exact=True).click()
        expect(pa.locator(".bubble.mine")).to_contain_text("Yerel sohbet duman testi")
        pa.locator(".threadhead").get_by_role("button", name="Geri").click()
        nav(pa, "Atlas")
        pa.route("**/api", fail_read)
        nav(pa, "Mesajlar")
        expect(pa.get_by_role("button", name="Tekrar dene", exact=True)).to_be_visible()
        pa.unroute("**/api", fail_read)
        pa.get_by_role("button", name="Tekrar dene", exact=True).click()
        expect(pa.get_by_text("Yerel Bora", exact=True)).to_be_visible()
        nav(pa, "Atlas")
        pa.get_by_role("button", name="Karşılaştırma daveti oluştur").click()
        pa.get_by_role("button", name="Davet bağlantısı oluştur").click()
        field = pa.get_by_role("textbox", name="Davet bağlantısı")
        expect(field).to_be_visible()
        invitation = field.input_value()
        assert invitation.startswith(ORIGIN + "/#davet=")
        pb.goto(invitation)
        pb.get_by_role("button", name="Kabul et, raporu birlikte görelim").click()
        expect(pb.get_by_text("Onun onayı bekleniyor.")).to_be_visible()
        pa.get_by_role("button", name="Geri", exact=True).click()
        pa.get_by_role("button", name="Karşılaştırma daveti oluştur").click()
        pa.get_by_role("button", name="Karşılaştırmayı onayla").click()
        expect(pa.get_by_text("Karşılaştırmayı onayla")).not_to_be_visible()
        expect(pa.get_by_role("heading", name="Yerel Bora", exact=True)).to_be_visible()
        print("PASS matched Discover, narrow chat, error/retry, two-sided invite", flush=True)
    finally:
        a.close()
        b.close()


def finish_card_assessment(page):
    count = page.locator(".testbar .count")
    expect(count).to_be_visible()
    current, total = map(int, count.inner_text().split("/"))
    for number in range(current, total + 1):
        expect(count).to_have_text(f"{number}/{total}")
        paired = page.locator(".qa .chips").first.locator("button").first
        if paired.is_visible():
            paired.click()
            page.locator(".testfoot button").click()
        elif page.locator(".qa .scale button").first.is_visible():
            buttons = page.locator(".qa .scale button")
            buttons.nth(number % buttons.count()).click()
            page.locator(".testfoot button").click()
        else:
            # Sensitive preferences are optional; do not grant consent in this flow.
            page.locator(".testfoot button").click()
        if number == total:
            expect(page.locator(".atlas")).to_be_visible(timeout=10000)
    invite = page.get_by_role("button", name="Karşılaştırma daveti oluştur")
    expect(invite).to_be_visible()
    personality = page.locator("#at-kisilik")
    expect(personality.get_by_text("Mini-IPIP · alan başına 4 madde")).to_be_visible()
    assert invite.evaluate("(button) => Boolean(document.querySelector('#at-degerler').compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING)")


def card_flow(browser):
    with browser.new_context(viewport={"width": 390, "height": 844}, locale="tr-TR") as context:
        page = context.new_page()
        page.set_default_timeout(7000)
        page.goto(ORIGIN)
        page.get_by_role("button", name="Uyum kartı oluştur", exact=True).click()
        expect(page.locator('input[name="password"]')).to_have_count(0)
        page.locator('input[name="name"]').fill("Yerel Kart")
        page.locator('input[name="age"]').fill("28")
        page.locator('input[name="terms"]').check()
        page.locator('input[name="informed"]').check()
        page.wait_for_timeout(1600)
        page.locator("form").get_by_role("button", name="Başla", exact=True).click()
        expect(page.locator(".testbar .count")).to_be_visible()
        expect(page.get_by_role("button", name="Davet bağlantısı oluştur")).to_have_count(0)
        expect(page.get_by_role("heading", name="Birlikte karşılaştırın")).to_have_count(0)
        page.get_by_role("button", name="Kapat", exact=True).click()
        expect(page.locator(".atlas")).to_be_visible()
        expect(page.get_by_role("button", name="Karşılaştırma daveti oluştur")).to_have_count(0)
        page.get_by_role("button", name="Temel değerlendirmeye başla").click()
        expect(page.locator(".testbar .count")).to_be_visible()
        page.reload()
        expect(page.locator(".testbar .count")).to_be_visible()
        finish_card_assessment(page)
        expect(page.get_by_role("heading", name="Atlasım", exact=True)).to_be_visible()
        assert call(page, "me")["p"]["name"] == "Yerel Kart"
        assert call(page, "links")["list"] == []
        page.reload()
        expect(page.locator(".atlas")).to_be_visible()
        page.get_by_role("button", name="Karşılaştırma daveti oluştur").click()
        page.get_by_role("button", name="Davet bağlantısı oluştur").click()
        expect(page.get_by_role("textbox", name="Davet bağlantısı")).to_be_visible()
        print("PASS guest compatibility card: test first, resume, personal atlas, then explicit invitation", flush=True)


def run(args):
    with sync_playwright() as pw:
        browser = getattr(pw, args.engine).launch(
            **({"executable_path": os.environ["IKIVA_CHROMIUM"]} if args.engine == "chromium" and "IKIVA_CHROMIUM" in os.environ else {})
        )
        sizes = SIZES if args.engine == "chromium" else [(390, 844)]
        for width, height in sizes:
            mobile = width < 768
            context = browser.new_context(
                viewport={"width": width, "height": height}, locale="tr-TR",
                is_mobile=mobile, has_touch=mobile,
                ignore_https_errors=args.engine == "webkit",
                **({"user_agent": IOS if args.engine == "webkit" else ANDROID} if mobile else {}),
            )
            page = context.new_page()
            page.set_default_timeout(6000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            surface(page, width)
            checkout(page, width, f"Yerel {width}")
            assert not errors, errors
            print(f"PASS {args.engine} {width}x{height}: TR/EN, onboarding, discovery, profile, nav/resize", flush=True)
            context.close()
        if args.engine == "chromium":
            registration(browser)
            card_flow(browser)
            interactions(browser)


TLS_TUNNEL = """
import { createServer } from "node:tls";
import { connect } from "node:net";
import { readFileSync } from "node:fs";
const [key, cert, backend] = process.argv.slice(1);
createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (browser) => {
  const app = connect(Number(backend), "127.0.0.1");
  app.on("error", () => browser.destroy());
  browser.on("error", () => app.destroy());
  browser.pipe(app).pipe(browser);
}).listen(8791, "127.0.0.1");
"""


def start(stack, command, env=None):
    process = stack.enter_context(subprocess.Popen(command, cwd=ROOT, env=env))
    def stop():
        if process.poll() is None:
            process.terminate()
    stack.callback(stop)
    return process


def healthy(server, origin, context=None):
    now = monotonic()
    while True:
        if server.poll() is not None or monotonic() - now > 8:
            raise RuntimeError(f"Could not start isolated test server at {origin}")
        try:
            with urlopen(origin + "/healthz", timeout=1, context=context) as health:
                assert health.read() == b"ok"
            break
        except URLError:
            sleep(0.1)
    # Fail closed if another process was already listening on the same port.
    sleep(0.2)
    if server.poll() is not None:
        raise RuntimeError(f"Test port at {origin} is already in use")


def main():
    global ORIGIN
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    args = parser.parse_args()
    tls = args.engine == "webkit"
    with TemporaryDirectory(prefix="ikiva-responsive-") as tmp, ExitStack() as stack:
        db = str(Path(tmp) / "test.sqlite")
        subprocess.run(["node", "server/migrate.mjs", db], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)
        port = "8792" if tls else "8791"
        env = {
            **os.environ, "DB_FILE": db, "PORT": port, "STATIC_DIR": "dist",
            "PUBLIC_SCHEME": "https" if tls else "http", "RATE_LIMITS": "off",
            "QA_ONLY": "isolated", "AUTH_PEPPER": secrets.token_hex(32),
            "MODERATOR_HASH": secrets.token_hex(32),
        }
        server = start(stack, ["node", "server/node.mjs"], env=env)
        healthy(server, f"http://127.0.0.1:{port}")
        if tls:
            # WebKit rejects Secure cookies on plain HTTP loopback unlike Chromium.
            # Terminate TLS locally, without changing cookie attributes or backend code.
            key, cert = (str(Path(tmp) / name) for name in ("tls.key", "tls.crt"))
            subprocess.run(
                ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
                 "-subj", "/CN=127.0.0.1", "-addext", "subjectAltName=IP:127.0.0.1",
                 "-keyout", key, "-out", cert],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            proxy = start(stack, ["node", "--input-type=module", "-e", TLS_TUNNEL, key, cert, port])
            ORIGIN = "https://127.0.0.1:8791"
            healthy(proxy, ORIGIN, ssl._create_unverified_context())
        run(args)


if __name__ == "__main__":
    main()
