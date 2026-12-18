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
  let rentGraphic = () => {};
  let sceneChange = null;
  function project(button) {
    const months = Number(button.dataset.m);
    const net = months * 35000 - 90000;
    const yieldPct = 100 * net / 11000000;
    rentGraphic(months,net,yieldPct);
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
    if (sceneChange) return sceneChange(idx,source);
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

  function setupScenes() {
    // The static five steps and the villa remain usable in older browsers.
    if (!window.CSS || !CSS.supports('width: 1cqw')) return;
    const bar = one('.mx-bar');
    const mode = one('.mx-mode');
    const replay = one('.mx-again');
    const play = one('.mx-play');
    const screen = one('.mx-screen');
    const title = one('.mx-title');
    const scenes = all('.mx-scene');
    const papers = all('.mx-paper');
    const modelControls = one('.ix-slider');
    const inspector = one('.ix-figure');
    const state = {tour:false, intro:true, timer:0, cues:[], preview:0, step:-1};
    const announce = text => { announcer.textContent = text; };
    const label = (button,text) => { button.querySelector('span').textContent = text; };

    function blink(node) {
      if (!reduce.matches && node.animate) node.animate([
        {opacity:.35, transform:'translateY(5px)'}, {opacity:1, transform:'translateY(0)'}
      ], {duration:380,easing:'ease-out'});
    }
    function press(buttons,index) {
      buttons.forEach((btn,i) => btn.setAttribute('aria-pressed',String(i === index)));
    }
    function syncRent(months,net,percent) {
      press(all('.mx-income button'), months - 9);
      const amounts = all('.mx-account strong');
      amounts[0].textContent = (months * 35).toLocaleString('ar-EG') + ' ألفًا';
      amounts[2].textContent = (net/1000).toLocaleString('ar-EG') + ' ألفًا';
      one('.mx-ring strong').textContent = format.format(percent) + '٪';
      // The outline has 120 units, one ten-unit arc per month.
      const gain = one('.mx-gain');
      gain.setAttribute('stroke-dasharray','9 1 '.repeat(months) + '0 ' + (120-months*10));
      if (!scenes[3].hidden) {
        blink(one('.mx-ring div'));
        blink(amounts[2]);
      }
    }
    rentGraphic = syncRent;
    project(scenarios[1]);

    function closePaper() {
      title.classList.remove('has-open');
      papers.forEach(btn => btn.setAttribute('aria-expanded','false'));
    }
    function closePreview() {
      state.intro = false;
      clearTimeout(state.preview);
    }
    function stop() {
      clearTimeout(state.timer);
      state.cues.forEach(clearTimeout);
      state.cues.length = 0;
      state.tour = false;
      play.setAttribute('aria-pressed','false');
      label(play,'شغّل الجولة');
    }
    function interact() {
      closePreview();
      stop();
    }
    function unfold(idx) {
      closePaper();
      const activeSheet = scenes[idx];
      screen.hidden = false;
      modelControls.hidden = true;
      one('.ix-pins').hidden = true;
      stage.dataset.shot = String(idx + 1);
      mode.setAttribute('aria-expanded','true');
      label(mode,'المجسّم');
      // Restart the selected scene even on replay, without cloning controls.
      if (state.step === idx && !activeSheet.hidden) {
        activeSheet.hidden = true;
        void activeSheet.offsetWidth;
      }
      scenes.forEach((el,i) => { el.hidden = i !== idx; });
      activeSheet.classList.remove('touched');
      state.step = idx;
    }
    function returnToModel() {
      closePaper();
      interact();
      screen.hidden = true;
      delete stage.dataset.shot;
      one('.ix-pins').hidden = false;
      modelControls.hidden = false;
      mode.setAttribute('aria-expanded','false');
      label(mode,'افتح الملف');
      state.step = -1;
    }
    function frameScene() {
      const rect = stage.getBoundingClientRect();
      const mast = oneHeader.offsetHeight;
      const targetTop = mast + 8;
      const room = innerHeight - targetTop;
      const needsMove = rect.top < mast - 1 || rect.bottom > innerHeight + 1;
      if (!needsMove || room < 120) return;
      // Measure against the outer anchor if the sheet has begun to flip.
      const sheet = one('.ix-sheet');
      const y = root.getBoundingClientRect().top + rect.top - sheet.getBoundingClientRect().top;
      const tabSpace = matchMedia('(max-width:850px)').matches ? tabList.offsetHeight + bar.offsetHeight + 18 : 0;
      const top = targetTop + Math.max(0,Math.min(48,(room-rect.height-tabSpace)/2));
      if (Math.abs(y-top)>4) window.scrollBy({top:y-top,behavior:reduce.matches?'instant':'smooth'});
    }
    const oneHeader = document.querySelector('.mast');
    sceneChange = (idx,source) => {
      if (source !== 'tour') interact();
      unfold(idx);
      if (source !== 'tour') frameScene();
      if (source === 'pin') tabs[idx].focus({preventScroll:true});
    };
    // Demonstrate the comparisons as well as the drawings. Cancel all queued
    // cues on the first manual interaction, even when the viewer changes tabs.
    const script = [
      {length:8200, cues:[[3400,0],[5400,1]]},
      {length:7200, cues:[[3600,1]]},
      {length:7500, cues:[[2600,1],[4900,2]]},
      {length:8200, cues:[[2500,0],[4400,2],[6200,1]]},
      {length:7600, cues:[[3250,1],[5550,0]]}
    ];
    function tourStep(i) {
      if (!state.tour || document.hidden) return stop();
      const {length:beat,cues} = script[i];
      choose(i,[1,0,0,1,0][i]);
      select(i,'tour');
      state.cues = cues.map(([delay,index]) => setTimeout(() => {
        if (state.tour && active === i) choose(i,index);
      },delay));
      play.style.setProperty('--beat',beat + 'ms');
      play.setAttribute('aria-pressed','false');
      void play.offsetWidth;
      play.setAttribute('aria-pressed','true');
      state.timer = setTimeout(() => {
        if (i === 4) stop();
        else tourStep(i + 1);
      },beat);
    }
    mode.addEventListener('click', () => {
      interact();
      if (screen.hidden) {
        unfold(active);
        frameScene();
      } else {
        returnToModel();
        frameScene();
      }
    });
    play.addEventListener('click', () => {
      if (state.tour) return stop();
      closePreview();
      state.tour = true;
      label(play,'أوقف الجولة');
      frameScene();
      tourStep(0);
    });
    replay.addEventListener('click', () => {
      interact();
      unfold(active);
      frameScene();
    });
    papers.forEach(button => {
      button.addEventListener('click', () => {
        interact();
        const wasOpen = button.getAttribute('aria-expanded') === 'true';
        closePaper();
        if (wasOpen) return;
        button.setAttribute('aria-expanded','true');
        title.classList.add('has-open');
        announce(button.querySelector('.mx-more').textContent);
        frameScene();
      });
    });
    title.addEventListener('click', e => {
      if (!e.target.closest('.mx-paper')) closePaper();
    });
    root.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (title.classList.contains('has-open')) closePaper();
      else if (state.tour) stop();
      else if (!screen.hidden) {
        returnToModel();
        mode.focus({preventScroll:true});
      }
    });
    const comparisons = [
      ['٩٫٨','نخصم ٢٠٠ ألف جنيه',0],
      ['١٠٫٠','نضيف ١٠٠ ألف جنيه',2/7],
      ['١٠٫٢','نخصم ٣٠٠ ألف جنيه',4/7]
    ];
    function choose(i,j) {
      const scene = scenes[i];
      scene.dataset.choice = String(j);
      scene.classList.add('touched');
      const options = [...scene.querySelectorAll('.mx-switch button,.mx-comps button')];
      press(options,j);
      switch (i) {
        case 0: {
          const caption = one('.mx-key span');
          caption.textContent = j ? 'غرفة إضافية' : 'دون الغرفة';
          const beam = one('.mx-sweep');
          if (!reduce.matches && beam.animate) beam.animate([
            {opacity:0,transform:'translateX(0)'},{opacity:1,offset:.35},{opacity:0,transform:'translateX(303px)'}
          ],{duration:860});
          announce(j ? 'تظهر غرفة السطح في المعاينة' : 'غرفة السطح غير ظاهرة في المخطط المتاح');
          break;
        }
        case 1: {
          const caption = one('.mx-label small');
          caption.textContent = j ? 'نتتبّع مسار المياه' : 'نختبر طبقة العزل';
          blink(one('.mx-tube svg'));
          announce(caption.textContent);
          break;
        }
        case 2: {
          const [value,adjustment,position] = comparisons[j];
          const number = one('.mx-sales strong');
          number.firstChild.nodeValue = value + ' ';
          one('.mx-market b').textContent = adjustment;
          one('.mx-ruler').style.setProperty('--point', (position*100)+'%');
          blink(number);
          announce(adjustment+'، القيمة المعدّلة '+value+' مليون جنيه');
          break;
        }
        case 3:
          project(scenarios[j]);
          break;
        case 4: {
          const price = one('.mx-offer strong');
          price.textContent = j ? '١٠ ملايين جنيه' : '٩٫٨٥ مليون جنيه';
          blink(price);
          if (!reduce.matches && price.animate) one('.mx-offer').animate([
            {transform:'perspective(850px) rotate(5deg) rotateY(-33deg)'},
            {transform:'perspective(850px) rotate(5deg) rotateY(0deg)'}
          ],{duration:510,easing:'ease-out'});
          announce(price.textContent);
        }
      }
    }
    scenes.forEach((el,i) => {
      el.querySelectorAll('.mx-switch button,.mx-comps button').forEach((b,j) => {
        b.addEventListener('click', () => {interact();choose(i,j);});
      });
    });
    inspector.addEventListener('pointerdown', e => {
      if (e.target.closest('.ix-slider')) closePreview();
    });
    slider.addEventListener('input', closePreview);
    all('[data-parts]').forEach(btn => btn.addEventListener('click',closePreview));
    scenarios.forEach(btn => btn.addEventListener('click', interact));
    document.addEventListener('visibilitychange', () => {if (document.hidden) stop();});
    reduce.addEventListener('change', () => {
      interact();
      if (screen.hidden) modelControls.hidden = false;
    });
    bar.hidden = false;
    // Wait until the actual model enters the viewport. A deep link to a
    // later chapter must not play the story out of sight.
    if ('IntersectionObserver' in window) {
      if (!reduce.matches) modelControls.hidden = true;
      const observe = new IntersectionObserver(entries => {
        const ratio = entries[entries.length-1].intersectionRatio;
        if (ratio < .22) stop();
        clearTimeout(state.preview);
        if (!state.intro || reduce.matches || ratio < .6 || document.hidden) return;
        state.preview = setTimeout(() => {
          if (state.intro && !document.hidden && !inspector.contains(document.activeElement)) {
            closePreview();
            unfold(0);
          }
        },1720);
      },{threshold:[0,.22,.6]});
      observe.observe(stage);
    }
  }
  setupScenes();
})();
