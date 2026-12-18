// Money is in EGP, time in months. Keep full precision until presentation.
const LabMath = (() => {
  'use strict';
  const sum = (a,key) => a.reduce((v,r)=>v+r[key],0);
  const ratio = (a,b) => b>0 ? a/b : null;
  const pct = (a,b) => b>0 ? 100*a/b : null;
  const factor = rate => 1+rate/100;
  const clean = n => Math.abs(n)<1e-7 ? 0 : n;
  function number(text) {
    const raw=String(text).trim().replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632)
      .replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/٫/g,'.').replace(/−/g,'-')
      .replace(/[٬،\u00a0\u202f ]/g,',');
    if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,6})?$/.test(raw)) return NaN;
    return Number(raw.replace(/,/g,''));
  }
  function npv(flows,rate){
    const m=factor(rate)**(1/12);
    return clean(flows.reduceRight((p,v)=>p/m+v,0));
  }
  // With more than one change of sign a single quoted IRR could be misleading.
  function irr(flows){
    let changes=0,prev=0;
    for(const v of flows) {
      if(Math.abs(v)<1e-7)continue;
      if(prev && Math.sign(v)!==prev)changes++;
      prev=Math.sign(v);
    }
    if(changes!==1 || prev!==1)return null;
    // Solve for log(1 + monthly return). Evaluate negative rates in reverse
    // units (future value) to avoid large powers for long horizons.
    const value=x=>x>=0 ? flows.reduceRight((a,v)=>a*Math.exp(-x)+v,0)
                           : flows.reduce((a,v)=>a*Math.exp(x)+v,0);
    let lo=-6,hi=6;
    if(value(lo)<=0||value(hi)>=0)return null;
    for(let i=0;i<85;i++) {
      const mid=(lo+hi)/2;
      if(value(mid)>0)lo=mid;else hi=mid;
    }
    const result=100*Math.expm1(6*(lo+hi));
    return result<=-99.995 || result>1e8 ? null : clean(result);
  }
  function returns(flows,rate,inflate){
    const term=flows.length-1;
    let paid=0,received=0,pvPaid=0,fvReceived=0;
    flows.forEach((v,i)=>{
      if(v<0){paid-=v;pvPaid-=v/factor(rate)**(i/12);}
      else{received+=v;fvReceived+=v*factor(rate)**((term-i)/12);}
    });
    const profit=clean(received-paid);
    const value=npv(flows,rate),internal=irr(flows);
    return {paid,received,profit,roi:pct(profit,paid),multiple:ratio(received,paid),
      npv:value,irr:internal,mirr:pvPaid>0&&fvReceived>0 ? clean(100*((fvReceived/pvPaid)**(12/term)-1)) : null,
      realIRR:internal===null?null:100*(factor(internal)/factor(inflate)-1),
      advantage:value*factor(rate)**(term/12),pvRatio:pvPaid>0?1+value/pvPaid:null};
  }
  function loan(a){
    const bank=a.plan==='bank', dev=a.plan==='dev';
    const principal=bank||dev?a.price*(1-a.down/100):0;
    const count=principal>0?a.term*12:0, freq=dev?a.every:1;
    const r=bank?a.interest/1200:0;
    const extra=dev?a.annualPay:0;
    const pmt=!count?0:r ? principal*r/-Math.expm1(-count*Math.log1p(r)):
      (principal-extra*a.term)/(count/freq);
    let debt=principal,interestTotal=0,contractPV=a.price-principal;
    const schedule=[];
    for(let i=1;i<=count;i++){
      const interest=debt*r;
      const due=(i%freq===0?pmt:0)+(i%12===0?extra:0);
      const principalPaid=i===count?debt:Math.min(debt,Math.max(0,due-interest));
      debt=clean(debt-principalPaid);
      interestTotal+=interest;
      const payment=principalPaid+interest;
      contractPV+=payment/factor(a.discount)**(i/12);
      schedule.push({payment,principalPaid,interest,debt});
    }
    return {principal,pmt,schedule,interestTotal,contractPV};
  }
  function group(rows) {
    const years=[];
    for(let i=0;i<rows.length;i+=12){
      const part=rows.slice(i,i+12), y={...part.at(-1),year:i/12+1};
      for(const k of ['revenue','op','noi','payment','interest','principalPaid','repair','cash','flow','pv','exit','deposit','earned']){
        if(k in y)y[k]=sum(part,k);
      }
      years.push(y);
    }
    return years;
  }
  function property(a,shock={}){
    const {principal,pmt,schedule,interestTotal,contractPV}=loan(a);
    const fees=a.price*a.buyFee/100+a.legal;
    const cost=a.price+fees+a.fit;
    const financeFee=a.plan==='cash'?0:a.financeFee;
    const equity=cost-principal+financeFee;
    const years=a.hold/12;
    const full=a.use==='monthly'?12*a.rent:a.use==='daily'?365*a.night:0;
    const occupancy=a.use==='monthly'?a.occupied/12:a.use==='daily'?a.occupancy/100:0;
    const baseRent=full*Math.min(1,Math.max(0,occupancy+(shock.fill||0)/100))*factor(shock.rent||0);
    const ancillary=a.use==='none'?0:a.other;
    const mgmt=a.use==='none'?0:a.manage/100;
    const fixed=(a.fixed+a.service+a.tax+a.reserve)*factor(shock.expense||0);
    const disposal=a.sellFee/100;
    const exitPrice=(a.exitMode==='known'?a.sale:a.price*factor(a.gain)**years)*factor(shock.sale||0);
    const sellCosts=exitPrice*disposal+a.exitCost;
    const debtEnd=schedule[a.hold-1]?.debt||0;
    const exitNet=exitPrice-sellCosts-debtEnd;
    const flows=[-equity],rows=[];
    let account=-equity,present=-equity,peak=equity,back=null,discountBack=null;
    let minCash=0,largestPayment=0;
    for(let i=1;i<=a.hold;i++){
      const y=Math.floor((i-1)/12);
      const revenue=i<=a.wait?0:(baseRent+ancillary)/12*factor(a.rentRise)**y;
      const op=fixed/12*factor(a.expRise)**y+revenue*mgmt;
      const noi=clean(revenue-op);
      const {payment,interest,principalPaid,debt}=schedule[i-1]||{payment:0,interest:0,principalPaid:0,debt:0};
      const repair=i===a.repairAt?a.repair:0;
      const cash=clean(noi-payment-repair);
      account=clean(account+cash);
      peak=Math.max(peak,-account);minCash=Math.min(minCash,cash);largestPayment=Math.max(largestPayment,payment);
      const discount=factor(a.discount)**(i/12);
      present=clean(present+cash/discount);
      if(account<0)back=null;else if(back===null)back=i;
      if(present<0)discountBack=null;else if(discountBack===null)discountBack=i;
      const exit=i===a.hold?exitNet:0;
      const flow=clean(cash+exit);
      const market=a.exitMode==='known'?a.price+(a.sale-a.price)*i/a.hold:a.price*factor(a.gain)**(i/12);
      flows.push(flow);
      rows.push({i,revenue,op,noi,payment,interest,principalPaid,debt,repair,cash,exit,flow,
        pv:flow/discount,account,cumulative:account+exit,market,stake:market-debt});
    }
    const total=returns(flows,a.discount,a.inflation);
    const annual=group(rows),first=annual[0];
    const firstDebt=first.payment;
    const stableNet=(baseRent+ancillary)*(1-mgmt)-fixed;
    const required=(fixed+firstDebt*12/Math.min(a.hold,12))/(1-mgmt)-ancillary;
    const unitNeed=Math.max(0,required);
    const rev=sum(rows,'revenue'),operating=sum(rows,'op');
    const fxFlows=a.currency==='EGP'?null:flows.map((v,i)=>v/(a.fxNow*(a.fxEnd/a.fxNow)**(i/a.hold)));
    const fx=fxFlows?returns(fxFlows,a.discount,0):null;
    const targetPrice=((stableNet/(a.target/100))-a.fit-a.legal)/factor(a.buyFee);
    const pvBeforeSale=total.npv-exitNet/factor(a.discount)**years;
    return {...total,rows,annual,flows,fx,fees,cost,equity,principal,pmt,interestTotal,contractPV,
      first,stableNet,rev,operating,exitPrice,exitNet,sellCosts,debtEnd,back,discountBack,peak,minCash,largestPayment,
      unitPrice:ratio(a.price,a.area),unitCost:ratio(cost,a.area),ltv:pct(principal,a.price),
      grossYield:pct(baseRent+ancillary,a.price),cap:pct(stableNet,a.price),yieldCost:pct(stableNet,cost),
      cashYield:pct(first.cash,equity),dscr:ratio(first.noi,firstDebt),cover:pct(unitNeed,full),
      breakRent:a.use==='monthly'?ratio(unitNeed,a.occupied):a.use==='daily'?ratio(unitNeed,365*occupancy):null,
      interestPaid:sum(rows,'interest'),debtPaid:sum(rows,'payment'),cashTotal:sum(rows,'cash'),
      noiTotal:sum(rows,'noi'),repairPaid:sum(rows,'repair'),targetPrice:targetPrice>0?targetPrice:null,
      requiredRent:ratio(Math.max(0,(cost*a.target/100+fixed)/(1-mgmt)-ancillary),a.use==='monthly'?a.occupied:a.use==='daily'?365*occupancy:0),
      saleFloor:Math.max(0,(debtEnd+a.exitCost-account)/(1-disposal)),
      goalSale:Math.max(0,(debtEnd+a.exitCost-pvBeforeSale*factor(a.discount)**years)/(1-disposal)),
      yieldMultiple:ratio(a.price,baseRent+ancillary),expenseRatio:pct(operating,rev),
      realSale:exitNet/factor(a.inflation)**years,annualGain:100*((exitPrice/a.price)**(1/years)-1)};
  }
  // Model an exit after that month's scheduled payment. Never extrapolate
  // a user-specified terminal price backwards to an earlier sale.
  function exits(a,model){
    if(a.exitMode!=='growth'||a.hold<2)return [];
    const checkpoints=a.hold<=12?[Math.floor(a.hold/2),a.hold]:
      model.annual.map(y=>y.i);
    return checkpoints.map(i=>{
      const row=model.rows[i-1];
      const sale=row.market*(1-a.sellFee/100)-a.exitCost-row.debt;
      const flows=model.flows.slice(0,i);
      flows.push(row.cash+sale);
      return {i,debt:row.debt,market:row.market,sale,profit:clean(row.account+sale),npv:npv(flows,a.discount)};
    });
  }
  function savings(a){
    const rate=factor(a.rate)**(1/12)-1;
    let balance=a.initial,paid=balance,unit=0,reached=balance>=a.goal?0:null;
    const rows=[];
    for(let i=1;i<=a.length*12;i++){
      const increase=factor(a.raise)**Math.floor((i-1)/12);
      const deposit=a.add*increase,earned=balance*rate;
      unit=unit*(1+rate)+increase;
      paid+=deposit;balance+=earned+deposit;
      rows.push({i,balance,paid,earned,deposit,growth:balance-paid,real:balance/factor(a.inflation)**(i/12)});
      if(reached===null && balance>=a.goal)reached=i;
    }
    return {balance,paid,profit:balance-paid,reached,rows,annual:group(rows),real:rows.at(-1).real,
      need:Math.max(0,(a.goal-a.initial*factor(a.rate)**a.length)/unit),gap:balance-a.goal,
      realRate:100*(factor(a.rate)/factor(a.inflation)-1),roi:pct(balance-paid,paid)};
  }
  return {number,property,loan,savings,returns,npv,irr,exits};
})();
if(typeof module!=='undefined')module.exports=LabMath;
