'use strict';

const byId = id => document.getElementById(id);

function setupNavigation() {
  const nav = byId('nav');
  const toggle = byId('toggle');
  const mobile = window.matchMedia('(max-width: 1120px)');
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
  const links = [...nav.querySelectorAll('a[href^="#"]')];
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
  let scene = byId('scene');
  const view = scene.parentElement;
  const preview = scene.getAttribute('src');
  const places = [
    [byId('place').textContent,scene.dataset.full || preview,scene.alt],
    ['الإسكندرية','place-alexandria.webp','كورنيش الإسكندرية على البحر المتوسط'],
    ['الساحل الشمالي','place-north-coast.webp','شاطئ على الساحل الشمالي لمصر'],
    ['البحر الأحمر','place-red-sea.webp','أقواس بيضاء ونخيل على ساحل البحر الأحمر']
  ];
  let current = 0, target = 0, request = 0;

  // Keep the embedded Cairo photograph visible until a larger image is ready.
  // Swap the loaded node itself, so slow or failed requests never clear the view.
  function load(index, step, token, remaining) {
    const [caption, url, alt] = places[index];
    const photo = new Image(1600,1066);
    photo.alt = alt;
    if (!step) photo.fetchPriority = 'high';
    photo.onload = () => {
      if (token !== request) return;
      current = target = index;
      const animate = step && scene.animate && !reduce.matches;
      view.querySelector('.outgoing')?.remove();
      const old = scene;
      old.removeAttribute('id');
      old.alt = '';
      old.className = 'outgoing';
      photo.id = 'scene';
      old.after(photo);
      scene = photo;
      byId('place').textContent = caption;
      byId('ordinal').textContent = String(index + 1).padStart(2, '0');
      if (animate) {
        setTimeout(() => old.remove(),780);
        scene.getAnimations().forEach(animation => animation.cancel());
        const initial = step > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
        scene.animate([{clipPath: initial,scale:'1.09'},{clipPath:'inset(0 0 0 0)',scale:'1'}],
          {duration:740,easing:'cubic-bezier(.22,.68,.2,1)'});
        byId('place').animate([{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:440});
      } else old.remove();
    };
    photo.onerror = () => {
      if (token !== request || !step) return;
      if (index === 0 && photo.getAttribute('src') !== preview) {
        photo.src = preview;
        return;
      }
      const next = (index + step + places.length) % places.length;
      if (remaining > 1 && next !== current) load(next,step,token,remaining-1);
      else target = current;
    };
    photo.src = url;
  }
  function change(step) {
    target = (target + step + places.length) % places.length;
    load(target,step,++request,places.length - 1);
  }
  if (scene.dataset.full) load(0,0,++request,1);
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
  const error = byId('calc-error'), result = byId('result');
  const cost = byId('cost'), rent = byId('rent'), expenses = byId('expenses'), months = byId('months');
  const money = new Intl.NumberFormat('en-US', {maximumFractionDigits:2});
  const format = money.format;
  const number = n => '\u2066' + n + '\u2069';
  const comparison = byId('comparison'), report = form.querySelector('.analysis');
  const table = comparison.querySelector('tbody'), compare = byId('compare');
  const ring = form.querySelector('.donut'), growth = byId('growth');
  let snapshot, current, animation, displayed = 0, lastIncome;

  // Free typing keeps its precision. The sliders are shortcuts, never input limits.
  const fields = [cost, rent, months, expenses];
  const steps = [25000, 500, 1, 1000], ceilings = [10000000,100000,12,300000];
  const sliders = fields.map((field, i) => {
    const label = field.parentElement, pair = document.createElement('div');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'adjust';
    slider.dir = 'ltr';
    slider.setAttribute('aria-label','تعديل ' + label.firstChild.textContent);
    slider.min = 0;
    slider.step = steps[i];
    label.before(pair);
    pair.append(label, slider);
    slider.addEventListener('input', () => {field.value = slider.value;});
    return slider;
  });
  function sync(reset = false) {
    sliders.forEach((slider,i) => {
      const value = reset ? (i === 2 ? 12 : 0) : amount(fields[i].value);
      if (!Number.isFinite(value)) {
        if (!fields[i].value.trim()) slider.value = 0;
        return;
      }
      if (reset || value > Number(slider.max)) {
        slider.max = reset ? ceilings[i] : Math.max(ceilings[i], Math.min(1e12, Math.ceil(value * 1.2 / steps[i]) * steps[i]));
      }
      slider.value = value;
    });
  }
  function clearError() {
    error.textContent = '';
    for (const field of form.querySelectorAll('[aria-invalid]')) {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
    }
  }
  function invalid(field, message, announce) {
    result.textContent = '';
    current = null;
    report.hidden = true;
    if (!announce) return;
    error.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id);
    field.focus();
  }
  function count(target) {
    cancelAnimationFrame(animation);
    const from = displayed, start = performance.now();
    function frame(now) {
      const t = reduce.matches ? 1 : clamp((now-start)/420);
      displayed = t === 1 ? target : from + (target-from) * (1-Math.pow(1-t,3));
      byId('rate').textContent = displayed.toFixed(2) + '%';
      if (t < 1) animation = requestAnimationFrame(frame);
    }
    frame(start);
  }
  function chart({gross,annual,income,rate}) {
    count(rate);
    const fraction = gross / (gross + annual || 1);
    ring.style.setProperty('--share', fraction * 100 + '%');
    ring.classList.toggle('empty', !gross && !annual);
    byId('gross').textContent = format(gross);
    byId('outgoings').textContent = format(annual);
    byId('total').textContent = format(income * 5);
    // The zero baseline is central for losses and gains. Tick marks represent whole years.
    const max = Math.abs(income * 5);
    const bound = max ? Math.ceil(max / 10**Math.floor(Math.log10(max))) * 10**Math.floor(Math.log10(max)) : 1;
    const coords = [...byId('points').children].map((dot,i) => {
      const x = 5 + i*62, y = 42 - 34 * i * income / bound;
      dot.setAttribute('cx',x);
      dot.setAttribute('cy',y);
      return x + ' ' + y;
    });
    const line = 'M'+coords.join('L');
    growth.setAttribute('d',line);
    byId('under').setAttribute('d',line+'L315 42Z');
    if (lastIncome === undefined && !reduce.matches && growth.animate) {
      growth.animate([{strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}],{duration:620});
    }
    lastIncome = income;
  }
  function compareUnits() {
    comparison.hidden = !snapshot;
    compare.hidden = !!snapshot;
    byId('saved').hidden = !snapshot;
    if (!snapshot || !current) return;
    const rows = [
      ['التكلفة', v => format(v.price)],['الإيجار الشهري', v => format(v.monthly)],
      ['أشهر الإشغال', v => v.months],['المصروفات السنوية', v => format(v.annual)],
      ['صافي السنة', v => format(v.income)],['صافي العائد', v => v.rate.toFixed(2)+'%'],
      ['الاسترداد بالسنوات', v => v.years]
    ];
    table.replaceChildren(...rows.map(([label,fn]) => {
      const row = document.createElement('tr'), title = document.createElement('th');
      title.scope = 'row';
      title.textContent = label;
      row.append(title);
      for (const unit of [snapshot,current]) {
        const cell = document.createElement('td');
        cell.textContent = fn(unit);
        cell.dir = 'auto';
        row.append(cell);
      }
      return row;
    }));
  }
  function update(announce = false) {
    clearError();
    sync();
    const price = amount(cost.value), monthly = amount(rent.value);
    const annual = expenses.value.trim() ? amount(expenses.value) : 0;
    if (!(price > 0)) return invalid(cost,'أدخل تكلفة التملّك والتجهيز كرقم أكبر من صفر.',announce);
    if (!Number.isFinite(monthly)) return invalid(rent,'أدخل الإيجار الشهري كرقم موجب أو صفر.',announce);
    if (!Number.isFinite(annual)) return invalid(expenses,'أدخل المصروفات السنوية كرقم موجب أو صفر.',announce);
    const occupied = Number(months.value), gross = Math.round(monthly*100) * occupied / 100;
    const income = (Math.round(gross*100) - Math.round(annual*100))/100;
    const rate = 100 * income / price;
    const years = income <= 0 ? 'لا يتحقق' : price/income < .01 ? 'أقل من ٠٫٠١' : format(price/income);
    current = {price,monthly,annual,months:occupied,gross,income,rate,years};
    result.textContent = 'صافي الدخل السنوي  '+number(format(income))+' ج.م.\n'
      + 'صافي العائد الإيجاري السنوي  '+number(rate.toFixed(2)+'%')+'\n'
      + (income > 0 ? 'مدة استرداد رأس المال البسيطة  '+number(years)+' سنة تقريبًا' : 'لا يتحقق الاسترداد بهذا الدخل الصافي.')+'\n'
      + 'تقدير وفق مدخلاتك، دون احتساب تغيّر قيمة العقار.';
    report.hidden = false;
    chart(current);
    compareUnits();
  }
  for (const link of document.querySelectorAll('a[href="investment.html"]')) {
    link.addEventListener('click', () => {
      try {
        sessionStorage.removeItem('alnasser.quick');
        if (!cost.value.trim() || !rent.value.trim()) return;
        update();
        if (current) sessionStorage.setItem('alnasser.quick', JSON.stringify({
          price:current.price, rent:current.monthly, occupied:current.months, fixed:current.annual
        }));
      } catch { /* The lab also works without browser storage. */ }
    });
  }
  form.addEventListener('input', () => update());
  form.addEventListener('submit', event => {
    event.preventDefault();
    update(true);
    if (current && result.getBoundingClientRect().bottom > innerHeight) result.scrollIntoView({block:'start'});
  });
  compare.addEventListener('click', () => {
    snapshot = {...current};
    compareUnits();
    cost.focus({preventScroll:true});
    cost.select();
    byId('saved').scrollIntoView({block:'start'});
  });
  for (const end of form.querySelectorAll('.discard')) {
    end.addEventListener('click', () => {
      snapshot = null;
      table.replaceChildren();
      compareUnits();
      if (current) compare.focus(); else cost.focus();
    });
  }
  form.addEventListener('reset', () => {
    cancelAnimationFrame(animation);
    lastIncome = undefined;
    displayed = 0;
    snapshot = current = null;
    report.hidden = true;
    result.textContent = '';
    table.replaceChildren();
    compareUnits();
    clearError();
    requestAnimationFrame(() => sync(true));
  });
  sync(true);
  form.hidden = false;
  if (cost.value || rent.value) update();
  window.addEventListener('pageshow', () => {if (cost.value || rent.value) update();});
}

// Decorative effects are independent from the navigation, inquiry and calculations.
function opening() {
  const overlay = byId('overture');
  const start = () => document.body.classList.add('ready');
  if (reduce.matches) return start();
  // A restored scroll position or a direct section link can scroll the page
  // automatically. Only actual input should dismiss the logo.
  const logo = overlay.querySelector('.emblem');
  const events = ['wheel','keydown','touchstart','pointerdown','pagehide'];
  let started, finished;
  function skip() {
    overlay.hidden = true;
    byId('skip-intro').removeEventListener('click',skip);
    clearTimeout(started);
    clearTimeout(finished);
    events.forEach(type => window.removeEventListener(type,skip));
    reduce.removeEventListener('change',skip);
    start();
  }
  overlay.hidden = false;
  const from = logo.getBoundingClientRect();
  const to = document.querySelector('.bar .brand img').getBoundingClientRect();
  logo.style.setProperty('--tx', (to.left - from.left + (to.width - from.width)/2)+'px');
  logo.style.setProperty('--ty', (to.top - from.top + (to.height - from.height)/2)+'px');
  logo.style.setProperty('--s', to.width / from.width);
  byId('skip-intro').addEventListener('click',skip);
  events.forEach(type => window.addEventListener(type,skip,{passive:true}));
  reduce.addEventListener('change',skip);
  started = setTimeout(start,1460);
  finished = setTimeout(skip,2070);
}

// A background tab should play the intro when it is first viewed.
function showOpening() {
  if (document.hidden) {
    document.addEventListener('visibilitychange',showOpening,{once:true});
    return;
  }
  opening();
}

function setupAtlas() {
  const atlas = document.querySelector('.atlas');
  const replay = atlas.querySelector('.replay');
  const sync = () => { replay.hidden = reduce.matches; };
  reduce.addEventListener('change',sync);
  sync();
  replay.addEventListener('click', () => {
    if (reduce.matches) return;
    // All normalized paths and destination halos share one start time.
    atlas.classList.remove('seen');
    void atlas.offsetWidth;
    atlas.classList.add('seen');
  });
}
function setupArt() {
  const gallery = document.querySelectorAll('.vignette');
  gallery.forEach(box => {
    const button = box.querySelector('.switch');
    button.hidden = false;
    button.addEventListener('click', () => {
      const photo = box.classList.toggle('photo');
      button.setAttribute('aria-label',photo ? 'عرض الرسم التوضيحي' : 'عرض الصورة');
      button.querySelector('svg').innerHTML = photo ?
        '<path d="M5 9a8 8 0 1 1 0 6M5 3v6h6"/>' :
        '<path d="M3 5H21V19H3ZM3 15L9 10L14 15L17 12L21 16"/><circle cx="16" cy="9" r="1"/>';
    });
  });
  // Each illustration runs on its own entrance, including when following a deep link.
  if (!('IntersectionObserver' in window)) return;
  const observe = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('seen');
      observe.unobserve(target);
    }
  }, {threshold:.09});
  document.querySelectorAll('.block .ruled,.block .eyebrow,.block h3,.vignette,.benefits article,.atlas,.signature,.statement .copy,.chapter-num').forEach(el => observe.observe(el));
}

function setupScroll() {
  const turns = [...document.querySelectorAll('.turn')];
  const sheets = turns.map(turn => turn.firstElementChild);
  const mast = document.querySelector('.mast');
  const rail = document.querySelector('.thread');
  const places = byId('places'), arc = places.querySelector('.arch-trace');
  const view = places.querySelector('.view'), explore = view.querySelector('.explore');
  const draft = document.querySelector('.blueprint');
  const control = byId('unveil'), gateway = byId('threshold'), portal = gateway.querySelector('.portal');
  const layers = [...draft.querySelectorAll('.layer')];
  const cover = draft.querySelector('.draft'), curtain = draft.querySelector('.curtain');
  const about = byId('about');
  let manual = false, pending, width, height, nav, picOffset, portalOffset, lastDraw, lastDoor;
  function resize() {
    width = places.offsetWidth;
    height = places.offsetHeight;
    nav = mast.offsetHeight;
    const gap = innerWidth <= 740 ? 8 : 12;
    const r = Math.min(innerWidth <= 740 ? innerWidth*.4 : Math.min(innerWidth*.28,475),width,height)+gap;
    arc.querySelector('path').setAttribute('d','M'+(width+gap)+' '+height+'V'+(r-gap)+'A'+r+' '+r+' 0 0 0 '+(width+gap-r)+' '+(-gap)+'H0');
    picOffset = draft.parentElement.offsetTop;
    portalOffset = portal.offsetTop;
    lastDraw = lastDoor = null;
    schedule();
  }
  function slide(percent) {
    const value = Math.round(clamp(percent) * 100);
    if (Number(control.value) !== value) control.value = value;
    draft.style.setProperty('--exposed', value+'%');
    control.setAttribute('aria-valuetext', 'الصورة '+value+'٪، الرسم '+(100-value)+'٪');
  }
  function trace(t) {
    if (lastDraw === t) return;
    lastDraw = t;
    layers.forEach((line,i) => {line.style.strokeDashoffset = 1-clamp((t-.062*i)*5);});
  }
  function takeControl() {
    manual = true;
    trace(1);
    slide(Number(control.value)/100);
  }
  control.addEventListener('input',takeControl);
  control.addEventListener('pointerdown',takeControl);
  control.addEventListener('focus',takeControl);
  control.hidden = curtain.hidden = cover.hidden = false;
  explore.hidden = false;
  explore.addEventListener('click', () => byId('next').click());
  explore.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduce.matches) return;
    const box = view.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    view.style.setProperty('--px', (0.5-x/width)*15+'px');
    view.style.setProperty('--py', (0.5-y/height)*15+'px');
    explore.firstElementChild.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
  });
  explore.addEventListener('pointerleave', () => {
    view.style.setProperty('--px','0px');
    view.style.setProperty('--py','0px');
  });
  function draw() {
    pending = null;
    if (reduce.matches) {
      trace(1);
      if (!manual) slide(1);
      return;
    }
    const vh = innerHeight, usable = Math.max(vh-nav,1);
    const tops = turns.map(turn => turn.getBoundingClientRect().top);
    const contactY = byId('contact').getBoundingClientRect().top;
    const photoTop = tops[turns.indexOf(about)] + picOffset;
    const doorTop = tops[turns.indexOf(gateway)] + portalOffset;
    const heights = sheets.map(sheet => sheet.offsetHeight);
    const total = document.documentElement.scrollHeight - vh;
    const doorHeight = portal.clientHeight, photoHeight = draft.clientHeight;
    const reach = clamp(scrollY/Math.max(1,total));
    rail.style.setProperty('--length',reach);
    // Progress starts only once the next heading is covering a pinned sheet.
    sheets.forEach((sheet,i) => {
      const available = Math.min(heights[i],usable);
      const next = tops[i+1] ?? contactY;
      const p = clamp(1-(next-nav)/Math.max(1,available));
      if (sheet.depth === p && sheet.pivot === heights[i]-usable) return;
      sheet.pivot = heights[i]-usable;
      sheet.classList.toggle('receding', p>0 && p<1);
      sheet.depth = p;
      sheet.style.setProperty('--depth', p);
      sheet.style.setProperty('--pivot', Math.max(0,heights[i]-usable)+'px');
    });
    const progress = clamp((vh-photoTop) / Math.max(1,Math.min(usable*.93,photoHeight+88)));
    if (!manual && lastDraw !== progress) {
      trace(progress);
      slide((progress-.5)*2);
    }
    const t = clamp(((vh-doorTop) / Math.max(1,Math.min(usable*.93,doorHeight+95))-.1)/.84);
    if (lastDoor !== t) {
      const open = t*t*(3-2*t);
      portal.style.setProperty('--swing',open);
      lastDoor = t;
    }
  }
  function schedule() { if (!pending) pending = requestAnimationFrame(draw); }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',resize);
  window.addEventListener('pageshow',resize);
  reduce.addEventListener('change',resize);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resize);
    [...sheets,places,document.body].forEach(el => observer.observe(el));
  }
  resize();
  document.body.classList.add('motion');
}

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = n => Math.max(0,Math.min(1,n));
setupNavigation();
setupGallery();
setupInquiry();
setupCalculator();
setupSheets();
showOpening();
// A page restored by Back/Forward does not run its scripts again.
window.addEventListener('pageshow', event => {
  if (event.persisted) showOpening();
});
setupAtlas();
setupArt();
setupScroll();
