const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const {Store}=require('../desktop/store.cjs');
test('Eliminar un producto sin pedidos lo borra y no reutiliza su identificador',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'bp-delete-'));const store=new Store(path.join(folder,'test.sqlite'));
 try{store.mutate('product',{name:'Prueba temporal',price:100,category:'Otros'});const s=store.state(),id=s.products[0].id;store.mutate('deleteProduct',{id});assert.equal(store.state().products.length,0);assert.equal(store.state().nextProduct,s.nextProduct);assert.throws(()=>store.mutate('deleteProduct',{id}),/No existe/);}finally{store.close();fs.rmSync(folder,{recursive:true,force:true});}
});
test('Eliminar un producto usado lo retira de venta y conserva pedidos, precios, historial y tickets',()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'bp-archive-'));const store=new Store(path.join(folder,'test.sqlite'));
 try{store.mutate('demo');const before=store.state(),id=before.orders[0].lines[0].productId;const next=store.mutate('deleteProduct',{id});assert.equal(next.products.find(p=>p.id===id).active,false);assert.deepEqual(next.orders,before.orders);assert.deepEqual(next.customers,before.customers);assert.equal(store.db.prepare('PRAGMA foreign_key_check').all().length,0);}finally{store.close();fs.rmSync(folder,{recursive:true,force:true});}
});
