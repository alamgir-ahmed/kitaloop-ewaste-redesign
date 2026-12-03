# Project 03 — Results (before vs after)

**Live redesign:** https://kitaloop-ewaste-redesign.vercel.app (Vercel Hobby, project `alamgir8/kitaloop-ewaste-redesign`, deployed from `main`)
**Reference site:** https://techwastesmsia.my/ (real business, not affiliated)

## v2 — Visual-parity version (current production, commit `9599d55`)

The home page was rebuilt to follow the reference layout section by section (see [`visual-audit/README.md`](visual-audit/README.md)), using licensed photos, original illustrations and fictional names instead of the reference's own assets.

Both URLs were submitted to PageSpeed Insights one after the other on **4 Dec 2026, 1:46–1:47 AM GMT+8** (Lighthouse 13.6.0, HeadlessChromium 157; mobile = emulated Moto G Power, Slow 4G). Lab data, single runs.

| Metric | Reference — mobile | **Kitaloop v2 — mobile** | Reference — desktop | **Kitaloop v2 — desktop** |
|---|---|---|---|---|
| Performance | 78 | **100** | 76 | **100** |
| Accessibility | 97 | **100** | 97 | **100** |
| Best Practices | 96 | **100** | 96 | **100** |
| SEO | 100 | **100** | 100 | **100** |
| First Contentful Paint | 2.6 s | **1.0 s** | 0.5 s | **0.3 s** |
| Largest Contentful Paint | 2.6 s | **1.0 s** | 1.0 s | **0.3 s** |
| Total Blocking Time | 420 ms | **0 ms** | 530 ms | **0 ms** |
| Cumulative Layout Shift | 0 | **0.004** | 0.001 | **0.004** |
| Speed Index | 5.8 s | **1.2 s** | 1.1 s | **0.5 s** |

Reports:
- Kitaloop v2: https://pagespeed.web.dev/analysis/https-kitaloop-ewaste-redesign-vercel-app/81bgaamb7y7i230k8o4scd
- Reference: https://pagespeed.web.dev/analysis/https-techwastesmsia-my/zrf5ijco310e1kb9pueb37

Unedited screenshots: `docs/psi/v2/`.

All v2 live runs recorded: Kitaloop mobile 100/100/100/100 at 1:39 AM (build `3406b36`) and at 1:46 AM (build `9599d55`); desktop 100/100/100/100 both times. Reference mobile Performance 79 (1:39 AM) and 78 (1:47 AM). Local Lighthouse 13.7 (mobile, home) on `9599d55`: 99, 100, 100 over three runs — the 99 run had TBT ~70 ms, so 100 is typical, not guaranteed on every run.

### How 100 was kept with full visuals
- Every photo/product image is `<picture>` with AVIF + WebP, `srcset`/`sizes`, explicit width/height, lazy-loaded below the fold. The above-the-fold hero is CSS + inline SVG, so LCP is the H1 text.
- Fonts subset and self-hosted (Inter variable 25 KB preloaded; Archivo 800, Montserrat), with metric-matched fallbacks to avoid layout shift.
- CSS inlined and minified; one small deferred JS file; scroll effects use CSS scroll timelines and IntersectionObserver instead of scroll listeners.
- All fonts/images are content-hashed at build and served with `immutable` caching; un-hashed files get a 1-day cache.

Page weight (live, mobile): 7 requests on first load (HTML, JS, 4 fonts, 1 card image); 22 requests / ~263 KB transferred after scrolling the whole page (17 images). Reference: 113 requests.

### Remaining limitations (v2)
- CLS is 0.002–0.004, not 0 — it still scores 100 (good threshold is 0.1).
- Lighthouse flags one "non-composited animation" (the scroll-progress bar); it does not affect the score.
- Same caveats as v1 below: lab data only, no analytics/ads on Kitaloop, fictional company, home pages compared.

---

## v1 — First redesign (history)

### Same-conditions PageSpeed Insights comparison (home pages)

Both URLs were submitted to PageSpeed Insights within the same minute: **3 Dec 2026, 8:58 PM GMT+8** — Lighthouse 13.6.0, HeadlessChromium 157. Mobile = emulated Moto G Power, Slow 4G throttling. Lab data, single runs.

| Metric | Reference — mobile | **Kitaloop — mobile** | Reference — desktop | **Kitaloop — desktop** |
|---|---|---|---|---|
| Performance | 73 | **100** | 75 | **100** |
| Accessibility | 97 | **100** | 97 | **100** |
| Best Practices | 96 | **100** | 96 | **100** |
| SEO | 92 | **100** | 92 | **100** |
| First Contentful Paint | 2.6 s | **1.0 s** | 0.5 s | **0.3 s** |
| Largest Contentful Paint | 2.6 s | **1.0 s** | 1.0 s | **0.3 s** |
| Total Blocking Time | 600 ms | **0 ms** | 560 ms | **0 ms** |
| Cumulative Layout Shift | 0 | **0** | 0.001 | **0.001** |
| Speed Index | 5.7 s | **1.1 s** | 1.3 s | **0.5 s** |

Reports:
- Kitaloop: https://pagespeed.web.dev/analysis/https-kitaloop-ewaste-redesign-vercel-app/ib04rnwfpe19eeyaon4so6
- Reference: https://pagespeed.web.dev/analysis/https-techwastesmsia-my/wc6m68a7q3oecyx8pxcbah

Unedited screenshots: `docs/psi/`.

### All reference runs recorded today (mobile Performance)
84 (3:03 PM) · 78 (3:05 PM) · 73 (8:58 PM). Range **73–84**; the owner's earlier measurement was 81. The redesign scored 100 on its first live run.

### Page weight (home page)
| | Reference | Kitaloop |
|---|---|---|
| Requests | 113 | 3 (HTML, JS, font) + favicon |
| Third-party hosts | 12 | 0 |
| Scripts | 51 files, ~600 KB | 1 file, ~17 KB raw |
| Stylesheets | 36 files + 25 inline blocks | inlined, ~29 KB raw |
| Font families | 9 | 1 (+ system UI) |
| Images | 14 (~560 KB) | inline SVG only |

## Honest caveats
- Lab scores vary run to run; these are single runs, not averages.
- The reference site loads Google Tag Manager, Google Ads and the Facebook Pixel; Kitaloop loads **no analytics or ads**. A production version would need analytics, which would cost some performance (a deferred, consent-based setup keeps that small).
- The reference's **field data** (real Chrome users, 28 days) already passes Core Web Vitals (LCP 1.7 s, INP 190 ms, CLS 0). Kitaloop has no field data because it has no real traffic.
- Kitaloop is a fictional, static demo: booking and enquiry forms do not send data.
- The reference site has more pages (news, Meet Circo, legal pages); the comparison covers home pages only.

## Testing (redesign)
| Check | Result |
|---|---|
| Playwright end-to-end + axe-core (6 pages × WCAG 2.1 AA + best practice, 4 viewport widths, links, menu, tabs, estimator, booking validation & confirmation, rates search, FAQ deep link, enquiry form) | **100 / 100 passed** |
| Local Lighthouse 13.7 mobile, all 6 pages | **100 / 100 / 100 / 100** each |
| Live: 6 pages + 404 load, one H1, self-canonical, 0 third-party requests | Pass |
| Live: `sitemap.xml`, `robots.txt` | 200 |
| Live PSI home (mobile & desktop) | 100 / 100 / 100 / 100 |

Not tested: Safari/Firefox engines (Chromium only), real phones, screen readers beyond automated axe checks, the downloaded `.ics` file in calendar apps.
