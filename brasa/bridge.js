(function(){
 const D=BrasaDomain;const key='brasa-html-demo-v1';let memory;let ownerUntil=0,pending;
 const read=()=>{if(memory)return structuredClone(memory);try{const old=localStorage.getItem(key);return old?D.validate(JSON.parse(old)):D.seed(D.empty());}catch{return D.seed(D.empty());}};
 const save=s=>{D.validate(s);localStorage.setItem(key,JSON.stringify(s));memory=structuredClone(s);return s;};
 const download=(name,text,type='application/json')=>{const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const security=()=>JSON.parse(localStorage.getItem('brasa-html-pin')||'null');
 async function hash(pin,salt){const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new Uint8Array(salt),iterations:210000,hash:'SHA-256'},raw,256);return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('');}
 function owner(){if(Date.now()>ownerUntil)throw Error('Desbloquea primero con tu PIN.');}
 async function browser(action,p={}){
   const s=read();
   if(action==='load')return {...s,settings:{...s.settings,business:D.businessName(s.settings.business)},native:false,pinConfigured:!!security(),databasePath:'Vista HTML: almacenamiento local del navegador'};
   if(action==='mutate'){if(p.action==='deleteDemo')owner();return save(D.mutate(s,p.action,p.payload));}
   if(action==='owner'){
     const old=security();if(Number(localStorage.getItem('brasa-pin-blocked')||0)>Date.now())throw Error('Espera un minuto antes de volver a intentarlo.');
     if(p.mode==='setup'){
       if(old&&await hash(p.oldPin||'',old.salt)!==old.hash)throw Error('PIN anterior incorrecto.');if(!/^\d{4,8}$/.test(p.pin))throw Error('Usa de 4 a 8 cifras.');const salt=[...crypto.getRandomValues(new Uint8Array(32))];localStorage.setItem('brasa-html-pin',JSON.stringify({salt,hash:await hash(p.pin,salt)}));
     }else if(!old||await hash(p.pin,old.salt)!==old.hash){const tries=Number(localStorage.getItem('brasa-pin-tries')||0)+1;localStorage.setItem('brasa-pin-tries',String(tries));if(tries>=5)localStorage.setItem('brasa-pin-blocked',String(Date.now()+60000));throw Error('PIN incorrecto.');}
     localStorage.setItem('brasa-pin-tries','0');ownerUntil=Date.now()+300000;return true;
   }
   if(action==='lock'){ownerUntil=0;return true;}
   if(action==='backup'){owner();download(`BRASA-demo-${D.today()}.json`,JSON.stringify({format:'BRASA-NAVEGADOR',version:1,state:s,security:security()},null,2));return 'Descargas';}
   if(action==='chooseRestore'){owner();const file=await new Promise(resolve=>{const input=document.createElement('input');input.type='file';input.accept='.json';input.onchange=()=>resolve(input.files[0]);input.oncancel=()=>resolve(null);input.click();});if(!file)return null;const b=JSON.parse(await file.text());if(b.format!=='BRASA-NAVEGADOR'||b.version!==1)throw Error('Esta copia no es de la vista HTML. Usa el EXE para copias SQLite.');D.validate(b.state);if(b.security&&(!Array.isArray(b.security.salt)||b.security.salt.length!==32||!/^[a-f0-9]{64}$/.test(b.security.hash)))throw Error('Copia con PIN inválido.');pending=b;return {orders:b.state.orders.length,date:D.today()};}
   if(action==='restore'){owner();if(!pending)throw Error('No hay una copia seleccionada.');const preventive={format:'BRASA-NAVEGADOR',version:1,state:s,security:security()};localStorage.setItem('brasa-copia-preventiva',JSON.stringify(preventive));download('BRASA-antes-restauracion.json',JSON.stringify(preventive));for(const k of ['nextOrder','nextProduct','nextCustomer'])pending.state[k]=Math.max(pending.state[k],s[k]);save(pending.state);localStorage.setItem('brasa-html-pin',JSON.stringify(pending.security));pending=null;ownerUntil=0;return 'Copia preventiva descargada y guardada en el navegador';}
   if(action==='folder')throw Error('La selección de carpeta está disponible en BRASA Demo.exe.');
   if(action==='ticket')throw Error('En la vista HTML usa Imprimir / guardar como PDF del navegador. En BRASA Demo.exe se genera directamente.');
   throw Error('Acción no disponible.');
 }
 window.BrasaBridge={call:async(action,payload)=>{if(window.BrasaAndroidCall)return window.BrasaAndroidCall(action,payload);if(window.brasa){const result=await window.brasa.call(action,payload);if(!result.ok)throw Error(result.error);return result.data;}return browser(action,payload);},download};
})();

