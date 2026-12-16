(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./domain.js'));
  } else {
    root.BrasaPickupSummary = factory(root.BrasaDomain);
  }
})(typeof globalThis === 'undefined' ? this : globalThis, function (domain) {
  'use strict';

  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function build(orders, options) {
    const groups = new Map();
    let orderCount = 0;
    let unitCount = 0;

    for (const order of orders) {
      if (!domain.isActive(order) || order.date !== options.date ||
          !Number.isFinite(domain.pickupMinutes(order.time)) ||
          !domain.inPickupRange(order.time, options.range, options.from, options.to)) continue;

      orderCount++;
      for (const line of order.lines) {
        if (!Number.isSafeInteger(line.qty) || line.qty <= 0) continue;
        const identity = line.productId ?? String(line.name).normalize('NFC').trim().toLowerCase();
        const key = JSON.stringify(identity);
        const row = groups.get(key) || {name: line.name, quantity: 0};
        row.quantity += line.qty;
        unitCount += line.qty;
        groups.set(key, row);
      }
    }

    // Keep the kitchen priority visible: highest outstanding quantity first.
    // Alphabetical name is a stable tie-breaker when counts match.
    const rows = [...groups.values()].sort((left, right) =>
      right.quantity - left.quantity || left.name.localeCompare(right.name, 'es'));
    return {rows, orderCount, unitCount};
  }

  function pageHtml(options) {
    return `<div class="pickup-summary">
      <div class="pickup-filters">
        <label>Fecha<input type="date" data-pickup-date value="${escape(options.date)}"></label>
        <label>Hora de recogida<select data-pickup-range>
          <option value="all">Todo el horario</option>
          ${domain.pickupRanges.map(range => `<option value="${range}" ${range === options.range ? 'selected' : ''}>${range.replace('/', ' – ')}</option>`).join('')}
          <option value="custom" ${options.range === 'custom' ? 'selected' : ''}>Otro intervalo…</option>
        </select></label>
        <button type="button" class="secondary" data-pickup-all>Todo el horario</button>
      </div>
      <div class="pickup-custom" data-pickup-custom hidden>
        <label>Desde<input type="time" step="60" data-pickup-from value="${escape(options.from || '13:00')}"></label>
        <label>Hasta<input type="time" step="60" data-pickup-to value="${escape(options.to || '13:45')}"></label>
      </div>
      <p class="pickup-error" data-pickup-error role="alert" hidden></p>
      <p class="pickup-count" data-pickup-count aria-live="polite"></p>
      <div class="pickup-table-wrap">
        <table class="pickup-table">
          <thead><tr><th scope="col">Cantidad pendiente</th><th scope="col">Producto</th></tr></thead>
          <tbody data-pickup-rows></tbody>
        </table>
      </div>
      <p class="pickup-empty" data-pickup-empty hidden>No hay productos pendientes para esta fecha y horario.</p>
      <footer class="pickup-footer">
        <button type="button" class="secondary" data-pickup-back>Volver a pedidos</button>
        <p>Las cantidades se descuentan al confirmar la entrega de los pedidos.</p>
      </footer>
    </div>`;
  }

  function readOptions(container) {
    return {
      date: container.querySelector('[data-pickup-date]').value,
      range: container.querySelector('[data-pickup-range]').value,
      from: container.querySelector('[data-pickup-from]').value,
      to: container.querySelector('[data-pickup-to]').value
    };
  }

  function update(container, orders) {
    const options = readOptions(container);
    const custom = options.range === 'custom';
    const invalid = custom && (!Number.isFinite(domain.pickupMinutes(options.from)) ||
      !Number.isFinite(domain.pickupMinutes(options.to)) || options.to <= options.from);
    container.querySelector('[data-pickup-custom]').hidden = !custom;
    const error = container.querySelector('[data-pickup-error]');
    error.hidden = !invalid;
    error.textContent = invalid ? 'Elige una hora final posterior a la inicial.' : '';

    const summary = build(orders, options);
    container.querySelector('[data-pickup-count]').textContent =
      `${summary.orderCount} ${summary.orderCount === 1 ? 'pedido pendiente' : 'pedidos pendientes'} · ${summary.unitCount} ${summary.unitCount === 1 ? 'unidad' : 'unidades'}`;
    const body = container.querySelector('[data-pickup-rows]');
    const markup = summary.rows.map(row => `<tr><td>${row.quantity}</td><td>${escape(row.name)}</td></tr>`).join('');
    if (body.pickupMarkup !== markup) {
      body.innerHTML = markup;
      body.pickupMarkup = markup;
    }
    container.querySelector('[data-pickup-empty]').hidden = summary.rows.length > 0 || invalid;
    return summary;
  }

  return {build, pageHtml, readOptions, update};
});
