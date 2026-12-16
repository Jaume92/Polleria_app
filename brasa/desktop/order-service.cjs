const {sendThermalTicket}=require('./thermal-receipt.cjs');
// Persist first. A printer error must never undo an order or encourage creating it twice.
async function mutateAndPrint(store,action,payload,{getPrinters,print=sendThermalTicket}){
 const next=store.mutate(action,payload);let printResult=null,printError='';
 if(action==='order'&&!payload.id&&next.settings.usePrinter===true){
  const order=next.orders.find(o=>o.id===next.nextOrder-1);
  try{printResult=await print(order,next.settings,await getPrinters());}
  catch(error){printError=error.message||'No se pudo imprimir el ticket.';}
 }
 return {...store.state(),printResult,printError};
}
module.exports={mutateAndPrint};
