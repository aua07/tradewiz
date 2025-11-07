// analysis/preload.js
contextBridge.exposeInMainWorld('tradewizAPI', {
  invokeAnalyze: (invoice) => {
    const handleProgress = (event, data) => {
      if (window.tradewizAPI.onProgress) {
        window.tradewizAPI.onProgress(data);
      }
    };
    
    ipcRenderer.on('analysis:progress', handleProgress);
    
    return ipcRenderer.invoke('invoice:analyze', invoice).finally(() => {
      ipcRenderer.removeListener('analysis:progress', handleProgress);
    });
  },
  refreshPriceStats: (params) => ipcRenderer.invoke('priceStats:refresh', params),
  saveKeys: (keys) => ipcRenderer.invoke('keys:save', keys),
  readKeys: (opts) => ipcRenderer.invoke('keys:read', opts),
  generateAuditPacket: (invoiceId) => ipcRenderer.invoke('invoice:generateAuditPacket', { invoiceId }),
  onProgress: null // Will be set by the renderer
});

