'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const form = $('request');
  const f = form.elements;
  const panels = Array.from(form.querySelectorAll('section'));
  const track = document.querySelectorAll('.track i');
  const num = n => n.toLocaleString('ar-EG');
  const stages = ['هدف الشراء', 'مواصفات العقار', 'الميزانية والتوقيت', 'التواصل', 'المراجعة'];
  const scenes = ['interior.webp','about-resort.webp','place-cairo-nile.webp','place-alexandria.webp','place-north-coast.webp'];
  const captions = [
    'نبدأ بما يهمّكم، ثم نبحث عن العقار الذي يناسبكم في مصر.',
    'ما الذي يجعل هذا المكان مناسبًا لكم؟',
    'نتعرّف إلى أولوياتكم المالية قبل أن نقارن الفرص.',
    'نرافقكم في مصر ومن بلد إقامتكم.',
    'يراجع فريق آل ناصر طلبكم ويتواصل معكم لمناقشة الخطوة التالية.'
  ];
  const needs = {
    'سكن دائم': ['القرب من المدارس والخدمات','الهدوء والخصوصية','سهولة التنقّل','مساحة أكبر للعائلة'],
    'منزل للإجازات': ['القرب من البحر','إطلالة مميّزة','الخصوصية','سهولة العناية بالعقار في غيابي'],
    'دخل إيجاري': ['انتظام الدخل','ارتفاع صافي العائد','سهولة التأجير والإدارة','إمكانية الاستخدام الشخصي'],
    'إعادة البيع': ['سهولة إعادة البيع','فرصة شراء بسعر مناسب','فرص نمو المنطقة','مرونة السداد']
  };
  let current = 0;
  let previousGoal;
  let editing = false;
  let message = '';
  const digits = s => s.replace(/[٠-٩۰-۹]/g, ch => String(ch.charCodeAt(0) & 15));
  const clean = s => s.trim().replace(/[\u202A-\u202E\u2066-\u2069]/g,'').replace(/\s+/g,' ');
  const val = key => clean(f.namedItem(key).value);
  const money = () => digits(val('budget')).replace(/[٬،\s]/g,',');
  const phone = () => digits(val('phone')).replace(/[\s()-]/g,'').replace(/^00/,'+');
  const email = () => val('channel') === 'البريد الإلكتروني';
  function conditions() {
    const goal = val('goal');
    if (goal !== previousGoal) {
      const priorities = needs[goal] || ['السكن والاستخدام الشخصي','الاستثمار','الجمع بين السكن والاستثمار'];
      f.priority.replaceChildren(...['أودّ مناقشة الخيارات', ...priorities].map(text => new Option(text,text)));
      previousGoal = goal;
    }
    $('risk').hidden = $('horizon').hidden = !['دخل إيجاري','إعادة البيع'].includes(goal);
    $('location').hidden = val('area') !== 'منطقة أخرى';
    $('bedrooms').hidden = ['عقار تجاري أو إداري','أرض','استوديو'].includes(val('kind'));
    $('finish').hidden = val('kind') === 'أرض';
    $('phone').hidden = email();
    $('email').hidden = !email();
    f.phone.disabled = email();
    f.email.disabled = !email();
    $('phoneLabel').textContent = val('channel') === 'واتساب' ? 'رقم واتساب مع مفتاح الدولة' : 'رقم الهاتف مع مفتاح الدولة';
  }
  function groupData() {
    return [
      [['هدف الشراء',val('goal')]],
      [['المنطقة',$('location').hidden ? val('area') : val('otherArea')],['العقار',val('kind')],
       ['غرف النوم',!$('bedrooms').hidden && val('rooms')],['التسليم',!$('finish').hidden && val('finish')],
       ['الأولوية',val('priority')],['تفاصيل',val('notes')]],
      [['الميزانية',money() ? Number(money().replaceAll(',','')).toLocaleString('en-US') + ' ' + val('currency') : 'تُناقش مع المستشار'],
       ['السداد',val('payment')],['الشراء',val('when')],['مدة الاستثمار',!$('horizon').hidden && val('duration')],['تقبّل المخاطر',!$('risk').hidden && val('risk')],['المعاينة',val('visit')]],
      [['الاسم',val('client')],['بلد الإقامة',val('country')],['وسيلة الرد',val('channel')],
       [email() ? 'البريد' : 'الرقم',email() ? val('email') : phone()],['وقت التواصل',val('time')]]
    ].map(group => group.filter(([,value]) => value));
  }
  function review() {
    const groups = groupData();
    message = 'السلام عليكم، أرغب في استشارة من فريق آل ناصر العقارية.\n\n' +
      groups.map(group => group.map(([key,v]) => key + ' — ' + v).join('\n')).join('\n\n');
    $('summary').replaceChildren();
    groups.forEach((group, index) => {
      const row = document.createElement('div');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'تعديل';
      button.setAttribute('aria-label','تعديل ' + stages[index]);
      button.onclick = () => { editing = true; show(index); };
      const description = document.createElement('dl');
      for (const [key, v] of group) {
        const dt = document.createElement('dt');
        dt.textContent = key;
        const dd = document.createElement('dd');
        dd.textContent = v;
        if (key === 'الرقم' || key === 'البريد') dd.dir = 'ltr';
        description.append(dt, dd);
      }
      row.append(description, button);
      $('summary').append(row);
    });
    $('copied').textContent = '';
    $('fallback').hidden = true;
    $('fallback').value = '';
  }
  function clearError() {
    $('error').textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(n => {
      n.removeAttribute('aria-invalid');
      n.removeAttribute('aria-describedby');
    });
  }
  function invalid(field, text) {
    $('error').textContent = text;
    field.setAttribute('aria-invalid','true');
    field.setAttribute('aria-describedby','error');
    field.focus();
    return false;
  }
  function valid(i) {
    if (i === 0 && !val('goal')) return invalid(f.goal[0],'اختاروا الهدف الأقرب إليكم أو خيار طلب المشورة.');
    if (i === 1 && !$('location').hidden && !val('otherArea')) return invalid(f.otherArea,'اكتبوا اسم المنطقة أو اختاروا «لم أحدّد بعد».');
    if (i === 2 && money() && (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(money()) || !Number.isSafeInteger(Number(money().replaceAll(',',''))) || Number(money().replaceAll(',','')) <= 0))
      return invalid(f.budget,'أدخلوا مبلغًا صحيحًا أكبر من صفر، مثل ١٬٠٠٠٬٠٠٠، أو اتركوا المبلغ فارغًا.');
    if (i === 3) {
      if (email()) {
        if (!f.email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email')))
          return invalid(f.email,'يرجى إدخال بريد إلكتروني صالح للرد.');
      } else if (!/^\+[1-9]\d{7,14}$/.test(phone())) {
        return invalid(f.phone,'أدخلوا رقمًا كاملًا يبدأ بعلامة + أو 00 ثم مفتاح الدولة ورقم الهاتف.');
      }
    }
    return true;
  }
  function show(index, focus = true) {
    clearError();
    conditions();
    current = index;
    const final = index === 4;
    if (final) { editing = false; review(); }
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      track[i].classList.toggle('done', i <= index);
    });
    $('back').lastChild.textContent = editing ? ' الخطوة السابقة' : ' السابق';
    $('back').hidden = !index;
    $('send').hidden = !final;
    $('next').hidden = final;
    $('next').firstElementChild.textContent = editing || index === 3 ? 'مراجعة الطلب' : 'التالي';
    $('count').textContent = stages[index] + '  ·  ' + num(index + 1) + ' من ٥';
    $('caption').textContent = captions[index];
    $('scene').src = scenes[index];
    if (focus) {
      panels[index].querySelector('h1').focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  f.phone.addEventListener('blur', () => { f.phone.value = phone(); });
  f.budget.addEventListener('blur', () => {
    const raw = money();
    if (/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)) {
      const total = Number(raw.replaceAll(',',''));
      if (Number.isSafeInteger(total)) f.budget.value = total.toLocaleString('en-US');
    }
  });
  form.addEventListener('input', clearError);
  form.addEventListener('change', () => { clearError(); conditions(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (current === 4 || !valid(current)) return;
    show(editing ? 4 : current + 1);
  });
  $('back').onclick = () => { editing = false; show(Math.max(0,current - 1)); };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(message);
      $('copied').textContent = 'تم النسخ';
    } catch {
      $('fallback').hidden = false;
      $('fallback').value = message;
      $('fallback').focus();
      $('fallback').select();
      $('copied').textContent = 'انسخوا النص المحدّد';
    }
  };
  $('send').onclick = () => {
    if (current !== 4) return;
    for (let i = 0; i < 4; i++) {
      if (!valid(i)) { show(i); valid(i); return; }
    }
    window.open($('directWhatsApp').href + '?text=' + encodeURIComponent(message),'_blank','noopener,noreferrer');
  };
  $('wizard').hidden = false;
  show(0, false);
})();
