const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {randomBytes,createHash,timingSafeEqual}=require('node:crypto');

const fingerprint=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
function kitchenState(store){
 const s=store.state();
 return {business:s.settings.business,warning:s.settings.warning,orders:s.orders.filter(o=>!o.legacyExcluded).map(o=>{
  const item={id:o.id,name:o.name,date:o.date,time:o.time,status:o.status,notes:o.notes,demo:o.demo,
   lines:o.lines.map(l=>({name:l.name,qty:l.qty,notes:l.notes}))};
  return {...item,revision:fingerprint(item)};
 })};
}
function tvState(store){
 const s=store.state(),now=new Date(),date=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
 const totals=new Map();let orderCount=0,unitCount=0;
 for(const order of s.orders){if(order.status!==0||order.legacyExcluded||order.date!==date)continue;orderCount++;for(const line of order.lines){const name=String(line.name||'').trim(),key=name.toLocaleLowerCase('es-ES').replace('½','1/2').replace('1⁄2','1/2'),chicken=/^(pollo|medio pollo|1\/2 pollo|1\/2 de pollo|cuarto de pollo|1\/4 pollo|1\/4 de pollo)/.test(key);if(!name||chicken||!Number.isSafeInteger(line.qty)||line.qty<1)continue;totals.set(name,(totals.get(name)||0)+line.qty);unitCount+=line.qty;}}
 const rows=[...totals].map(([name,quantity])=>({name,quantity})).sort((a,b)=>b.quantity-a.quantity||a.name.localeCompare(b.name,'es'));
 return {date,business:s.settings.business||'Buen Provecho',orderCount,unitCount,rows};
}
class KitchenServer{
 constructor(store,root,configFile=null){this.store=store;this.root=root;this.configFile=configFile;this.server=null;this.token='';this.port=0;this.lastSeen=0;this.saved={enabled:false,token:null};this.error='';if(configFile&&fs.existsSync(configFile)){try{const s=JSON.parse(fs.readFileSync(configFile,'utf8'));if(typeof s.enabled==='boolean'&&(!s.token||/^[a-f0-9]{48}$/.test(s.token)))this.saved=s;}catch{this.error='No se pudo recuperar la vinculación. Activa de nuevo la conexión.';}}}
 persist(){if(!this.configFile)return;fs.mkdirSync(path.dirname(this.configFile),{recursive:true});const temp=this.configFile+'.tmp';fs.writeFileSync(temp,JSON.stringify(this.saved),{mode:0o600});fs.renameSync(temp,this.configFile);}
 async resume(){if(this.saved.enabled)await this.start();}
 info(){const addresses=[];const interfaces=Object.entries(os.networkInterfaces()).sort(([a],[b])=>Number(!/wi-fi|wlan|ethernet/i.test(a))-Number(!/wi-fi|wlan|ethernet/i.test(b)));for(const [,entries] of interfaces)for(const n of entries||[]){
  if(n.family==='IPv4'&&!n.internal&&(/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)))addresses.push(n.address);
 }return {running:!!this.server,port:this.port,urls:this.server?[...new Set(addresses)].map(ip=>`http://${ip}:${this.port}/kitchen#${this.token}`):[],connected:this.lastSeen>Date.now()-12000,error:this.error};}
 async start(port=8149,host='0.0.0.0'){
  if(this.server)return this.info();
  this.token=this.saved.token||randomBytes(24).toString('hex');this.lastSeen=0;
  const server=http.createServer((req,res)=>this.handle(req,res).catch(()=>{if(!res.headersSent)this.json(res,500,{error:'No se pudo completar la operación.'});else res.end();}));
  server.requestTimeout=10000;server.headersTimeout=10000;
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,host,()=>{server.removeListener('error',reject);resolve();});});
  this.server=server;this.port=server.address().port;this.saved={enabled:true,token:this.token};this.persist();this.error='';return this.info();
 }
 async stop({disable=false}={}){const server=this.server;this.server=null;this.token='';this.lastSeen=0;if(disable||!this.configFile){this.saved={enabled:false,token:null};this.persist();}if(server)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});}
 json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
 async handle(req,res){
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
  const allowedHosts=new Set(['localhost','127.0.0.1',...Object.values(os.networkInterfaces()).flat().filter(Boolean).map(x=>x.address)]);
  let host;try{host=new URL(`http://${req.headers.host}`).hostname;}catch{return this.json(res,400,{error:'Dirección inválida.'});}
  if(!allowedHosts.has(host))return this.json(res,403,{error:'Dirección no permitida.'});
  if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)return this.json(res,403,{error:'Origen no permitido.'});
  const url=new URL(req.url,`http://${req.headers.host}`);
  if(url.pathname==='/api/tv'&&req.method==='GET')return this.json(res,200,tvState(this.store));
  if(url.pathname.startsWith('/api/')){
   const auth=String(req.headers.authorization||'');const expected=`Bearer ${this.token}`;
   if(!this.token||Buffer.byteLength(auth)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(auth),Buffer.from(expected)))return this.json(res,401,{error:'Vuelve a abrir el enlace de conexión que muestra el ordenador.'});
   this.lastSeen=Date.now();
   if(url.pathname==='/api/kitchen'&&req.method==='GET')return this.json(res,200,kitchenState(this.store));
   if(url.pathname==='/api/status'&&req.method==='POST'){
    let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>4096)return this.json(res,413,{error:'Petición demasiado grande.'});}
    let p;try{p=JSON.parse(body);}catch{return this.json(res,400,{error:'Petición inválida.'});}
    const current=kitchenState(this.store).orders.find(o=>o.id===p.id);
    if(!current)return this.json(res,404,{error:'El pedido ya no está disponible.'});
    if(current.revision!==p.revision)return this.json(res,409,{error:'El pedido ha cambiado. Revísalo antes de continuar.'});
    if(!Number.isInteger(p.status)||![0,3].includes(p.status))return this.json(res,403,{error:'Estado no permitido.'});
    if(p.status!==3||current.status!==0)return this.json(res,409,{error:'Solo se permite Pendiente → Entregado.'});this.store.mutate('status',{id:p.id,status:p.status});return this.json(res,200,kitchenState(this.store));
   }
   return this.json(res,403,{error:'Operación no disponible en cocina.'});
  }
  if(req.method!=='GET')return this.json(res,405,{error:'Método no permitido.'});
  const files={'/tv':'tv.html','/tv.html':'tv.html','/tv.js':'tv.js','/tv.css':'tv.css','/kitchen-layout.css':'kitchen-layout.css','/pickup-summary.js':'pickup-summary.js','/pickup-summary.css':'pickup-summary.css','/':'kitchen.html','/kitchen':'kitchen.html','/kitchen.html':'kitchen.html','/kitchen.js':'kitchen.js','/kitchen-native.js':'kitchen-native.js','/styles.css':'styles.css','/domain.js':'domain.js','/assets/NotoSans-Regular.ttf':'assets/NotoSans-Regular.ttf','/assets/NotoSans-Bold.ttf':'assets/NotoSans-Bold.ttf'};
  const file=files[url.pathname];if(!file)return this.json(res,404,{error:'No encontrado.'});
  const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.ttf':'font/ttf'};
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store'});res.end(fs.readFileSync(path.join(this.root,file)));
 }
}
module.exports={KitchenServer,kitchenState};
