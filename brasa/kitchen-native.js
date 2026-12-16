'use strict';
(function(){
 if(!window.KitchenAndroid)return;
 const requests=new Map();let sequence=0;
 window.BrasaKitchenResponse=(id,result)=>{const p=requests.get(id);if(!p)return;requests.delete(id);clearTimeout(p.timeout);result.ok?p.resolve(result.data):p.reject(Error(result.error));};
 window.BrasaKitchenRequest=(action,data={})=>new Promise((resolve,reject)=>{const id=String(++sequence);const timeout=setTimeout(()=>{requests.delete(id);reject(Error('La tablet Pedidos no responde. Revisa Ethernet; la app reintentará automáticamente.'));},15000);requests.set(id,{resolve,reject,timeout});KitchenAndroid.request(id,action,JSON.stringify(data));});
 document.addEventListener('DOMContentLoaded',()=>{document.body.classList.add('native-kitchen');document.querySelector('#fullscreen').hidden=true;});
})();
