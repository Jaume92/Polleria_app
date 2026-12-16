const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Store}=require('../desktop/store.cjs');const {applyCatalog}=require('../desktop/catalog.cjs');
const menu=require('../desktop/buenprovecho-catalog.json');
test('La carta contiene los 27 precios, conserva pedidos y PIN y no pisa ediciones posteriores',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'buenprovecho-carta-'));const store=new Store(path.join(folder,'test.sqlite'));
 try{
  store.mutate('demo');store.setPin('5827');const before=store.state(),pin=store.settingsRaw().pin;
  const r=applyCatalog(store);assert.ok(fs.existsSync(r.backup));const after=store.state();
  assert.deepEqual(after.orders,before.orders);assert.deepEqual(after.customers,before.customers);assert.deepEqual(store.settingsRaw().pin,pin);
  const active=after.products.filter(p=>p.active).sort((a,b)=>a.position-b.position);
  assert.equal(active.length,27);assert.deepEqual(active.map(({name,price,category})=>({name,price,category})),menu.products.map(({name,price,category})=>({name,price,category})));
  assert.ok(active.every(p=>!p.demo));const chicken=active[0];store.mutate('product',{...chicken,price:1175});assert.equal(applyCatalog(store).applied,false);assert.equal(store.state().products.find(p=>p.id===chicken.id).price,1175);
 }finally{store.close();fs.rmSync(folder,{recursive:true,force:true});}
});
