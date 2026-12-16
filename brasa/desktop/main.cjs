const {app,BrowserWindow,ipcMain,dialog,shell}=require('electron');
const path=require('node:path');const fs=require('node:fs');const {pathToFileURL}=require('node:url');
const {Store}=require('./store.cjs');
const {KitchenServer}=require('./kitchen-server.cjs');
const {ensureDefaultBag}=require('./catalog.cjs');
const {initialiseDemo}=require('./demo-data.cjs');
const {sendThermalTicket}=require('./thermal-receipt.cjs');
const {mutateAndPrint}=require('./order-service.cjs');
let main,store,kitchen,ownerUntil=0,pendingRestore;
const isOwner=()=>{if(Date.now()>ownerUntil)throw Error('Desbloquea con el PIN de propietario.');};
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function receipt(id){const state=store.state(),o=state.orders.find(o=>o.id===id);if(!o)throw Error('Pedido no encontrado.');const euro=n=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(n/100);const date=new Date(`${o.date}T${o.time}`).toLocaleString('es-ES');
 const win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
 const html=require('../receipt.js').html(o,state.settings);
 await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);const height=await win.webContents.executeJavaScript('document.body.scrollHeight');const heightMm=Math.max(90,height*25.4/96+8);const bytes=await win.webContents.printToPDF({pageSize:{width:58/25.4,height:heightMm/25.4},margins:{top:3/25.4,bottom:3/25.4,left:3/25.4,right:3/25.4},printBackground:true,preferCSSPageSize:false});return {win,bytes,html,heightMm};
}
function atomicFile(filename,data){const tmp=`${filename}.partial`;fs.writeFileSync(tmp,data);fs.renameSync(tmp,filename);}
async function handle(action,p={}){
 if(action==='load')return {...store.state(),native:true,databasePath:store.filename,pinConfigured:store.hasPin(),kitchen:kitchen.info(),printers:await main.webContents.getPrintersAsync()};
 if(action==='kitchen-info')return kitchen.info();
 if(action==='kitchen-start'){isOwner();return kitchen.start();}
 if(action==='kitchen-stop'){isOwner();await kitchen.stop({disable:true});return kitchen.info();}
 if(action==='mutate'){if(p.action==='deleteDemo')isOwner();return mutateAndPrint(store,p.action,p.payload,{getPrinters:()=>main.webContents.getPrintersAsync()});}
 if(action==='owner'){if(p.mode==='setup'){store.setPin(p.pin,p.oldPin);ownerUntil=Date.now()+300000;}else if(!store.checkPin(p.pin))throw Error('PIN incorrecto.');else ownerUntil=Date.now()+300000;return true;}
 if(action==='lock'){ownerUntil=0;return true;}
 if(action==='backup'){isOwner();const {filePath,canceled}=await dialog.showSaveDialog(main,{title:'Guardar copia BRASA',defaultPath:`BRASA-copia-${new Date().toISOString().slice(0,10)}.json`,filters:[{name:'Copia BRASA',extensions:['json']}]});if(canceled)return null;atomicFile(filePath,JSON.stringify(store.backup(),null,2));return filePath;}
 if(action==='chooseRestore'){isOwner();const {filePaths,canceled}=await dialog.showOpenDialog(main,{properties:['openFile'],filters:[{name:'Copia BRASA',extensions:['json']}]});if(canceled)return null;const text=fs.readFileSync(filePaths[0],'utf8');const copy=store.validateBackup(text);pendingRestore=text;return {orders:copy.state.orders.length,date:copy.exportedAt};}
 if(action==='restore'){isOwner();if(!pendingRestore)throw Error('Selecciona primero una copia válida.');const preventive=store.restore(pendingRestore,path.join(app.getPath('userData'),'backups'));pendingRestore=null;ownerUntil=0;return preventive;}
 if(action==='ticket'){if(p.mode==='print'){const s=store.state();if(s.settings.usePrinter!==true)return {skipped:true,reason:'Impresora desactivada en Configuración.'};const order=s.orders.find(o=>o.id===p.id);if(!order)throw Error('Pedido no encontrado.');return await sendThermalTicket(order,s.settings,await main.webContents.getPrintersAsync());}let r;try{r=await receipt(p.id);if(p.mode==='save'){const config=store.state().settings;const {filePath,canceled}=await dialog.showSaveDialog(main,{defaultPath:path.join(config.ticketFolder||app.getPath('documents'),`BRASA-${p.id}.pdf`),filters:[{name:'PDF',extensions:['pdf']}]});if(canceled)return null;atomicFile(filePath,r.bytes);return filePath;}const folder=path.join(app.getPath('userData'),'tickets');fs.mkdirSync(folder,{recursive:true});const file=path.join(folder,`BRASA-${p.id}.pdf`);atomicFile(file,r.bytes);const error=await shell.openPath(file);if(error)throw Error(error);return file;}finally{r?.win.destroy();}}
 if(action==='folder'){const r=await dialog.showOpenDialog(main,{properties:['openDirectory']});return r.canceled?null:r.filePaths[0];}
 throw Error('Operación no disponible.');
}
app.setName('Buen Provecho Tablets Dev');
// Keep the existing installation's database, PIN and pairing after the visible rename.
app.setPath('userData',path.join(app.getPath('appData'),'Buen Provecho Tablets Dev'));
app.setAppUserModelId('es.brasa.demo');
app.whenReady().then(async()=>{
 const dataPath=process.env.BRASA_DATA_DIR||app.getPath('userData');fs.mkdirSync(dataPath,{recursive:true});store=new Store(path.join(dataPath,'brasa.sqlite'));
 initialiseDemo(store);ensureDefaultBag(store);
 kitchen=new KitchenServer(store,path.join(__dirname,'..'),path.join(dataPath,'kitchen-connection.json'));
 try{await kitchen.resume();}catch(error){kitchen.error='No se pudo iniciar cocina: '+error.message;}
 main=new BrowserWindow({show:!process.env.BRASA_SMOKE_TEST,width:1440,height:960,minWidth:800,minHeight:620,title:'Buen Provecho Tablets Dev',backgroundColor:'#f5f5f3',autoHideMenuBar:true,icon:path.join(__dirname,'../assets/app.ico'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 main.webContents.setWindowOpenHandler(()=>({action:'deny'}));main.webContents.on('will-navigate',(event,url)=>{if(url!==pathToFileURL(path.join(__dirname,'../index.html')).href){event.preventDefault();if(url==='https://www.jaumerrm.dev/')shell.openExternal(url).catch(()=>{});}});
 main.webContents.session.webRequest.onBeforeRequest((details,cb)=>cb({cancel:/^https?:/i.test(details.url)}));
 ipcMain.handle('brasa',async(event,action,payload)=>{if(event.sender!==main.webContents)throw Error('Origen no autorizado.');try{return {ok:true,data:await handle(action,payload)};}catch(e){return {ok:false,error:e.message};}});
 await main.loadFile(path.join(__dirname,'../index.html'));
});
app.on('window-all-closed',()=>app.quit());app.on('before-quit',()=>{kitchen?.stop();store?.close();});


