// Kitaloop static site build — no dependencies.
// Turns src/pages/*.html into dist/*.html by:
//   1. reading the page's JSON meta comment,
//   2. expanding {{> partial}} includes,
//   3. filling {{variables}} and generated blocks (rate tables, estimator rows),
//   4. inlining the minified stylesheet (no render-blocking CSS request),
//   5. fingerprinting the JavaScript file for long-term caching.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync, statSync, renameSync } from 'node:fs';
import { join, basename } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = new URL('.', import.meta.url).pathname;
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://kitaloop-ewaste-redesign.vercel.app').replace(/\/$/, '');
const PORTFOLIO_URL = 'https://portfolio-sigma-one-2gn0jugkzy.vercel.app';

const read = (p) => readFileSync(p, 'utf8');
const rates = JSON.parse(read(join(SRC, 'data/rates.json')));

// ---------- helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rm = (n) => (Number.isInteger(n) ? `RM${n}` : `RM${n.toFixed(2).replace(/0$/, '')}`);
const range = (it) => `${rm(it.low)}–${rm(it.high).slice(2)}${it.unit === 'kg' ? '/kg' : ''}`;

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyHtml(html) {
  // Collapse indentation between tags; keep single spaces inside text.
  return html
    .replace(/<!--(?!\s*\[)[\s\S]*?-->/g, '')
    .replace(/\n\s+/g, '\n')
    .replace(/>\n</g, '><')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

// ---------- generated blocks ----------
function ratesTabs() {
  const tabs = rates.categories
    .map(
      (c, i) =>
        `<button class="tab" role="tab" id="tab-${c.id}" aria-controls="panel-${c.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><svg class="ico" aria-hidden="true"><use href="#${c.icon}"/></svg>${esc(c.name)}</button>`
    )
    .join('');
  const panels = rates.categories
    .map((c, i) => {
      const rows = c.items
        .map((it) => `<tr data-name="${esc(it.name.toLowerCase())}"><th scope="row">${esc(it.name)}</th><td><span class="price">${range(it)}</span></td></tr>`)
        .join('');
      return `<div class="tabpanel" role="tabpanel" id="panel-${c.id}" aria-labelledby="tab-${c.id}" tabindex="0"${i === 0 ? '' : ' hidden'}>
<div class="panel-head"><h3>${esc(c.name)}</h3><p>Rates in RM</p></div>
${c.lead ? `<p class="panel-lead">${esc(c.lead)}</p>` : ''}
<table class="rate-table"><caption class="sr-only">${esc(c.name)} rates in Malaysian ringgit</caption><thead class="sr-only"><tr><th scope="col">Item</th><th scope="col">We pay</th></tr></thead><tbody>${rows}</tbody></table>
<p class="panel-cta"><a class="btn btn-lime btn-pill btn-caps" href="/book">Request a pickup</a></p></div>`;
    })
    .join('\n');
  return `<div class="tabs" data-tabs><div class="tablist" role="tablist" aria-label="Rate categories" aria-orientation="vertical">${tabs}</div><div class="tabpanels">${panels}</div></div>`;
}

function allRatesFlat() {
  // Every item, grouped, for the searchable full list on /rates.
  return rates.categories
    .map(
      (c) =>
        `<section class="rate-group" aria-labelledby="g-${c.id}"><h3 id="g-${c.id}"><svg class="ico" aria-hidden="true"><use href="#${c.icon}"/></svg>${esc(c.name)}</h3><ul>${c.items
          .map((it) => `<li data-name="${esc(it.name.toLowerCase())} ${esc(c.name.toLowerCase())}"><span>${esc(it.name)}</span><strong>${range(it)}</strong></li>`)
          .join('')}</ul></section>`
    )
    .join('');
}

function stepperRow(it, prefix) {
  const id = `${prefix}-${it.id}`;
  return `<li class="stepper" data-id="${it.id}" data-low="${it.low}" data-high="${it.high}">
<label for="${id}"><span class="stepper-name">${esc(it.name)}</span><span class="stepper-rate">${range(it)}</span></label>
<div class="stepper-ctrl"><button type="button" class="step" data-step="-1" aria-label="Remove one ${esc(it.name)}">−</button><input id="${id}" name="qty-${it.id}" type="number" inputmode="numeric" min="0" max="99" value="0"><button type="button" class="step" data-step="1" aria-label="Add one ${esc(it.name)}">+</button></div></li>`;
}

function estimatorItems(prefix = 'est') {
  const items = rates.categories.flatMap((c) => c.items.filter((it) => it.est && it.unit === 'each'));
  return `<ul class="stepper-list">${items.map((it) => stepperRow(it, prefix)).join('')}</ul>`;
}

function bookItems() {
  // Every per-unit item, grouped by category, for the booking form.
  return rates.categories
    .map((c) => {
      const items = c.items.filter((it) => it.unit === 'each');
      return `<details class="book-group"${c.id === 'computers' ? ' open' : ''}><summary><svg class="ico" aria-hidden="true"><use href="#${c.icon}"/></svg><span class="grow">${esc(c.name)}</span><span class="group-count" data-group-count></span></summary><ul class="stepper-list">${items
        .map((it) => stepperRow(it, 'book'))
        .join('')}</ul></details>`;
    })
    .join('');
}

// ---------- assets ----------
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
cpSync(join(ROOT, 'public'), DIST, { recursive: true });

const css = minifyCss(read(join(SRC, 'styles/main.css')));
const jsSrc = read(join(SRC, 'js/main.js'));
const hash = createHash('sha256').update(jsSrc).digest('hex').slice(0, 10);
const jsName = `/assets/app.${hash}.js`; // already fingerprinted
writeFileSync(join(DIST, jsName), jsSrc);

// ---------- pages ----------
const partial = (name) => read(join(SRC, 'partials', `${name}.html`));
const expand = (html) => {
  let out = html;
  for (let i = 0; i < 5 && /\{\{>\s*[\w-]+\s*\}\}/.test(out); i++) {
    out = out.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => partial(n));
  }
  return out;
};

const pages = readdirSync(join(SRC, 'pages')).filter((f) => f.endsWith('.html'));
const sitemap = [];
const year = new Date().getFullYear();

for (const file of pages) {
  let raw = read(join(SRC, 'pages', file));
  const m = raw.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`${file}: missing <!--meta {...} --> header`);
  const meta = JSON.parse(m[1]);
  raw = raw.slice(m[0].length);

  let html = expand(`{{> head}}{{> header}}<main id="main">${raw}</main>{{> footer}}`);
  const canonical = SITE_URL + meta.path;
  const vars = {
    title: esc(meta.title),
    description: esc(meta.description),
    canonical,
    site: SITE_URL,
    portfolio: PORTFOLIO_URL,
    css,
    js: jsName,
    year,
    robots: meta.noindex ? 'noindex' : 'index,follow',
    body_class: meta.bodyClass || '',
    rates_tabs: ratesTabs(),
    rates_all: allRatesFlat(),
    estimator_items: estimatorItems(),
    book_items: bookItems(),
    rates_note: esc(rates.note),
  };
  html = html.replace(/\{\{nav:([\w-]+)\}\}/g, (_, key) => (key === meta.nav ? ' aria-current="page"' : ''));
  html = html.replace(/\{\{([\w]+)\}\}/g, (all, key) => (key in vars ? String(vars[key]) : all));
  const leftover = html.match(/\{\{[^}]+\}\}/);
  if (leftover) throw new Error(`${file}: unresolved placeholder ${leftover[0]}`);

  writeFileSync(join(DIST, file), minifyHtml(html));
  if (!meta.noindex) sitemap.push(canonical);
}

// ---------- fingerprint static assets (fonts, images) for safe immutable caching ----------
// Every file under dist/assets/{fonts,img} (except share/app icons, which other sites link to by name)
// is renamed to name.<hash>.ext and every reference in the generated HTML/manifest is rewritten.
{
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
  const keep = /og-kitaloop|apple-touch-icon|icon-512/;
  const map = [];
  for (const file of [...walk(join(DIST, 'assets/fonts')), ...walk(join(DIST, 'assets/img'))]) {
    if (keep.test(file)) continue;
    const h = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 10);
    const dot = file.lastIndexOf('.');
    const hashed = `${file.slice(0, dot)}.${h}${file.slice(dot)}`;
    renameSync(file, hashed);
    map.push([file.slice(DIST.length), hashed.slice(DIST.length)]);
  }
  map.sort((a, b) => b[0].length - a[0].length);
  const targets = walk(DIST).filter((f) => /\.(html|webmanifest)$/.test(f));
  for (const t of targets) {
    let txt = read(t);
    for (const [from, to] of map) txt = txt.split(from + ' ').join(to + ' ').split(from + '"').join(to + '"').split(from + ')').join(to + ')').split(from + ',').join(to + ',');
    writeFileSync(t, txt);
  }
  const unresolved = targets.flatMap((t) => [...read(t).matchAll(/\/assets\/(?:img|fonts)\/[^"' ),]+/g)].map((m) => m[0])).filter((u) => !/\.[0-9a-f]{10}\.|og-kitaloop|apple-touch-icon|icon-512/.test(u));
  if (unresolved.length) throw new Error('Un-fingerprinted asset references: ' + [...new Set(unresolved)].join(', '));
}

writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join('\n')}\n</urlset>\n`
);
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

const size = (f) => (statSync(join(DIST, f)).size / 1024).toFixed(1) + ' KB';
console.log(`Built ${pages.length} pages → dist/ (SITE_URL=${SITE_URL})`);
for (const f of pages) console.log(`  ${f.padEnd(14)} ${size(f)}`);
console.log(`  ${basename(jsName).padEnd(14)} ${size(jsName)}`);
console.log(`  inlined CSS    ${(css.length / 1024).toFixed(1)} KB`);
