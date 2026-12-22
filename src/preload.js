const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('dialy', {
  cargar: () => ipcRenderer.invoke('cargar'),
  guardar: (datos) => ipcRenderer.invoke('guardar', datos),
  instalarActualizacion: () => ipcRenderer.send('instalar-actualizacion'),
  alAbrir: (fn) => ipcRenderer.on('abrir', (_e, fecha, id) => fn(fecha, id)),
  alActualizar: (fn) => ipcRenderer.on('actualizacion', (_e, estado) => fn(estado))
});
