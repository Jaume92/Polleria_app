const {execFile}=require('node:child_process');const fs=require('node:fs');const path=require('node:path');
const {printOptions}=require('./printing.cjs');
const clean=s=>String(s??'').replace(/[\x00-\x1f\x7f]/g,' ').replace(/€/g,'EUR').replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^\x20-\xff]/g,'?');
function wrap(text,width=32){const rows=[];let line='';for(const word of clean(text).split(/\s+/)){if(!word)continue;if(line.length+word.length+(line?1:0)>width){if(line)rows.push(line);line='';}let rest=word;while(rest.length>width){rows.push(rest.slice(0,width));rest=rest.slice(width);}line+=(line?' ':'')+rest;}if(line)rows.push(line);return rows.join('\n');}
const amount=n=>(n/100).toFixed(2).replace('.',',')+' EUR';
function thermalReceipt(order,settings){return require('../receipt.js').thermal(order,settings);}
async function sendThermalTicket(order,settings,printers){
 const options=printOptions(settings,printers,100);if(!options)return {skipped:true,reason:'Impresora desactivada en Configuración.'};
 const bytes=thermalReceipt(order,settings);const script=fs.readFileSync(path.join(__dirname,'raw-print.ps1'),'utf8');
 return new Promise((resolve,reject)=>{const child=execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:15000,maxBuffer:65536},(error,stdout,stderr)=>{if(error)return reject(Error('No se pudo imprimir: '+(stderr.trim()||error.message)));try{resolve({printed:true,...JSON.parse(stdout)});}catch{reject(Error('No se ha confirmado el envío del ticket.'));}});child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify({printer:options.deviceName,data:bytes.toString('base64')}));});
}
module.exports={thermalReceipt,sendThermalTicket,wrap};
