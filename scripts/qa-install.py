#!/usr/bin/env python3
"""Check manual PWA install help at a short viewport using local Chromium."""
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
PORT = 8808
qa.ORIGIN = f"http://127.0.0.1:{PORT}"
expect = qa.expect


def check(page, launcher, close_label, expected_text, language):
    expect(page.locator("html")).to_have_attribute("lang", language)
    trigger = page.get_by_role("button", name=launcher, exact=True)
    expect(trigger).to_be_visible()
    trigger.focus()
    page.keyboard.press("Enter")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    expect(dialog).to_contain_text(expected_text)
    close = dialog.get_by_role("button", name=close_label, exact=True)
    expect(close).to_be_focused()
    # Read the full guide in a landscape/split-screen viewport. A touch user
    # should never have to scroll back to the top to find the close control.
    dialog.evaluate("(node) => node.scrollTop = node.scrollHeight")
    box = close.bounding_box()
    viewport = page.viewport_size
    assert box["y"] >= 0 and box["y"] + box["height"] <= viewport["height"], box
    qa.no_overflow(page, "install help")
    close.click()
    expect(dialog).not_to_be_visible()
    expect(trigger).to_be_focused()
    page.keyboard.press("Enter")
    expect(dialog).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    expect(trigger).to_be_focused()


def main():
    with TemporaryDirectory(prefix="ikiva-install-") as tmp, ExitStack() as stack:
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
            chromium = os.getenv("IKIVA_CHROMIUM")
            browser = pw.chromium.launch(**({"executable_path": chromium} if chromium else {}))
            with browser.new_context(
                viewport={"width": 640, "height": 200}, has_touch=True, is_mobile=True,
                locale="tr-TR", user_agent=qa.ANDROID,
            ) as context:
                page = context.new_page()
                page.goto(qa.ORIGIN)
                check(page, "İkiva’yı yükle", "Kapat", "Chrome", "tr")
                page.locator(".ik-head").get_by_role("button", name="English", exact=True).click()
                check(page, "Install Ikiva", "Close", "Chrome", "en")
            browser.close()
    print("PASS Android landscape manual install, TR/EN, long scroll and keyboard focus return.", flush=True)


if __name__ == "__main__":
    main()
