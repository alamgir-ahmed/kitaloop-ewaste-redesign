# Visual parity audit — reference vs Kitaloop (v2)

**Goal:** match the reference home page (https://techwastesmsia.my/) in section order, layout, hierarchy, type scale, colour and spacing, while keeping Lighthouse at 100 — without copying the reference's proprietary photos, logos, reviews, certificates or text.

## Method
1. Captured the reference at 1440 px wide in a cloud Chromium browser: viewport frames (`reference-desktop/ref-01…10.jpg`) and full-page captures (`reference-desktop-full/`).
2. Captured the redesign at the same width and scroll positions (`redesign-desktop/new-1…11.png`), with lazy images scrolled into view first.
3. Built side-by-side pairs `compare-01…11.jpg` (reference left, redesign right) and fixed differences section by section until each pair matched in structure, proportions, colour and type hierarchy.
4. Re-ran the e2e + axe suite and Lighthouse after every round so no visual change reduced the scores.

This was a manual, side-by-side review — not a pixel-diff tool — because the content and images are intentionally different (see below), which would make a pixel-diff percentage meaningless.

## Section checklist (home page, top to bottom)

| # | Reference section | Redesign | Layout match | Differences (intentional) |
|---|---|---|---|---|
| 1 | Top bar + sticky header (turns white on scroll) | Same | Yes | Fictional brand, contact details and a "Concept redesign" link |
| 2 | Dark hero: badge, 2-line H1 with teal highlight, two buttons, ring graphic | Same | Yes | Ring graphic redrawn as original SVG |
| 3 | Overlapping licence card (logo · text · seal) | Same | Yes | Concept licence number and an original seal instead of the real certificate/emblem |
| 4 | Stats row (4 figures) | Same | Yes | Figures labelled "illustrative" |
| 5 | Teal + navy strips | Same | Yes | — |
| 6 | "What Sets Us Apart" — 3 photo cards | Same | Yes | Licensed Unsplash photos of the same subjects |
| 7 | How it works — 4 illustrated steps + CTA | Same | Yes | Original SVG illustrations |
| 8 | What we accept — 3 × 3 product grid | Same | Yes | Licensed product photos, background removed |
| 9 | Trusted by — logo marquee + trust pills | Same | Yes | Fictional client names, labelled as placeholders |
| 10 | Reviews — rating card + review cards | Same | Yes | "Sample review" cards, labelled; no real reviews |
| 11 | "We pay you" — vertical tabs with rate tables | Same | Yes | Rates generated from the project's own data file |
| 12 | Book-your-pickup cards + policy box + footer with map and watermark | Same | Yes | Paraphrased policy text; original map illustration |

Other change: the reference's price estimator section was moved to `/rates` so the home page keeps the reference's section order.

## Not compared
Mobile layouts were checked for function and accessibility (e2e suite, 4 widths) but not paired screenshot-by-screenshot. Inner pages have no direct equivalent on the reference.

Image licences: [`../IMAGE-CREDITS.md`](../IMAGE-CREDITS.md).
