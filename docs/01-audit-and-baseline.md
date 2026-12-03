# Project 03 — Reference audit and baseline

**Reference website:** https://techwastesmsia.my/ (TechWaste Recycling Malaysia — e-waste collection and recycling, Klang Valley)
**Audit date:** 3 December 2026, about 3:03–3:10 PM GMT+8
**Method:** live inspection in Chromium (desktop 1440×900 and mobile 390×844), Performance API resource counts, Google PageSpeed Insights.

> The reference site is a real business that this project is not affiliated with. It was used for research and for a performance benchmark only. No branding, copy, photos, logos, prices or reviews were copied into the redesign. The redesign uses a fictional brand, **Kitaloop**.

## 1. What the site is

| Item | Finding |
|---|---|
| Business | B2C and B2B e-waste pickup; pays cash for devices; data destruction; certificates |
| Audience | Klang Valley households, offices, schools, companies retiring IT equipment |
| Primary goal | Get a pickup booked (popup form, WhatsApp, phone) |
| Stack | WordPress 7.1.5 + Elementor (+ ElementsKit, Happy Addons), GTM, Google Ads, Site Kit, Facebook Pixel |
| Home page sections | Hero → licence strip → impact stats → 3 service cards → how it works (4) → what we accept (9) → client logos → Google reviews → rate list (7 tabs) → book CTA (2 cards) → H&S policy → footer with map |
| Other pages | Solutions, Data Center Decommissioning, B2B, FAQ, News & Events, About, Meet Circo, Privacy, Terms |

## 2. Baseline PageSpeed Insights (home page, lab data)

Lighthouse 13.6.0, PageSpeed Insights, mobile = emulated Moto G Power on Slow 4G.

| Run | Device | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | SI | Report |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 (3:03 PM) | Mobile | **84** | 97 | 96 | 92 | 2.6 s | 2.6 s | 240 ms | 0 | 5.9 s | https://pagespeed.web.dev/analysis/https-techwastesmsia-my/8dtg4aeu6ao2yexetc2cey?form_factor=mobile |
| 2 (3:05 PM) | Mobile | **78** | 97 | 96 | 92 | 2.6 s | 2.6 s | 430 ms | 0 | 5.7 s | https://pagespeed.web.dev/analysis/https-techwastesmsia-my/g8n0xy46ncwhgtp2cx8b0r?form_factor=mobile |
| 1 (3:03 PM) | Desktop | **84** | 97 | 96 | 92 | 0.5 s | 0.8 s | 340 ms | 0.001 | 1.1 s | https://pagespeed.web.dev/analysis/https-techwastesmsia-my/8dtg4aeu6ao2yexetc2cey?form_factor=desktop |

Notes:
- The owner's earlier mobile measurement was **81**. Today's runs gave 84 and 78, which shows normal run-to-run variance; mobile performance sits around 78–84.
- A third request returned PSI's cached copy of run 2, so it is not counted.
- Field data (CrUX, 28 days, mobile): Core Web Vitals **passed** — LCP 1.7 s, INP 190 ms, CLS 0, FCP 1.6 s, TTFB 0.9 s. The site is not slow for real users; the lab score is held back by JavaScript and render-blocking CSS.

### Main Lighthouse findings (mobile)
- Render-blocking requests — est. savings 1,870 ms
- Reduce unused JavaScript — est. 723 KiB
- Minimize main-thread work — 5.5 s; 11 long tasks
- Cache lifetimes — est. 232 KiB; image delivery — est. 127 KiB
- Images without explicit width/height; 5 non-composited animations
- A11y: skip link not focusable, no `<main>` landmark; SEO: a non-descriptive link

### Page weight (desktop load, Performance API)
113 requests, ~1.57 MB transferred: 51 scripts (~600 KB), 36 stylesheet links + 25 inline `<style>` blocks, 14 images (~560 KB), 9 font families (Inter, Montserrat, Archivo, Open Sans Hebrew, Font Awesome ×3, Happy Icons, ElementsKit), 12 third-party hosts, ~1,250 DOM nodes.

## 3. Design and UX findings

What works: clear value proposition, strong CTA, dark navy + teal palette, sticky mobile action bar, transparent rate tables, trust signals (licence, stats, reviews).

Genuine weaknesses:
1. **Typography is inconsistent** — sentence-case headings sit next to ALL-CAPS headings ("WHAT WE ACCEPT", "WE PAY YOU", "BOOK YOUR PICKUP NOW") and an italic policy title; four text fonts are loaded.
2. **Copy errors** in category labels ("APPLICANES & WHITE GOOD", "KEYBOARDS& OTHER PERIPHERALS").
3. **Floating widgets compete** on mobile — sticky action bar, side WhatsApp tab, back-to-top button and a scroll progress bar overlap content and each other.
4. **Clipped text on mobile** — the "How it works" subtitle is cut off at 390 px ("…your privacy protec").
5. **Large empty gaps** between sections (animated-in content leaves blank bands).
6. **Booking popup** is a semi-transparent overlay: page text shows through behind the fields, the WhatsApp tab overlaps it, and 23 fields are split over two steps with no summary.
7. **No way to estimate value before booking** — rates are a static list across 7 tabs; the visitor must add up prices themselves.
8. **Policy section is a wall of text** (6 dash-prefixed paragraphs) placed above the footer.
9. "What we accept" uses mismatched product cut-out photos with uneven sizes.
10. Live-update banner appears twice in the markup.

## 4. Screenshots
See `docs/baseline/` — desktop and mobile hero, stats, accept grid, reviews, rate tabs, policy, mobile "how it works" clipping, mobile booking popup, PSI mobile score.
