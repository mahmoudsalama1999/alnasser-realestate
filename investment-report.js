// Generate A4 pages in the browser. Use the same artwork for print and download,
// so Arabic shaping is independent of the recipient's fonts and PDF reader.
const LabReport=(()=>{
 'use strict';
 function pdf(images,width,height){
  const chunks=[],offsets=[0],encode=new TextEncoder();
  let pos=0;
  function put(v){
   if(typeof v==='string')v=encode.encode(v);
   chunks.push(v);pos+=v.byteLength;
  }
  function object(id,desc,stream){
   offsets[id]=pos;put(id+' 0 obj\n<< '+desc+(stream?' /Length '+stream.length:'')+' >>\n');
   if(stream){put('stream\n');put(stream);put('\nendstream\n');}
   put('endobj\n');
  }
  put('%PDF-1.4\n%âãÏÓ\n');
  object(1,'/Type /Catalog /Pages 2 0 R');
  object(2,'/Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+']');
  images.forEach((bytes,i)=>{
   const k=3+i*3;
   object(k,'/Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(k+1)+' 0 R >> >> /Contents '+(k+2)+' 0 R');
   object(k+1,'/Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',bytes);
   object(k+2,'',encode.encode('q\n595 0 0 842 0 0 cm\n/Im Do\nQ\n'));
  });
  const start=pos;
  put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const offset of offsets.slice(1))put(String(offset).padStart(10,'0')+' 00000 n \n');
  put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
 }
 async function build(d,mark,print){
  await Promise.all([mark.decode(),...['600 32px Reem','600 18px Plex','400 18px Plex'].map(f=>document.fonts.load(f,'عقار 123'))]);
  const canvas=document.createElement('canvas'),W=840,H=1188,scale=2;
  canvas.width=W*scale;canvas.height=H*scale;
  const c=canvas.getContext('2d',{alpha:false}),pages=[];
  c.scale(scale,scale);
  const ink='#0e3b33',deep='#092f29',cream='#faf8f2',gold='#efbf8f',clay='#88491f',muted='#46635b',rule='#d2dacf';
  const date=new Date().toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'});
  const number=v=>v.toLocaleString('en-US',{maximumFractionDigits:2});
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function text(t,x,y,size=18,color=ink,width=740,weight=400,align='right',font='Plex'){
   c.font=weight+' '+size+'px '+font+',sans-serif';c.textAlign=align;c.fillStyle=color;
   c.direction=/[\u0600-\u06ff]/.test(t)?'rtl':'ltr';c.fillText(String(t),x,y,width);
  }
  function paragraph(s,y,size=18,max=738,x=790,color=muted){
   let ln='';
   c.font='400 '+size+'px Plex,sans-serif';
   for(const word of s.split(' ')){
    if(ln&&c.measureText(ln+' '+word).width>max){
     text(ln,x,y,size,color,max);ln='';y+=size+8;
    }
    ln+=(ln?' ':'')+word;
   }
   text(ln,x,y,size,color,max);return y+size+8;
  }
  function start(title,name=d.name){
   rect(0,0,W,H,cream);rect(0,0,W,130,ink);rect(0,127,W,3,gold);
   c.drawImage(mark,696,24,94,83);rect(671,28,1,72,'#53766b');
   text('آل ناصر العقارية   /   مختبر الاستثمار',645,48,17,gold,420,600);
   text(title,645,94,30,cream,430,600,'right','Reem');
   text(date,50,49,16,cream,170,400,'left');
   text('القيم بالجنيه المصري ما لم يُذكر غير ذلك',50,90,13,cream,185,400,'left');
   text(name||'مقارنة الفرص العقارية',790,173,22,ink,480,600);
   text(d.duration?(d.demo?'مثال افتراضي   ·   ':'مدة الدراسة   ·   ')+d.duration:'دراسات محفوظة',50,173,17,clay,240,600,'left');
   rect(50,191,740,1,rule);
  }
  function finish(){
   rect(50,1110,740,1,rule);
   text('تقديرات مبنية على الافتراضات الموضّحة، ولا تمثّل ضمانًا للعائد أو تقييمًا معتمدًا.',790,1143,15,muted,540);
   text('alnasserrealestate.com',50,1143,15,ink,177,600,'left');
   rect(50,1168,42,3,clay);text(String(pages.length+1).padStart(2,'0'),105,1174,15,clay,50,600,'left');
   const uri=canvas.toDataURL('image/jpeg',.94);
   if(print){const img=new Image();img.src=uri;pages.push(img);}
   else{
    const str=atob(uri.split(',')[1]),buf=new Uint8Array(str.length);
    for(let i=0;i<buf.length;i++)buf[i]=str.charCodeAt(i);
    pages.push(buf);
   }
  }
  function title(t,y){
   rect(784,y-17,6,21,clay);text(t,770,y,22,ink,715,600,'right','Reem');
  }
  function pairs(rows,y,h=47){
   rows.forEach(([key,v],i)=>{
    const r=i%2===0?790:405,ty=y+Math.floor(i/2)*h;
    rect(r-355,ty+h-2,355,1,rule);
    text(key,r,ty+h*.64,16,muted,199);
    text(v,r-355,ty+h*.64,17,ink,146,600,'left');
   });
   return y+Math.ceil(rows.length/2)*h;
  }
  function grid(headers,rows,y,h=45,emph=-1,first=158){
   let gap=(740-first)/(headers.length-1);
   [headers,...rows].forEach((row,i)=>{
    const bold=i===0||i===emph+1;
    rect(50,y,740,h,i===0?ink:i===emph+1?'#f1dfcb':i%2?'#eef1ea':'#ffffff');
    row.forEach((s,j)=>{
     const right=790-(j?first+(j-1)*gap:0),width=j?gap:first;
     text(s,right-width/2,y+h*.64,headers.length>6?14:16,i===0?cream:ink,width-12,bold||!j?600:400,'center');
    });y+=h;
   });
   return y;
  }
  function assumptions(study){
   start('افتراضات الدراسة',study.name);
   const y=pairs(study.lines,209,Math.min(53,Math.floor(823/Math.ceil(study.lines.length/2))));
   paragraph('تُطبّق النسب والرسوم وفق هذه المدخلات فقط. راجع تفاصيل التعاقد والتشغيل وأسعار الصرف قبل اتخاذ قرارك.',y+36,16);
   finish();
  }
  function plot(){
   const v=d.chart,top=Math.max(...v),base=Math.min(...v),span=top-base||1;
   rect(50,351,740,274,deep);
   text(d.chartTitle,763,395,21,gold,340,600);
   text('من البداية حتى نهاية المدة',76,393,15,cream,260,400,'left');
   const X=i=>245+i/(v.length-1)*515,Y=n=>top===base?502:564-(n-base)/span*130;
   for(const n of (top===base?[top]:[base,base+span/2,top])){
    rect(245,Y(n),515,1,'#45645e');text(number(n),226,Y(n)+5,15,cream,150);
   }
   if(top>0&&base<0)rect(245,Y(0),515,1,cream);
   c.beginPath();v.forEach((n,i)=>c.lineTo(X(i),Y(n)));c.lineWidth=3;c.strokeStyle=gold;c.stroke();
   for(const i of [0,v.length-1]){c.beginPath();c.arc(X(i),Y(v[i]),5,0,Math.PI*2);c.fillStyle=gold;c.fill();}
   text('البداية',245,602,16,cream,160,400,'center');text(d.duration,761,602,16,cream,190);
  }
  if(d.mode==='compare'){
   start('مقارنة العقارات');
   const y=grid(d.comp.h,d.comp.rows,218,46,15,198);
   paragraph(d.comp.note,y+41);finish();
   d.studies.forEach(assumptions);
  }else{
   const saving=d.mode==='savings';
   start(saving?'خطة نموّ رأس المال':'دراسة استثمار عقاري');
   (saving?[0,1,3]:[0,1,2]).forEach((k,i)=>{
    const [key,v]=d.summary[0][1][k],x=790-i*251;
    text(key,x,245,17,muted,225,600);text(v,x,296,31,ink,231,600);
    rect(x-228,317,228,2,'#dabb94');
   });
   plot();
   text(d.narrative[0],790,670,22,ink,740,600);
   paragraph(d.narrative[1],705,17);
   title('اختبار الحساسية',802);
   const y=grid(d.stress.h,d.stress.rows,822,39,1);
   paragraph(d.stress.note,y+30,16);finish();
   if(saving){
    start('تفاصيل خطة الادخار');title('المدخلات',246);pairs(d.lines,263);
    title('النتائج',507);pairs(d.summary[0][1],527);
    title('طريقة الحساب',838);
    d.method.reduce((v,s)=>paragraph(s,v,17)+10,885);finish();
   }else{
    if(d.timing){
     start('توقيت البيع وتكوين الربح');
     title('ماذا يتغيّر إذا بعت مبكّرًا؟',241);
     let t=grid(d.timing.h,d.timing.rows,267,49,d.timing.rows.length-1,121);
     paragraph(d.timing.note,t+33,16);
     title('من الدفعة الأولى إلى صافي الربح في نهاية المدة',727);
     pairs(d.bridge.slice(0,6),751,59);
     rect(50,956,740,74,ink);
     text(d.bridge[6][0],766,1002,22,cream,300,600);
     text(d.bridge[6][1],73,1002,26,gold,406,600,'left');
     paragraph('القيم السالبة مدفوعات. صافي حصيلة البيع يخصم تكاليف الخروج والرصيد المتبقي من ثمن البيع.',1066,16);
     finish();
    }
    assumptions(d);
    for(let i=0;i<4;i+=2){
     start(i?'التمويل وسعر الخروج':'العائد والتشغيل');
     for(let j=0;j<2;j++){
      const [t,items]=d.summary[i+j],y=240+445*j;
      title(t,y);pairs(items,y+17,48);
      paragraph(items[i===0?(j===0?2:3):(j===0?2:6)][2],y+343,16);
     }
     finish();
    }
   }
   const n=d.annual.rows.length,perPage=Math.ceil(n/Math.ceil(n/18));
   for(let i=0;i<n;i+=perPage){
    start('التدفقات السنوية');const rows=d.annual.rows.slice(i,i+perPage);
    const y=grid(d.annual.h,rows,219,Math.min(61,Math.floor(747/(rows.length+1))),-1,59);
    paragraph(saving?'يبدأ الجدول بعد إيداع رأس المال الأولي. العائد هو ما أضافه الاستثمار إلى الرصيد خلال السنة.':'قبل البيع هو صافي التشغيل بعد الأقساط والإصلاحات. نضيف إليه حصيلة البيع بعد خصم المصروفات والدين في الفترة الأخيرة. لا يتضمّن الجدول دفعة البداية. وقد تكون السنة الأخيرة جزئية.',y+33,16);
    if(y<846)pairs(d.details.map(t=>[t.slice(0,t.indexOf('\u2066')),t.slice(t.indexOf('\u2066'))]),y+121,46);
    finish();
   }
   if(!saving){
    start('منهجية التحليل');
    let y=245;
    if(d.summary[4]){title('النتائج بعملة المستثمر · '+d.currency,y);y=pairs(d.summary[4][1],y+15)+58;}
    title('كيف نقرأ النتائج؟',y);y+=48;
    for(const line of d.method){y=paragraph(line,y,17,702,755)+12;}
    rect(50,y+5,740,1,rule);
    paragraph('قارن عائدك الفعلي بتكلفة البديل، وتحقّق من قدرتك على تغطية العجز الشهري حتى موعد البيع. اختبر سعر خروج أقل وإشغالًا أضعف قبل الالتزام.',y+48,17,740,790,ink);
    finish();
   }
  }
  const {width,height}=canvas;
  canvas.width=canvas.height=0;
  if(print){await Promise.all(pages.map(im=>im.decode()));return pages;}
  return pdf(pages,width,height);
 }
 return {build};
})();
