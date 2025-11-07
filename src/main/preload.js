const { contextBridge, ipcRenderer } = require('electron');

// 安全地暴露API给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 设置相关
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

  // API凭据相关
  saveApiCredentials: (credentials) => ipcRenderer.invoke('save-api-credentials', credentials),
  clearApiCredentials: () => ipcRenderer.invoke('clear-api-credentials'),
  getApiStatus: () => ipcRenderer.invoke('get-api-status'),

  // 番茄钟相关
  startPomodoro: (duration) => ipcRenderer.invoke('start-pomodoro', duration),
  stopPomodoro: () => ipcRenderer.invoke('stop-pomodoro'),

  // 窗口操作
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  closeWindow: () => ipcRenderer.send('close-window'),
  quitApp: () => ipcRenderer.send('quit-app'),

  // 窗口拖动
  startDrag: () => ipcRenderer.send('startDrag'),
  dragWindow: (position) => ipcRenderer.send('dragWindow', position),

  // 监听事件
  onUpdateTime: (callback) => ipcRenderer.on('update-time', callback),
  onUpdateFlowRate: (callback) => ipcRenderer.on('update-flow-rate', callback),
  onPlaySound: (callback) => ipcRenderer.on('play-sound', callback),
  onSwitchMode: (callback) => ipcRenderer.on('switch-mode', callback),
});

// 全局错误处理
window.addEventListener('error', (event) => {
  console.error('全局错误:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('未处理的Promise拒绝:', event.reason);
});
