'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const connection = $('#connection');
  let busy = false;

  function localDate() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function clock() {
    $('#clock').textContent = new Intl.DateTimeFormat('es-ES', {hour: '2-digit', minute: '2-digit'}).format(new Date());
  }

  function render(snapshot) {
    $('#business').textContent = snapshot.business || 'Buen Provecho';
    $('#date-label').textContent = new Intl.DateTimeFormat('es-ES', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(new Date(`${snapshot.date || localDate()}T12:00:00`));
    $('#order-count').textContent = String(snapshot.orderCount || 0);
    $('#unit-count').textContent = String(snapshot.unitCount || 0);
    $('#updated-at').textContent = new Intl.DateTimeFormat('es-ES', {hour: '2-digit', minute: '2-digit', second: '2-digit'}).format(new Date());
    const rows = Array.isArray(snapshot.rows) ? snapshot.rows : [];
    $('#products').innerHTML = rows.map((row, index) => `<article class="product"><strong class="quantity">${row.quantity}</strong><div class="product-copy"><span class="rank">${String(index + 1).padStart(2, '0')}</span><h2>${escapeHtml(row.name)}</h2></div><span class="unit-label">uds.</span></article>`).join('');
    $('#products').setAttribute('aria-busy', 'false');
    $('#empty').hidden = rows.length > 0;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
  }

  async function refresh() {
    if (busy) return;
    busy = true;
    try {
      const response = await fetch('/api/tv', {cache: 'no-store', signal: AbortSignal.timeout(7000), headers: {Accept: 'application/json'}});
      if (!response.ok) throw new Error('Servidor no disponible');
      render(await response.json());
      connection.className = 'connection online';
      connection.querySelector('span').textContent = 'Conectado';
      $('#error').hidden = true;
    } catch {
      connection.className = 'connection offline';
      connection.querySelector('span').textContent = 'Sin conexión';
      $('#error').hidden = false;
      $('#products').setAttribute('aria-busy', 'false');
    } finally {
      busy = false;
    }
  }

  $('#refresh').addEventListener('click', refresh);
  $('#fullscreen').addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch { /* Algunos navegadores Android TV no ofrecen pantalla completa. */ }
  });
  clock();
  refresh();
  setInterval(clock, 1000);
  setInterval(refresh, 5000);
})();
