'use strict';
const statusUpdates=new Set();
function directStatus(order){return statusBadge(order);}
async function quickStatus(){throw Error('Cocina confirma la entrega.');}
function orderRows(){
  const q=search.trim().toLowerCase();
  const readOnly=view==='history';
  const orders=state.orders.filter(o=>(!o.legacyExcluded||readOnly)&&(readOnly?(!historyDate||o.date===historyDate):o.date===date)&&(filter==='all'||(filter==='active'?D.isActive(o):o.status===Number(filter)))&&(!q||`${o.name} ${o.phone} ${o.id}`.toLowerCase().includes(q)||D.phone(q)&&D.phone(o.phone).includes(D.phone(q))));
  orders.sort(readOnly?(a,b)=>b.date.localeCompare(a.date)||b.time.localeCompare(a.time)||b.id-a.id:(a,b)=>(D.isActive(a)?0:1)-(D.isActive(b)?0:1)||a.time.localeCompare(b.time)||a.id-b.id);
  if(readOnly&&!orders.length)return '<div class="empty"><h2>No hay pedidos con estos filtros</h2><p>Prueba otra fecha, estado o búsqueda.</p></div>';
  if(!orders.length)return `<div class="empty">${icon('calendar')}<h2>No hay pedidos aquí</h2><p>${state.products.length?'Cambia el filtro o añade un nuevo pedido.':'Añade productos propios o carga la demo para empezar.'}</p>${btn(state.products.length?'new':'demo',state.products.length?'Nuevo pedido':'Cargar demo · 6 productos','plus','primary')}</div>`;
  return orders.map(order=>{
    const urgency=readOnly?{level:'normal',text:''}:D.urgency(order,state.settings.warning);
    return `<article class="order-row urgency-${urgency.level} ${!D.isActive(order)?'closed':''}" data-order="${order.id}">
      <div class="order-time">${order.time}${readOnly?`<small class="history-row-date">${shortDate(order.date)}</small>`:urgency.text?`<small>${esc(urgency.text)}</small>`:''}</div>
      <div class="order-client"><div class="client-title"><span class="order-num">#${order.id}</span><b>${esc(order.name)}</b></div><div class="phone">${icon('phone')}${esc(order.phone)||'Sin teléfono'} ${order.demo?'<span class="demo-tag">DEMO</span>':''}</div></div>
      <div class="order-lines">${order.lines.slice(0,2).map(line=>`${line.qty} × ${esc(line.name)}`).join('<br>')}${order.lines.length>2?`<br><small>+ ${order.lines.length-2} productos</small>`:''}</div>
      <div class="order-notes">${order.notes?`${icon('note')}<span>${esc(order.notes)}</span>`:''}</div>
      <div class="order-status history-status">${statusBadge(order)}</div>
      <div class="row-actions">${readOnly?btn('ticket','<span class="sr-only">Ticket del pedido '+order.id+'</span>','print','icon-btn soft',`data-id="${order.id}"`):btn('order-menu','<span class="sr-only">Opciones del pedido</span>','more','icon-btn soft',`data-id="${order.id}"`)}${btn('detail','<span class="sr-only">Abrir pedido '+order.id+'</span>','chevron','icon-btn',`data-id="${order.id}"`)}</div>
    </article>`;
  }).join('');
}
document.addEventListener('change',event=>{
  const select=event.target.closest('.order-status-select');
  if(select)quickStatus(Number(select.dataset.orderId),Number(select.value)).catch(error=>{render();toast(error.message,true);});
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action="quick-status"]');
  if(button)quickStatus(Number(button.dataset.id),Number(button.dataset.status)).catch(error=>{render();toast(error.message,true);});
});
