const D=require('../domain.js');
const seed=require('./demo-state.json');
const dateKey=date=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const shiftDate=(key,days)=>{const d=new Date(key+'T12:00:00');d.setDate(d.getDate()+days);return dateKey(d);};
const shiftStamp=(stamp,days)=>{const d=new Date(stamp);d.setDate(d.getDate()+days);return d.toISOString();};
function initialiseDemo(store,today=D.today()){
 let s=store.state();
 if(!s.products.length&&!s.orders.length){store.save(structuredClone(seed));s=store.state();}
 const anchor=store.settingsRaw().demoDateAnchor||seed.orders.map(o=>o.date).sort().at(-1);
 const days=Math.round((Date.parse(today+'T12:00:00Z')-Date.parse(anchor+'T12:00:00Z'))/86400000);
 if(days){for(const o of s.orders){if(!o.demo)continue;o.date=shiftDate(o.date,days);o.created=shiftStamp(o.created,days);for(const h of o.history)h.at=shiftStamp(h.at,days);for(const a of o.audit)a.at=shiftStamp(a.at,days);}store.save(s);}
 store.putMeta('demoDateAnchor',today);
}
module.exports={initialiseDemo};
