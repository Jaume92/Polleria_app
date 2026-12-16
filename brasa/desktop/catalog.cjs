const fs=require('node:fs');
const path=require('node:path');
const D=require('../domain.js');
const catalog=require('./buenprovecho-catalog.json');
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');

// Apply the supplied menu once. Later edits by the owner are never overwritten.
function applyCatalog(store){
 if(store.settingsRaw().catalogVersion===catalog.id)return {applied:false};
 const before=store.state();const next=structuredClone(before);
 for(const p of catalog.products)if(!D.categories.includes(p.category)||!Number.isSafeInteger(p.price)||p.price<0)throw Error('Carta no válida.');
 const folder=path.join(path.dirname(store.filename),'backups');fs.mkdirSync(folder,{recursive:true});
 const backup=path.join(folder,`BRASA-antes-carta-${Date.now()}.sqlite`);
 store.db.exec("VACUUM INTO '"+backup.replace(/'/g,"''")+"'");
 // Preserve old products for historical orders, but the sales screen shows this menu only.
 next.products.forEach(p=>{p.active=false;});
 const used=new Set();
 catalog.products.forEach((item,position)=>{
  const names=new Set([item.name,...(item.aliases||[])].map(normalize));
  const candidates=next.products.filter(p=>!used.has(p.id)&&names.has(normalize(p.name)));
  const p=candidates.find(p=>normalize(p.name)===normalize(item.name))||candidates[0]||{id:next.nextProduct++,description:'',image:'chicken'};
  if(!next.products.includes(p))next.products.push(p);
  Object.assign(p,{name:item.name,price:item.price,category:item.category,active:true,demo:false,position});used.add(p.id);
 });
 const protectedFields=s=>JSON.stringify({orders:s.orders,customers:s.customers,nextOrder:s.nextOrder,nextCustomer:s.nextCustomer,settings:s.settings});
 if(protectedFields(next)!==protectedFields(before))throw Error('La carta no debe modificar pedidos ni clientes.');
 store.save(next);
 store.putMeta('catalogVersion',catalog.id);
 const after=store.state();
 if(after.products.filter(p=>p.active).length!==catalog.products.length||protectedFields(after)!==protectedFields(before))throw Error('No se pudo verificar la carta.');
 return {applied:true,products:catalog.products.length,backup};
}
function ensureDefaultBag(store){
 if(store.settingsRaw().defaultBagConfigured)return;
 const state=store.state();let bag=state.products.find(p=>normalize(p.name)==='bolsa');
 if(!bag){bag={id:state.nextProduct++,name:'Bolsa',price:10,category:'Otros',active:true,demo:false,description:'Bolsa de entrega',image:'',position:state.products.length};state.products.push(bag);store.save(state);}
 store.putMeta('defaultBagConfigured',true);
}
module.exports={applyCatalog,ensureDefaultBag};
