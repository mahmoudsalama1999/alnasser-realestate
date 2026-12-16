'use strict';

const byId = id => document.getElementById(id);

function setupNavigation() {
  const nav = byId('nav');
  const toggle = byId('toggle');
  const mobile = window.matchMedia('(max-width: 900px)');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  function setOpen(value) {
    toggle.setAttribute('aria-expanded', String(value));
    toggle.setAttribute('aria-label', value ? 'إغلاق القائمة' : 'فتح القائمة');
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    setOpen(!isOpen());
    if (isOpen()) nav.querySelector('a').focus({preventScroll:true});
  });
  document.addEventListener('click', event => {
    if (isOpen() && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus({preventScroll:true});
    }
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  mobile.addEventListener('change', () => setOpen(false));
  document.body.classList.add('menu-ready');

  // Keep the links on the outer, non-sticky anchors, including on reverse navigation.
  const links = [...nav.querySelectorAll('a'), document.querySelector('.header-link')];
  const anchors = links.map(a => byId(a.hash.slice(1)));
  const progress = document.querySelector('.progress');
  let previous = -1;
  let frame;
  function update() {
    frame = null;
    const end = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const at = Math.max(0, Math.min(1, scrollY / end));
    const checkpoint = Math.max(110, innerHeight * .29);
    let active = -1;
    anchors.forEach((anchor,i) => {
      if (anchor.getBoundingClientRect().top <= checkpoint) active = i;
    });
    if (at >= .999) active = links.length - 1;
    if (active !== previous) {
      if (previous !== -1) links[previous].removeAttribute('aria-current');
      if (active !== -1) links[active].setAttribute('aria-current','location');
      previous = active;
    }
    progress.style.transform = 'scaleX(' + at + ')';
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  schedule();
}

// Pin short sections below the header. For taller ones, allow the reader to
// reach the last line first. Re-measure for font changes and dynamic content.
function setupSheets() {
  if (!('ResizeObserver' in window) || !CSS.supports('position','sticky')) return;
  const sheets = document.querySelectorAll('.turn > .sheet');
  function size(sheet, height) {
    sheet.parentElement.style.setProperty('--sheet-height', Math.ceil(height) + 'px');
  }
  const resize = new ResizeObserver(entries => {
    for (const entry of entries) {
      size(entry.target, entry.borderBoxSize?.[0]?.blockSize ?? entry.target.offsetHeight);
    }
  });
  const heights = Array.from(sheets, sheet => sheet.offsetHeight);
  sheets.forEach((sheet, i) => {
    size(sheet, heights[i]);
    resize.observe(sheet, {box:'border-box'});
  });
  document.body.classList.add('stacked');

  // Back-tabbing into a covered sheet should bring that control back into view.
  document.addEventListener('focusin', event => {
    const field = event.target;
    const turn = field.closest('.turn');
    if (!turn || !field.matches(':focus-visible')) return;
    const next = turn.nextElementSibling;
    const bounds = field.getBoundingClientRect();
    if (next && bounds.bottom > next.getBoundingClientRect().top) {
      const sheet = field.closest('.sheet');
      const within = bounds.top - sheet.getBoundingClientRect().top;
      window.scrollBy({top:turn.getBoundingClientRect().top + within - innerHeight / 2, behavior:'instant'});
    }
  });
}

function setupGallery() {
  const scene = byId('scene');
  const places = [
    [byId('place').textContent,scene.getAttribute('src'),scene.alt],
    ['الإسكندرية','place-alexandria.webp','كورنيش الإسكندرية على البحر المتوسط'],
    ['الساحل الشمالي','place-north-coast.webp','شاطئ على الساحل الشمالي لمصر'],
    ['البحر الأحمر','place-red-sea.webp','أقواس بيضاء ونخيل على ساحل البحر الأحمر']
  ];
  let current = 0, request = 0;
  function change(step) {
    current = (current + step + places.length) % places.length;
    const [caption, url, alt] = places[current];
    const token = ++request;
    const photo = new Image();
    photo.onload = () => {
      if (token !== request) return;
      scene.src = url;
      scene.alt = alt;
      byId('place').textContent = caption;
      byId('ordinal').textContent = String(current + 1).padStart(2, '0');
      if (scene.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        scene.animate([{opacity:.55,transform:'scale(1.015)'},{opacity:1,transform:'none'}], {duration:420,easing:'ease-out'});
      }
    };
    photo.onerror = () => {
      if (token === request) current = places.findIndex(place => place[1] === scene.getAttribute('src'));
    };
    photo.src = url;
  }
  byId('prev').addEventListener('click', () => change(-1));
  byId('next').addEventListener('click', () => change(1));
  document.querySelector('.controls').hidden = false;
}

function setupInquiry() {
  const chat = byId('chat');
  const base = chat.href.split('?')[0];
  function prepare() {
    const goal = byId('goal').value;
    const area = byId('area').value;
    const parts = ['السلام عليكم، أرغب في استشارة عقارية في مصر.'];
    if (goal) parts.push('الهدف هو ' + goal + '.');
    if (area) parts.push('المنطقة التي تهمّني هي ' + area + '.');
    chat.href = base + '?text=' + encodeURIComponent(parts.join('\n'));
  }
  byId('preferences').addEventListener('change', prepare);
  window.addEventListener('pageshow', prepare);
  prepare();
  byId('preferences').hidden = false;
}

// Arabic, Persian and Western digits. Reject malformed grouping instead of changing its magnitude.
function amount(raw) {
  const clean = raw.trim()
    .replace(/[٠-٩]/g, digit => digit.charCodeAt(0) - 0x660)
    .replace(/[۰-۹]/g, digit => digit.charCodeAt(0) - 0x6f0)
    .replace(/[٬،\u00a0\u202f ]/g, ',').replace(/٫/g, '.');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(clean)) return NaN;
  const value = Number(clean.replace(/,/g, ''));
  return value <= 1e12 ? value : NaN;
}

function setupCalculator() {
  const form = byId('calculator');
  const error = byId('calc-error');
  const result = byId('result');
  const cost = byId('cost'), rent = byId('rent'), expenses = byId('expenses');
  const money = new Intl.NumberFormat('en-US', {maximumFractionDigits:2});
  function clear() {
    error.textContent = result.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(field => {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    });
  }
  function invalid(field, message) {
    error.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id);
    field.focus();
  }
  form.addEventListener('input', clear);
  form.addEventListener('reset', clear);
  form.addEventListener('submit', event => {
    event.preventDefault();
    clear();
    const price = amount(cost.value);
    const monthly = amount(rent.value);
    const annual = expenses.value.trim() ? amount(expenses.value) : 0;
    if (!(price > 0)) return invalid(cost, 'أدخل تكلفة التملّك والتجهيز كرقم أكبر من صفر.');
    if (!Number.isFinite(monthly)) return invalid(rent, 'أدخل الإيجار الشهري كرقم موجب أو صفر.');
    if (!Number.isFinite(annual)) return invalid(expenses, 'أدخل المصروفات السنوية كرقم موجب أو صفر.');
    const income = Math.round((monthly * Number(byId('months').value) - annual) * 100) / 100;
    const rate = 100 * income / price;
    result.textContent = 'صافي الدخل السنوي  \u2066' + money.format(income) + '\u2069 ج.م.\n'
      + 'صافي العائد الإيجاري السنوي  \u2066' + rate.toFixed(2) + '%\u2069\n'
      + 'تقدير وفق مدخلاتك، دون احتساب تغيّر قيمة العقار.';
  });
  form.hidden = false;
}

setupNavigation();
setupGallery();
setupInquiry();
setupCalculator();
setupSheets();
