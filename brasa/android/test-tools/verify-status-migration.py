"""Execute the exact Android v3 migration statements on SQLite, without a device."""
from pathlib import Path
import json,re,sqlite3
root=Path(__file__).resolve().parents[2]
schema=json.loads((root/'test/fixtures/android-v2-schema.json').read_text(encoding='utf-8'))
source=(root/'android/app/src/main/java/es/brasa/local/Schema3.java').read_text(encoding='utf-8')
statements=[json.loads(m) for m in re.findall(r'^"(?:[^"\\]|\\.)*"',source,re.M)]
db=sqlite3.connect(':memory:',isolation_level=None)
db.execute('PRAGMA foreign_keys=ON')
for sql in schema:db.execute(sql)
db.executescript("INSERT INTO categories VALUES('Pollos');INSERT INTO products VALUES(1,'Pollo','Pollos',1150,'',1,0,'',0);INSERT INTO customers VALUES(1,'Prueba','','',0,'');INSERT INTO settings VALUES('pin','hash-preservado');")
for status in range(7):
 db.execute("INSERT INTO orders VALUES(?,1,'Prueba','','2026-11-01','13:23',?,'Sin sal','2026-11-01T10:00:00Z',0)",(status+1,status))
 db.execute("INSERT INTO order_lines VALUES(?,0,1,'Pollo',1150,1150,2,'Salsa aparte')",(status+1,))
 db.execute("INSERT INTO status_history VALUES(?,0,?,'2026-11-01T10:00:00Z')",(status+1,status))
db.execute('BEGIN')
for sql in statements:db.execute(sql)
assert not db.execute('PRAGMA foreign_key_check').fetchall()
db.execute('COMMIT')
assert [r[0] for r in db.execute('SELECT status FROM orders ORDER BY id')]==[0,0,0,3,3,3,0]
assert db.execute('SELECT count(*) FROM orders WHERE legacyExcluded=1').fetchone()[0]==2
assert db.execute('SELECT sum(price*qty) FROM order_lines').fetchone()[0]==16100
assert db.execute("SELECT value FROM settings WHERE key='pin'").fetchone()[0]=='hash-preservado'
for status in (1,2,4,5,6):
 try:db.execute('UPDATE orders SET status=? WHERE id=1',(status,))
 except sqlite3.IntegrityError:pass
 else:raise AssertionError('Estado intermedio admitido')
print('OK: migración Android v3 conserva datos, precios y PIN, archiva cancelados y solo admite Pendiente/Entregado.')
