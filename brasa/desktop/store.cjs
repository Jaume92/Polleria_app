const {DatabaseSync}=require('node:sqlite');
const {pbkdf2Sync,randomBytes,timingSafeEqual}=require('node:crypto');
const fs=require('node:fs');const path=require('node:path');
const D=require('../domain.js');
class Store {
  constructor(filename){this.filename=filename;fs.mkdirSync(path.dirname(filename),{recursive:true});this.db=new DatabaseSync(filename);this.db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
    const version=this.db.prepare('PRAGMA user_version').get().user_version;if(version>3)throw Error('Base de datos de una versión posterior.');
    if(version===0)this.db.exec(`BEGIN;
      CREATE TABLE categories(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL);
      CREATE TABLE products(id INTEGER PRIMARY KEY,name TEXT NOT NULL,category_id INTEGER REFERENCES categories(id),price INTEGER CHECK(price>=0),description TEXT,active INTEGER,position INTEGER,image TEXT,demo INTEGER);
      CREATE TABLE customers(id INTEGER PRIMARY KEY,name TEXT NOT NULL,phone TEXT,normalized_phone TEXT,notes TEXT,demo INTEGER);
      CREATE UNIQUE INDEX customers_phone ON customers(normalized_phone) WHERE normalized_phone<>'';
      CREATE TABLE orders(id INTEGER PRIMARY KEY,customer_id INTEGER REFERENCES customers(id),name TEXT,phone TEXT,date TEXT,time TEXT,status INTEGER CHECK(status BETWEEN 0 AND 6),notes TEXT,created TEXT,demo INTEGER);
      CREATE INDEX orders_date ON orders(date,time); CREATE INDEX orders_customer ON orders(customer_id);
      CREATE TABLE order_lines(order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,position INTEGER,product_id INTEGER REFERENCES products(id),name TEXT,price INTEGER,catalog_price INTEGER,qty INTEGER CHECK(qty>0),notes TEXT,PRIMARY KEY(order_id,position));
      CREATE TABLE status_history(order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,position INTEGER,status INTEGER,at TEXT,PRIMARY KEY(order_id,position));
      CREATE TABLE audit(order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,position INTEGER,field TEXT,before_value TEXT,after_value TEXT,at TEXT,PRIMARY KEY(order_id,position));
      CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      PRAGMA user_version=2; COMMIT;`);
    if(version===1)this.upgradeProcessStatus();if(this.db.prepare('PRAGMA user_version').get().user_version<3)this.upgradeTwoStates();
    const insert=this.db.prepare('INSERT OR IGNORE INTO categories(id,name) VALUES(?,?)');D.categories.forEach((c,i)=>insert.run(i+1,c));
  }
  upgradeTwoStates(){
    const folder=path.join(path.dirname(this.filename),'backups');fs.mkdirSync(folder,{recursive:true});const backup=path.join(folder,`BRASA-antes-dos-estados-${Date.now()}-${randomBytes(3).toString('hex')}.sqlite`);this.db.exec("VACUUM INTO '"+backup.replace(/'/g,"''")+"'");this.db.exec(`BEGIN IMMEDIATE;ALTER TABLE orders ADD COLUMN legacy_excluded INTEGER NOT NULL DEFAULT 0;INSERT INTO audit SELECT id,COALESCE((SELECT MAX(position)+1 FROM audit a WHERE a.order_id=orders.id),0),'Migración de estado',CAST(status AS TEXT),CASE WHEN status IN (4,5) THEN 'Archivado histórico; excluido de ventas' ELSE 'Pendiente' END,strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM orders WHERE status NOT IN (0,3);UPDATE orders SET legacy_excluded=CASE WHEN status IN (4,5) THEN 1 ELSE 0 END,status=CASE WHEN status IN (3,4,5) THEN 3 ELSE 0 END;UPDATE status_history SET status=CASE WHEN status IN (3,4,5) THEN 3 ELSE 0 END;CREATE TRIGGER order_states_insert BEFORE INSERT ON orders WHEN NEW.status NOT IN (0,3) BEGIN SELECT RAISE(ABORT,'Solo Pendiente o Entregado'); END;CREATE TRIGGER order_states_update BEFORE UPDATE OF status ON orders WHEN NEW.status NOT IN (0,3) BEGIN SELECT RAISE(ABORT,'Solo Pendiente o Entregado'); END;PRAGMA user_version=3;COMMIT;`);
  }
  upgradeProcessStatus(){
    const folder=path.join(path.dirname(this.filename),'backups');fs.mkdirSync(folder,{recursive:true});
    const backup=path.join(folder,`BRASA-antes-estado-en-proceso-${Date.now()}-${randomBytes(3).toString('hex')}.sqlite`);
    this.db.exec("VACUUM INTO '"+backup.replace(/'/g,"''")+"'");
    this.db.exec('BEGIN IMMEDIATE');
    try{
      this.db.exec(`
        CREATE TABLE orders_v2(id INTEGER PRIMARY KEY,customer_id INTEGER REFERENCES customers(id),name TEXT,phone TEXT,date TEXT,time TEXT,status INTEGER CHECK(status BETWEEN 0 AND 6),notes TEXT,created TEXT,demo INTEGER);
        CREATE TABLE order_lines_v2(order_id INTEGER REFERENCES orders_v2(id) ON DELETE CASCADE,position INTEGER,product_id INTEGER REFERENCES products(id),name TEXT,price INTEGER,catalog_price INTEGER,qty INTEGER CHECK(qty>0),notes TEXT,PRIMARY KEY(order_id,position));
        CREATE TABLE status_history_v2(order_id INTEGER REFERENCES orders_v2(id) ON DELETE CASCADE,position INTEGER,status INTEGER,at TEXT,PRIMARY KEY(order_id,position));
        CREATE TABLE audit_v2(order_id INTEGER REFERENCES orders_v2(id) ON DELETE CASCADE,position INTEGER,field TEXT,before_value TEXT,after_value TEXT,at TEXT,PRIMARY KEY(order_id,position));
        INSERT INTO orders_v2 SELECT * FROM orders;
        INSERT INTO order_lines_v2 SELECT * FROM order_lines;
        INSERT INTO status_history_v2 SELECT * FROM status_history;
        INSERT INTO audit_v2 SELECT * FROM audit;
        DROP TABLE order_lines; DROP TABLE status_history; DROP TABLE audit; DROP TABLE orders;
        ALTER TABLE orders_v2 RENAME TO orders;
        ALTER TABLE order_lines_v2 RENAME TO order_lines;
        ALTER TABLE status_history_v2 RENAME TO status_history;
        ALTER TABLE audit_v2 RENAME TO audit;
        CREATE INDEX orders_date ON orders(date,time); CREATE INDEX orders_customer ON orders(customer_id);
        PRAGMA user_version=2;`);
      if(this.db.prepare('PRAGMA foreign_key_check').all().length)throw Error('La actualización no conserva las relaciones de los pedidos.');
      this.db.exec('COMMIT');
    }catch(error){this.db.exec('ROLLBACK');throw error;}
  }
  settingsRaw(){return Object.fromEntries(this.db.prepare('SELECT * FROM settings').all().map(r=>[r.key,JSON.parse(r.value)]));}
  state(){const meta=this.settingsRaw();return {schema:1,statusModel:D.empty().statusModel,nextOrder:meta.nextOrder||1024,nextProduct:meta.nextProduct||1,nextCustomer:meta.nextCustomer||1,demoLoaded:!!meta.demoLoaded,settings:{...D.defaults,...meta.config,business:D.businessName(meta.config?.business||D.defaults.business)},products:this.db.prepare('SELECT p.*,c.name category FROM products p JOIN categories c ON c.id=p.category_id ORDER BY position,id').all().map(p=>({id:p.id,name:p.name,category:p.category,price:p.price,description:p.description,active:!!p.active,position:p.position,image:p.image,demo:!!p.demo})),customers:this.db.prepare('SELECT * FROM customers ORDER BY name').all().map(c=>({id:c.id,name:c.name,phone:c.phone,notes:c.notes,demo:!!c.demo})),orders:this.db.prepare('SELECT * FROM orders ORDER BY date,time,id').all().map(o=>({id:o.id,customerId:o.customer_id,name:o.name,phone:o.phone,date:o.date,time:o.time,status:o.status,notes:o.notes,created:o.created,demo:!!o.demo,legacyExcluded:!!o.legacy_excluded,lines:this.db.prepare('SELECT * FROM order_lines WHERE order_id=? ORDER BY position').all(o.id).map(l=>({productId:l.product_id,name:l.name,price:l.price,catalogPrice:l.catalog_price,qty:l.qty,notes:l.notes})),history:this.db.prepare('SELECT status,at FROM status_history WHERE order_id=? ORDER BY position').all(o.id),audit:this.db.prepare('SELECT field,before_value,after_value,at FROM audit WHERE order_id=? ORDER BY position').all(o.id).map(a=>({field:a.field,before:a.before_value,after:a.after_value,at:a.at}))}))};}
  putMeta(key,value){this.db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));}
  save(next,security){D.validate(next);const prev=this.state();this.db.exec('BEGIN IMMEDIATE');try{
    const product=this.db.prepare('INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,category_id=excluded.category_id,price=excluded.price,description=excluded.description,active=excluded.active,position=excluded.position,image=excluded.image,demo=excluded.demo');
    for(const p of next.products)product.run(p.id,p.name,D.categories.indexOf(p.category)+1,p.price,p.description||'',+p.active,p.position,p.image||'chicken',+p.demo);
    const customer=this.db.prepare('INSERT INTO customers VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,phone=excluded.phone,normalized_phone=excluded.normalized_phone,notes=excluded.notes,demo=excluded.demo');
    // Actualizar teléfonos en dos pasos permite restaurar cambios cruzados sin conflictos intermedios.
    this.db.exec("UPDATE customers SET normalized_phone=''");
    for(const c of next.customers)customer.run(c.id,c.name,c.phone,D.phone(c.phone),c.notes||'',+c.demo);
    for(const o of prev.orders)if(!next.orders.some(n=>n.id===o.id))this.db.prepare('DELETE FROM orders WHERE id=?').run(o.id);
    const order=this.db.prepare('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET customer_id=excluded.customer_id,name=excluded.name,phone=excluded.phone,date=excluded.date,time=excluded.time,status=excluded.status,notes=excluded.notes,created=excluded.created,demo=excluded.demo,legacy_excluded=excluded.legacy_excluded');
    const line=this.db.prepare('INSERT INTO order_lines VALUES(?,?,?,?,?,?,?,?)');const history=this.db.prepare('INSERT INTO status_history VALUES(?,?,?,?)');const audit=this.db.prepare('INSERT INTO audit VALUES(?,?,?,?,?,?)');
    for(const o of next.orders){const old=prev.orders.find(x=>x.id===o.id);if(old&&JSON.stringify(old)===JSON.stringify(o))continue;order.run(o.id,o.customerId,o.name,o.phone,o.date,o.time,o.status,o.notes,o.created,+o.demo,+!!o.legacyExcluded);for(const table of ['order_lines','status_history','audit'])this.db.prepare(`DELETE FROM ${table} WHERE order_id=?`).run(o.id);o.lines.forEach((l,i)=>line.run(o.id,i,l.productId,l.name,l.price,l.catalogPrice,l.qty,l.notes||''));o.history.forEach((h,i)=>history.run(o.id,i,h.status,h.at));o.audit.forEach((a,i)=>audit.run(o.id,i,a.field,a.before,a.after,a.at));}
    for(const p of prev.products)if(!next.products.some(x=>x.id===p.id))this.db.prepare('DELETE FROM products WHERE id=?').run(p.id);
    for(const c of prev.customers)if(!next.customers.some(x=>x.id===c.id))this.db.prepare('DELETE FROM customers WHERE id=?').run(c.id);
    for(const k of ['nextOrder','nextProduct','nextCustomer','demoLoaded'])this.putMeta(k,next[k]);this.putMeta('config',next.settings);if(security!==undefined){this.putMeta('pin',security);this.putMeta('attempts',0);this.putMeta('blockedUntil',0);}this.db.exec('COMMIT');return this.state();
    }catch(e){this.db.exec('ROLLBACK');throw e;}}
  mutate(action,p){return this.save(D.mutate(structuredClone(this.state()),action,p));}
  hasPin(){return !!this.settingsRaw().pin;}
  checkPin(pin){const meta=this.settingsRaw();if(meta.blockedUntil>Date.now())throw Error('Demasiados intentos. Espera un minuto.');if(!meta.pin)return false;const hash=pbkdf2Sync(String(pin),Buffer.from(meta.pin.salt,'hex'),210000,32,'sha256');const ok=timingSafeEqual(hash,Buffer.from(meta.pin.hash,'hex'));this.putMeta('attempts',ok?0:(meta.attempts||0)+1);if(!ok&&(meta.attempts||0)>=4)this.putMeta('blockedUntil',Date.now()+60000);if(ok)this.putMeta('blockedUntil',0);return ok;}
  setPin(pin,old){if(this.hasPin()&&!this.checkPin(old))throw Error('PIN anterior incorrecto.');if(!/^\d{4,8}$/.test(pin))throw Error('Usa un PIN de 4 a 8 cifras.');const salt=randomBytes(32);this.putMeta('pin',{salt:salt.toString('hex'),hash:pbkdf2Sync(pin,salt,210000,32,'sha256').toString('hex')});this.putMeta('attempts',0);}
  backup(){return {format:'BRASA-HTML',version:1,exportedAt:new Date().toISOString(),state:this.state(),security:this.settingsRaw().pin||null};}
  validateBackup(text){let b;try{b=JSON.parse(text);}catch{throw Error('El archivo no es una copia JSON válida.');}if(b.format!=='BRASA-HTML'||b.version!==1)throw Error('Formato de copia incompatible.');D.validate(b.state);if(b.security&&(!/^[a-f0-9]{64}$/.test(b.security.salt)||!/^[a-f0-9]{64}$/.test(b.security.hash)))throw Error('PIN de la copia inválido.');return b;}
  restore(text,folder){const b=this.validateBackup(text);fs.mkdirSync(folder,{recursive:true});const preventive=path.join(folder,`BRASA-antes-restaurar-${Date.now()}.json`);fs.writeFileSync(preventive,JSON.stringify(this.backup()),{flag:'wx'});const old=this.state();for(const k of ['nextOrder','nextProduct','nextCustomer'])b.state[k]=Math.max(b.state[k],old[k]);this.save(b.state,b.security);return preventive;}
  close(){this.db.close();}
}
module.exports={Store};


