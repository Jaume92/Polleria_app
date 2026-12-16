package es.brasa.local;
public final class Schema3 {public static final String[] SQL={
"CREATE TABLE orders_v3(id INTEGER PRIMARY KEY,customerId INTEGER REFERENCES customers(id),name TEXT,phone TEXT,date TEXT,time TEXT,status INTEGER CHECK(status IN (0,3)),notes TEXT,created TEXT,demo INTEGER,legacyExcluded INTEGER NOT NULL DEFAULT 0)",
"CREATE TABLE order_lines_v3(orderId INTEGER REFERENCES orders_v3(id) ON DELETE CASCADE,position INTEGER,productId INTEGER REFERENCES products(id),name TEXT,price INTEGER,catalogPrice INTEGER,qty INTEGER CHECK(qty>0),notes TEXT,PRIMARY KEY(orderId,position))",
"CREATE TABLE status_history_v3(orderId INTEGER REFERENCES orders_v3(id) ON DELETE CASCADE,position INTEGER,status INTEGER CHECK(status IN (0,3)),at TEXT,PRIMARY KEY(orderId,position))",
"CREATE TABLE audit_v3(orderId INTEGER REFERENCES orders_v3(id) ON DELETE CASCADE,position INTEGER,field TEXT,before TEXT,after TEXT,at TEXT,PRIMARY KEY(orderId,position))",
"INSERT INTO orders_v3 SELECT id,customerId,name,phone,date,time,CASE WHEN status IN (3,4,5) THEN 3 ELSE 0 END,notes,created,demo,CASE WHEN status IN (4,5) THEN 1 ELSE 0 END FROM orders",
"INSERT INTO order_lines_v3 SELECT * FROM order_lines",
"INSERT INTO status_history_v3 SELECT orderId,position,CASE WHEN status IN (3,4,5) THEN 3 ELSE 0 END,at FROM status_history",
"INSERT INTO audit_v3 SELECT * FROM audit",
"INSERT INTO audit_v3 SELECT id,COALESCE((SELECT MAX(position)+1 FROM audit a WHERE a.orderId=orders.id),0),'Migración de estado',CAST(status AS TEXT),CASE WHEN status IN (4,5) THEN 'Archivado histórico; excluido de ventas' ELSE 'Pendiente' END,strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM orders WHERE status NOT IN (0,3)",
"DROP TABLE order_lines",
"DROP TABLE status_history",
"DROP TABLE audit",
"DROP TABLE orders",
"ALTER TABLE orders_v3 RENAME TO orders",
"ALTER TABLE order_lines_v3 RENAME TO order_lines",
"ALTER TABLE status_history_v3 RENAME TO status_history",
"ALTER TABLE audit_v3 RENAME TO audit",
"CREATE INDEX orders_date ON orders(date,time)",
"CREATE INDEX orders_customer ON orders(customerId)"
};}
