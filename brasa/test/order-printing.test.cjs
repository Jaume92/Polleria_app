const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {Store}=require('../desktop/store.cjs');const {mutateAndPrint}=require('../desktop/order-service.cjs');const D=require('../domain.js');
async function fixture(fn){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bp-auto-print-'));const store=new Store(path.join(dir,'test.sqlite'));try{store.mutate('product',{name:'Pollo',price:1150,category:'Pollos'});const product=store.state().products[0];const draft={name:'Prueba',phone:'',date:D.today(),time:'13:30',notes:'',lines:[{productId:product.id,name:product.name,price:product.price,catalogPrice:product.price,qty:1,notes:''}]};await fn(store,draft);}finally{store.close();fs.rmSync(dir,{recursive:true,force:true});}}
test('Guardar pedido nuevo con Sí imprime una vez después de guardar y editar no reimprime',()=>fixture(async(store,draft)=>{
 store.mutate('settings',{usePrinter:true,printerConnection:'bluetooth'});let calls=0;const io={getPrinters:async()=>[{name:'HOIN H58 Bluetooth'}],print:async(order,settings)=>{calls++;assert.ok(store.state().orders.some(o=>o.id===order.id));assert.equal(settings.printerConnection,'bluetooth');return {printed:true,jobId:7};}};
 const result=await mutateAndPrint(store,'order',draft,io);assert.equal(calls,1);assert.equal(result.printResult.printed,true);assert.equal(result.orders.length,1);
 const edited=await mutateAndPrint(store,'order',{...draft,id:result.orders[0].id,notes:'Cambiar nota'},io);assert.equal(calls,1);assert.equal(edited.printResult,null);
}));
test('Guardar pedido con No no consulta ni usa ninguna impresora',()=>fixture(async(store,draft)=>{
 const result=await mutateAndPrint(store,'order',draft,{getPrinters:async()=>{throw Error('No debe consultar');},print:async()=>{throw Error('No debe imprimir');}});assert.equal(result.orders.length,1);assert.equal(result.printError,'');assert.equal(result.printResult,null);
}));
test('Si falla Bluetooth, el pedido queda guardado y puede reimprimirse sin duplicarlo',()=>fixture(async(store,draft)=>{
 store.mutate('settings',{usePrinter:true});const result=await mutateAndPrint(store,'order',draft,{getPrinters:async()=>[],print:async()=>{throw Error('Bluetooth desconectado');}});assert.equal(result.orders.length,1);assert.equal(store.state().orders.length,1);assert.equal(result.printError,'Bluetooth desconectado');assert.equal(result.printResult,null);
}));
