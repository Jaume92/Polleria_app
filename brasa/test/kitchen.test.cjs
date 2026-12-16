const {test,beforeEach,afterEach}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Store}=require('../desktop/store.cjs');
const {KitchenServer}=require('../desktop/kitchen-server.cjs');
const D=require('../domain.js');
let store,server,dir,base,auth;
beforeEach(async()=>{dir=fs.mkdtempSync(path.join(os.tmpdir(),'brasa-kitchen-'));store=new Store(path.join(dir,'data.sqlite'));store.mutate('demo');server=new KitchenServer(store,path.join(__dirname,'..'));await server.start(0,'127.0.0.1');base=`http://127.0.0.1:${server.port}`;auth={Authorization:`Bearer ${server.token}`};});
afterEach(async()=>{await server.stop();store.close();fs.rmSync(dir,{recursive:true,force:true});});
const get=()=>fetch(base+'/api/kitchen',{headers:auth}).then(r=>r.json());
const status=p=>fetch(base+'/api/status',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify(p)});
test('Cocina requiere enlace válido y no expone teléfonos, precios, PIN ni clientes',async()=>{
 assert.equal((await fetch(base+'/api/kitchen')).status,401);
 const s=await get();assert.ok(s.orders.length);assert.equal(s.customers,undefined);assert.equal(s.products,undefined);assert.equal(s.security,undefined);
 const o=s.orders[0];assert.equal(o.name,store.state().orders.find(x=>x.id===o.id).name);assert.equal(o.phone,undefined);assert.equal(o.lines[0].price,undefined);assert.ok(o.revision);
});
test('Un pedido del ordenador aparece y cocina actualiza SQLite e historial',async()=>{
 const p=store.state().products[0];store.mutate('order',{name:'Cliente privado',phone:'600123456',date:D.today(),time:'15:00',notes:'Sin sal',lines:[{productId:p.id,name:p.name,qty:2,price:p.price,catalogPrice:p.price,notes:'Salsa aparte'}]});
 const id=store.state().nextOrder-1,o=(await get()).orders.find(o=>o.id===id);assert.equal(o.notes,'Sin sal');assert.equal(o.lines[0].qty,2);
 assert.equal((await status({id,status:3,revision:o.revision})).status,200);
 let updated=store.state().orders.find(o=>o.id===id);assert.equal(updated.status,3);assert.equal(updated.history.at(-1).status,3);
 const revision=(await get()).orders.find(o=>o.id===id).revision;assert.equal((await status({id,status:2,revision})).status,403);assert.equal(store.state().orders.find(o=>o.id===id).status,3);
});
test('Cocina no puede crear, editar ni acceder al código del escritorio; valida los estados',async()=>{
 const o=(await get()).orders.find(o=>o.status===0);const count=store.state().orders.length;
 for(const action of ['order','mutate','backup','owner'])assert.equal((await fetch(base+'/api/'+action,{method:'POST',headers:auth,body:'{}'})).status,403);
 for(const next of [-1,7,1.5,'1'])assert.equal((await status({id:o.id,status:next,revision:o.revision})).status,403);
 assert.equal(store.state().orders.length,count);
 for(const url of ['/desktop/store.cjs','/app.js','/bridge.js','/brasa.sqlite'])assert.equal((await fetch(base+url)).status,404);
});
test('Edición o cancelación en mostrador invalida un botón antiguo de cocina',async()=>{
 const o=(await get()).orders.find(o=>o.status===0);const original=store.state().orders.find(x=>x.id===o.id);
 store.mutate('order',{...original,notes:'Cambio importante de alergia'});
 assert.equal((await status({id:o.id,status:3,revision:o.revision})).status,409);
 const updated=(await get()).orders.find(x=>x.id===o.id);assert.equal(updated.notes,'Cambio importante de alergia');
 store.mutate('status',{id:o.id,status:3});assert.equal((await status({id:o.id,status:3,revision:updated.revision})).status,409);
 assert.equal(store.state().orders.find(x=>x.id===o.id).status,3);
});
test('Rechaza origen ajeno y un reinicio revoca el enlace anterior',async()=>{
 assert.equal((await fetch(base+'/api/kitchen',{headers:{...auth,Origin:'http://otro.example'}})).status,403);
 const old=auth;await server.stop();await server.start(0,'127.0.0.1');base=`http://127.0.0.1:${server.port}`;
 assert.equal((await fetch(base+'/api/kitchen',{headers:old})).status,401);
 auth={Authorization:`Bearer ${server.token}`};assert.ok((await get()).orders.length);
});
test('Cocina solo permite entregar una vez y no reabrir',async()=>{const o=(await get()).orders.find(o=>o.status===0);assert.equal((await status({id:o.id,status:3,revision:o.revision})).status,200);const done=(await get()).orders.find(x=>x.id===o.id);assert.equal((await status({id:o.id,status:0,revision:done.revision})).status,409);assert.equal((await status({id:o.id,status:3,revision:done.revision})).status,409);assert.equal(store.state().orders.find(x=>x.id===o.id).history.at(-1).status,3);});
test('La vinculación persistente sobrevive al cierre y se revoca solo al desactivar',async()=>{
 await server.stop();const config=path.join(dir,'kitchen-connection.json');
 server=new KitchenServer(store,path.join(__dirname,'..'),config);await server.start(0,'127.0.0.1');const token=server.token;
 await server.stop();assert.equal(JSON.parse(fs.readFileSync(config)).enabled,true);
 server=new KitchenServer(store,path.join(__dirname,'..'),config);await server.start(0,'127.0.0.1');assert.equal(server.token,token);
 base=`http://127.0.0.1:${server.port}`;auth={Authorization:`Bearer ${token}`};assert.ok((await get()).orders.length);
 await server.stop({disable:true});assert.equal(JSON.parse(fs.readFileSync(config)).enabled,false);
 server=new KitchenServer(store,path.join(__dirname,'..'),config);await server.resume();assert.equal(server.info().running,false);
 await server.start(0,'127.0.0.1');assert.notEqual(server.token,token);
});
