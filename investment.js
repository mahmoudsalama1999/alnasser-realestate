(() => {
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const names={EGP:'جنيه مصري',QAR:'ريال قطري',SAR:'ريال سعودي',KWD:'دينار كويتي',AED:'درهم إماراتي',USD:'دولار أمريكي',EUR:'يورو'};
const money=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
const num=n=>Number.isFinite(n)?money.format(Math.abs(n)<.005?0:n):'—';
const pc=n=>Number.isFinite(n)?num(n)+'%':'—';
const ar=n=>n.toLocaleString('ar-EG',{useGrouping:false});
const isolate=t=>'\u2066'+t+'\u2069';
const eg=n=>isolate(num(n))+' ج.م.';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const example={name:'شقة للإيجار',price:5000000,area:150,hold:60,use:'monthly',rent:32000,occupied:11,night:3000,occupancy:65,wait:0,
  buyFee:2,legal:0,fit:250000,plan:'cash',down:60,term:10,interest:12,every:3,annualPay:0,financeFee:0,
  other:0,manage:5,fixed:24000,service:12000,tax:0,reserve:0,rentRise:6,expRise:5,repair:0,repairAt:24,
  exitMode:'growth',gain:8,sale:7000000,sellFee:2.5,exitCost:0,discount:10,inflation:6,target:6,currency:'EGP',fxNow:0,fxEnd:0};
const fund={name:'خطة ادخار',initial:500000,add:10000,raise:0,rate:10,length:10,inflation:6,goal:3000000};
const plans={cash:'دفع نقدي',bank:'قرض بنكي',dev:'تقسيط مع المطوّر'};
const uses={monthly:'إيجار شهري',daily:'إيجار يومي',none:'إعادة بيع دون تأجير'};
const labels={
 name:['اسم الدراسة','اكتب اسمًا يميّز العقار أو الخطة في التقرير، دون بيانات شخصية.','text'],
 price:['سعر التعاقد','السعر الكامل للوحدة قبل رسوم الشراء والتجهيز. في تقسيط المطوّر استخدم إجمالي السعر التعاقدي بالأقساط.','money',.01],
 area:['المساحة بالمتر المربع','اختياري. استخدم نفس نوع المساحة في كل الوحدات عند المقارنة.','n',0,1e7],
 hold:['مدة التملّك بالشهور','عدد الأشهر من التعاقد إلى البيع، من شهر إلى ٣٠ سنة. نفترض البيع في نهاية الشهر الأخير بعد تحصيل إيراده وسداد قسطه.','int',1,360],
 use:['طريقة الاستفادة','اختر حساب الإيجار الشهري، أو سعر الليلة، أو الاحتفاظ بالعقار دون تأجير. تبقى تكاليف الملكية قائمة في الحالات الثلاث.',uses],
 rent:['الإيجار الشهري','قيمة شهر مأهول بالكامل قبل خصم مصروفات الإدارة والتشغيل.'],
 occupied:['أشهر الإشغال في السنة','عدد الأشهر التي تحصل عنها على إيجار في سنة كاملة. نوزّع الدخل المتوقع على ١٢ شهرًا لتقدير متوسط السيولة.','n',0,12],
 night:['سعر الليلة','المتوسط المرجّح لسعر الليلة في المواسم المختلفة، قبل عمولات الحجز.'],
 occupancy:['إشغال الليالي ٪','نسبة الليالي المؤجّرة من ٣٦٥ ليلة في السنة. أدخل ٦٠ إذا توقعت تأجير ٦٠٪ منها.','n',0,100],
 wait:['أشهر قبل بدء التأجير','مدة انتظار التسليم أو التجهيز من تاريخ الشراء. لا يوجد دخل أثناء الانتظار، وتظل التكاليف الثابتة والأقساط مستحقة.','int',0,360],
 buyFee:['رسوم الشراء ٪','مجموع نسب السمسرة والرسوم التي تتحملها عند التعاقد من سعر الوحدة. اكتب النسبة الفعلية لاتفاقك.','n',0,100],
 legal:['مبالغ شراء إضافية','أي مبالغ ثابتة مثل الفحص والتسجيل والأتعاب القانونية غير المحتسبة ضمن النسبة.'],
 fit:['التشطيب والتأثيث','تكلفة تجهيز الوحدة والأجهزة والأثاث المدفوعة في البداية. أدخل صفرًا إذا كانت مشمولة في السعر.'],
 plan:['طريقة السداد','الدفع النقدي، أو قرض بقسط شهري ثابت وفائدة على الرصيد، أو سعر تعاقدي موزّع على أقساط مطوّر.',plans],
 down:['المقدّم ٪','النسبة المسدّدة من سعر التعاقد عند البداية. رسوم الشراء والتجهيز تُدفع نقدًا فوقها.','n',0,99.99],
 term:['مدة السداد بالسنوات','عدد سنوات سداد الرصيد من تاريخ التعاقد. إذا بعت مبكرًا نخصم الرصيد المتبقي من حصيلة البيع.','int',1,40],
 interest:['الفائدة الاسمية السنوية ٪','نقسم الفائدة السنوية على ١٢ ونحسبها شهريًا على الرصيد المتناقص بقسط ثابت. لا تستخدم هنا فائدة ثابتة على أصل القرض طوال المدة.','n',0,100],
 every:['تكرار القسط','نفترض سداد القسط في نهاية كل فترة، بدءًا من تاريخ التعاقد.',{1:'شهري',3:'ربع سنوي',6:'نصف سنوي',12:'سنوي'}],
 annualPay:['دفعة إضافية كل سنة','جزء من السعر الإجمالي تدفعه في نهاية كل سنة. نخصمه من رصيد العقد قبل توزيع الباقي على الأقساط الدورية.'],
 financeFee:['مصاريف التمويل الأولية','رسوم إدارية أو مصاريف تمويل تدفع مرة واحدة في البداية.'],
 fixed:['تشغيل وصيانة سنويًا','أعمال الصيانة والتأمين والمرافق التي يتحملها المالك سنويًا. تجنّب احتساب البند نفسه مرتين.'],
 service:['خدمات سنوية','رسوم الكمباوند أو اتحاد الشاغلين السنوية. أدرج الوديعة غير المستردّة مرة واحدة في تكاليف الشراء إن وجدت.'],
 tax:['ضرائب ملكية سنوية','مبلغ الضريبة الدورية الذي تتوقع سداده على الملكية. لا يحسب المختبر ضريبة الدخل تلقائيًا.'],
 reserve:['احتياطي سنوي','المبلغ الذي تقتطعه سنويًا للإحلال والصيانة المستقبلية. يُعامل كمصروف محجوز لا تسترده عند البيع.'],
 other:['إيراد إضافي سنوي','مثل تأجير موقف سيارة أو مخزن. أدخل ما تتوقع تحصيله فعلاً في سنة تشغيل كاملة.'],
 manage:['إدارة وعمولات ٪','نسبة من الدخل المحصّل بما فيه الإيراد الإضافي. تشمل عمولة المنصات إن وجدت.','n',0,99.99],
 rentRise:['نموّ الإيجار سنويًا ٪','نسبة التغيّر في الإيجار والإيراد الإضافي بعد كل ١٢ شهرًا من الشراء، حتى لو بدأ التأجير متأخرًا.','n',-90,60],
 expRise:['نموّ المصروفات ٪','نسبة سنوية للمصاريف الثابتة، بما فيها الضرائب والاحتياطي. تتغيّر عمولة الإدارة مع الإيراد.','n',-90,60],
 repair:['إصلاح استثنائي','مصروف إضافي لمرة واحدة، مثل تجديد المطبخ. لا تُدرجه مرة أخرى في الاحتياطي.'],
 repairAt:['شهر الإصلاح','رقم الشهر من تاريخ التعاقد الذي ستدفع فيه المبلغ. يجب أن يكون قبل البيع أو في شهره.','int',1,360],
 exitMode:['طريقة تقدير سعر البيع','اختر نموًا سنويًا مركّبًا أو أدخل قيمة البيع مباشرة. النسب والأسعار هنا من افتراضاتك.',{growth:'تغيّر سنوي للقيمة',known:'سعر بيع محدّد'}],
 gain:['تغيّر قيمة العقار سنويًا ٪','نطبّق نسبة التغيّر المركبة على سعر التعاقد فقط. يمكن إدخال نسبة سالبة لاختبار انخفاض السعر.','n',-80,60],
 sale:['سعر البيع قبل الخصومات','السعر المحتمل عند نهاية فترة التملّك، قبل رسوم الخروج وتسوية الرصيد.'],
 sellFee:['رسوم البيع ٪','كل العمولات والضرائب النسبية التي تتوقع تحمّلها من سعر البيع. لا توجد نسبة قانونية مفترضة.','n',0,99.99],
 exitCost:['تكلفة تخارج ثابتة','مبالغ ثابتة كرسوم التنازل أو غرامة السداد المبكّر، بخلاف رصيد التمويل.'],
 discount:['عائد البديل سنويًا ٪','العائد السنوي الفعلي الذي تطلبه بدل استثمار أموالك في هذه الصفقة. نستخدمه لخصم التدفقات وللمقارنة مع البديل.','n',0,80],
 inflation:['التضخم السنوي ٪','افتراضك لمعدل ارتفاع الأسعار سنويًا لقياس القوة الشرائية بالجنيه المصري.','n',-20,80],
 target:['العائد الإيجاري المطلوب ٪','صافي دخل سنة تشغيل مستقرة كنسبة من سعر العقار وتجهيزه ورسوم شرائه، قبل التمويل.','n',.01,100],
 currency:['عملة المستثمر','الحساب الأصلي بالجنيه المصري. لاختيار عملة ثانية أدخل سعرَي الصرف بنفسك من غير افتراض أسعار لحظية.',names],
 fxNow:['سعر الصرف اليوم','عدد الجنيهات المصرية اللازمة لشراء وحدة واحدة من عملتك عند البداية.','n',.000001,1e7],
 fxEnd:['سعر الصرف عند البيع','عدد الجنيهات لكل وحدة من عملتك عند الخروج. نوزّع التغيّر بمعدل مركّب ثابت على الشهور.','n',.000001,1e7],
 initial:['رأس المال الأولي','المبلغ المستثمر اليوم بالجنيه المصري. يمكنك البدء من صفر مع إضافات شهرية.'],
 add:['الإضافة الشهرية','مبلغ يُضاف في نهاية كل شهر بعد احتساب عائد الشهر.'],
 raise:['زيادة الادخار سنويًا ٪','نسبة زيادة الدفعة الشهرية مرة كل سنة.','n',0,40],
 rate:['العائد السنوي الفعلي ٪','معدل سنوي بعد أي رسوم تخصّك، نحوله إلى مكافئ شهري ونعيد استثمار العائد. يمكن تجربة خسارة سنوية.','n',-90,60],
 length:['مدة الاستثمار بالسنوات','عدد سنوات الادخار مع إعادة استثمار الأرباح شهريًا.','int',1,40],
 goal:['الهدف المالي','مبلغ اسمي بالجنيه المصري ترغب في الوصول إليه بنهاية المدة.','money',.01]
};
const sections=[
 ['العقار والدخل','name price area hold use rent occupied night occupancy wait'],
 ['تكاليف الشراء','buyFee legal fit'],
 ['التمويل والأقساط','plan down term interest every annualPay financeFee'],
 ['التشغيل والصيانة','fixed service tax reserve other manage rentRise expRise repair repairAt'],
 ['البيع وقيمة المال','exitMode gain sale sellFee exitCost discount inflation target'],
 ['التحويل لعملة أخرى','currency fxNow fxEnd']
];
const wealthSections=[['خطة الادخار','name initial add rate length raise inflation goal']];
const wide='name price hold use wait plan exitMode currency repairAt annualPay financeFee goal length'.split(' ');
const sliders={hold:[1,360,1],occupied:[0,12,.5],occupancy:[0,100,1],down:[0,99,1],length:[1,40,1]};
const blank={...example,name:'عقاري',price:0,area:0,rent:0,occupied:12,night:0,occupancy:0,fit:0,legal:0,buyFee:0,fixed:0,service:0,manage:0,gain:0,sale:0,sellFee:0,discount:0,rentRise:0,expRise:0,inflation:0,interest:0};
let mode='property',draft={...example},wealth={...fund},demo={property:true,savings:true},mGroup=0,period='annual',page=0,chartIndex=0,activeModel,problem=null,chartData,ledgerData,stressData,firstRun=true;
let stressRent=-15,stressSale=-5;
const mobile=matchMedia('(max-width:900px)');
const storage='alnasser.invest.v1';
let saved=[];
const unfinished={property:{},savings:{}};
try{
 const old=JSON.parse(sessionStorage.getItem(storage)||'[]');
 if(Array.isArray(old))saved=old.slice(0,4).filter(x=>x&&Object.keys(example).every(k=>typeof x[k]===typeof example[k]));
 const link=JSON.parse(sessionStorage.getItem('alnasser.quick')||'null');
 sessionStorage.removeItem('alnasser.quick');
 if(link&&link.price>0&&['price','rent','occupied','fixed'].every(k=>Number.isFinite(link[k]))){
   draft={...blank,...link,name:'من الحاسبة السريعة'};demo.property=false;
 }
}catch{}
const input=()=>mode==='savings'?wealth:draft;
const blocks=()=>mode==='savings'?wealthSections:sections;
function visible(k,a){
 if(['rent','occupied'].includes(k))return a.use==='monthly';
 if(['night','occupancy'].includes(k))return a.use==='daily';
 if(['wait','other','manage','rentRise','target'].includes(k))return a.use!=='none';
 if(['term','down','financeFee'].includes(k))return a.plan!=='cash';
 if(['every','annualPay'].includes(k))return a.plan==='dev';
 if(k==='interest')return a.plan==='bank';
 if(k==='gain')return a.exitMode==='growth';
 if(k==='sale')return a.exitMode==='known';
 if(k==='repairAt')return a.repair>0;
 if(k==='fxNow'||k==='fxEnd')return a.currency!=='EGP';
 return true;
}
const dataValue=(k,v)=>typeof labels[k][2]==='object'?labels[k][2][v]:typeof v==='number'?new Intl.NumberFormat('en-US',{maximumFractionDigits:6}).format(v):v;
function field(k,a){
 const [title,,type]=labels[k],v=a[k],sel=typeof type==='object',s=sliders[k];
 const id='v-'+k;
 const control=sel?'<select id="'+id+'">'+Object.entries(type).map(([key,t])=>'<option value="'+key+'" '+(String(v)===key?'selected':'')+'>'+t+'</option>').join('')+'</select>':
 '<input id="'+id+'" type="text" '+(k==='name'?'maxlength="32"':'dir="ltr" inputmode="'+(labels[k][3]<0?'text':'decimal')+'"')+' value="'+esc(unfinished[mode][k]??dataValue(k,v))+'">';
 return '<div class="field '+(wide.includes(k)?'wide':'')+'" data-field="'+k+'" '+(visible(k,a)?'':'hidden')+'><div class="flabel"><label for="'+id+'">'+title+'</label><button type="button" class="help" data-help="'+k+'" aria-label="شرح '+title+'">؟</button></div>'+control+
 (s?'<input type="range" dir="ltr" data-drag="'+k+'" min="'+s[0]+'" max="'+s[1]+'" step="'+s[2]+'" value="'+v+'" aria-label="تعديل '+title+'">':'')+'<small id="err-'+k+'"></small></div>';
}
function build(){
 const a=input();
 $('#inputs').innerHTML=blocks().map(([t,keys],i)=>'<details '+(!i?'open':'')+'><summary><em>'+String(i+1).padStart(2,'0')+'</em>'+t+'</summary><div class="fields">'+keys.split(' ').map(k=>field(k,a)).join('')+'</div></details>').join('');
 $('#save').hidden=mode==='savings';
 $('#settings h2').textContent=mode==='savings'?'مدخلات الخطة':'بيانات الاستثمار';
 $('#settings').scrollTop=0;
 update();
}
function validate(){
 const a=input(),issues={};
 for(const el of all('#inputs [data-field]')){
  const k=el.dataset.field,f=$('#v-'+k);
  const [title,,type,min=0,max=1e12]=labels[k];
  el.hidden=!visible(k,a);
  if(el.hidden)continue;
  if(type==='text')a[k]=f.value.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim()||'دراسة استثمارية';
  else if(typeof type==='object')a[k]=k==='every'?Number(f.value):f.value;
  else{
    const n=f.value.trim()===''&&min===0?0:LabMath.number(f.value);
    if((k==='fxNow'||k==='fxEnd')&&!(n>0))issues[k]='أدخل سعر الصرف بالجنيه لكل وحدة من العملة.';
    else if(!Number.isFinite(n))issues[k]='اكتب رقمًا صحيح التنسيق مثل 25,000 أو 12.5';
    else if(n<min||n>max)issues[k]=min>0&&max>=1e12?'أدخل مبلغًا أكبر من صفر.':'النطاق من '+num(min)+' إلى '+num(max);
    else if(type==='int'&&!Number.isInteger(n))issues[k]='استخدم عددًا صحيحًا.';
    else{a[k]=n;if(sliders[k])el.querySelector('[type=range]').value=n;}
  }
 }
 if(mode==='property'){
  if(a.plan==='dev'&&a.annualPay*a.term>a.price*(1-a.down/100)+1e-6)issues.annualPay='مجموع الدفعات السنوية يتجاوز الرصيد بعد المقدّم.';
  if(a.repair>0&&a.repairAt>a.hold)issues.repairAt='اختر شهرًا داخل مدة التملّك.';
  if(a.use!=='none'&&a.wait>a.hold)issues.wait='مدة الانتظار أطول من فترة التملّك.';
 }
 for(const el of all('#inputs [data-field]')){
  const k=el.dataset.field,f=$('#v-'+k);
  if(issues[k])unfinished[mode][k]=f.value;
  else if(!el.hidden)delete unfinished[mode][k];
  $('#err-'+k).textContent=issues[k]||'';
  f.setAttribute('aria-invalid',String(!!issues[k]));f.setAttribute('aria-describedby','err-'+k);
 }
 problem=Object.keys(issues)[0];
 $('#validation').textContent=problem?'راجع حقل «'+labels[problem][0]+'».':'';
 $('#invalid p').textContent=problem?labels[problem][0]+' · '+issues[problem]:'';
 $('#invalid').hidden=!problem;$('#valid').hidden=!!problem;$('#save').disabled=!!problem;
 exportsEnabled(!problem);
 return !problem;
}
function exportsEnabled(allowed){all('[data-pdf],[data-print]').forEach(el=>el.disabled=!allowed);}
function focusError(){
 edit(true);
 const f=$('#v-'+problem);
 if(f){f.closest('details').open=true;f.focus();f.scrollIntoView({block:'center'});}
}
function term(months){
 if(months===null)return 'خارج المدة';
 if(months===0)return 'اليوم';
 const y=Math.floor(months/12),m=months%12;
 const unit=(n,one,two,many,single)=>n===1?one:n===2?two:ar(n)+' '+(n<=10?many:single);
 return [y?unit(y,'سنة','سنتان','سنوات','سنة'):'',m?unit(m,'شهر','شهران','أشهر','شهرًا'):''].filter(Boolean).join(' و');
}
function groups(a,r,property=mode!=='savings'){
 const rate=(t,n,d)=>[t,pc(n),d],cash=(t,n,d)=>[t,num(n),d],mult=(t,n,d)=>[t,n===null?'—':num(n)+'×',d];
 if(!property)return [['الادخار',[
 cash('قيمة المحفظة',r.balance,'رصيد البداية والإضافات مع إعادة استثمار العائد كل شهر.'),
 cash('إجمالي المساهمات',r.paid,'رأس المال الأولي وجميع إضافاتك الشهرية.'),
 cash('العائد المتراكم',r.profit,'الفرق بين قيمة المحفظة ومجموع ما دفعته.'),
 rate('العائد على المساهمات',r.roi,'إجمالي الربح مقسومًا على مجموع المساهمات دون ترجيح توقيتها.'),
 cash('بقوة شراء اليوم',r.real,'القيمة النهائية مقسومة على معامل التضخم المركّب للمدة.'),
 rate('عائد سنوي بعد التضخم',r.realRate,'نقسم واحدًا زائد العائد السنوي على واحد زائد التضخم، ثم نطرح واحدًا.'),
 cash('الإضافة اللازمة أول شهر',r.need,'ما تحتاج إلى ادخاره شهريًا للوصول لهدفك بافتراض زيادة الإضافة بالنسبة التي اخترتها سنويًا.'),
 ['أول وصول للهدف',term(r.reached),'أول شهر يتجاوز فيه الرصيد هدفك أو يساويه. يمكن للرصيد أن ينخفض بعدها.'],
 cash('فائض أو عجز عن الهدف',r.gap,'رصيد نهاية الخطة ناقص الهدف المالي. الرقم السالب يعني وجود عجز.')
 ]]];
 const short=Math.min(a.hold,12),period=short===12?'السنة الأولى':'أول '+ar(short)+' شهرًا';
 const m=a.use==='monthly'?'الشهري':'لليلة';
 const g=[['النتيجة',[
 cash('الربح بعد البيع',r.profit,'صافي حصيلة البيع مع تدفقات التشغيل بعد الأقساط والإصلاحات، مطروحًا منها المبلغ المدفوع في البداية.'),
 rate('العائد الداخلي السنوي',r.irr,'IRR هو العائد السنوي الفعلي الذي يجعل صافي القيمة الحالية صفرًا. نمتنع عن عرض نسبة واحدة عند تعدّد تغيّر إشارات التدفقات أو غياب حل موثوق.'),
 cash('صافي القيمة الحالية',r.npv,'NPV يخصم التدفقات الشهرية بعائد البديل ثم يطرح دفعتك الأولى. الرقم الموجب يعني أن التدفقات تتجاوز عائد البديل المفترض.'),
 rate('إجمالي العائد على النقد',r.roi,'الربح مقسومًا على مجموع مساهماتك النقدية بما فيها أي عجز شهري صافٍ. نسبة تراكمية طوال الفترة.'),
 mult('مضاعف رأس المال',r.multiple,'مجموع التدفقات الموجبة مقسومًا على مجموع التدفقات السالبة بالقيمة المطلقة. ١٫٥ يعني استرداد جنيه ونصف مقابل كل جنيه.'),
 rate('العائد الداخلي المعدّل',r.mirr,'MIRR يُخصم فيه العجز إلى اليوم وتتراكم المقبوضات إلى نهاية المدة، باستخدام عائد البديل نفسه للتمويل وإعادة الاستثمار.'),
 rate('العائد الداخلي بعد التضخم',r.realIRR,'نعدّل العائد الداخلي السنوي بتغيّر القوة الشرائية باستخدام معدل التضخم المفترض.'),
 cash('الفارق عن البديل عند البيع',r.advantage,'قيمة الفارق في نهاية المدة إذا موّلت أي عجز وأعدت استثمار الفوائض بعائد البديل.'),
 mult('مؤشر الربحية',r.pvRatio,'القيمة الحالية للتدفقات الداخلة مقسومة على القيمة الحالية للمدفوعات الصافية.'),
 cash('ذروة الاحتياج النقدي',r.peak,'أكبر عجز تراكمي قبل البيع، مع الاحتفاظ بالفوائض لسداد المصروفات التالية.'),
 ['الاسترداد من التشغيل',term(r.back),'أول نقطة يبقى بعدها مجموع تدفقات التشغيل بعد الأقساط والإصلاحات كافيًا لتغطية نقد البداية حتى البيع، دون إيراد البيع.'],
 ['الاسترداد المخصوم',term(r.discountBack),'نفس اختبار الاسترداد بعد خصم كل شهر بمعدل البديل.'] ]],
 ['الإيجار',[
 cash('الدخل المحصّل خلال المدة',r.rev,'إيراد الإيجار والإيرادات الأخرى بعد الانتظار والشغور وقبل المصروفات.'),
 cash('مصروفات التشغيل',r.operating,'إجمالي المصاريف الدورية وعمولات الإدارة والاحتياطي خلال فترة التملّك.'),
 cash('صافي التشغيل خلال المدة',r.noiTotal,'NOI هو الإيراد المحصّل ناقص تكاليف التشغيل، قبل خدمة الدين والإصلاح الاستثنائي.'),
 cash('صافي سنة مستقرة',r.stableNet,'إيراد ١٢ شهرًا وفق الإشغال المفترض وأسعار اليوم، بعد المصروفات، من دون فترة الانتظار.'),
 rate('العائد الإيجاري الإجمالي',r.grossYield,'الدخل المحصّل في سنة تشغيل مستقرة قبل المصروفات مقسومًا على سعر الشراء.'),
 rate('معدل الرسملة',r.cap,'صافي تشغيل سنة مستقرة مقسومًا على سعر التعاقد. يفيد في مقارنة العقارات قبل أثر التمويل.'),
 rate('صافي العائد على التكلفة',r.yieldCost,'صافي دخل سنة مستقرة مقسومًا على ثمن الشراء والتجهيز ورسوم التملّك.'),
 rate('نسبة المصروفات',r.expenseRatio,'مصروفات التشغيل مقسومة على الإيراد المحصّل خلال المدة.'),
 mult('مضاعف الدخل',r.yieldMultiple,'سعر التعاقد مقسومًا على الدخل السنوي المستقر قبل التكاليف.'),
 cash('التدفق خلال '+period,r.first.cash,'بعد مصروفات التشغيل والأقساط والإصلاحات وقبل البيع.'),
 rate('العائد النقدي خلال '+period,r.cashYield,'التدفق بعد الأقساط والإصلاحات مقسومًا على ما دفعته عند الشراء. لا نرفع المدد الأقصر من سنة إلى معدل سنوي.'),
 cash('أكبر عجز شهري',-r.minCash,'أكبر مبلغ إضافي تحتاجه في شهر واحد من التشغيل، دون دفعة الشراء أو إيراد البيع.')
 ]],
 ['التمويل',[
 cash('إجمالي تكلفة العقار',r.cost,'السعر ورسوم الشراء والتجهيز دون الفوائد ورسوم التمويل.'),
 cash('النقد المطلوب اليوم',r.equity,'المقدّم أو الثمن النقدي كاملًا، مع تكاليف التملّك والتجهيز ورسوم التمويل.'),
 cash('القيمة الحالية لثمن التعاقد',r.contractPV,'المقدّم والقيمة الحالية لجميع أقساط العقد حتى آخر قسط، بمعدل البديل، دون تكاليف أخرى. تفيد في مقارنة عرض كاش بعرض تقسيط.'),
 cash('رصيد التمويل الأولي',r.principal,'الجزء المؤجّل من سعر التعاقد.'),
 rate('نسبة التمويل للسعر',r.ltv,'أصل التمويل عند التعاقد على سعر الوحدة.'),
 cash('القسط الدوري',r.pmt,a.plan==='dev'?'القسط بحسب تكرار السداد الذي اخترته، قبل أي دفعة سنوية إضافية.':'قسط شهري ثابت يتكوّن من الفائدة وسداد جزء من أصل الدين.'),
 cash('أكبر قسط قبل البيع',r.largestPayment,'أعلى دفعة دورية مع أي دفعات سنوية متزامنة في نفس الشهر، قبل تسوية البيع.'),
 cash('المدفوع من الأقساط',r.debtPaid,'مجموع الدفعات الدورية خلال التملّك بما فيها الفائدة دون الرصيد المسدد عند البيع.'),
 cash('فوائد حتى البيع',r.interestPaid,'مجموع الفوائد البنكية المدفوعة حتى آخر شهر تملّك. لا نفصل الفائدة المضمّنة في سعر المطوّر.'),
 cash('فوائد كامل القرض',r.interestTotal,'فوائد الجدول الأصلي عند الاحتفاظ بالتمويل حتى نهاية مدته.'),
 cash('الرصيد عند البيع',r.debtEnd,'ما ستسدّده للمموّل عند البيع بعد خصم قسط شهر البيع من الرصيد.'),
 mult('تغطية الدين خلال '+period,r.dscr,'DSCR هو صافي التشغيل على الأقساط المستحقة خلال الفترة. أقل من ١ يعني أن دخل التشغيل لا يغطي الأقساط. لا تُحسب النسبة في غياب الأقساط.')
 ]],
 ['السعر والبيع',[
 cash('سعر المتر',r.unitPrice,'سعر التعاقد مقسومًا على المساحة المدخلة.'),
 cash('تكلفة المتر المجهّز',r.unitCost,'السعر ورسوم التملّك والتجهيز مقسومة على المساحة.'),
 cash('سعر البيع المتوقع',r.exitPrice,'سعر البيع الإجمالي في نهاية المدة، وفق مدخلاتك.'),
 rate('تغيّر السعر السنوي المركب',r.annualGain,'معدل نمو سعر الأصل وحده من الشراء إلى البيع، قبل الإيراد والمصروفات.'),
 cash('تكاليف البيع',r.sellCosts,'العمولات والرسوم النسبية والثابتة المفترضة.'),
 cash('صافي متحصلات البيع',r.exitNet,'سعر البيع ناقص تكاليف البيع والرصيد المتبقي من التمويل. قد يتطلّب البيع دفع فرق إضافي.'),
 cash('سعر البيع للتعادل',r.saleFloor,'أقل سعر بيع إجمالي يجعل الربح التراكمي غير سالب بعد التكاليف والسداد، دون خصم زمني.'),
 cash('سعر بيع يحقّق عائد البديل',r.goalSale,'أقل سعر بيع يجعل صافي القيمة الحالية صفرًا على الأقل، مع ثبات التدفقات الأخرى.'),
 ...(a.use==='none'?[]:[
 cash('سقف الشراء للعائد المطلوب',r.targetPrice,'نقسم صافي سنة مستقرة على العائد الإيجاري المطلوب ثم نزيل تكاليف التملّك والتجهيز. هذا سقف حسابي قبل التمويل وليس تقييمًا سوقيًا.'),
 cash('الإيجار '+m+' المستهدف',r.requiredRent,'الإيجار اللازم لتحقيق عائدك الإيجاري المطلوب على تكلفة الشراء والتجهيز، بالإشغال المفترض.'),
 rate('إشغال التعادل التشغيلي',r.cover,'نسبة الإشغال اللازمة لتغطية تكاليف التشغيل وأقساط الفترة الأولى المحوّلة إلى سنة كاملة. تتجاهل الانتظار والإصلاح. أكثر من ١٠٠٪ يعني عجزًا حتى عند الإشغال الكامل.'),
 cash('إيجار التعادل '+m,r.breakRent,'سعر الشهر أو الليلة الذي يغطّي التشغيل والأقساط عند الإشغال المدخل، دون انتظار أو إصلاح استثنائي.')])
 ]]];
 if(r.fx)g.push(['العملة · '+names[a.currency],[
 cash('رأس المال الأولي بالعملة',r.equity/a.fxNow,names[a.currency]+' وفق سعر الصرف عند الشراء.'),
 cash('صافي البيع بالعملة',r.exitNet/a.fxEnd,'صافي حصيلة البيع بعملة المستثمر عند سعر الصرف النهائي.'),
 cash('الربح بعملة المستثمر',r.fx.profit,'نحوّل كل تدفّق شهري بسعره المفترض ثم نجمع النتائج بعملة '+names[a.currency]+'.'),
 rate('العائد الداخلي بالعملة',r.fx.irr,'العائد السنوي الفعلي بعد تحويل كل تدفّق، دون تعديل إضافي للتضخم.'),
 rate('تغيّر سعر العملة مقابل الجنيه',(a.fxEnd/a.fxNow-1)*100,'زيادة السعر تعني أن شراء الوحدة الأجنبية يتطلب جنيهات أكثر.') ]]);
 return g;
}
const sources=[
 ['دليل الإقراض العقاري التجاري · OCC','https://www.occ.gov/publications-and-resources/publications/comptrollers-handbook/files/commercial-real-estate-lending/pub-ch-commercial-real-estate.pdf'],
 ['القيمة الحالية والعائد الداخلي · Microsoft','https://support.microsoft.com/en-au/excel/go-with-the-cash-flow-calculate-npv-and-irr-in-excel'],
 ['حساب الأقساط · Microsoft','https://support.microsoft.com/en-us/excel/functions/pmt-function'],
 ['النمو المركّب · Investor.gov','https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator']
];
function method(a){
 if(mode==='savings')return ['نحوّل العائد السنوي الفعلي إلى معدل شهري مكافئ. نضيف المساهمة في نهاية الشهر بعد احتساب العائد، ونرفعها في بداية كل سنة.','نقيس الهدف بمبلغ اسمي، ونحسب القيمة الحقيقية بخصم التضخم. يفترض النموذج إعادة استثمار العوائد ولا يفرض رسومًا أو ضرائب إضافية.'];
 return [
 'ندفع تكاليف الشراء والتجهيز ورسوم التمويل في البداية. نحتسب الدخل والمصروفات والأقساط في نهاية كل شهر، ثم نبيع بعد آخر قسط في فترة التملّك.',
 'نوزّع الإشغال والإيراد الإضافي بالتساوي. السنة السياحية ٣٦٥ ليلة. تنمو الإيرادات والتكاليف بعد كل ١٢ شهرًا من الشراء. تبدأ التكاليف الثابتة من أول شهر ولو تأخّر الإيجار.',
 'القرض بقسط ثابت وفائدة شهرية على الرصيد المتناقص. سعر المطوّر يشمل جميع أقساطه ودفعاته السنوية. نفترض إمكان تسوية الرصيد عند البيع دون غرامات إلا ما أدخلته.',
 'نخصم التدفقات بمعدل شهري مكافئ لعائد البديل السنوي. نحلّ للعائد الداخلي شهريًا ثم نحوّله إلى سنوي مركّب. عند تعدّد تغيّر الإشارة استخدم القيمة الحالية والعائد المعدّل.',
 'نعرض شرطة عند غياب مدخل لازم أو عدم انطباق المؤشر. يقتصر الحساب على الرسوم والضرائب المدخلة. لا تُقرّب الأرقام إلا للعرض. السنة الأخيرة قد تكون جزئية.',
 ...(a.currency==='EGP'?[]:['تتغيّر قيمة العملة بمعدل شهري مركّب بين سعرَي الصرف المدخلين. لا نتصل بخدمة أسعار أو نخصم رسوم تحويل.'])];
}
function narrative(a,r){
 if(mode==='savings')return [
  r.gap>=0?'تتجاوز الخطة هدفك أو تبلغه.':'تحتاج إلى زيادة الادخار لبلوغ الهدف.',
  'القيمة النهائية تعادل '+eg(r.real)+' بقوة شراء اليوم. للوصول إلى الهدف، ابدأ بإضافة شهرية قدرها '+eg(r.need)+' وفق افتراضات الخطة.'];
 const loss=r.npv<-.005;
 return [Math.abs(r.npv)<.005?'تتعادل الصفقة مع البديل في القيمة الحالية.':(loss?'تقلّ القيمة الحالية عن البديل بمقدار ':'تتفوّق القيمة الحالية على البديل بمقدار ')+eg(Math.abs(r.npv))+'.',
  (r.minCash<0?'أكبر عجز شهري قبل البيع '+eg(-r.minCash)+'. ':'لا يظهر عجز شهري قبل البيع وفق متوسط الإشغال المفترض. ')+
  (r.profit>0&&r.cashTotal<0?'الربح في هذه الحالة يعتمد على حصيلة البيع. ':'')+
  (r.exitNet<0?'ثمن البيع لا يكفي لتسوية الرصيد وتكاليف الخروج. ':'')+
  'أقل سعر بيع يغطّي عائد البديل '+eg(r.goalSale)+'.'];
}
function card([label,value,desc],id,top=false){
 return '<button type="button" class="'+(top?'kpi':'metric')+'" data-explain="'+id+'"><span>'+esc(label)+' <i class="hint">؟</i></span><b dir="'+(/[a-z0-9]/i.test(value)?'ltr':'rtl')+'" class="'+(value.startsWith('-')?'neg':'')+'">'+esc(value)+'</b></button>';
}
let summaryGroups;
function renderMetrics(){
 const [label,g]=summaryGroups[mGroup];
 $('#metricNav').innerHTML=summaryGroups.map(([t],i)=>'<button data-metric="'+i+'" aria-pressed="'+(mGroup===i)+'">'+t+'</button>').join('');
 $('#metricNav').hidden=summaryGroups.length===1;
 $('#metrics').innerHTML=g.map((row,i)=>card(row,mGroup+'-'+i)).join('');
}
function charts(a,r){
 return mode==='savings'?[['قيمة المحفظة','balance',a.initial],['إجمالي المساهمات','paid',a.initial],['العائد المتراكم','growth',0],['بقوة شراء اليوم','real',a.initial]]:
 [['قيمة العقار','market',a.price],['الملكية بعد الدين','stake',a.price-r.principal],['التدفق قبل البيع','cash',0],['رصيد التمويل','debt',r.principal],['التدفق المتراكم','cumulative',-r.equity],['صافي التشغيل','noi',0]];
}
const compact=n=>Math.abs(n)>=1e9?num(n/1e9)+'B':Math.abs(n)>=1e6?num(n/1e6)+'M':Math.abs(n)>=1e3?num(n/1e3)+'K':num(n);
function drawChart(keep=false){
 const a=input(),r=activeModel,opts=charts(a,r);
 const [title,k,start]=opts[chartIndex],data=[start,...r.rows.map(x=>x[k])];
 const n=data.length-1;
 $('#chartStyle').innerHTML=opts.map(([t],j)=>'<option value="'+j+'" '+(j===chartIndex?'selected':'')+'>'+t+'</option>').join('');
 $('#chartTitle').textContent=mode==='savings'?'مسار الادخار':'مسار الاستثمار';
 $('#xStart').textContent='البداية';$('#xEnd').textContent=term(n);
 const w=Math.max(295,$('#plot').clientWidth||590),h=w<480?161:198;
 const top=Math.max(...data,0),bottom=Math.min(...data,0),delta=top-bottom||1;
 let min=bottom-delta*.05,max=top+delta*.05;
 if(bottom===0){min=0;if(!top)max=1;}else if(top===0)max=0;
 if(top>0&&Math.min(...data)>top*.52){const diff=Math.max(top-Math.min(...data),top*.06);min=top-diff*1.13;max=top+.13*diff;}
 const span=max-min,X=i=>62+i*(w-72)/n,Y=v=>h-10-(v-min)*(h-20)/span;
 const points=data.map((v,i)=>[X(i),Y(v)]);
 const line='M'+points.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join('L');
 const axis=Math.max(10,Math.min(h-10,Y(0)));
 let ticks='';
 for(let i=0;i<5;i++){
  const v=max-span*i/4;
  ticks+='<path stroke="#9ab7ac" stroke-width=".65" opacity=".48" stroke-dasharray="3 5" d="M62 '+Y(v)+'H'+(w-10)+'"/><text text-anchor="end" x="55" y="'+(Y(v)+4)+'">'+compact(v)+'</text>';
 }
 $('#plot').innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+title+' من '+num(start)+' إلى '+num(data[n])+'"><defs><linearGradient id="underLine" x2="0" y2="1"><stop stop-color="#f9c78f" stop-opacity=".32"/><stop offset="1" stop-color="#eab582" stop-opacity=".01"/></linearGradient></defs>'+ticks+
 (bottom<0?'<path stroke="#fff" opacity=".6" d="M62 '+axis+'H'+(w-10)+'"/>':'')+
 '<path fill="url(#underLine)" d="'+line+'L'+X(n)+' '+axis+'H62Z"/><path id="trace" stroke="#f9cb99" fill="none" stroke-width="2.8" d="'+line+'"/><g id="marker"><path d="M0 8V'+(h-8)+'" stroke="#ffe2bd" stroke-dasharray="3 3"/><circle r="9" fill="#ffdda733"/><circle r="4.5" fill="#ffe0af" stroke="#805638"/></g></svg>';
 chartData={points,data,title,w};
 const cur=$('#cursor'),i=keep?Math.min(Number(cur.value),n):n;
 cur.max=n;cur.value=i;
 $('#plotKey').textContent='ج.م.  ·  K ألف   M مليون   B مليار';
 $('#chartNote').textContent=k==='market'||k==='stake'?
   (a.exitMode==='known'?'المسار بين سعر الشراء والبيع خطّي للتوضيح فقط.':'القيمة المتوقعة وفق نسبة التغيّر السنوية المدخلة.') :
   (k==='cumulative'?'يشمل دفعة البداية وصافي البيع في آخر شهر.':'');
 point(i);
}
function point(i){
 const {points,data}=chartData;
 const [x,y]=points[i];
 $('#marker').setAttribute('transform','translate('+x+' 0)');
 all('#marker circle').forEach(e=>e.setAttribute('cy',y));
 const text=(i===0?'البداية':'الشهر '+ar(i))+'  ·  '+eg(data[i]);
 $('#cursorText').textContent=text;
 $('#cursor').setAttribute('aria-valuetext',text);$('#cursor').value=i;
}
function table(headers,rows,highlight=-1){
 return '<table><thead><tr>'+headers.map(t=>'<th scope="col">'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((row,i)=>'<tr class="'+(highlight===i?'key':'')+'">'+row.map((v,j)=>j?'<td><bdi dir="'+(/[0-9]/.test(v)?'ltr':'auto')+'">'+esc(v)+'</bdi></td>':'<th scope="row">'+esc(v)+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
}
function stress(a,r){
 if(mode==='savings'){
  const h=['العائد السنوي','الرصيد النهائي','بقيمة اليوم','الفارق عن الهدف'];
  const rows=[Math.max(-95,a.rate-3),a.rate,a.rate+3].map(rate=>{
   const s=LabMath.savings({...a,rate});return [pc(rate),num(s.balance),num(s.real),num(s.gap)];
  });
  return {h,rows,note:'نغيّر العائد بثلاث نقاط مئوية صعودًا وهبوطًا مع ثبات مساهماتك والتضخم.'};
 }
 const h=['الحالة','الربح','القيمة الحالية','العائد الداخلي'];
 const rows=[['ضغط',-10,-10],['الأساس',0,0],['تحسّن',10,10],['اختبارك',stressRent,stressSale]].map(([label,rent,sale])=>{
  const s=label==='الأساس'?r:LabMath.property(a,{rent,sale});
  return [label,num(s.profit),num(s.npv),pc(s.irr)];
 });
 const rented=a.use!=='none';
 return {h,rows,note:'تختبر الحالتان انخفاض '+(rented?'الإيجار وسعر البيع':'سعر البيع')+' أو ارتفاعهما بنسبة ١٠٪ عن الأساس مع ثبات باقي المدخلات. في اختبارك الحالي '+(rented?'تغيّر الإيجار '+pc(stressRent)+' و':'')+'تغيّر البيع '+pc(stressSale)+'.'};
}
function horizon(a,r){
 const points=LabMath.exits(a,r);
 if(!points.length)return null;
 const picked=points.length<=6?points:Array.from({length:6},(_,j)=>points[Math.round(j*(points.length-1)/5)]);
 return {points:picked,h:['التوقيت','ثمن البيع','الدين المتبقّي','صافي البيع','الربح','القيمة الحالية'],
 rows:picked.map(p=>[term(p.i),num(p.market),num(p.debt),num(p.sale),num(p.profit),num(p.npv)]),
 note:'نفترض نفس نموّ السعر وتكاليف الخروج في كل موعد، ونخصم الرصيد بعد آخر قسط. كل موعد بديل مستقل يفترض إمكان البيع في هذا التاريخ.'};
}
let timing;
function renderTiming(a,r){
 timing=mode==='property'?horizon(a,r):null;
 const box=$('#timing');box.hidden=!timing;
 if(!timing)return;
 const magnitude=Math.max(1,...timing.points.map(p=>Math.abs(p.npv)));
 box.innerHTML='<h2>لو بعت قبل نهاية المدة؟</h2><p>صافي القيمة الحالية بالجنيه في مواعيد بيع مختلفة. اختر موعدًا لعرض تفاصيله.</p>'+
 timing.points.map(p=>'<button class="horizon" data-time="'+p.i+'"><span>'+term(p.i)+'</span><span class="track" dir="ltr"><i class="'+(p.npv<0?'loss':'gain')+'" style="width:'+Math.abs(p.npv)*50/magnitude+'%"></i></span><bdi dir="ltr">'+num(p.npv)+'</bdi></button>').join('')+
 '<div id="exitRead" aria-live="polite"></div><p>'+timing.note+'</p>';
 pickTime(a.hold);
}
function pickTime(i){
 const p=timing.points.find(x=>x.i===i);
 all('[data-time]').forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.dataset.time)===i));
 $('#exitRead').textContent='الشهر '+ar(i)+' · ثمن البيع '+eg(p.market)+'، والرصيد المتبقّي '+eg(p.debt)+'. بعد تسوية الدين وتكاليف البيع يتبقّى '+eg(p.sale)+'. حصيلة الاستثمار بعد كل التدفقات '+eg(p.profit)+'.';
}
function showStress(reset=true){
 const a=input(),r=activeModel,s=stress(a,r);stressData=s;
 if(reset){
  const range=(id,t,v)=>'<label>'+t+' <bdi dir="ltr" id="'+id+'Text">'+pc(v)+'</bdi><input type="range" min="-60" max="60" value="'+v+'" id="'+id+'" dir="ltr"></label>';
  $('#stress').innerHTML='<h2>ماذا لو تغيّرت الافتراضات؟</h2><p id="stressNote"></p>'+
    (mode==='property'?'<div class="testVars">'+(a.use==='none'?'':range('stressRent','تغيّر الإيجار',stressRent))+range('stressSale','تغيّر سعر البيع',stressSale)+'</div>':'')+'<div id="scenarios" class="scroller" tabindex="0"></div><p>هذه اختبارات افتراضية لقياس حساسية النتيجة وليست توقّعات للسوق.</p>';
 }
 $('#scenarios').innerHTML=table(s.h,s.rows,1);$('#stressNote').textContent=s.note;
}
function ledger(a,r,period){
 const annual=period==='annual';
 const first=annual?'السنة':'الشهر';
 let data=r[period],keys,head;
 if(period==='debt'){
  data=LabMath.loan(a).schedule;keys=['payment','interest','principalPaid','debt'];head=['القسط','الفائدة','أصل مسدّد','الرصيد'];
 }else if(mode==='savings'){
  keys=['deposit','earned','balance','real'];head=['الإضافات','العائد','الرصيد','بقيمة اليوم'];
 }else{
  keys=['revenue','op','noi','payment','repair','cash','debt','exit','flow','pv','cumulative'];
  head=['الإيراد','التشغيل','صافي التشغيل','الأقساط','الإصلاح','قبل البيع','الرصيد المدين','صافي البيع','صافي التدفق','القيمة الحالية','التراكمي'];
 }
 return {h:[first,...head],rows:data.map((row,i)=>[i+1,...keys.map(k=>row[k])])};
}
function renderLedger(){
 const a=input(),r=activeModel;
 const debt=mode==='property'&&a.plan!=='cash';
 $('[data-period=debt]').hidden=!debt;
 if(!debt&&period==='debt'){period='annual';page=0;}
 all('[data-period]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.period===period));
 const l=ledger(a,r,period);ledgerData=l;
 const count=Math.ceil(l.rows.length/12);page=Math.max(0,Math.min(count-1,page));
 $('#timeline').innerHTML=table(l.h,l.rows.slice(page*12,page*12+12).map(row=>row.map(num)));
 $('#paging').hidden=count<2;
 $('#paging').innerHTML='<button class="link" data-page="-1" '+(page===0?'disabled':'')+'>السابق</button><span>'+ar(page+1)+' من '+ar(count)+'</span><button class="link" data-page="1" '+(page+1>=count?'disabled':'')+'>التالي</button>';
 $('#cashNote').textContent=(period==='debt'?'جدول العقد الكامل قبل أي تسوية مبكرة.':mode==='savings'?'رصيد البداية '+eg(a.initial):'دفعة البداية '+eg(r.equity)+'، محسوبة في التراكمي. '+(a.hold%12&&period==='annual'?'آخر سنة تشمل '+ar(a.hold%12)+' شهرًا.':''))+' القيم بالجنيه المصري.';
}
function update(){
 $('#basis').textContent=(demo[mode]?'مثال افتراضي قابل للتعديل':'مدخلاتك')+' · المبالغ بالجنيه المصري';
 if(mode==='property'&&draft.name==='من الحاسبة السريعة')$('#basis').textContent+=' · نُقلت تكلفة التملّك والتجهيز كسعر واحد. افصل التجهيز عن السعر لو هتحسب نموّ العقار أو التمويل، وراجع مدة التملّك.';
 $('#basis').classList.toggle('demo',demo[mode]);
 if(!validate())return;
 const a=input(),property=mode==='property',r=property?LabMath.property(a):LabMath.savings(a);
 activeModel=r;summaryGroups=groups(a,r);
 if(mGroup>=summaryGroups.length)mGroup=0;
 $('#tag').textContent=a.name+(demo[mode]?' · مثال افتراضي':'');
 $('#term').textContent=term(r.rows.length);
 const ids=property?[0,1,2]:[0,1,3];
 $('#highlights').innerHTML=ids.map((i,index)=>{
  const row=summaryGroups[0][1][i].slice();
  if(!index)row[0]+=' (ج.م.)';
  return card(row,'0-'+i,true);
 }).join('');
 const [title,text]=narrative(a,r);
 $('#insight').innerHTML='<strong>'+esc(title)+'</strong><p>'+esc(text)+'</p>';
 drawChart();renderMetrics();renderTiming(a,r);showStress();renderLedger();
 $('#method div').innerHTML=method(a).map(t=>'<p>'+esc(t)+'</p>').join('')+'<h3>مراجع طرق الحساب</h3>'+sources.map(([t,url])=>'<p><a target="_blank" rel="noopener noreferrer" href="'+url+'">'+t+'</a></p>').join('');
}
function storeList(){
 $('#savedCount').textContent=ar(saved.length);
 try{sessionStorage.setItem(storage,JSON.stringify(saved));return true;}catch{return false;}
}
function compareData(){
 const entries=saved.map(a=>({a,r:LabMath.property(a)}));
 const getters=[
 ['سعر التعاقد',({a})=>num(a.price)],['مدة التملّك',({a})=>term(a.hold)],['نوع السداد',({a})=>plans[a.plan]],
 ['النقد الأولي',({r})=>num(r.equity)],['ذروة الاحتياج النقدي',({r})=>num(r.peak)],['سعر المتر',({r})=>num(r.unitPrice)],
 ['صافي سنة مستقرة',({r})=>num(r.stableNet)],['عائد الإيجار على التكلفة',({r})=>pc(r.yieldCost)],
 ['رصيد التمويل عند البيع',({r})=>num(r.debtEnd)],['صافي حصيلة البيع',({r})=>num(r.exitNet)],
 ['إجمالي الربح',({r})=>num(r.profit)],['العائد على النقد',({r})=>pc(r.roi)],['العائد الداخلي',({r})=>pc(r.irr)],
 ['العائد الداخلي المعدّل',({r})=>pc(r.mirr)],['معدل الخصم',({a})=>pc(a.discount)],['صافي القيمة الحالية',({r})=>num(r.npv)]
 ];
 const same=saved.every(x=>x.hold===saved[0].hold&&x.discount===saved[0].discount);
 return {h:['المؤشر',...saved.map(x=>x.name)],rows:getters.map(([t,fn])=>[t,...entries.map(fn)]),
 note:!same?'تختلف المدة أو عوائد البديل. وحّد الافتراضات قبل مقارنة الأرباح والقيمة الحالية.':'قارن رأس المال المطلوب والعائد والمخاطر معًا. جميع القيم المالية بالجنيه المصري.'};
}
function renderCompare(){
 storeList();exportsEnabled(saved.length>0);
 const c=compareData();
 $('#comparison').innerHTML='<div class="compareBox"><div class="row"><h2>الفرص المحفوظة</h2><button class="primary" data-mode="property">تحليل عقار</button></div><p>احفظ حتى أربع دراسات خلال جلسة التبويب الحالية. حمّل تقريرك قبل إغلاقها.</p>'+
 (saved.length?'<div class="scroller" tabindex="0">'+table(c.h,c.rows,15).replace('</tbody>','<tr><th>الخيارات</th>'+saved.map((_,i)=>'<td><button class="link" data-load="'+i+'">فتح</button><button class="link" data-delete="'+i+'">حذف</button></td>').join('')+'</tr></tbody>')+'</div><p>'+c.note+'</p>':'<p>من «تحليل العقار» اختر «أضف للمقارنة»، ثم غيّر الأرقام وأضف فرصة ثانية.</p>')+'</div>';
}
function edit(on,scroll=true){
 $('#workspace').classList.toggle('editing',on);
 $('#edit').setAttribute('aria-pressed',on);$('#see').setAttribute('aria-pressed',!on);
 if(scroll&&mobile.matches)$('#workspace').scrollIntoView({block:'start'});
 if(!on&&activeModel&&!problem)drawChart();
}
function changeMode(next){
 mode=next;mGroup=0;chartIndex=0;period='annual';page=0;problem=null;
 all('nav [data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 $('#workspace').hidden=mode==='compare';$('#comparison').hidden=mode!=='compare';
 $('#introText').textContent=mode==='property'?'اختبر قرار الشراء من أول دفعة حتى يوم البيع.':mode==='savings'?'احسب نموّ مدّخراتك والمبلغ الشهري اللازم لهدفك.':'قارن السيولة والعائد وقيمة البيع في مكان واحد.';
 $('.end p').textContent=mode==='compare'?'يشمل التقرير المقارنة وبيانات كل دراسة محفوظة.':'يشمل التقرير المدخلات والرسوم والنتائج والجداول السنوية.';
 if(mode==='compare')renderCompare();
 else{build();edit(false,false);}
 if(!firstRun)window.scrollTo({top:0,behavior:'instant'});
 firstRun=false;
}
let noticeTimer;
function notify(text){
 clearTimeout(noticeTimer);$('#notice').textContent=text;$('#notice').hidden=false;
 noticeTimer=setTimeout(()=>$('#notice').hidden=true,3700);
}
function explain(title,html){
 $('#dialogTitle').textContent=title;$('#explain').innerHTML=html;
 if(!$('#dialog').open)$('#dialog').showModal();
 $('#dialog').scrollTop=0;
}
function confirmAction(title,text,action){
 explain(title,'<p>'+esc(text)+'</p><button class="primary" id="agree">تأكيد</button><button class="link" id="cancel">إلغاء</button>');
 $('#agree').onclick=()=>{$('#dialog').close();action();};$('#cancel').onclick=()=>$('#dialog').close();
}
function guide(){
 const lists=mode==='compare'?groups(example,LabMath.property(example),true):summaryGroups;
 explain('دليل المستثمر','<p>ابدأ بمثال جاهز، أو اختر «مسح القيم» لإدخال بياناتك. كل علامة استفهام تشرح الحقل المجاور. راجع جميع الافتراضات قبل الاعتماد على النتائج، بما فيها الأرقام التي لم تغيّرها في المثال. يقبل المختبر الأرقام العربية والإنجليزية.</p>'+
 '<p>قارن الدخل بعد الأقساط بقدرتك على تغطية العجز. اختبر انخفاض الإيجار وسعر البيع قبل الاعتماد على السيناريو الأساسي. استخدم نفس المدة ومعدل الخصم عند مقارنة الفرص.</p>'+
 '<p>إذا غيّرت التمويل إلى تقسيط، أدخل كامل ثمن التعاقد والمقدّم والدفعات السنوية. أمّا في القرض البنكي فأدخل الفائدة السنوية على الرصيد المتناقص.</p>'+
 (lists||[]).map(([t,rows])=>'<details><summary>'+t+'</summary>'+rows.map(([key,,d])=>'<p><b>'+esc(key)+'</b><br>'+esc(d)+'</p>').join('')+'</details>').join(''));
}
function toFile(blob,name){
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
}
function exportCsv(){
 const l=ledgerData;
 const lines=[l.h,...l.rows.map(row=>row.map(n=>Math.round(n*100)/100))];
 toFile(new Blob(['\uFEFF'+lines.map(row=>row.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'AlNasser-'+mode+'-'+period+'.csv');
}
function reportData(){
 if(mode==='compare')return {mode,comp:compareData(),studies:saved.map(a=>({name:a.name,lines:inputLines(a)}))};
 const a=input(),r=activeModel,annual=ledger(a,r,'annual');
 const indices=mode==='property'?[0,1,3,4,5,6,8,9]:[0,1,2,3,4];
 const trim=row=>indices.map(i=>row[i]);
 return {mode,name:a.name,currency:names[a.currency],demo:demo[mode],duration:term(r.rows.length),summary:summaryGroups,lines:inputLines(a),
   narrative:narrative(a,r),method:method(a),stress:stressData,timing,
   bridge:mode==='property'?[['تكلفة البداية',num(-r.equity)],['دخل التأجير والإيرادات',num(r.rev)],['التشغيل والاحتياطي',num(-r.operating)],['الأقساط حتى البيع',num(-r.debtPaid)],['الإصلاحات الاستثنائية',num(-r.repairPaid)],['صافي حصيلة البيع',num(r.exitNet)],['الربح بعد البيع',num(r.profit)]]:null,
   chart:chartData.data.slice(),chartTitle:chartData.title,
   annual:{h:trim(annual.h),rows:annual.rows.map(row=>trim(row).map(num))},
   details:mode==='property'?['دفعة البداية '+eg(r.equity),'سعر البيع '+eg(r.exitPrice),'رصيد الدين '+eg(r.debtEnd),'صافي البيع '+eg(r.exitNet)]:['البداية '+eg(a.initial),'الهدف '+eg(a.goal),'قيمة النهاية '+eg(r.balance)]};
}
function inputLines(a){
 const bs=mode==='savings'?wealthSections:sections;
 return bs.flatMap(([t,keys])=>keys.split(' ').filter(k=>visible(k,a)&&k!=='name').map(k=>[labels[k][0],String(dataValue(k,a[k]))]));
}
let making=false;
async function output(print){
 if(making||problem||mode==='compare'&&!saved.length)return;
 making=true;
 try{
  exportsEnabled(false);notify('جارٍ إعداد التقرير…');
  const data=reportData();
  const pdf=await LabReport.build(data,$('#mark'),print);
  $('#notice').hidden=true;
  if(print){
    const holder=$('#papers');holder.replaceChildren(...pdf);
    document.body.classList.add('printing');window.print();
  }else toFile(pdf,'AlNasser-'+data.mode+'-'+new Date().toISOString().slice(0,10)+'.pdf');
 }catch(e){console.error(e);notify('تعذّر إعداد الملف. تحقّق من تحميل الشعار والخطوط وأعد المحاولة.');}
 finally{making=false;exportsEnabled(mode==='compare'?saved.length>0:!problem);}
}
window.addEventListener('afterprint',()=>{document.body.classList.remove('printing');$('#papers').replaceChildren();});
$('#inputs').addEventListener('submit',e=>e.preventDefault());
$('#inputs').addEventListener('input',e=>{
 const f=e.target;
 if(f.id==='v-currency'&&f.value!==draft.currency){
  delete unfinished.property.fxNow;delete unfinished.property.fxEnd;
  for(const key of ['fxNow','fxEnd']){draft[key]=0;$('#v-'+key).value='';}
 }
 if(f.dataset.drag)$('#v-'+f.dataset.drag).value=f.value;
 demo[mode]=false;update();
});
$('#inputs').addEventListener('focusout',e=>{
 const k=e.target.id.slice(2);
 if(labels[k]&&k!=='name'&&e.target.tagName==='INPUT'&&e.target.getAttribute('aria-invalid')==='false')e.target.value=dataValue(k,input()[k]);
});
$('#cursor').oninput=e=>point(Number(e.target.value));
$('#plot').addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'||e.buttons)touchPlot(e);
});
function touchPlot(e){
 const r=$('#plot').getBoundingClientRect();
 point(Math.round(Math.max(0,Math.min(1,(e.clientX-r.left-62)/(r.width-72)))*(chartData.data.length-1)));
}
$('#plot').onpointerdown=touchPlot;
$('#chartStyle').onchange=e=>{chartIndex=Number(e.target.value);drawChart(true);};
$('#stress').oninput=e=>{
 if(e.target.id==='stressRent')stressRent=Number(e.target.value);else stressSale=Number(e.target.value);
 $('#'+e.target.id+'Text').textContent=pc(Number(e.target.value));showStress(false);
};
$('#inputs').addEventListener('toggle',e=>{
 if(e.target.open&&e.target.tagName==='DETAILS'&&document.activeElement===e.target.firstElementChild){
   e.target.scrollIntoView({block:'nearest'});
 }
},true);
$('#edit').onclick=()=>edit(true);$('#see').onclick=()=>problem?focusError():edit(false);
$('#fix').onclick=focusError;
$('#save').onclick=()=>{
 if(!validate())return focusError();
 if(saved.length>=4)return notify('المقارنة ممتلئة. احذف إحدى الدراسات لإضافة أخرى.');
 let name=draft.name,n=2;
 while(saved.some(item=>item.name===name))name=draft.name+' · '+ar(n++);
 saved.push({...draft,name});const kept=storeList();
 notify(kept?'أُضيفت الدراسة. افتح «المقارنة» لمراجعتها.':'أُضيفت حتى مغادرة هذه الصفحة فقط.');
};
for(const reset of [true,false]){
 $(reset?'#reset':'#sample').onclick=()=>confirmAction(reset?'مسح القيم':'تحميل مثال افتراضي','ستتغيّر مدخلات الدراسة الحالية فقط. تبقى المقارنات المحفوظة كما هي.',()=>{
  if(mode==='property')draft={...(reset?blank:example)};
  else wealth=reset?{...fund,name:'خطتي',initial:0,add:0,rate:0,inflation:0,goal:0}:{...fund};
  unfinished[mode]={};demo[mode]=!reset;stressRent=-15;stressSale=-5;
  mGroup=chartIndex=page=0;period='annual';build();edit(true);
 });
}
$('#guide').onclick=guide;$('#close').onclick=()=>$('#dialog').close();
$('#csv').onclick=exportCsv;
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const d=btn.dataset;
 if(d.mode)changeMode(d.mode);
 if(d.time)pickTime(Number(d.time));
 if(d.help){const [t,info]=labels[d.help];explain(t,'<p>'+esc(info)+'</p>');}
 if(d.explain){
  const [i,j]=d.explain.split('-').map(Number),[key,val,info]=summaryGroups[i][1][j];
  explain(key,'<p><strong><bdi>'+esc(val)+'</bdi></strong></p><p>'+esc(info)+'</p>');
 }
 if('metric'in d){mGroup=Number(d.metric);renderMetrics();$('[data-metric="'+mGroup+'"]').focus({preventScroll:true});}
 if(d.period){period=d.period;page=0;renderLedger();$('#timeline').scrollLeft=0;}
 if(d.page){page+=Number(d.page);renderLedger();}
 if('delete'in d)confirmAction('إزالة الدراسة','سيُحذف هذا العمود من المقارنة.',()=>{saved.splice(Number(d.delete),1);renderCompare();});
 if('load'in d)confirmAction('فتح الدراسة','ستحلّ هذه النسخة محل المدخلات الحالية، وتبقى النسخة المحفوظة كما هي.',()=>{draft={...saved[Number(d.load)]};unfinished.property={};demo.property=false;changeMode('property');});
 if('pdf'in d||'print'in d)output('print'in d);
});
if('ResizeObserver'in window)new ResizeObserver(entries=>{
 if(entries[0].contentRect.width>0&&mode!=='compare'&&activeModel&&!problem&&Math.abs(entries[0].contentRect.width-chartData.w)>1)drawChart(true);
}).observe($('#plot'));
storeList();changeMode('property');
})();
