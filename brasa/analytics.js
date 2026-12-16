(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./domain.js'));else root.BrasaAnalytics=factory(root.BrasaDomain);})(typeof globalThis!=='undefined'?globalThis:this,function(D){
 'use strict';
 const day=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 function shift(date,n){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return day(d);}
 const sum=rows=>rows.reduce((n,o)=>n+D.total(o),0);
 function rankProducts(rows){const products=new Map();for(const o of rows)for(const l of o.lines){if(l.name.trim().toLowerCase()==='bolsa')continue;const key=l.name.trim().toLocaleLowerCase('es');const p=products.get(key)||{name:l.name,qty:0,sales:0};p.qty+=l.qty;p.sales+=l.price*l.qty;products.set(key,p);}return [...products.values()].sort((a,b)=>b.qty-a.qty||b.sales-a.sales||a.name.localeCompare(b.name,'es'));}
 function compare(current,previous){return {amount:current-previous,percent:previous?((current-previous)/previous*100):null};}
 function deliveredAt(o){const entries=(o.history||[]).filter(h=>h.status===3&&Number.isFinite(Date.parse(h.at)));return entries.length?new Date(entries[entries.length-1].at):null;}
 function build(orders,{date=D.today(),period=7,includeDemo=false,now=new Date()}={}){
  period=[7,30,90].includes(period)?period:7;
  const all=orders.filter(o=>!o.legacyExcluded&&(includeDemo||!o.demo)),yesterday=shift(date,-1),from=shift(date,1-period),previousFrom=shift(from,-period),previousEnd=shift(from,-1);
  const daily=all.filter(o=>o.date===date),prior=all.filter(o=>o.date===yesterday),done=daily.filter(o=>o.status===3),priorDone=prior.filter(o=>o.status===3),active=daily.filter(D.isActive),lost=[];
  const sales=sum(done),previous=sum(priorDone),rows=all.filter(o=>o.date>=from&&o.date<=date),completed=rows.filter(o=>o.status===3),periodSales=sum(completed),oldSales=sum(all.filter(o=>o.date>=previousFrom&&o.date<=previousEnd&&o.status===3));
  let sameHour=null;
  if(date===day(now)){
   const cutoff=new Date(yesterday+'T00:00:00');cutoff.setHours(now.getHours(),now.getMinutes(),now.getSeconds(),now.getMilliseconds());
   const measured=(list,end)=>sum(list.filter(o=>{const at=deliveredAt(o);return at&&at<=end;}));
   const missing=[...done,...priorDone].filter(o=>!deliveredAt(o)).length;
   const current=measured(done,now),previous=measured(priorDone,cutoff);
   sameHour={current,previous,missing,...compare(current,previous),time:now.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})};
  }
  const history=all.filter(o=>o.status===3),slots=new Map();
  for(const o of daily.filter(o=>D.isActive(o)||o.status===3)){const match=/^(\d{2}):(\d{2})$/.exec(o.time||'');if(!match)continue;const minutes=Number(match[1])*60+Math.floor(Number(match[2])/30)*30;slots.set(minutes,(slots.get(minutes)||0)+1);}
  const busiest=[...slots].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];
  const clock=n=>`${String(Math.floor(n/60)%24).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
  const count=Math.min(period,period>30?12:period),points=[];
  for(let i=0;i<count;i++){const a=shift(from,Math.floor(i*period/count)),b=shift(from,Math.floor((i+1)*period/count)),pa=shift(a,-period),pb=shift(b,-period);points.push({date:a,current:sum(completed.filter(o=>o.date>=a&&o.date<b)),previous:sum(all.filter(o=>o.status===3&&o.date>=pa&&o.date<pb))});}
  const slotKeys=[...new Set([780,810,840,870,900,930,...slots.keys()])].sort((a,b)=>a-b);
  return {date,yesterday,from,previousFrom,previousEnd,sales,previous,change:compare(sales,previous),delivered:done.length,average:done.length?Math.round(sales/done.length):0,pending:sum(active),pendingCount:active.length,lost:sum(lost),lostCount:lost.length,expected:sales+sum(active),sameHour,busiest:busiest?{label:`${clock(busiest[0])}–${clock(busiest[0]+30)}`,count:busiest[1]}:null,periodSales,oldSales,periodChange:compare(periodSales,oldSales),periodCount:completed.length,products:rankProducts(completed),historySales:sum(history),historyCount:history.length,topProducts:rankProducts(history).slice(0,10),slots:slotKeys.map(minutes=>({label:clock(minutes),count:slots.get(minutes)||0})),points};
 }
 return {build,shift,compare};
});
