"""Optional end-to-end checks for the source tree and standalone build."""
import json
import os
from pathlib import Path
import tempfile

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


def verify(browser, path, width, tmp):
    errors, requests = [], []
    context = browser.new_context(offline=True, viewport={"width": width, "height": 850})
    page = context.new_page()
    page.set_default_timeout(4500)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:160]) if m.type == "error" else None)
    page.on("request", lambda r: requests.append(r.url) if r.url.startswith("http") else None)
    page.goto(path.as_uri())
    get = page.locator

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def check_layout():
        assert page.evaluate("document.body.scrollWidth <= window.innerWidth")

    def download(label, name):
        with page.expect_download() as save:
            button(label).click()
        save.value.save_as(tmp / name)
        return (tmp / name).read_text(encoding="utf-8")

    def load(name):
        get("#file").set_input_files(tmp / name)

    expect(get("#detail")).to_contain_text("Moonpost")
    check_layout()
    button("Compare").click()
    expect(get("#detail")).to_contain_text("1 outcome differs")
    assert "Fictional example" in download("Markdown report", "example.md")
    check_layout()
    button("Close comparison").click()
    button("Guide").click()
    button("Got it").click()
    get("#add").click()
    get("[name=title]").fill("Small town")
    get("[name=version]").fill("0.8")
    get("[name=setup]").select_option("fresh")
    get("[name=network]").select_option("offline")
    get("[name=launch]").select_option("pass")
    get("[name=notes]").fill("<b>plain text</b>")
    get("#attachment summary").click()
    get("#binary").set_input_files(tmp / "example.md")
    expect(get("#digest")).to_contain_text("bytes")
    get("#save").click()
    expect(get("#detail")).to_contain_text("<b>plain text</b>")
    expect(get("#detail b")).to_have_count(0)
    page.reload()
    expect(get("#detail")).to_contain_text("Small town")
    button("New test for this game").click()
    expect(get("[name=title]")).to_have_value("Small town")
    expect(get("[name=launch]")).to_have_value("unknown")
    expect(get("#digest")).to_be_empty()
    get("[name=launch]").select_option("blocked")
    get("#save").click()
    button("Compare").click()
    expect(get("#detail")).to_contain_text("1 outcome differs")
    check_layout()
    button("Close comparison").click()
    button("Edit").click()
    get("[name=device]").fill("Test phone")
    get("#save").click()
    expect(get("#detail")).to_contain_text("Test phone")
    backup = json.loads(download("Back up all records", "backup.json"))
    assert len(backup["records"]) == 2
    assert "Moonpost" not in str(backup)
    button("Edit").click()
    get("#remove").click()
    get("#confirm [data-close]").click()
    get("#remove").click()
    get("#delete").click()
    expect(get("#count")).to_have_text("1")
    (tmp / "invalid.json").write_text('{"format":"unknown"}', encoding="utf-8")
    load("invalid.json")
    expect(get("#notice")).to_contain_text("unexpected fields")
    expect(get("#count")).to_have_text("1")
    load("backup.json")
    expect(get("#notice")).to_contain_text("1 added")
    expect(get("#count")).to_have_text("2")
    load("backup.json")
    expect(get("#notice")).to_contain_text("2 duplicates")
    expect(get("#count")).to_have_text("2")
    assert not errors, errors
    assert not requests, requests
    context.close()
    print(f"Passed {path.name} at {width}px, no HTTP(S) requests")


if __name__ == "__main__":
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        for location in ("index.html", "dist/Lanternlog.html"):
            for viewport in (390, 1280):
                verify(browser, ROOT / location, viewport, Path(folder))
        browser.close()
