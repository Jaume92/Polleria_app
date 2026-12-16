const {test}=require('node:test');const assert=require('node:assert/strict');const {thermalReceipt,sendThermalTicket,wrap}=require('../desktop/thermal-receipt.cjs');
test('Ticket térmico incluye pedido, bolsa, precios exactos y notas sin permitir comandos dentro del texto',()=>{
 const order={id:1093,name:'Prueba\x1b@',date:'2026-10-30',time:'13:23',phone:'123',notes:'Salsa aparte',lines:[{name:'Bolsa',qty:1,price:10},{name:'1/2 pollo',qty:1,price:650}]};
 const raw=thermalReceipt(order,{business:'BRASA',ticketPrice:true,ticketPhone:false});const text=new TextDecoder('windows-1252').decode(raw);assert.ok(text.includes('Nº pedido: 1093'));assert.ok(text.includes('Bolsa'));assert.ok(text.includes('6,60 €'));assert.ok(text.includes('30/10/2026 13:23'));assert.ok(text.includes('Salsa aparte'));assert.ok(!text.includes('TELEFONO'));assert.equal(text.split('\x1b@').length,2);assert.ok(text.endsWith('\n\n\n\n'));
});
test('Líneas de 32 caracteres y precio oculto respetan la configuración del ticket',()=>{
 assert.ok(wrap('Producto '+('a'.repeat(90))).split('\n').every(l=>l.length<=32));const raw=thermalReceipt({id:1,name:'Ana',date:'2026-10-30',time:'13:00',lines:[{qty:1,name:'Pollo',price:1150}]},{ticketPrice:false});assert.ok(!raw.toString().includes('EUR'));
});
test('Impresora en No impide también el envío térmico directo',async()=>{assert.equal((await sendThermalTicket(null,{usePrinter:false},[])).skipped,true);});
