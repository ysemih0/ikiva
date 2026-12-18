#!/usr/bin/env python3
from importlib.machinery import SourceFileLoader
from tempfile import TemporaryDirectory
from pathlib import Path
from contextlib import ExitStack
from playwright.sync_api import sync_playwright, expect
import os, secrets, subprocess
qa=SourceFileLoader("qa",str(Path(__file__).with_name("qa-responsive.py"))).load_module()
port=os.environ.get("IKIVA_QA_PORT","8799")
qa.ORIGIN="http://127.0.0.1:"+port
with TemporaryDirectory() as work, sync_playwright() as pw, ExitStack() as stack:
    db=work+"/tmp.sqlite"
    subprocess.run(["node","server/migrate.mjs",db],cwd=qa.ROOT,check=True,stdout=subprocess.DEVNULL)
    sys=qa.start(stack,["node","server/node.mjs"],env={**os.environ,"DB_FILE":db,"PORT":port,"STATIC_DIR":"dist","PUBLIC_SCHEME":"http","RATE_LIMITS":"off","QA_ONLY":"isolated","AUTH_PEPPER":secrets.token_hex(32),"MODERATOR_HASH":secrets.token_hex(32)})
    qa.healthy(sys,qa.ORIGIN)
    chromium=os.environ.get("IKIVA_CHROMIUM")
    browser=pw.chromium.launch(**({"executable_path":chromium} if chromium else {}))
    stack.callback(browser.close)
    def fresh(name, width):
        context=stack.enter_context(browser.new_context(viewport={"width":width,"height":844},locale="tr-TR",is_mobile=width<768,has_touch=width<768))
        page=context.new_page()
        page.set_default_timeout(7000)
        qa.prepare(page,name)
        qa.seed(page)
        qa.setup_friend(page)
        return page
    a,b=fresh("Yerel A",390),fresh("Yerel B",1280)
    expect(b.locator(".cardwrap")).to_contain_text("Yerel A")
    def fail_like(route):
        (route.abort if (route.request.post_data_json or {}).get("op") == "like" else route.continue_)()
    b.route("**/api",fail_like)
    like=b.get_by_role("button",name="İlgileniyorum",exact=True)
    like.click()
    expect(b.get_by_role("status")).to_contain_text("Bağlantı sorunu.")
    expect(b.locator(".cardwrap")).to_contain_text("Yerel A")
    expect(like).to_be_enabled()
    print("PASS failed Like leaves same card available for retry",flush=True)
    b.unroute("**/api",fail_like)
    like.click()
    a.get_by_role("button",name="Yeniden bak").click()
    expect(a.locator(".cardwrap")).to_contain_text("Yerel B")
    a.get_by_role("button",name="İlgileniyorum",exact=True).click()
    a.locator(".matchlayer .primary").click()
    a.get_by_role("button",name="Seçenekler",exact=True).click()
    a.get_by_role("button",name="Şikâyet et",exact=True).click()
    field=a.get_by_role("textbox",name="Şikâyet nedeni")
    expect(field).to_be_focused()
    submit=a.get_by_role("button",name="Şikâyeti gönder",exact=True)
    field.fill("   ")
    expect(submit).to_be_disabled()
    field.fill("Tamamen sentetik rapor metni")
    a.get_by_role("button",name="Vazgeç",exact=True).click()
    expect(a.get_by_role("button",name="Şikâyet et",exact=True)).to_be_focused()
    a.get_by_role("button",name="Şikâyet et",exact=True).click()
    expect(field).to_have_value("Tamamen sentetik rapor metni")
    submit.click()
    expect(a.get_by_role("status")).to_contain_text("Şikâyetin alındı.")
    a.get_by_role("button",name="Seçenekler",exact=True).click()
    a.once("dialog",lambda dialog: dialog.dismiss())
    a.get_by_role("button",name="Engelle",exact=True).click()
    expect(a.locator(".thread")).to_be_visible()
    a.once("dialog",lambda dialog: dialog.accept())
    a.get_by_role("button",name="Engelle",exact=True).click()
    expect(a.locator(".thread")).not_to_be_visible()
    expect(a.get_by_text("İkiniz de beğendiğinizde",exact=False)).to_be_visible()
    print("PASS report focus/validation/cancel/reopen/submission and block cancel/confirm",flush=True)
