const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('brasa',{call:(action,payload)=>ipcRenderer.invoke('brasa',action,payload)});
