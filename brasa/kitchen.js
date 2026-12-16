'use strict';
const D = BrasaDomain;
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
let token = location.hash.slice(1) || localStorage.getItem('brasa-kitchen-token') || sessionStorage.getItem('brasa-kitchen-token') || '';
if (token) localStorage.setItem('brasa-kitchen-token', token);
if (location.hash) {
  sessionStorage.setItem('brasa-kitchen-token', token);
  history.replaceState(null, '', location.pathname);
}
let data = null;
let connected = false;
let pending = false;
let polling = false;
let sound = false;
let audio = null;
let lastSeen = null;
let lastSuccess = 0;
let selectedOrderId = null;
let printerEnabled = false;
const orderPrintChoices = new Map();

$('#kitchen-date').value = D.today();
$('#kitchen-time-filter').innerHTML += D.pickupRanges.map(range =>
  `<option value="${range}">${range.replace('/', ' – ')}</option>`
).join('') + '<option value="custom">Otro intervalo…</option>';

function notice(text) {
  const box = $('#kitchen-notice');
  box.hidden = false;
  box.textContent = text;
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => { box.hidden = true; }, 15000);
}

function updateDeliveryControls() {
  document.querySelectorAll('[data-kitchen-status]').forEach(button => {
    button.disabled = (!connected && !window.KitchenAndroid) || pending ||
      !!data?.pendingIds?.includes(Number(button.dataset.kitchenStatus));
  });
}

function connection(ok, text) {
  connected = ok;
  const pilot = $('#connection-pilot');
  pilot.className = `connection-pilot ${ok ? 'online' : 'offline'}`;
  pilot.title = text;
  pilot.setAttribute('aria-label', text);
  $('#connection-status').textContent = text;
  updateDeliveryControls();
}

async function api(path, payload) {
  if (window.BrasaKitchenRequest) return window.BrasaKitchenRequest(payload ? 'status' : 'load', payload || {});
  const response = await fetch(path, {
    method: payload ? 'POST' : 'GET',
    headers: {Authorization: `Bearer ${token}`, ...(payload ? {'Content-Type': 'application/json'} : {})},
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(6000),
    cache: 'no-store'
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'No se pudo conectar.');
  return result;
}

function beep() {
  if (!sound || !audio) return;
  try {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .35);
    oscillator.start();
    oscillator.stop(audio.currentTime + .35);
  } catch {}
}

function accept(next) {
  if (!Array.isArray(next.orders)) throw Error('La respuesta no contiene pedidos válidos.');
  if (lastSeen && next.orders.some(order => order.date === $('#kitchen-date').value && lastSeen.get(order.id) !== order.revision)) beep();
  lastSeen = new Map(next.orders.map(order => [order.id, order.revision]));
  data = next;
  if (typeof next.printerEnabled === 'boolean') printerEnabled = next.printerEnabled;
  if (typeof next.printerEnabled === 'boolean') printerEnabled = next.printerEnabled;
  lastSuccess = Date.now();
  $('#business').textContent = next.business || 'Buen Provecho';
  if (window.KitchenAndroid && typeof next.printerEnabled === 'boolean') {
    $('#printer-settings').textContent = `Impresora · ${next.printerTransport || 'USB'} · ${next.printerEnabled ? 'Sí' : 'No'}`;
    $('#printer-settings').title = next.printerStatus || '';
  }
  const synced = next.lastSyncAt ? ` · Última sincronización ${new Date(next.lastSyncAt).toLocaleTimeString('es-ES')}` : '';
  const queued = next.pendingIds?.length ? ` · ${next.pendingIds.length} entregas por confirmar` : '';
  connection(next.connected !== false, (next.connectionText || 'Conectado a Pedidos') + synced + queued);
  if (next.commandErrors?.length) notice(next.commandErrors.map(error => `#${error.id}: ${error.error} · Revisa el pedido y vuelve a confirmar.`).join(' '));
  render();
}

function orderMarkup(order) {
  const urgency = D.urgency(order, data.warning);
  const pendingConfirmation = data.pendingIds?.includes(order.id);
  const preview = order.lines.slice(0, 2).map(line =>
    `<div class="kitchen-product-line">${line.qty} × ${esc(line.name)}</div>${line.notes ? `<p class="kitchen-preview-note">${esc(line.notes)}</p>` : ''}`
  ).join('');
  let action = '';
  if (order.status === 0) {
    action = `<button type="button" class="primary" data-kitchen-status="${order.id}" data-revision="${esc(order.revision)}" data-next="3" ${(!connected && !window.KitchenAndroid) || pending || pendingConfirmation ? 'disabled' : ''}>${pendingConfirmation ? 'Entrega por confirmar' : '✓ Marcar entregado'}</button>`;
  } else if (window.KitchenAndroid) {
    action = `<button type="button" class="secondary" data-reprint="${order.id}">Reimprimir ticket</button>`;
  }
  return `<article class="kitchen-order urgency-${urgency.level} ${D.isActive(order) ? '' : 'closed'}" data-order="${order.id}">
    <div class="kitchen-pickup">${esc(order.time)}<small>${esc(urgency.text)}</small></div>
    <div class="kitchen-customer"><strong>${esc(order.name)}</strong><span>#${order.id}</span></div>
    <div class="kitchen-product-preview">
      <div class="kitchen-product-text">${preview}${order.lines.length > 2 ? `<p class="kitchen-more-products">+ ${order.lines.length - 2} productos</p>` : ''}${order.notes ? `<p class="kitchen-preview-note">${esc(order.notes)}</p>` : ''}</div>
      <button type="button" class="kitchen-expand" data-order-expand="${order.id}" aria-label="Ver pedido completo de ${esc(order.name)}, número ${order.id}" title="Ver pedido completo">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6M3 3l6 6M21 3l-6 6M3 21l6-6M21 21l-6-6"/></svg><span>Ver pedido</span>
      </button>
    </div>
    <div class="kitchen-delivery"><span class="status s${order.status}">${D.statuses[order.status]}</span>${action}</div>
  </article>`;
}

function render() {
  if (!data) return;
  renderOrderDetails();
  if (!$('#pickup-summary-view').hidden) {
    BrasaPickupSummary.update($('#pickup-summary-view'), data.orders);
    return;
  }
  const filter = $('#kitchen-filter').value;
  const query = $('#kitchen-search').value.trim().toLowerCase();
  const timeRange = $('#kitchen-time-filter').value;
  const from = $('#kitchen-time-from').value;
  const to = $('#kitchen-time-to').value;
  $('#kitchen-custom-time').hidden = timeRange !== 'custom';
  $('#kitchen-time-error').textContent = timeRange === 'custom' && (!Number.isFinite(D.pickupMinutes(from)) || !Number.isFinite(D.pickupMinutes(to)) || to <= from) ? 'Elige una hora final posterior a la inicial.' : '';
  const orders = data.orders.filter(order => !order.legacyExcluded && order.date === $('#kitchen-date').value &&
    D.inPickupRange(order.time, timeRange, from, to) &&
    (filter === 'all' || (filter === 'active' ? D.isActive(order) : order.status === Number(filter))) &&
    (!query || `${order.name} ${order.id}`.toLowerCase().includes(query))
  ).sort((left, right) => (D.isActive(left) ? 0 : 1) - (D.isActive(right) ? 0 : 1) || left.time.localeCompare(right.time) || left.id - right.id);
  $('#kitchen-count').textContent = `${orders.length} ${filter === 'active' ? 'pendientes' : filter === '3' ? 'entregados' : 'pedidos'}`;
  const markup = orders.length ? orders.map(orderMarkup).join('') : '<div class="empty"><h2>No hay pedidos con estos filtros</h2><p>Los pedidos aparecerán automáticamente.</p></div>';
  const list = $('#orders-list');
  if (list.orderMarkup !== markup) {
    list.innerHTML = markup;
    list.orderMarkup = markup;
  }
  updateDeliveryControls();
}

function renderOrderDetails() {
  if (!$('#order-details').open || !data) return;
  const order = data.orders.find(item => item.id === selectedOrderId);
  const container = $('#order-details-body');
  $('#order-details-title').textContent = `Pedido #${selectedOrderId}`;
  const date = order ? new Date(order.date + 'T12:00').toLocaleDateString('es-ES') : '';
  const markup = order ? `<section class="order-details-customer">
      <strong>${esc(order.name)}</strong><p>Recogida ${esc(date)} · ${esc(order.time)}</p>
      <span class="status s${order.status}">${D.statuses[order.status]}</span>
    </section>
    <ul class="order-details-lines">${order.lines.map(line => `<li><b>${line.qty} × ${esc(line.name)}</b>${line.notes ? `<small>${esc(line.notes)}</small>` : ''}</li>`).join('')}</ul>
    ${order.notes ? `<section class="order-details-notes"><h3>Observaciones del pedido</h3><p>${esc(order.notes)}</p></section>` : ''}` : '<p>Este pedido ya no está disponible.</p>';
  if (container.orderMarkup !== markup) {
    const scroll = container.scrollTop;
    container.innerHTML = markup;
    container.orderMarkup = markup;
    container.scrollTop = scroll;
  }
  const deliver = $('#order-details-deliver');
  const canDeliver = !!order && order.status === 0;
  const pendingConfirmation = data.pendingIds?.includes(order.id);
  deliver.hidden = !canDeliver;
  deliver.dataset.kitchenStatus = order.id;
  deliver.dataset.revision = String(order?.revision ?? '');
  deliver.dataset.next = '3';
  deliver.setAttribute('aria-label', `Marcar el pedido ${order.id} como entregado`);
  deliver.textContent = pendingConfirmation ? 'Entrega por confirmar' : '✓ Entregar';
  const printOption = $('#order-print-option');
  const printToggle = $('#order-print-toggle');
  printOption.hidden = !window.KitchenAndroid || !canDeliver;
  printToggle.checked = !!order && (orderPrintChoices.has(order.id) ? orderPrintChoices.get(order.id) : printerEnabled);
  printToggle.disabled = !printerEnabled || pending || !!pendingConfirmation;
  $('#order-print-state').textContent = printerEnabled
    ? (printToggle.checked ? 'Sí · se imprimirá al entregar' : 'No · no se imprimirá')
    : 'No · impresora desactivada en Ajustes';
  updateDeliveryControls();
}

function openOrder(id) {
  if (!data?.orders.some(order => order.id === id)) return;
  selectedOrderId = id;
  if (!orderPrintChoices.has(id)) orderPrintChoices.set(id, printerEnabled);
  $('#order-details').showModal();
  $('#order-details-body').scrollTop = 0;
  renderOrderDetails();
}

async function poll() {
  if (pending || polling) return;
  polling = true;
  try {
    const next = await api('/api/kitchen');
    if (!pending) accept(next);
  } catch (error) {
    if (!pending) connection(false, `Sin conexión · ${lastSuccess ? 'Se muestran los últimos datos recibidos. ' : ''}${error.message} Reintentando…`);
  } finally {
    polling = false;
    updateDeliveryControls();
  }
}

async function changeStatus(id, status, revision, printRequested) {
  if ((!connected && !window.KitchenAndroid) || pending || status !== 3) return;
  pending = true;
  connection(connected, 'Confirmando entrega en Pedidos…');
  try {
    const payload = {id, status, revision};
    if (typeof printRequested === 'boolean') payload.printRequested = printRequested;
    accept(await api('/api/status', payload));
  } catch (error) {
    notice(error.message);
    connection(false, 'No se ha confirmado el cambio. Actualizando…');
  } finally {
    pending = false;
    await poll();
  }
}

function showPickupSummary(open) {
  const summary = $('#pickup-summary-view');
  if (open && !summary.firstElementChild) summary.innerHTML = BrasaPickupSummary.pageHtml({
    date: $('#kitchen-date').value, range: $('#kitchen-time-filter').value,
    from: $('#kitchen-time-from').value, to: $('#kitchen-time-to').value
  });
  summary.hidden = !open;
  $('#kitchen-orders-view').hidden = open;
  $('#orders-tab').setAttribute('aria-selected', String(!open));
  $('#pickup-open').setAttribute('aria-selected', String(open));
  $('#orders-tab').tabIndex = open ? -1 : 0;
  $('#pickup-open').tabIndex = open ? 0 : -1;
  $('#kitchen-title').textContent = open ? 'Productos por recogida' : 'Cocina';
  render();
}

async function nativeSettings(action) {
  $('#kitchen-settings-dialog').close();
  try { await window.BrasaKitchenRequest(action); } catch (error) { notice(error.message); }
}

$('#pickup-open').onclick = () => showPickupSummary(true);
$('#orders-tab').onclick = () => showPickupSummary(false);
$('.kitchen-tabs').onkeydown = event => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const open = event.key === 'Home' ? false : event.key === 'End' ? true : $('#pickup-summary-view').hidden;
  showPickupSummary(open);
  $(open ? '#pickup-open' : '#orders-tab').focus();
};
$('#kitchen-settings').onclick = () => $('#kitchen-settings-dialog').showModal();
$('#settings-close').onclick = () => $('#kitchen-settings-dialog').close();
$('#printer-settings').onclick = () => nativeSettings('printer-settings');
$('#connect-settings').onclick = () => nativeSettings('connection-settings');
$('#tablet-settings').onclick = () => nativeSettings('kitchen-settings');
if (window.KitchenAndroid) {
  ['#printer-settings', '#connect-settings', '#tablet-settings'].forEach(selector => { $(selector).hidden = false; });
}

['#kitchen-date', '#kitchen-filter', '#kitchen-time-filter', '#kitchen-time-from', '#kitchen-time-to'].forEach(selector => $(selector).addEventListener('change', render));
$('#kitchen-search').oninput = render;
$('#order-print-toggle').addEventListener('change', event => {
  if (selectedOrderId !== null && printerEnabled) orderPrintChoices.set(selectedOrderId, event.target.checked);
  $('#order-print-state').textContent = event.target.checked
    ? 'Sí · se imprimirá al entregar'
    : (printerEnabled ? 'No · no se imprimirá' : 'No · impresora desactivada en Ajustes');
});
$('#today').onclick = () => { $('#kitchen-date').value = D.today(); render(); };
$('#sound').onclick = async () => {
  sound = !sound;
  if (sound) {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
    beep();
  }
  $('#sound').textContent = sound ? 'Desactivar sonido' : 'Activar sonido';
};
$('#fullscreen').onclick = async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch { notice('Este navegador no permite pantalla completa.'); }
};

document.addEventListener('click', async event => {
  const expand = event.target.closest('[data-order-expand]');
  if (expand) openOrder(Number(expand.dataset.orderExpand));
  if (event.target.closest('[data-close-order]')) $('#order-details').close();
  if (event.target.closest('[data-pickup-back]')) showPickupSummary(false);
  if (event.target.closest('[data-pickup-all]')) {
    $('#pickup-summary-view [data-pickup-range]').value = 'all';
    if (data) BrasaPickupSummary.update($('#pickup-summary-view'), data.orders);
  }
  const deliver = event.target.closest('[data-kitchen-status]');
  if (deliver) {
    const printRequested = deliver.id === 'order-details-deliver' ? $('#order-print-toggle').checked : undefined;
    await changeStatus(Number(deliver.dataset.kitchenStatus), Number(deliver.dataset.next), deliver.dataset.revision, printRequested);
  }
  const reprint = event.target.closest('[data-reprint]');
  if (!reprint || !window.BrasaKitchenRequest) return;
  if (!confirm('¿Reimprimir una copia adicional del ticket #' + reprint.dataset.reprint + '?')) return;
  try {
    reprint.disabled = true;
    await BrasaKitchenRequest('reprint', {id: Number(reprint.dataset.reprint)});
    notice('Ticket añadido a la cola de impresión.');
  } catch (error) { notice(error.message); }
  finally { reprint.disabled = false; }
});
document.addEventListener('change', event => {
  if (event.target.closest('#pickup-summary-view') && data) BrasaPickupSummary.update($('#pickup-summary-view'), data.orders);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
window.addEventListener('online', poll);
window.addEventListener('offline', () => connection(false, 'Sin conexión. Reintentando automáticamente.'));
window.returnToKitchenOrders = () => {
  for (const selector of ['#order-details', '#kitchen-settings-dialog']) {
    if ($(selector).open) { $(selector).close(); return true; }
  }
  if ($('#pickup-summary-view').hidden) return false;
  showPickupSummary(false);
  return true;
};
setInterval(poll, 1000);
poll();
