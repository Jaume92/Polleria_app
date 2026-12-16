'use strict';
let historyDate='',detailReadOnly=false;
function historyPage(){
  return `${header('Historial de pedidos','<span class="read-only-label">'+icon('lock')+'Solo consulta</span>','Consulta pedidos de cualquier fecha y recupera sus tickets.')}
    <div class="toolbar history-toolbar">
      ${btn('history-all-dates','Todas las fechas','calendar',historyDate?'secondary':'primary')}
      <label class="history-date-field">Fecha<input id="history-date" type="date" aria-label="Fecha del historial" value="${esc(historyDate)}"></label>
      <label class="sr-only" for="history-status">Estado del historial</label>
      <select id="history-status" aria-label="Estado del historial"><option value="all">Todos los estados</option>${D.statusOrder.map(i=>`<option value="${i}" ${filter===String(i)?'selected':''}>${D.statuses[i]}</option>`).join('')}</select>
      <label class="search">${icon('search')}<input id="order-search" aria-label="Buscar pedidos" placeholder="Buscar por cliente, teléfono o nº pedido…" value="${esc(search)}"></label>
    </div>
    <div class="history-info">${icon('note')}Aquí puedes ver el pedido y su ticket. Para hacer cambios, utiliza la sección Pedidos.</div>
    <div id="orders-list" class="orders-list history-list">${orderRows()}</div>`;
}
function readOnlyDetail(){
  const order=state.orders.find(o=>o.id===detailId);
  if(!order)return '<p>El pedido no se encuentra disponible.</p>';
  return `${header(`<span class="editor-head">${btn('nav','<span class="sr-only">Volver al historial</span>','back','icon-btn','data-view="history"')}Pedido #${order.id}</span>`,'<span class="read-only-label">'+icon('lock')+'Solo consulta</span>')}
    <div class="detail-grid"><section class="panel">
      <div class="detail-summary"><div class="time">${order.time}</div><div><h2>${esc(order.name)}</h2><div class="phone">${icon('phone')}${esc(order.phone)||'Sin teléfono'}</div><p class="page-subtitle">${shortDate(order.date)}${order.demo?' · DEMOSTRACIÓN':''}</p></div></div>
      <div class="history-order-state">${statusBadge(order)}</div>
      ${order.lines.map(line=>`<div class="detail-item"><div><b>${line.qty} × ${esc(line.name)}</b><p class="page-subtitle">${D.money(line.price)} / ud. · Catálogo original: ${D.money(line.catalogPrice)}${line.notes?`<br>${esc(line.notes)}`:''}</p></div><b>${D.money(line.qty*line.price)}</b></div>`).join('')}
      <div class="cart-total"><span>Total del pedido</span><span>${D.money(D.total(order))}</span></div>
      ${order.notes?`<div class="history-detail-notes"><h3>Observaciones</h3><p>${esc(order.notes)}</p></div>`:''}
      <div class="inline-actions">${btn('ticket','Ver / reimprimir ticket','print','primary',`data-id="${order.id}"`)}</div>
    </section><section class="panel"><h2>Seguimiento del pedido</h2><p class="page-subtitle">Creado el ${displayStamp(order.created)}</p><div class="timeline">${order.history.map(h=>`<div class="timeline-item"><b>${D.statuses[h.status]}</b><small>${displayStamp(h.at)}</small></div>`).join('')}</div>
      <details><summary>Modificaciones registradas (${order.audit.length})</summary>${order.audit.map(a=>`<div class="audit-row"><b>${esc(a.field)} · ${displayStamp(a.at)}</b><pre>Antes: ${esc(a.before)}\nDespués: ${esc(a.after)}</pre></div>`).join('')}</details>
    </section></div>`;
}
document.addEventListener('change',event=>{
  if(event.target.id==='history-date'){historyDate=event.target.value;render();}
  if(event.target.id==='history-status'){filter=event.target.value;render();}
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-action="history-all-dates"]');
  if(button){historyDate='';render();}
});
