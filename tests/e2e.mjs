// End-to-end + accessibility checks for the built site.
// Usage: BASE=http://localhost:4173 node tests/e2e.mjs   (needs playwright + @axe-core/playwright installed)
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

const BASE = process.env.BASE || 'http://localhost:4173';
const PAGES = ['/', '/rates', '/business', '/faq', '/about', '/book'];
const WIDTHS = [375, 768, 1024, 1440];
let pass = 0, fail = 0;
const results = [];
const check = (name, ok, info = '') => { if (!ok) console.log('FAIL', name, info);
  ok ? pass++ : fail++;
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`);
};

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const ctx = await browser.newContext();

async function open(path, width = 1280, height = 900) {
  const page = await ctx.newPage();
  await page.setViewportSize({ width, height });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
  return { page, res, errors };
}

// 1. Page basics, SEO tags, console, axe
for (const path of PAGES) {
  const { page, res, errors } = await open(path);
  check(`${path} returns 200`, res.status() === 200, String(res.status()));
  const info = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    title: document.title,
    desc: document.querySelector('meta[name=description]')?.content || '',
    canonical: document.querySelectorAll('link[rel=canonical]').length,
    lang: document.documentElement.lang,
    main: document.querySelectorAll('main').length,
    imgsNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
    externalReq: performance.getEntriesByType('resource').filter((r) => !r.name.startsWith(location.origin)).length,
  }));
  check(`${path} has exactly one h1`, info.h1 === 1, String(info.h1));
  check(`${path} title + description`, info.title.length > 10 && info.desc.length >= 50 && info.desc.length <= 160, `${info.title.length}/${info.desc.length} chars`);
  check(`${path} canonical + lang + main`, info.canonical === 1 && info.lang === 'en-MY' && info.main === 1);
  check(`${path} no third-party requests`, info.externalReq === 0, String(info.externalReq));
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
  check(`${path} axe: 0 violations`, axe.violations.length === 0, axe.violations.map((v) => `${v.id}(${v.nodes.length})`).join(', '));
  check(`${path} no console errors`, errors.length === 0, errors.join(' | '));
  await page.close();
}

// 2. Responsive: no horizontal overflow
for (const path of PAGES) {
  for (const w of WIDTHS) {
    const { page } = await open(path, w, 800);
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`${path} @${w}px no horizontal overflow`, ov <= 0, `${ov}px`);
    await page.close();
  }
}

// 3. Internal links resolve
{
  const { page } = await open('/');
  const seen = new Set();
  for (const path of PAGES) {
    await page.goto(BASE + path);
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
    hrefs.filter((h) => h.startsWith('/')).forEach((h) => seen.add(h.split('#')[0] || '/'));
  }
  const bad = [];
  for (const h of seen) {
    const r = await page.request.get(BASE + h);
    if (r.status() !== 200) bad.push(`${h}:${r.status()}`);
  }
  check(`internal links resolve (${seen.size} unique)`, bad.length === 0, bad.join(', '));
  const nf = await page.request.get(BASE + '/does-not-exist');
  check('unknown URL returns 404 page', nf.status() === 404 && (await nf.text()).includes('This page has been recycled'));
  await page.close();
}

// 4. Mobile menu
{
  const { page } = await open('/', 375, 800);
  const btn = page.locator('[data-menu-btn]');
  await btn.click();
  check('mobile menu opens', (await btn.getAttribute('aria-expanded')) === 'true' && (await page.locator('#main-nav').isVisible()));
  await page.keyboard.press('Escape');
  check('mobile menu closes with Escape', (await btn.getAttribute('aria-expanded')) === 'false' && !(await page.locator('#main-nav').isVisible()));
  await btn.click();
  await page.locator('#main-nav a[href="/faq"]').click();
  await page.waitForURL('**/faq');
  check('mobile menu link navigates', page.url().endsWith('/faq'));
  check('action bar visible on mobile', await page.locator('.action-bar').isVisible());
  await page.close();
}

// 5. Tabs keyboard
{
  const { page } = await open('/');
  await page.locator('#tab-computers').focus();
  await page.keyboard.press('ArrowDown');
  check('tabs: ArrowDown selects next tab', (await page.locator('#tab-screens').getAttribute('aria-selected')) === 'true' && (await page.locator('#panel-screens').isVisible()) && !(await page.locator('#panel-computers').isVisible()));
  await page.keyboard.press('End');
  check('tabs: End selects last tab', (await page.locator('#tab-working').getAttribute('aria-selected')) === 'true');
  await page.close();
}

// 6. Estimator → booking prefill
{
  const { page } = await open('/rates');
  const add = (id) => page.locator(`[data-estimator] .stepper[data-id="${id}"] [data-step="1"]`).click();
  await add('laptop'); await add('laptop'); await add('phone');
  const total = await page.locator('[data-est-total]').textContent();
  check('estimator total for 2 laptops + 1 phone = RM19 – 38', total.trim() === 'RM19 – 38', total);
  check('estimator item count', (await page.locator('[data-est-count]').textContent()).startsWith('3 items'));
  await page.locator('[data-estimator] .stepper[data-id="phone"] input').fill('150');
  await page.locator('[data-estimator] .stepper[data-id="phone"] input').blur();
  check('estimator clamps quantity to 99', (await page.locator('[data-estimator] .stepper[data-id="phone"] input').inputValue()) === '99');
  await page.locator('[data-estimator] .stepper[data-id="phone"] input').fill('1');
  await page.locator('[data-est-book]').click();
  await page.waitForURL('**/book?items=*');
  check('estimator hands items to /book', decodeURIComponent(page.url()).includes('laptop:2') && decodeURIComponent(page.url()).includes('phone:1'));
  check('booking prefilled from estimator', (await page.locator('.book-step .stepper[data-id="laptop"] input').inputValue()) === '2');
  check('booking summary shows prefilled total', (await page.locator('.summary-card [data-sum-total]').textContent()).trim() === 'RM19 – 38');
  await page.close();
}

// 7. Booking flow validation + success
{
  const { page, errors } = await open('/book', 390, 844);
  await page.locator('[data-next]').first().click();
  check('booking: step 1 blocks with no items', (await page.locator('#items-err').textContent()).includes('at least one item'));
  await page.locator('.book-step .stepper[data-id="server"] [data-step="1"]').click();
  await page.locator('[data-next]').first().click();
  check('booking: step 2 shown after adding item', await page.locator('#s2-h').isVisible());
  await page.locator('.book-step:not([hidden]) [data-next]').click();
  const errs = await page.$$eval('.book-step:not([hidden]) .error', (e) => e.filter((x) => x.textContent.trim()).length);
  check('booking: empty required fields show errors', errs >= 5, `${errs} errors`);
  check('booking: first invalid field focused', await page.evaluate(() => document.activeElement.id === 'name'));
  await page.fill('#name', 'Test Customer');
  await page.fill('#phone', '12345');
  await page.locator('#phone').blur();
  check('booking: invalid phone rejected', (await page.locator('#phone-err').textContent()).includes('Malaysian'));
  await page.fill('#phone', '012-345 6789');
  await page.fill('#email', 'bad@');
  await page.locator('#email').blur();
  check('booking: invalid email rejected', (await page.locator('#email-err').textContent()).includes('valid email'));
  await page.fill('#email', 'test@example.com');
  await page.fill('#address', '12 Jalan Contoh, Seri Kembangan');
  await page.fill('#postcode', '4330');
  await page.locator('#postcode').blur();
  check('booking: 4-digit postcode rejected', (await page.locator('#postcode-err').textContent()).includes('5 digits'));
  await page.fill('#postcode', '43300');
  // next Sunday
  const sunday = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await page.fill('#pickup-date', sunday);
  await page.locator('#pickup-date').blur();
  check('booking: Sunday rejected', (await page.locator('#date-err').textContent()).includes('Sundays'));
  const weekday = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 2); if (d.getDay() === 0) d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await page.fill('#pickup-date', weekday);
  await page.locator('label.choice:has(input[value="business"])').click();
  await page.locator('.book-step:not([hidden]) [data-next]').click();
  check('booking: business requires company name', (await page.locator('#company-err').textContent()).includes('required'));
  await page.fill('#company', 'Contoh Sdn Bhd');
  await page.locator('label.choice:has(input[value="12pm – 3pm"])').click();
  await page.locator('.book-step:not([hidden]) [data-next]').click();
  check('booking: review step shown', await page.locator('#s3-h').isVisible(), JSON.stringify(await page.$$eval('.error', (e) => e.filter((x) => x.textContent).map((x) => x.id + ':' + x.textContent))) + ' active=' + await page.evaluate(() => document.activeElement.id + '|' + document.activeElement.className));
  const review = await page.locator('[data-review]').textContent();
  check('booking: review lists items, contact and window', review.includes('1 × Rack or tower server') && review.includes('Contoh Sdn Bhd') && review.includes('12pm – 3pm'));
  await page.locator('button[type=submit]').click();
  check('booking: consent required', (await page.locator('#consent-err').textContent()).length > 0);
  await page.locator('#consent').check();
  await page.locator('button[type=submit]').click();
  check('booking: confirmation shown with reference', (await page.locator('[data-book-done]').isVisible()) && /^KL-/.test(await page.locator('[data-ref]').textContent()));
  check('booking: calendar file prepared', (await page.locator('[data-ics]').getAttribute('href')).startsWith('blob:'));
  check('booking flow: no console errors', errors.length === 0, errors.join(' | '));
  await page.close();
}

// 8. Rates search
{
  const { page } = await open('/rates');
  await page.fill('[data-rate-search]', 'tv');
  const n = await page.locator('.rate-group li:not([hidden])').count();
  check('rates search "tv" filters list', n >= 2 && n < 10, `${n} shown`);
  await page.fill('[data-rate-search]', 'zzzz');
  check('rates search shows empty state', await page.locator('[data-no-results]').isVisible());
  await page.close();
}

// 9. FAQ deep link + business form
{
  const { page } = await open('/faq#data');
  check('FAQ hash opens first question in section', await page.locator('#data details').first().evaluate((d) => d.open));
  await page.close();
  const b = await open('/business');
  await b.page.locator('[data-enquiry] button[type=submit]').click();
  check('enquiry: required fields enforced', (await b.page.locator('#b-company-err').textContent()).includes('required'));
  await b.page.fill('#b-company', 'Contoh Sdn Bhd');
  await b.page.fill('#b-name', 'Aisyah');
  await b.page.fill('#b-email', 'aisyah@example.com');
  await b.page.fill('#b-phone', '+60 12-345 6789');
  await b.page.locator('[data-enquiry] button[type=submit]').click();
  check('enquiry: success message shown', await b.page.locator('[data-enquiry-done]').isVisible());
  await b.page.close();
}

await browser.close();
console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
