const {test}=require('node:test');const assert=require('node:assert/strict');const D=require('../domain.js');
test('Los seis tramos de media hora cubren 13:00 a 16:00 sin solaparse',()=>{
 assert.equal(D.pickupRanges.length,6);
 for(let minute=13*60;minute<=16*60;minute++){
  const time=`${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;
  assert.equal(D.pickupRanges.filter(r=>D.inPickupRange(time,r)).length,1,time);
 }
 assert.equal(D.inPickupRange('12:59',D.pickupRanges[0]),false);assert.equal(D.inPickupRange('16:01',D.pickupRanges.at(-1)),false);
});
test('Un pedido a las 13:23 aparece en su tramo y también en 13:00–13:45',()=>{
 assert.equal(D.inPickupRange('13:23','13:00/13:30'),true);assert.equal(D.inPickupRange('13:23','13:30/14:00'),false);
 assert.equal(D.inPickupRange('13:23','custom','13:00','13:45'),true);assert.equal(D.inPickupRange('13:45','custom','13:00','13:45'),true);assert.equal(D.inPickupRange('13:46','custom','13:00','13:45'),false);
});
test('Todo el horario conserva pedidos fuera del servicio y los intervalos inválidos no coinciden',()=>{
 assert.equal(D.inPickupRange('12:30','all'),true);assert.equal(D.inPickupRange('18:00','all'),true);
 for(const [a,b] of [['14:00','13:00'],['13:00','13:00'],['','13:45'],['25:00','26:00']])assert.equal(D.inPickupRange('13:23','custom',a,b),false);
 assert.equal(D.inPickupRange('no-hora','13:00/13:30'),false);
});
