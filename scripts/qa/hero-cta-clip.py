#!/usr/bin/env python3
"""Check the restored homepage reveal, readable type, and client case links."""

import argparse
import os
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

VIEWPORTS = [(320, 568), (390, 844), (768, 1024), (1280, 650), (1440, 900), (1536, 720), (1910, 796)]
MEASURE = """
() => {
  const hero = document.querySelector('.hero-reveal').getBoundingClientRect();
  const rail = document.querySelector('.variant-bar')?.getBoundingClientRect();
  return ['.hero-top .meta', '.hero-title', '.hero-call', '.hero-bot .cue'].map(selector => {
    const target = document.querySelector(selector);
    const rect = target.getBoundingClientRect();
    const style = getComputedStyle(target);
    const text = document.createRange();
    text.selectNodeContents(target);
    const fits = rect.top >= Math.max(0, hero.top) && rect.bottom <= Math.min(innerHeight, hero.bottom)
      && [...text.getClientRects()].every(r => r.left >= 0 && r.right <= innerWidth);
    const clearOfRail = !rail || rect.right <= rail.left || rect.left >= rail.right || rect.bottom <= rail.top;
    const hit = selector !== '.hero-call' || (clearOfRail && target.contains(document.elementFromPoint(
      (rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2)));
    return { selector, fits, hit, top: rect.top, bottom: rect.bottom, railTop: rail?.top,
      visibility: style.visibility, heroBottom: hero.bottom };
  });
}
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4321/")
    parser.add_argument("--out", type=Path, default=Path(gettempdir()) / "hero-cta-shots")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    failures = []
    tests = [(w, h, "reduce", True, "dark") for w, h in VIEWPORTS]
    tests.extend([(390, 844, "no-preference", False, "dark"),
                  (390, 844, "no-preference", True, "dark"),
                  (1440, 900, "no-preference", True, "dark"),
                  (1440, 900, "no-preference", True, "light")])
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_PATH") or None)
        for width, height, motion, javascript, theme in tests:
            name = f"{width}x{height}-{motion}-{theme}-{'js' if javascript else 'no-js'}"
            page = browser.new_page(viewport={"width": width, "height": height},
                                    is_mobile=width <= 390, has_touch=width <= 390,
                                    reduced_motion=motion, java_script_enabled=javascript)
            if theme == "light":
                page.add_init_script("localStorage.setItem('kr8tiv-theme-choice', 'light')")
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(args.url, wait_until="domcontentloaded")
            page.evaluate("document.fonts.ready")
            if javascript and motion == "no-preference":
                assert page.locator(".reveal-cue").is_visible(), name
                assert page.locator("#music-note").is_visible(), name
                assert float(page.locator(".hero-ui").evaluate("el => getComputedStyle(el).opacity")) < .1, name
                page.screenshot(path=args.out / f"{name}-entrance.png")
                page.evaluate("scrollTo(0, innerWidth <= 720 ? 950 : 1460)")
                page.wait_for_function("Number(getComputedStyle(document.querySelector('.hero-ui')).opacity) > .97")
            else:
                assert not page.locator(".reveal-cue").is_visible(), name
                assert float(page.locator(".hero-ui").evaluate("el => getComputedStyle(el).opacity")) > .97, name

            for target in page.evaluate(MEASURE):
                if not target["fits"] or not target["hit"] or target["visibility"] != "visible":
                    failures.append(f"{name}: {target}")
            page.screenshot(path=args.out / f"{name}-copy.png")
            links = page.locator(".client-trust-rail a")
            assert [link.get_attribute("href") for link in links.all()] == [
                "/work/2240-speed-shop/", "/work/primetime-contractors/", "/work/tina-campbell-photography/",
                "/work/aura-homes/", "/work/final-finish-epoxy/", "/work/evolve-apparel/", "https://meetyourkin.com/",
            ]
            page.locator(".client-trust").scroll_into_view_if_needed()
            if width == 390 and javascript and theme == "dark":
                page.screenshot(path=args.out / f"{name}-client-strip.png")
            for link in links.all():
                link.focus()
                assert link.locator("img").evaluate("img => img.decode().then(() => img.naturalWidth > 0)"), name
            failures.extend(f"{name}: {error}" for error in errors)
            page.close()
        browser.close()
    for failure in failures:
        print("FAIL:", failure)
    if not failures:
        print(f"PASS {len(tests)} homepage checks; screenshots in {args.out}")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
