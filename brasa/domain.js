(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.BrasaDomain=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const statuses=Object.freeze({0:'Pendiente',3:'Entregado'});
  const statusOrder=[0,3];
  const isActive=o=>o.status===0&&!o.legacyExcluded;
  const nextStatus=o=>isActive(o)?3:null;
  const categories=['Pollos','Patatas','Complementos','Bebidas','Otros','Pollos y complementos','Raciones','Aguas'];
  const businessName=name=>name==='BRASA'?'Buen Provecho':name;
  const defaults={business:'Buen Provecho',address:'',phone:'',hours:'',slot:15,warning:20,ticketPrice:true,ticketPhone:true,ticketFolder:'',usePrinter:false,printerName:'',printerConnection:'usb',bluetoothPrinterName:'',receiptTaxId:'9198408H',receiptAddress:'LOPEZ ASME 28, ZAFRA-BADAJOZ',receiptPhone:'924554625',receiptVatRate:21};
  const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
  const phone=v=>{let n=String(v||'').replace(/\D/g,'');if(n.startsWith('0034')&&n.length===13)n=n.slice(4);if(n.startsWith('34')&&n.length===11)n=n.slice(2);return n;};
  const money=v=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(v/100);
  const cents=v=>{const m=String(v).trim().match(/^(\d+)(?:[,.](\d{1,2}))?$/);if(!m)throw Error('Introduce un precio válido, con hasta dos decimales.');const n=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));if(!Number.isSafeInteger(n))throw Error('Precio demasiado grande.');return n;};
  const total=o=>o.lines.reduce((n,l)=>n+l.price*l.qty,0);
  function withDefaultBag(products,lines=[]){return structuredClone(lines);}
  function migrateState(s){if(s.statusModel==='two-state-v1')return s;for(const o of s.orders||[]){const old=o.status;if(!Number.isInteger(old)||old<0||old>6)throw Error('Estado histórico inválido');o.status=[3,4,5].includes(old)?3:0;if([4,5].includes(old))o.legacyExcluded=true;if(old!==0&&old!==3)(o.audit||=[]).push({field:'migración de estado',before:String(old),after:o.legacyExcluded?'Archivado histórico; excluido de ventas':statuses[o.status],at:new Date().toISOString()});for(const h of o.history||[])h.status=[3,4,5].includes(h.status)?3:0;}s.statusModel='two-state-v1';return s;}
  function empty(){return {schema:1,statusModel:'two-state-v1',nextOrder:1024,nextProduct:1,nextCustomer:1,products:[],customers:[],orders:[],settings:{...defaults},demoLoaded:false};}
  function validate(s){
    if(s&&s.statusModel!=='two-state-v1')migrateState(s);
    if(!s||s.schema!==1||!Array.isArray(s.products)||!Array.isArray(s.customers)||!Array.isArray(s.orders)||!s.settings)throw Error('La copia no tiene un formato BRASA compatible.');
    for(const key of ['nextOrder','nextProduct','nextCustomer'])if(!Number.isSafeInteger(s[key])||s[key]<1)throw Error('Secuencia inválida.');
    const unique=(rows)=>new Set(rows.map(r=>r.id)).size===rows.length&&rows.every(r=>Number.isSafeInteger(r.id)&&r.id>0);
    if(!unique(s.products)||!unique(s.customers)||!unique(s.orders))throw Error('Identificadores inválidos o duplicados.');
    if(s.nextOrder<=Math.max(0,...s.orders.map(o=>o.id))||s.nextProduct<=Math.max(0,...s.products.map(p=>p.id))||s.nextCustomer<=Math.max(0,...s.customers.map(c=>c.id)))throw Error('Secuencias de numeración inválidas.');
    for(const p of s.products)if(!String(p.name||'').trim()||!categories.includes(p.category)||!Number.isSafeInteger(p.price)||p.price<0||typeof p.active!=='boolean')throw Error('Producto no válido.');
    const numbers=new Set();for(const c of s.customers){if(!String(c.name||'').trim()||typeof c.phone!=='string')throw Error('Cliente no válido.');const n=phone(c.phone);if(n&&numbers.has(n))throw Error('Hay clientes con teléfono duplicado.');if(n)numbers.add(n);}
    for(const o of s.orders){
      if(!s.customers.some(c=>c.id===o.customerId)||!String(o.name||'').trim()||!/^\d{4}-\d{2}-\d{2}$/.test(o.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(o.time)||!Number.isInteger(o.status)||!statusOrder.includes(o.status)||!Array.isArray(o.lines)||!o.lines.length||!Array.isArray(o.history)||!Array.isArray(o.audit)||!Number.isFinite(Date.parse(o.created)))throw Error('Pedido no válido.');
      for(const l of o.lines)if(!s.products.some(p=>p.id===l.productId)||!String(l.name||'').trim()||!Number.isSafeInteger(l.price)||l.price<0||!Number.isSafeInteger(l.catalogPrice)||l.catalogPrice<0||!Number.isSafeInteger(l.qty)||l.qty<1||l.qty>9999)throw Error('Línea de pedido no válida.');
      if(!Number.isSafeInteger(total(o)))throw Error('Total fuera de rango.');
      for(const h of o.history)if(!Number.isInteger(h.status)||!statusOrder.includes(h.status)||!Number.isFinite(Date.parse(h.at)))throw Error('Historial inválido.');
    }
    if(s.settings.printerConnection!==undefined&&!['usb','bluetooth'].includes(s.settings.printerConnection))throw Error('Selecciona USB o Bluetooth.');
    if(s.settings.usePrinter!==undefined&&typeof s.settings.usePrinter!=='boolean')throw Error('Selecciona Sí o No para utilizar impresora.');
    if(s.settings.receiptVatRate!==undefined&&(!Number.isFinite(s.settings.receiptVatRate)||s.settings.receiptVatRate<0||s.settings.receiptVatRate>100))throw Error('IVA del ticket no válido');
    if(!String(s.settings.business||'').trim()||!Number.isInteger(s.settings.slot)||s.settings.slot<1||s.settings.slot>240||!Number.isInteger(s.settings.warning)||s.settings.warning<1||s.settings.warning>1440)throw Error('Configuración no válida.');
    return s;
  }
  function seed(s){if(s.demoLoaded)return s;const names=['Pollo asado','Medio pollo','Patatas fritas','Ensalada','Croquetas','Bebida'];const prices=[1250,700,450,500,650,200];const cats=['Pollos','Pollos','Patatas','Complementos','Complementos','Bebidas'];const pictures=['chicken','half','fries','salad','croquettes','drink'];
    const products=names.map((name,i)=>{const p={id:s.nextProduct++,name,price:prices[i],category:cats[i],description:'Producto de demostración. Precio configurable.',active:true,position:s.products.length+i,image:pictures[i],demo:true};s.products.push(p);return p;});
    const clients=[['María López','000000001'],['Carlos Martín','000000002'],['Ana Rodríguez','000000003'],['David Sánchez','000000004']];
    const cs=clients.map(([name,number])=>{const c={id:s.nextCustomer++,name,phone:number,notes:'Cliente ficticio de demostración',demo:true};s.customers.push(c);return c;});
    const combinations=[[0,2],[0,3],[1,4],[0,2]];
    for(let i=0;i<4;i++){const c=cs[i];const status=[0,0,3,0][i];s.orders.push({id:s.nextOrder++,customerId:c.id,name:c.name,phone:c.phone,date:today(),time:['12:30','13:00','13:30','14:00'][i],status,notes:['Sin cebolla','Salsa aparte','Llamará al llegar',''][i],created:new Date().toISOString(),demo:true,lines:combinations[i].map((n,j)=>({productId:products[n].id,name:products[n].name,price:products[n].price,catalogPrice:products[n].price,qty:i===0&&j===0?2:1,notes:''})),history:[{status:0,at:new Date().toISOString()},...(status?[{status,at:new Date().toISOString()}]:[])],audit:[]});}
    // Datos históricos pequeños para probar los gráficos, siempre marcados DEMO.
    for(let i=1;i<=14;i++){const date=new Date();date.setDate(date.getDate()-i);const dateKey=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;s.orders.push({id:s.nextOrder++,customerId:cs[i%4].id,name:cs[i%4].name,phone:cs[i%4].phone,date:dateKey,time:'13:00',status:i%7===0?0:3,notes:'Pedido de demostración',created:date.toISOString(),demo:true,lines:[{productId:products[0].id,name:products[0].name,price:1250,catalogPrice:1250,qty:1+i%3,notes:''},{productId:products[2].id,name:products[2].name,price:450,catalogPrice:450,qty:1,notes:''}],history:[{status:0,at:date.toISOString()},{status:i%7===0?0:3,at:date.toISOString()}],audit:[]});}
    s.demoLoaded=true;return s;
  }
  function mutate(s,action,p={}){
    if(action==='demo')return validate(seed(s));
    if(action==='deleteDemo'){
      s.orders=s.orders.filter(o=>!o.demo);s.products=s.products.filter(x=>!x.demo||s.orders.some(o=>o.lines.some(l=>l.productId===x.id)));s.customers=s.customers.filter(x=>!x.demo||s.orders.some(o=>o.customerId===x.id));s.demoLoaded=false;
    } else if(action==='order'){
      const before=p.id?s.orders.find(o=>o.id===p.id):null;if(p.id&&!before)throw Error('El pedido ya no existe.');
      const name=String(p.name||'').trim(),number=String(p.phone||'').trim();if(!name)throw Error('Indica el nombre del cliente.');
      let customer=s.customers.find(c=>phone(number)?phone(c.phone)===phone(number):!phone(c.phone)&&c.name.trim().toLowerCase()===name.toLowerCase());
      if(!customer){customer={id:s.nextCustomer++,name,phone:number,notes:'',demo:false};s.customers.push(customer);}
      const order={id:before?.id||s.nextOrder++,customerId:customer.id,name,phone:number,date:p.date,time:p.time,status:before?.status??0,notes:String(p.notes||''),created:before?.created||new Date().toISOString(),demo:before?.demo||false,legacyExcluded:before?.legacyExcluded||false,lines:structuredClone(p.lines),history:before?.history||[{status:0,at:new Date().toISOString()}],audit:before?.audit||[]};
      if(before){for(const key of ['name','phone','date','time','notes','lines'])if(JSON.stringify(before[key])!==JSON.stringify(order[key]))order.audit.push({field:key,before:JSON.stringify(before[key]),after:JSON.stringify(order[key]),at:new Date().toISOString()});s.orders[s.orders.indexOf(before)]=order;}else s.orders.push(order);
    } else if(action==='status'){
      const o=s.orders.find(o=>o.id===p.id);if(!o)throw Error('No existe el pedido.');if(!statusOrder.includes(p.status)||o.status===3&&p.status!==3)throw Error('Solo se permite Pendiente → Entregado.');if(o.status!==p.status){o.audit.push({field:'estado',before:statuses[o.status],after:statuses[p.status],at:new Date().toISOString()});o.status=p.status;o.history.push({status:p.status,at:new Date().toISOString()});}
    } else if(action==='product'){
      const old=s.products.find(x=>x.id===p.id);const product={id:old?.id||s.nextProduct++,name:String(p.name||'').trim(),price:p.price,category:p.category,description:String(p.description||''),active:p.active??true,position:old?.position??s.products.length,image:old?.image||'chicken',demo:old?.demo||false};if(old)s.products[s.products.indexOf(old)]=product;else s.products.push(product);
    } else if(action==='deleteProduct'){
      const product=s.products.find(x=>x.id===p.id);if(!product)throw Error('No existe el producto.');
      if(s.orders.some(o=>o.lines.some(l=>l.productId===p.id)))product.active=false;
      else s.products=s.products.filter(x=>x.id!==p.id);
    } else if(action==='moveProduct'){
      s.products.sort((a,b)=>a.position-b.position);const i=s.products.findIndex(x=>x.id===p.id),next=i+p.offset;if(i>=0&&next>=0&&next<s.products.length)[s.products[i],s.products[next]]=[s.products[next],s.products[i]];s.products.forEach((x,i)=>x.position=i);
    } else if(action==='customer'){
      const c=s.customers.find(c=>c.id===p.id);if(!c)throw Error('No existe el cliente.');Object.assign(c,{name:String(p.name||'').trim(),phone:String(p.phone||'').trim(),notes:String(p.notes||'')});
    } else if(action==='settings'){
      const allowed=Object.keys(defaults);for(const key of allowed)if(Object.hasOwn(p,key))s.settings[key]=p[key];
    } else throw Error('Operación desconocida.');
    return validate(s);
  }
  function urgency(order,warning=20,now=new Date()){
    if(!isActive(order))return {level:'normal',minutes:null,text:''};
    const remaining=new Date(`${order.date}T${order.time}`).getTime()-new Date(now).getTime();
    if(!Number.isFinite(remaining))return {level:'normal',minutes:null,text:''};
    if(remaining<0){const minutes=Math.max(1,Math.ceil(-remaining/60000));return {level:'late',minutes,text:`Retraso · ${minutes} min`};}
    const minutes=Math.ceil(remaining/60000);
    if(remaining<=warning*60000)return {level:'soon',minutes,text:minutes===0?'Hora de recogida':`Recogida en ${minutes} min`};
    return {level:'normal',minutes,text:''};
  }
  const pickupRanges=['13:00/13:30','13:30/14:00','14:00/14:30','14:30/15:00','15:00/15:30','15:30/16:00'];
  function pickupMinutes(value){const m=String(value||'').match(/^([01]\d|2[0-3]):([0-5]\d)$/);return m?Number(m[1])*60+Number(m[2]):NaN;}
  function inPickupRange(time,range='all',from='13:00',to='13:45'){
    if(range==='all')return true;
    const [a,b]=range==='custom'?[from,to]:String(range).split('/');
    const start=pickupMinutes(a),end=pickupMinutes(b),value=pickupMinutes(time);
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||!Number.isFinite(value))return false;
    return value>=start&&(range==='custom'||range==='15:30/16:00'?value<=end:value<end);
  }
  return {migrateState,withDefaultBag,businessName,statuses,statusOrder,isActive,nextStatus,categories,defaults,today,phone,money,cents,total,empty,validate,seed,mutate,urgency,pickupRanges,pickupMinutes,inPickupRange};
});
