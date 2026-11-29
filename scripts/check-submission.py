"""Exercise the published Docker port as a judge with a fresh browser profile."""
import sys
from urllib.parse import urljoin, urlparse

from playwright.sync_api import expect, sync_playwright

base_url, chrome_path = sys.argv[1:]
origin = urlparse(base_url).netloc

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=chrome_path)
    page = browser.new_page()
    # The sample must still work if every off-site provider is unreachable.
    page.route("**/*", lambda route: route.continue_()
               if urlparse(route.request.url).netloc == origin else route.abort())
    page.goto(base_url)
    # First run: skip the welcome tour and tips, then load the sample household.
    page.get_by_role("button", name="Skip").click()
    page.get_by_role("button", name="Start using Unisay").click()
    page.get_by_role("button", name="Skip").click()
    page.get_by_role("button", name="Try a sample household").click()
    page.get_by_role("button", name="Examples").click()
    page.get_by_role("button", name="Hinglish").click()

    review = page.get_by_role("dialog")
    expect(review).to_contain_text("6 extra rotis")
    expect(review).to_contain_text("1 extra milk")
    native_note = "Ramesh, कल 1 दूध ज़्यादा देना।"
    expect(review).to_contain_text(native_note)
    review.get_by_role("button", name="Send to 2").click()
    expect(review).to_be_hidden()

    page.goto(urljoin(base_url, "h/ramesh"))
    expect(page.get_by_text(native_note, exact=True)).to_be_visible()
    browser.close()
    print("Passed: Docker root, key-free review, confirmed send and persisted helper inbox.")
