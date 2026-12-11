#!/usr/bin/env python3
"""Check that the homepage headline and both actions are readable on arrival."""

import argparse
import json
import os
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

VIEWPORTS = [(320, 568), (390, 844), (768, 1024), (1280, 650), (1440, 900), (1536, 720), (1920, 1080)]

MEASURE = """
() => {
  const targets = ['.cover-eyebrow', '#cover-title', '.cover-intro',
    '.cover-actions a[href="/work/"]', '.cover-actions a[href="/book/"]'];
  return targets.map(selector => {
    const target = document.querySelector(selector);
    if (!target) return { selector, missing: true };
    const { top, right, bottom, left, width, height } = target.getBoundingClientRect();
    const style = getComputedStyle(target);
    const insetX = Math.min(10, width / 2);
    const hit = [left + insetX, left + width / 2, right - insetX].every(x =>
      target.contains(document.elementFromPoint(x, top + height / 2))
    );
    return {
      selector, top, right, bottom, left, width, height, hit,
      visible: style.visibility === 'visible' && Number(style.opacity) > .95,
      inside: top >= 0 && bottom <= innerHeight && left >= 0 && right <= innerWidth,
      fits: target.scrollWidth <= target.clientWidth + 1,
    };
  });
}
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4321/")
    parser.add_argument("--out", type=Path, default=Path(gettempdir()) / "hero-cta-shots")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    results = []
    failures = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_PATH") or None)
        cases = [(width, height, "reduce", True) for width, height in VIEWPORTS]
        cases.extend([(390, 844, "no-preference", False), (1440, 900, "no-preference", True)])
        for width, height, motion, javascript in cases:
            name = f"{width}x{height}-{motion}-{'js' if javascript else 'no-js'}"
            page = browser.new_page(
                viewport={"width": width, "height": height},
                reduced_motion=motion, java_script_enabled=javascript,
                is_mobile=width <= 390, has_touch=width <= 390,
            )
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(args.url, wait_until="domcontentloaded")
            page.evaluate("document.fonts.ready")
            measures = page.evaluate(MEASURE)
            results.append({"viewport": name, "measure": measures, "page_errors": errors})
            page.screenshot(path=args.out / f"hero-cta-{name}.png")
            for target in measures:
                if not all(target.get(key) for key in ["visible", "inside", "hit", "fits"]):
                    failures.append(f"{name} {target}")
            failures.extend(f"{name} {error}" for error in errors)
            page.close()
        browser.close()

    (args.out / "metrics.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    for failure in failures:
        print("FAIL", failure)
    if not failures:
        print(f"PASS {len(results)} first-view checks; wrote {args.out}")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
