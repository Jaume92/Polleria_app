const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');const destination=process.argv[2]||path.join(root,'../BRASA-Tablets-Dev-Windows');
fs.mkdirSync(destination,{recursive:true});fs.cpSync(path.join(root,'node_modules/electron/dist'),destination,{recursive:true});
const application=path.join(destination,'resources/app');fs.mkdirSync(application,{recursive:true});
for(const name of ['index.html','network.js','kitchen.html','kitchen-native.js','kitchen.js','styles.css','app.js','pos.js','orders.js','history.js','bridge.js','android-bridge.js','domain.js','receipt.js', 'analytics.js', 'statistics.js','package.json','desktop','assets','README.md'])fs.cpSync(path.join(root,name),path.join(application,name),{recursive:true});
const exe=path.join(destination,'electron.exe'),renamed=path.join(destination,'BRASA.exe');
if(fs.existsSync(exe)){if(fs.existsSync(renamed))fs.unlinkSync(renamed);fs.renameSync(exe,renamed);}
fs.writeFileSync(path.join(destination,'LEEME.txt'),'BRASA Demo · HTML/CSS · Windows x64\r\n\r\nAbre BRASA.exe. Conserva toda esta carpeta. No necesita Flutter ni Node instalados.\r\nEn Configuración puedes cargar la demo de 28 productos.\r\nLos datos se guardan en SQLite en %APPDATA%\\BRASA Tablets Dev\\brasa.sqlite.\r\nLa carpeta resources\\app contiene el HTML, CSS y JavaScript.\r\n');
if(process.env.BRASA_RCEDIT){require('node:child_process').execFileSync(process.env.BRASA_RCEDIT,[renamed,'--set-icon',path.join(root,'assets/app.ico'),'--set-version-string','ProductName','BRASA Demo','--set-version-string','FileDescription','BRASA Demo','--set-version-string','OriginalFilename','BRASA.exe','--set-version-string','InternalName','BRASA Demo','--set-file-version','2.0.0','--set-product-version','2.0.0']);}
console.log(destination);




