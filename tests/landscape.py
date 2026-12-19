"""Run against the local dev server with Playwright and an installed Chrome."""
from shutil import which
from playwright.sync_api import expect, sync_playwright


def check_match(browser, mobile):
    width, height = (844, 390) if mobile else (1440, 900)
    portrait = {"width": height, "height": width}
    landscape = {"width": width, "height": height}
    context = browser.new_context(viewport=portrait, has_touch=mobile, is_mobile=mobile)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:8165")
    gate = page.locator("#rotateGate")
    expect(gate).to_be_visible()
    page.keyboard.press("p")
    expect(page.locator("#arena")).to_be_hidden()
    page.set_viewport_size(landscape)
    expect(gate).to_be_hidden()
    page.locator("#training").click()
    expect(page.locator("#arena")).to_be_visible(timeout=15000)
    controls = page.locator("#touch button:visible")
    expect(controls).to_have_count(4 if mobile else 0)
    for button in controls.all():
        button.tap(trial=True)

    if mobile:
        for key in ("p", "k", "k"):
            page.locator(f'[data-move="{key}"]').tap()
    else:
        for key in ("s", "d", "d"):
            page.keyboard.press(key)
    expect(page.locator("#damage")).to_have_text("25 피해")
    page.locator("#dummy").click()
    page.locator("#dummy").click()
    expect(page.locator("#dummy b")).to_have_text("방어")
    if mobile:
        page.locator('[data-move="k"]').tap()
    else:
        page.keyboard.press("d")
    expect(page.locator("#damage")).to_have_text("방어됨")
    page.locator("#pause").click()
    page.locator("#home").click()
    page.locator("#select").click()
    page.locator("#roster button").nth(1).click()
    page.locator("#confirmPick").click()
    page.locator("#training").click()
    page.locator("#demo").click()
    expect(page.locator("#examples button")).to_have_count(6)
    page.get_by_role("button", name="당겨 업어치기", exact=False).click()
    expect(page.locator("#damage")).to_have_text("29 피해")
    page.locator("#pause").click()
    page.locator("#home").click()
    page.locator("#fight").click()
    clock = page.locator("#time")
    expect(clock).to_have_text("59", timeout=15000)
    page.set_viewport_size(portrait)
    expect(gate).to_be_visible()
    page.keyboard.press("Escape")
    expect(gate).to_be_visible()
    remaining = clock.text_content()
    page.wait_for_timeout(1250)
    expect(clock).to_have_text(remaining)
    page.set_viewport_size(landscape)
    expect(gate).to_be_hidden()
    expect(clock).not_to_have_text(remaining)
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("google-chrome") or which("chromium"))
        for mobile in (False, True):
            check_match(browser, mobile)
        browser.close()
