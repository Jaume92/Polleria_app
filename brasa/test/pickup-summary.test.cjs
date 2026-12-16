const {test} = require('node:test');
const assert = require('node:assert/strict');
const Summary = require('../pickup-summary.js');

const options = {date: '2026-11-22', range: 'all', from: '13:00', to: '13:45'};
const line = (qty, productId = 1, name = 'Pollo') => ({productId, name, qty});
const order = (id, time, lines, extra = {}) => ({id, time, lines, date: options.date, status: 0, ...extra});

test('Suma unidades por producto y ordena de mayor a menor, separando productos', () => {
  const result = Summary.build([
    order(1, '13:23', [line(2), line(1, 2, '1/2 pollo')]),
    order(2, '13:23', [line(3), line(2, 3, 'Patatas')]),
    order(3, '13:00', [line(4)])
  ], options);
  assert.equal(result.orderCount, 3);
  assert.equal(result.unitCount, 12);
  assert.deepEqual(result.rows, [
    {name: 'Pollo', quantity: 9},
    {name: 'Patatas', quantity: 2},
    {name: '1/2 pollo', quantity: 1}
  ]);
});

test('Una entrega descuenta solo sus productos y elimina las filas que quedan en cero', () => {
  const orders = [order(1, '13:23', [line(2), line(1, 3, 'Patatas')]), order(2, '13:23', [line(3)])];
  assert.equal(Summary.build(orders, options).unitCount, 6);
  orders[0].status = 3;
  assert.deepEqual(Summary.build(orders, options), {
    orderCount: 1, unitCount: 3, rows: [{name: 'Pollo', quantity: 3}]
  });
  orders[1].status = 3;
  assert.deepEqual(Summary.build(orders, options), {orderCount: 0, unitCount: 0, rows: []});
});

test('Fecha, límites de media hora y rango personalizado usan las reglas del filtro existente', () => {
  const orders = [
    order(1, '13:23', [line(2)]), order(2, '13:30', [line(3)]),
    order(3, '13:45', [line(4)]), order(4, '16:00', [line(5)]),
    order(5, '13:23', [line(99)], {date: '2026-11-23'})
  ];
  assert.equal(Summary.build(orders, {...options, range: '13:00/13:30'}).unitCount, 2);
  assert.equal(Summary.build(orders, {...options, range: '13:30/14:00'}).unitCount, 7);
  assert.equal(Summary.build(orders, {...options, range: 'custom'}).unitCount, 9);
  assert.equal(Summary.build(orders, {...options, range: '15:30/16:00'}).unitCount, 5);
  assert.equal(Summary.build(orders, {...options, range: 'custom', from: '14:00', to: '13:00'}).unitCount, 0);
});

test('Excluye entregados, archivados y horas inválidas, pero incluye pedidos pendientes de demo', () => {
  const result = Summary.build([
    order(1, '13:23', [line(5)], {status: 3}),
    order(2, '13:23', [line(6)], {legacyExcluded: true}),
    order(3, 'invalid', [line(7)]),
    order(4, '13:23', [line(2)], {demo: true})
  ], options);
  assert.equal(result.unitCount, 2);
  assert.equal(result.orderCount, 1);
});

test('Admite líneas históricas sin identificador y no mezcla productos distintos con el mismo nombre', () => {
  const result = Summary.build([
    order(1, '13:23', [{name: 'Pollo', qty: 1}, {name: 'Pollo', qty: 2}]),
    order(2, '13:23', [line(4), line(5, 9)])
  ], options);
  assert.deepEqual(result.rows.map(row => row.quantity).sort(), [3, 4, 5]);
  assert.equal(result.unitCount, 12);
});
