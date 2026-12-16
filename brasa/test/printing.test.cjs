const {test}=require('node:test');const assert=require('node:assert/strict');const {printOptions,sendTicket}=require('../desktop/printing.cjs');
test('No desactiva toda impresión física, incluso si se invoca directamente el servicio',async()=>{
 let calls=0;const web={print:()=>calls++};for(const flag of [false,undefined,'false','true',0]){assert.equal(printOptions({usePrinter:flag},[],100),null);assert.equal((await sendTicket({usePrinter:flag},[],web,100)).skipped,true);}assert.equal(calls,0);
});
test('Sí imprime solo en la HOIN seleccionada y nunca cae en la impresora de oficina',async()=>{
 const printers=[{name:'Oficina',isDefault:true},{name:'POS-58-Series'}];let options;
 assert.equal(await sendTicket({usePrinter:true,printerName:'POS-58-Series'},printers,{print:(o,callback)=>{options=o;callback(true);}},120),true);
 assert.equal(options.deviceName,'POS-58-Series');assert.equal(options.silent,true);assert.equal(options.pageSize.width,58000);
 assert.throws(()=>printOptions({usePrinter:true,printerName:'HOIN desconectada'},printers,100),/No se encuentra/);
 assert.throws(()=>printOptions({usePrinter:true},[{name:'Oficina',isDefault:true}],100),/No se encuentra/);
});
test('USB y Bluetooth seleccionan colas distintas y no cambian de conexión si falta una',()=>{
 const printers=[{name:'POS-58-Series'},{name:'HOIN H58 Bluetooth'}];
 assert.equal(printOptions({usePrinter:true,printerConnection:'usb'},printers,100).deviceName,'POS-58-Series');
 assert.equal(printOptions({usePrinter:true,printerConnection:'bluetooth'},printers,100).deviceName,'HOIN H58 Bluetooth');
 assert.throws(()=>printOptions({usePrinter:true,printerConnection:'bluetooth'},[printers[0]],100),/Bluetooth/);
 assert.throws(()=>printOptions({usePrinter:true,printerConnection:'usb',printerName:printers[1].name},printers,100),/USB/);
 assert.equal(printOptions({usePrinter:false,printerConnection:'bluetooth'},printers,100),null);
});
