const { contextBridge, ipcRenderer } = require('electron');

// 为渲染进程暴露安全的API
contextBridge.exposeInMainWorld('electronAPI', {
  // 发送消息到Ollama
  sendMessage: (message) => ipcRenderer.invoke('send-message', message),
  
  // 流式发送消息到Ollama
  sendMessageStream: (message, onChunk) => {
    // 注册一次性监听器来接收流式数据
    ipcRenderer.invoke('send-message-stream', message).then(() => {
      // 请求已发送，等待数据块
    });
    
    // 监听流式数据块
    const chunkListener = (event, chunk) => {
      onChunk(chunk);
    };
    
    ipcRenderer.on('message-chunk', chunkListener);
    
    // 返回一个取消函数，用于清理监听器
    return () => {
      ipcRenderer.removeListener('message-chunk', chunkListener);
    };
  },
  
  // 获取天气信息
  getWeather: (location) => ipcRenderer.invoke('get-weather', location),
  
  // 获取可用工具
  getAvailableTools: () => ipcRenderer.invoke('get-available-tools'),
  
  // 监听事件
  on: (channel, callback) => {
    const validChannels = ['message-response', 'weather-update'];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => callback(...args));
    }
  },
  
  // 移除监听器
  removeListener: (channel, callback) => {
    ipcRenderer.removeListener(channel, callback);
  }
});