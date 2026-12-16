 'use strict';
(function(){
 if(!window.AndroidBrasa)return;const pending=new Map();let sequence=0,mutation=Promise.resolve();
 window.BrasaAndroidResponse=(id,result)=>{const request=pending.get(id);if(!request)return;pending.delete(id);clearTimeout(request.timeout);result.ok?request.resolve(result.data):request.reject(Error(result.error));};
 const raw=(action,data={})=>new Promise((resolve,reject)=>{const id=String(++sequence),timeout=setTimeout(()=>{pending.delete(id);reject(Error('Respuesta local pendiente. Comprueba el pedido antes de volver a crearlo.'));},30000);pending.set(id,{resolve,reject,timeout});try{AndroidBrasa.request(id,action,JSON.stringify(data));}catch(error){pending.delete(id);clearTimeout(timeout);reject(error);}});
 window.BrasaAndroidCall=(action,payload={})=>{
  if(action!=='mutate')return raw(action,payload);
  const uuid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(Number(c)^crypto.getRandomValues(new Uint8Array(1))[0]&15>>Number(c)/4).toString(16));
  const run=async()=>{const operationId=uuid(),args=JSON.stringify(payload.payload||{}),intent=JSON.parse(args);for(let attempt=0;attempt<5;attempt++){const current=await raw('load'),next=BrasaDomain.mutate(structuredClone(current),payload.action,intent);try{return await raw('saveState',{operation:payload.action,arguments:args,operationId,baseRevision:current.dbRevision,state:next});}catch(e){if(!e.message.startsWith('CONFLICT:')||attempt===4)throw e;}}};
  const result=mutation.then(run,run);mutation=result.catch(()=>{});return result;
 };
})();
