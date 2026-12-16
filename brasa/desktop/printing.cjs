function printOptions(settings,printers,heightMm){
 if(settings.usePrinter!==true)return null;
 const connection=settings.printerConnection||'usb';
 if(!['usb','bluetooth'].includes(connection))throw Error('Selecciona USB o Bluetooth en Configuración.');
 const isBluetooth=p=>/bluetooth|\bBT\b/i.test(p.name);
 const candidates=printers.filter(p=>connection==='bluetooth'?isBluetooth(p):!isBluetooth(p));
 const name=connection==='bluetooth'?settings.bluetoothPrinterName:settings.printerName;
 const selected=name?candidates.find(p=>p.name===name):candidates.find(p=>/POS.?58|HOIN/i.test(p.name));
 if(!selected)throw Error(`No se encuentra la impresora de tickets por ${connection==='bluetooth'?'Bluetooth':'USB'}. Revisa la conexión y selecciónala en Configuración.`);
 return {silent:true,deviceName:selected.name,color:false,printBackground:true,margins:{marginType:'none'},pageSize:{width:58000,height:Math.ceil(heightMm*1000)}};
}
async function sendTicket(settings,printers,webContents,heightMm){
 const options=printOptions(settings,printers,heightMm);
 if(!options)return {skipped:true,reason:'Impresora desactivada en Configuración.'};
 return new Promise((resolve,reject)=>webContents.print(options,(success,reason)=>success?resolve(true):reject(Error(reason||'No se pudo enviar el ticket a la impresora.'))));
}
module.exports={printOptions,sendTicket};
