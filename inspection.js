(() => {
  'use strict';
  const root = document.getElementById('inspection');
  if (!root) return;
  const one = s => root.querySelector(s);
  const all = s => Array.from(root.querySelectorAll(s));
  const tabList = one('.ix-tabs');
  const tabs = all('[role=tab]');
  const panes = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  const pins = all('.ix-pin');
  const stage = one('.ix-stage');
  const slider = one('#ix-parts');
  const next = one('.ix-next');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = { value: 0, frame: 0, manual: false, entered: false };

  function position(n) {
    motion.value = n;
    stage.style.setProperty('--spread', (n / 100).toFixed(4));
    const rounded = Math.round(n);
    slider.value = rounded;
    slider.style.setProperty('--at', rounded + '%');
    slider.setAttribute('aria-valuetext', rounded === 0 ? 'الفيلا مجمّعة' :
      rounded === 100 ? 'الطوابق منفصلة' : 'نسبة الفصل ' + rounded.toLocaleString('ar-EG') + ' بالمئة');
  }

  function moveTo(target, duration = 640) {
    cancelAnimationFrame(motion.frame);
    const start = motion.value;
    if (reduce.matches || !duration || target === start) return position(target);
    const since = performance.now();
    function frame(now) {
      const t = Math.min(1, Math.max(0, (now - since) / duration));
      position(start + (target - start) * (1 - (1 - t) ** 3));
      if (t < 1) motion.frame = requestAnimationFrame(frame);
    }
    motion.frame = requestAnimationFrame(frame);
  }

  // Let ordinary page scrolling reveal the floors once. The slider always takes precedence.
  let scheduled = 0;
  function reveal() {
    scheduled = 0;
    if (motion.entered || motion.manual) return;
    if (reduce.matches) { position(100); return; }
    const top = root.getBoundingClientRect().top;
    const y = Math.max(0, Math.min(1, (.77 * innerHeight - top) / (.59 * innerHeight)));
    if (y === 1) {
      motion.entered = true;
      moveTo(100, 970);
    } else {
      position(y * y * (3 - 2 * y) * 100);
    }
  }
  function schedule() {
    if (!scheduled && !motion.entered && !motion.manual) scheduled = requestAnimationFrame(reveal);
  }
  function manual(n, duration) {
    motion.manual = true;
    moveTo(n, duration);
  }
  slider.addEventListener('input', () => manual(Number(slider.value), 0));
  all('[data-parts]').forEach(btn => btn.addEventListener('click', () => manual(+btn.dataset.parts)));
  reduce.addEventListener('change', () => {
    if (reduce.matches) moveTo(motion.manual ? Math.round(motion.value) : 100, 0);
    else schedule();
  });
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  schedule();

  const scenarios = all('.ix-months button');
  const outcome = one('#ix-a4 .ix-finding');
  const format = new Intl.NumberFormat('ar-EG', {minimumFractionDigits:2, maximumFractionDigits:2});
  function project(button) {
    const months = Number(button.dataset.m);
    const net = months * 35000 - 90000;
    const yieldPct = 100 * net / 11000000;
    scenarios.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    outcome.textContent = 'صافي الدخل ' + (net/1000).toLocaleString('ar-EG') +
      ' ألف جنيه سنويًا، أي ' + format.format(yieldPct) + '٪ من تكلفة الشراء والتجهيز البالغة ١١ مليونًا.';
  }
  project(scenarios[1]);
  outcome.setAttribute('aria-live', 'polite');
  scenarios.forEach(b => b.addEventListener('click', () => project(b)));
  one('.ix-months').hidden = false;

  const nextTitles = ['المعاينة الهندسية','التقييم العقاري','تحليل العائد','التفاوض','إعادة التجربة'];
  let active = 0;
  const announcer = document.createElement('span');
  announcer.className = 'ix-announce';
  announcer.setAttribute('role', 'status');
  root.querySelector('.ix-work').append(announcer);
  function select(idx, source) {
    if (active === 4 && idx === 0 && source === 'next') project(scenarios[1]);
    active = idx;
    tabList.style.setProperty('--at', idx);
    tabs.forEach((tab,i) => {
      const chosen = idx === i;
      tab.tabIndex = chosen ? 0 : -1;
      tab.setAttribute('aria-selected', String(chosen));
      panes[i].setAttribute('aria-hidden', String(!chosen));
      pins[i].setAttribute('aria-pressed', String(chosen));
    });
    next.firstElementChild.textContent = nextTitles[idx];
    if (!source) return;
    announcer.textContent = panes[idx].querySelector('h3').textContent + ' ' + panes[idx].querySelector('.ix-finding').textContent;
    if (source === 'key') tabs[idx].focus({preventScroll:true});
    // Each stop has its own view. The final decision reunites the four components.
    manual([100, 82, 57, 95, 0][idx]);
    // Align only when the answer is off-screen. Use the outer anchor, not
    // the sticky sheet: centering a child could advance into the next chapter.
    if (source !== 'key') {
      const sheet = one('.ix-sheet');
      const actions = one('.ix-actions').getBoundingClientRect();
      const room = tabList.getBoundingClientRect().top - document.querySelector('.mast').offsetHeight - 12;
      const delta = Math.min(actions.bottom + 18 - innerHeight, room);
      const remaining = root.getBoundingClientRect().top + sheet.offsetHeight - innerHeight;
      if (delta > 0 && remaining > 0) {
        window.scrollBy({top:Math.min(delta,remaining),behavior:reduce.matches ? 'instant' : 'smooth'});
      }
    }
  }
  tabs.forEach((tab,i) => {
    panes[i].setAttribute('role','tabpanel');
    panes[i].setAttribute('aria-labelledby', tab.id);
    pins[i].setAttribute('aria-controls', panes[i].id);
    pins[i].addEventListener('click', () => select(i, 'pin'));
    tab.addEventListener('click', () => select(i, 'tab'));
    tab.addEventListener('keydown', event => {
      const index = {ArrowLeft:(i+1)%tabs.length,ArrowRight:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if (typeof index !== 'number') return;
      event.preventDefault();
      select(index, 'key');
    });
  });
  next.addEventListener('click', () => select((active+1) % tabs.length, 'next'));
  select(0);
  [tabList, one('.ix-pins'), one('.ix-slider'), next].forEach(el => { el.hidden = false; });
})();
