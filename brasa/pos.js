'use strict';

function productPick(p) {
  const qty = draft.lines.filter(line => line.productId === p.id).reduce((sum, line) => sum + line.qty, 0);
  return `<article class="product-tile ${qty ? 'is-selected' : ''}" aria-label="${esc(p.name)}">
    <button type="button" class="tile-main" data-action="add-product" data-id="${p.id}" aria-label="Añadir ${esc(p.name)}">
      <span class="tile-category">${esc(p.category)}</span>
      <strong>${esc(p.name)}</strong>
      <span class="tile-price">${D.money(p.price)}</span>
      ${qty ? `<span class="tile-selected">${qty} en el pedido</span>` : '<span class="tile-hint">Pulsa para añadir</span>'}
    </button>
    <div class="tile-counter" aria-label="Cantidad de ${esc(p.name)}">
      ${btn('decrease-product', '−', '', 'tile-minus', `data-id="${p.id}" aria-label="Restar ${esc(p.name)}" ${qty ? '' : 'disabled'}`)}
      <output aria-label="Unidades de ${esc(p.name)}">${qty}</output>
      ${btn('add-product', '+', '', 'tile-plus', `data-id="${p.id}" aria-label="Sumar ${esc(p.name)}"`)}
    </div>
  </article>`;
}

function editor() {
  const products = state.products
    .filter(p => p.active && p.name.toLowerCase().includes(productSearch.toLowerCase()))
    .sort((a, b) => a.position - b.position);
  const units = draft.lines.reduce((sum, line) => sum + line.qty, 0);
  return `${header(`<span class="editor-head">${btn('leave-editor', '<span class="sr-only">Volver</span>', 'back', 'icon-btn')}${draft.id ? `Editar pedido #${draft.id}` : 'Nuevo pedido'}</span>`, `<span class="pos-tip">Selecciona productos y prepara el pedido</span>`)}
    <form id="order-form" class="pos-layout">
      <section class="pos-products" aria-label="Seleccionar productos">
        <div class="pos-products-head">
          <div><h2>Productos</h2><p>Un toque para añadir. Usa + y − para ajustar.</p></div>
          <label class="search">${icon('search')}<input id="product-search" placeholder="Buscar producto…" value="${esc(productSearch)}" aria-label="Buscar producto"></label>
        </div>
        <div id="product-pick-list" class="product-tiles">
          ${products.map(productPick).join('') || '<div class="empty"><h2>No hay productos activos</h2><p>Añade productos desde la pantalla Productos.</p></div>'}
        </div>
        <div class="pos-products-foot"><span>${products.length} productos disponibles</span><span>Precios de catálogo · Cantidades editables</span></div>
      </section>
      <aside class="pos-ticket panel" aria-label="Pedido actual">
        <div class="pos-ticket-head"><h2>Pedido actual</h2><span class="unit-count">${units} ${units === 1 ? 'unidad' : 'unidades'}</span></div>
        <div class="pos-ticket-lines" aria-live="polite" aria-label="Lista de productos del pedido">
          ${draft.lines.length ? draft.lines.map((line, i) => `<div class="pos-ticket-line">
            <div class="ticket-line-title"><b>${esc(line.name)}</b><strong>${D.money(line.qty * line.price)}</strong>${btn('remove-line', '<span class="sr-only">Quitar ' + esc(line.name) + '</span>', 'cross', 'ticket-remove', `data-index="${i}"`)}</div>
            <div class="ticket-line-controls"><div class="ticket-line-counter">
              ${btn('qty', '−', '', '', `data-index="${i}" data-delta="-1" aria-label="Reducir ${esc(line.name)} en lista"`)}<span>${line.qty}</span>${btn('qty', '+', '', '', `data-index="${i}" data-delta="1" aria-label="Aumentar ${esc(line.name)} en lista"`)}
            </div><span class="unit-price">${D.money(line.price)} / ud.</span>${btn('edit-line', 'Editar', '', 'edit-line', `data-index="${i}"`)}</div>
            ${line.notes ? `<p class="line-note">${esc(line.notes)}</p>` : ''}
          </div>`).join('') : '<div class="ticket-placeholder"><span>Tu pedido empieza aquí</span><p>Pulsa un producto de la izquierda.<br>Las cantidades y el total se actualizarán al instante.</p></div>'}
        </div>
        <div class="pos-customer">
          <h3>Cliente y recogida</h3>
          <div class="field-pair">${field('name', 'Nombre', draft.name, 'text', true, 'autocomplete="off"')}${field('phone', 'Teléfono', draft.phone, 'tel', false, 'autocomplete="off"')}</div>
          <div id="customer-matches" class="customer-matches"></div>
          <div class="field-pair">${field('date', 'Fecha', draft.date, 'date', true)}${field('time', 'Hora', draft.time, 'time', true, 'step="60"')}</div>
          <div class="field pos-notes"><label for="order-notes">Observaciones</label><textarea id="order-notes" name="notes" rows="2" placeholder="Bien hecho, salsa aparte…">${esc(draft.notes)}</textarea></div>
        </div>
        <div class="pos-total"><span>Total del pedido</span><strong>${D.money(D.total(draft))}</strong></div>
        <div class="pos-save-actions">${btn('save-order', 'Guardar pedido', 'check', 'primary')}${btn('save-ticket', 'Guardar y generar ticket', 'print', 'secondary')}</div>
        ${btn('leave-editor', 'Cancelar pedido', '', 'pos-cancel')}
      </aside>
    </form>`;
}

