// Kitaloop — progressive enhancement. Every feature checks for its markup first,
// so one small deferred file serves all pages. No dependencies.
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = (n) => 'RM' + (Math.round(n * 100) / 100).toLocaleString('en-MY', { maximumFractionDigits: 2 });

  /* ---------- mobile menu ---------- */
  const menuBtn = $('[data-menu-btn]');
  const nav = $('#main-nav');
  if (menuBtn && nav) {
    const header = $('[data-header]');
    const setOpen = (open) => {
      if (open) document.documentElement.style.setProperty('--nav-top', header.getBoundingClientRect().bottom + 'px');
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      $('use', menuBtn).setAttribute('href', open ? '#i-close' : '#i-menu');
    };
    menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); menuBtn.focus(); }
    });
    matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
  }


  /* ---------- header colour on scroll + back-to-top (IntersectionObserver, no scroll handlers) ---------- */
  const header = $('[data-header]');
  const toTop = $('[data-to-top]');
  if (header && 'IntersectionObserver' in window) {
    const mk = (top) => { const s = document.createElement('div'); s.style.cssText = `position:absolute;top:${top}px;left:0;width:1px;height:1px;pointer-events:none`; s.setAttribute('aria-hidden', 'true'); document.body.prepend(s); return s; };
    new IntersectionObserver(([e]) => header.classList.toggle('is-scrolled', !e.isIntersecting)).observe(mk(160));
    if (toTop) new IntersectionObserver(([e]) => toTop.classList.toggle('is-visible', !e.isIntersecting)).observe(mk(Math.round(innerHeight * 1.5)));
  }

  /* ---------- open / closed status (Malaysia time) ---------- */
  const statuses = $$('[data-open-status]');
  if (statuses.length) {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kuala_Lumpur', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = get('weekday');
    const mins = +get('hour') * 60 + +get('minute');
    const close = day === 'Sun' ? 0 : day === 'Sat' ? 15 * 60 : 18 * 60;
    const open = mins >= 10 * 60 && mins < close;
    const text = open ? `Open now · until ${day === 'Sat' ? '3pm' : '6pm'}` : 'Closed now · book online any time';
    statuses.forEach((st) => { st.classList.toggle('is-closed', !open); $('[data-open-text]', st).textContent = text; });
  }

  /* ---------- tabs (WAI-ARIA pattern, arrow keys) ---------- */
  $$('[data-tabs]').forEach((root) => {
    const tabs = $$('[role="tab"]', root);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        let next = null;
        if (e.key in keys) next = tabs[(i + keys[e.key] + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* ---------- quantity steppers ---------- */
  const clamp = (v) => Math.max(0, Math.min(99, Number.parseInt(v, 10) || 0));
  const qtyOf = (row) => clamp($('input', row).value);
  function wireSteppers(scope, onChange) {
    scope.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-step]');
      if (!btn) return;
      const row = btn.closest('.stepper');
      const input = $('input', row);
      input.value = clamp(+input.value + +btn.dataset.step);
      row.classList.toggle('has-qty', +input.value > 0);
      onChange();
    });
    scope.addEventListener('input', (e) => {
      if (!e.target.matches('.stepper input')) return;
      const row = e.target.closest('.stepper');
      row.classList.toggle('has-qty', qtyOf(row) > 0);
      onChange();
    });
    scope.addEventListener('change', (e) => {
      if (e.target.matches('.stepper input')) e.target.value = clamp(e.target.value);
    });
  }
  const tally = (rows) => rows.reduce(
    (acc, r) => {
      const q = qtyOf(r);
      if (q) {
        acc.count += q;
        acc.low += q * +r.dataset.low;
        acc.high += q * +r.dataset.high;
        acc.items.push({ id: r.dataset.id, name: $('.stepper-name', r).textContent, qty: q });
      }
      return acc;
    },
    { count: 0, low: 0, high: 0, items: [] }
  );
  const rangeText = (t) => (t.count ? `${money(t.low)} – ${money(t.high).slice(2)}` : 'RM0');
  const itemsParam = (items) => items.map((i) => `${i.id}:${i.qty}`).join(',');

  /* ---------- home estimator ---------- */
  const est = $('[data-estimator]');
  if (est) {
    const rows = $$('.stepper', est);
    const total = $('[data-est-total]', est);
    const count = $('[data-est-count]', est);
    const book = $('[data-est-book]', est);
    const update = () => {
      const t = tally(rows);
      total.textContent = rangeText(t);
      count.textContent = t.count ? `${t.count} item${t.count > 1 ? 's' : ''} · indicative range` : 'No items added yet';
      book.textContent = '';
      book.append(t.count ? 'Book with these items ' : 'Book a pickup ');
      book.insertAdjacentHTML('beforeend', '<svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg>');
    };
    wireSteppers(est, update);
    $('[data-est-reset]', est).addEventListener('click', () => {
      rows.forEach((r) => { $('input', r).value = 0; r.classList.remove('has-qty'); });
      update();
    });
    est.addEventListener('submit', (e) => {
      e.preventDefault();
      const t = tally(rows);
      location.href = '/book' + (t.count ? '?items=' + encodeURIComponent(itemsParam(t.items)) : '');
    });
    update();
  }

  /* ---------- rates search ---------- */
  const rateSearch = $('[data-rate-search]');
  if (rateSearch) {
    const items = $$('.rate-group li');
    const groups = $$('.rate-group');
    const empty = $('[data-no-results]');
    const countEl = $('[data-result-count]');
    const run = () => {
      const q = rateSearch.value.trim().toLowerCase();
      let shown = 0;
      items.forEach((li) => { const hit = !q || li.dataset.name.includes(q); li.hidden = !hit; if (hit) shown++; });
      groups.forEach((g) => { g.hidden = $$('li', g).every((li) => li.hidden); });
      empty.hidden = shown > 0;
      countEl.textContent = q ? `${shown} matching item${shown === 1 ? '' : 's'}` : `${items.length} items`;
    };
    rateSearch.addEventListener('input', run);
    run();
  }

  /* ---------- open FAQ / tab targeted by the URL hash ---------- */
  const openHash = () => {
    const el = location.hash && document.getElementById(location.hash.slice(1));
    if (!el) return;
    const det = el.matches('details') ? el : el.querySelector('details');
    if (det) det.open = true;
  };
  openHash();
  addEventListener('hashchange', openHash);

  /* ---------- form validation helpers ---------- */
  const validators = {
    required: (v) => v.trim() !== '' || 'This field is required.',
    phone: (v) => /^(\+?60|0)1\d{8,9}$/.test(v.replace(/[\s-]/g, '')) || 'Enter a Malaysian mobile number, e.g. 012-345 6789.',
    email: (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Enter a valid email address.',
    postcode: (v) => /^\d{5}$/.test(v.trim()) || 'Postcodes have 5 digits.',
    future: (v) => {
      if (!v) return 'Choose a pickup date.';
      const d = new Date(v + 'T12:00:00');
      const tomorrow = new Date(); tomorrow.setHours(0, 0, 0, 0); tomorrow.setDate(tomorrow.getDate() + 1);
      if (d < tomorrow) return 'Choose a date from tomorrow onwards.';
      if (d.getDay() === 0) return 'We do not collect on Sundays.';
      return true;
    },
  };
  function validateField(field) {
    const rules = (field.dataset.validate || '').split(' ').filter(Boolean);
    if (field.type === 'checkbox' && field.required) rules.unshift('checked');
    let msg = '';
    for (const r of rules) {
      const res = r === 'checked' ? (field.checked || 'Please confirm to continue.') : validators[r](field.value);
      if (res !== true) { msg = res; break; }
    }
    if (field.type === 'radio') {
      const group = $$(`input[name="${field.name}"]`, field.form);
      msg = group.some((g) => g.checked) ? '' : 'Please choose one option.';
    }
    const errEl = document.getElementById(field.getAttribute('aria-describedby')?.split(' ').find((id) => id.endsWith('-err')) || '');
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (errEl) errEl.textContent = msg;
    return !msg;
  }
  function validateAll(scope) {
    const fields = $$('[data-validate], input[type="checkbox"][required]', scope);
    const radios = [...new Set($$('input[type="radio"][required]', scope).map((r) => r.name))].map((n) => $(`input[name="${n}"]`, scope));
    const all = [...fields, ...radios];
    const bad = all.filter((f) => !validateField(f));
    if (bad.length) bad[0].focus();
    return bad.length === 0;
  }
  const liveValidate = (form) => {
    form.addEventListener('blur', (e) => {
      const f = e.target;
      // Skip when focus moves to a submit/next button: that click validates everything anyway,
      // and removing error text mid-click would shift the button away from the pointer.
      if (e.relatedTarget && e.relatedTarget.matches('[type="submit"], [data-next]')) return;
      // On blur only add errors; clearing happens live while typing (below), so the layout
      // never shifts under the pointer at the moment the user clicks the next control.
      if (f.matches('[data-validate]') && f.value && f.getAttribute('aria-invalid') !== 'true') validateField(f);
    }, true);
    form.addEventListener('input', (e) => {
      const f = e.target;
      if (f.matches('[data-validate]') && f.getAttribute('aria-invalid') === 'true') validateField(f);
    });
    form.addEventListener('change', (e) => {
      if (e.target.matches('input[type="radio"][required], input[type="checkbox"][required]')) validateField(e.target);
    });
  };

  /* ---------- booking (3 steps) ---------- */
  const book = $('[data-book]');
  if (book) {
    const steps = $$('.book-step', book);
    const progress = $$('.progress li');
    const rows = $$('.stepper', book);
    const sumList = $('[data-sum-items]');
    const sumTotals = $$('[data-sum-total]');
    const donate = $('#donate');
    const itemsErr = $('#items-err');
    let current = 0;

    // Date input: tomorrow minimum.
    const date = $('#pickup-date', book);
    const t = new Date(); t.setDate(t.getDate() + 1);
    date.min = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

    const refreshSummary = () => {
      const tt = tally(rows);
      sumList.innerHTML = '';
      if (!tt.count) sumList.innerHTML = '<li class="empty">No items yet</li>';
      tt.items.forEach((i) => {
        const li = document.createElement('li');
        const a = document.createElement('span'); a.textContent = i.name;
        const b = document.createElement('span'); b.textContent = '× ' + i.qty;
        li.append(a, b); sumList.append(li);
      });
      sumTotals.forEach((el) => { el.textContent = donate.checked ? 'Donated' : rangeText(tt); });
      $$('.book-group', book).forEach((g) => {
        const n = $$('.stepper', g).reduce((s, r) => s + qtyOf(r), 0);
        $('[data-group-count]', g).textContent = n ? String(n) : '';
      });
      if (tt.count) itemsErr.textContent = '';
      return tt;
    };
    wireSteppers(book, refreshSummary);
    donate.addEventListener('change', refreshSummary);

    // Prefill from the estimator (?items=laptop:2,phone:1).
    const pre = new URLSearchParams(location.search).get('items');
    if (pre) {
      pre.split(',').forEach((pair) => {
        const [id, q] = pair.split(':');
        const row = rows.find((r) => r.dataset.id === id);
        if (row) {
          $('input', row).value = clamp(q);
          row.classList.toggle('has-qty', clamp(q) > 0);
          row.closest('details').open = true;
        }
      });
    }
    refreshSummary();

    // Business fields toggle.
    const company = $('[data-company]', book);
    $$('input[name="customer"]', book).forEach((r) => r.addEventListener('change', () => {
      const biz = $('input[name="customer"]:checked', book).value === 'business';
      company.hidden = !biz;
      $('#company', book).dataset.validate = biz ? 'required' : '';
      if (!biz) { $('#company', book).setAttribute('aria-invalid', 'false'); $('#company-err').textContent = ''; }
    }));

    // Photos: show chosen file names, limit 5 files / 5 MB each.
    const photos = $('#photos', book);
    const fileList = $('[data-file-list]', book);
    photos.addEventListener('change', () => {
      fileList.innerHTML = '';
      const files = [...photos.files];
      const err = $('#photos-err');
      err.textContent = '';
      if (files.length > 5) err.textContent = 'Please choose up to 5 photos.';
      else if (files.some((f) => f.size > 5 * 1024 * 1024)) err.textContent = 'Each photo must be under 5 MB.';
      files.slice(0, 5).forEach((f) => {
        const li = document.createElement('li');
        li.textContent = `${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} MB`;
        fileList.append(li);
      });
      photos.setAttribute('aria-invalid', err.textContent ? 'true' : 'false');
    });

    const show = (i, initial = false) => {
      current = i;
      steps.forEach((s, n) => { s.hidden = n !== i; });
      progress.forEach((p, n) => {
        p.dataset.state = n < i ? 'done' : n === i ? 'current' : 'todo';
        if (n === i) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current');
      });
      if (i === 2) buildReview();
      if (initial) return;
      const h = $('h2', steps[i]);
      h.focus({ preventScroll: true });
      book.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    };

    const checkStep = (i) => {
      if (i === 0) {
        const ok = tally(rows).count > 0;
        itemsErr.textContent = ok ? '' : 'Add at least one item to continue.';
        if (!ok) $('input', rows[0]).focus();
        return ok;
      }
      if (i === 1) return validateAll(steps[1]) && !$('#photos-err').textContent;
      return validateAll(steps[2]);
    };

    function buildReview() {
      const tt = tally(rows);
      const v = (id) => $('#' + id, book).value.trim();
      const win = $('input[name="window"]:checked', book);
      const cust = $('input[name="customer"]:checked', book).value;
      const fmtDate = new Date(v('pickup-date') + 'T12:00:00').toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const data = [
        ['Items', tt.items.map((i) => `${i.qty} × ${i.name}`).join(', ')],
        ['Estimate', donate.checked ? 'Donating — no payment' : rangeText(tt) + ' (confirmed at collection)'],
        ['Name', v('name') + (cust === 'business' ? ` · ${v('company')}` : '')],
        ['WhatsApp', v('phone')],
        ['Email', v('email') || '—'],
        ['Address', `${v('address')}, ${v('postcode')}`],
        ['Pickup', `${fmtDate}, ${win ? win.value : ''}`],
        ['Photos', photos.files.length ? `${Math.min(photos.files.length, 5)} attached` : 'None'],
        ['Notes', v('notes') || '—'],
      ];
      const dl = $('[data-review]', book);
      dl.innerHTML = '';
      data.forEach(([k, val]) => {
        const dt = document.createElement('dt'); dt.textContent = k;
        const dd = document.createElement('dd'); dd.textContent = val;
        dl.append(dt, dd);
      });
    }

    book.addEventListener('click', (e) => {
      const nxt = e.target.closest('[data-next]');
      const prev = e.target.closest('[data-prev]');
      const edit = e.target.closest('[data-goto]');
      if (nxt && checkStep(current)) show(current + 1);
      if (prev) show(current - 1);
      if (edit) show(+edit.dataset.goto);
    });
    liveValidate(book);

    book.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!checkStep(2)) return;
      // Concept site: nothing is sent. Show a confirmation with a local reference number.
      const ref = 'KL-' + Date.now().toString(36).toUpperCase().slice(-6);
      const v = (id) => $('#' + id, book).value.trim();
      const win = $('input[name="window"]:checked', book).value;
      const done = $('[data-book-done]');
      $('[data-ref]', done).textContent = ref;
      $('[data-done-when]', done).textContent = new Date(v('pickup-date') + 'T12:00:00').toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + win;
      book.hidden = true;
      $('.progress').hidden = true;
      done.hidden = false;
      $('h2', done).focus();

      // Add-to-calendar file (.ics), generated in the browser.
      const startH = { '10am – 12pm': 10, '12pm – 3pm': 12, '3pm – 6pm': 15 }[win] || 10;
      const endH = { 10: 12, 12: 15, 15: 18 }[startH];
      const d = v('pickup-date').replace(/-/g, '');
      const pad = (n) => String(n).padStart(2, '0');
      const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kitaloop concept//EN', 'BEGIN:VEVENT',
        `UID:${ref}@kitaloop.example`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
        `DTSTART;TZID=Asia/Kuala_Lumpur:${d}T${pad(startH)}0000`, `DTEND;TZID=Asia/Kuala_Lumpur:${d}T${pad(endH)}0000`,
        `SUMMARY:Kitaloop e-waste pickup (${ref})`, `LOCATION:${v('address').replace(/[,;]/g, ' ')}`,
        'END:VEVENT', 'END:VCALENDAR',
      ].join('\r\n');
      const a = $('[data-ics]', done);
      a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
      a.download = `kitaloop-pickup-${ref}.ics`;
    });

    show(0, true);
  }

  /* ---------- business enquiry ---------- */
  const enq = $('[data-enquiry]');
  if (enq) {
    liveValidate(enq);
    enq.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateAll(enq)) return;
      enq.hidden = true;
      const done = $('[data-enquiry-done]');
      done.hidden = false;
      $('h3', done).focus();
    });
  }
})();
