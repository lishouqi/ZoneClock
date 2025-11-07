const { app, BrowserWindow, ipcMain, screen, Menu } = require('electron');
const path = require('path');
const Store = require('electron-store');
const keytar = require('keytar');
const crypto = require('crypto');
const fs = require('fs');

// 读取配置文件
let appConfig = {};
try {
  const configPath = path.join(__dirname, '../../config.json');
  const configData = fs.readFileSync(configPath, 'utf8');
  appConfig = JSON.parse(configData);
  console.log('[Config] 配置文件加载成功:', configPath);
} catch (error) {
  console.error('[Config] 配置文件加载失败，使用默认配置:', error.message);
  // 默认配置
  appConfig = {
    api: {
      apiKey: '7da816bb-4842-49dc-b932-99007dac3ea2',
      endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
      model: 'ep-20250424170354-52mbn'
    },
    detection: {
      checkInterval: 10000,
      screenshotQuality: { width: 1280, height: 720 }
    },
    timeFlow: {
      workFlowMin: 0.8,
      workFlowDecrement: 0.01,
      entertainmentFlowMax: 1.2,
      entertainmentFlowIncrement: 0.01,
      idleFlow: 1.0
    }
  };
}

// 日志管理器
class Logger {
  constructor() {
    this.logDir = path.join(app.getPath('userData'), 'logs');
    this.ensureLogDir();
    this.currentLogFile = this.getLogFilePath();
  }

  ensureLogDir() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  getLogFilePath() {
    const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    return path.join(this.logDir, `zoneclock-${date}.log`);
  }

  formatMessage(level, module, message, data = null) {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    let logLine = `[${timestamp}] [${level}] [${module}] ${message}`;
    if (data) {
      logLine += ` | ${JSON.stringify(data)}`;
    }
    return logLine;
  }

  write(level, module, message, data = null) {
    const formattedMsg = this.formatMessage(level, module, message, data);

    // 输出到控制台
    if (level === 'ERROR') {
      console.error(formattedMsg);
    } else {
      console.log(formattedMsg);
    }

    // 写入文件
    try {
      fs.appendFileSync(this.currentLogFile, formattedMsg + '\n');
    } catch (error) {
      console.error('写入日志文件失败:', error);
    }
  }

  info(module, message, data = null) {
    this.write('INFO', module, message, data);
  }

  warn(module, message, data = null) {
    this.write('WARN', module, message, data);
  }

  error(module, message, data = null) {
    this.write('ERROR', module, message, data);
  }

  // 清理超过7天的日志文件
  cleanOldLogs() {
    try {
      const files = fs.readdirSync(this.logDir);
      const now = Date.now();
      const maxAge = 7 * 24 * 60 * 60 * 1000; // 7天

      files.forEach(file => {
        const filePath = path.join(this.logDir, file);
        const stats = fs.statSync(filePath);
        if (now - stats.mtime.getTime() > maxAge) {
          fs.unlinkSync(filePath);
          this.info('Logger', '清理过期日志文件', { file });
        }
      });
    } catch (error) {
      this.error('Logger', '清理日志失败', { error: error.message });
    }
  }
}

const logger = new Logger();

// 配置存储
const store = new Store({
  defaults: {
    settings: {
      focusSpeed: 0.8,
      pomodoroDuration: 25,
      screenshotInterval: 10000, // 10秒
    },
  },
});

// 全局状态
let mainWindow = null;
let timeFlowRate = 1.0;
let isPomodoroMode = false;
let pomodoroRemaining = 0;
let lastDetectedState = null; // 追踪上次检测到的状态

// 创建主窗口
function createWindow() {
  // 精确计算时钟内容的实际宽度
  // 2个time-card: 每个 min-width: 60px + padding: 1rem(16px) * 2 + margin: 0.2rem(3.2px) * 2 = 60 + 32 + 6.4 = 98.4px
  // 1个time-separator: 冒号宽度约20px + margin: 0.2rem(3.2px) * 2 = 20 + 6.4 = 26.4px
  // clock-display padding: 1rem(16px) * 2 = 32px
  // 总宽度 ≈ 98.4 * 2 + 26.4 + 32 = 255.2px
  const clockContentWidth = 260; // 精确计算的时钟内容宽度
  const { width: screenWidth } = screen.getPrimaryDisplay().workAreaSize;
  const windowWidth = Math.min(clockContentWidth, screenWidth);

  mainWindow = new BrowserWindow({
    width: windowWidth,
    height: 120, // 保持小窗口，不影响桌面其他内容
    x: 0,
    y: 0,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: true,
    focusable: true,
    fullscreenable: false,
    maximizable: false,
    minimizable: false,
    titleBarStyle: 'customButtonsOnHover',
    titleBarOverlay: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // 设置窗口置顶级别为 normal，避免影响其他应用
  mainWindow.setAlwaysOnTop(true, 'normal', 1);

  // 启用窗口拖动
  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.executeJavaScript(`
      document.addEventListener('DOMContentLoaded', () => {
        const container = document.getElementById('clock-display');
        if (container) {
          container.addEventListener('mousedown', (e) => {
            if (e.button === 0) { // 只处理左键
              e.preventDefault();
              e.stopPropagation();
              window.electronAPI.startDrag();
            }
          });
        }
      });
    `);
  });

  // 加载UI
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  // 开发模式下打开开发者工具
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  // 窗口事件
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // 完全阻止主进程的右键菜单，让渲染进程处理
  mainWindow.webContents.on('context-menu', (event) => {
    event.preventDefault();
  });

  return mainWindow;
}

// 高精度定时器
class HighPrecisionTimer {
  constructor(callback, interval) {
    this.callback = callback;
    this.interval = interval;
    this.startTime = null;
    this.lastExecution = null;
    this.timeoutId = null;
    this.isActive = false;
  }

  start() {
    if (this.isActive) {
      return;
    }

    this.isActive = true;
    this.startTime = performance.now();
    this.lastExecution = this.startTime;
    this.scheduleNext();
  }

  stop() {
    this.isActive = false;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  scheduleNext() {
    if (!this.isActive) {
      return;
    }

    const now = performance.now();
    const nextExecution = this.lastExecution + this.interval;

    if (now >= nextExecution) {
      this.callback();
      this.lastExecution = now;
    }

    // 使用setTimeout而不是requestAnimationFrame，避免主进程卡顿
    const timeUntilNextFrame = Math.max(0, nextExecution - performance.now());
    this.timeoutId = setTimeout(() => this.scheduleNext(), timeUntilNextFrame);
  }
}

// 时间流速控制器
class TimeFlowController {
  constructor() {
    this.baseTime = Date.now();
    this.lastUpdateTime = performance.now();
    this.timer = new HighPrecisionTimer(() => this.updateTime(), 1000);
  }

  updateTime() {
    if (!mainWindow) {
      return;
    }

    const now = performance.now();
    const elapsed = (now - this.lastUpdateTime) / 1000; // 转换为秒
    const timeToAdd = elapsed * timeFlowRate;

    this.baseTime += timeToAdd * 1000; // 转换为毫秒
    this.lastUpdateTime = now;

    // 更新显示
    if (isPomodoroMode) {
      this.updatePomodoro(timeToAdd);
    } else {
      this.updateClock();
    }
  }

  updateClock() {
    const now = new Date(this.baseTime);
    const timeString = now.toLocaleTimeString('zh-CN', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    if (mainWindow) {
      mainWindow.webContents.send('update-time', {
        type: 'clock',
        time: timeString,
      });
    }
  }

  updatePomodoro(elapsedSeconds) {
    if (pomodoroRemaining <= 0) {
      this.finishPomodoro();
      return;
    }

    // 根据实际经过的时间（已考虑时间流速）减少剩余时间
    pomodoroRemaining -= elapsedSeconds * 1000;

    // 确保不会变成负数
    if (pomodoroRemaining < 0) {
      pomodoroRemaining = 0;
    }

    const minutes = Math.floor(pomodoroRemaining / 60000);
    const seconds = Math.floor((pomodoroRemaining % 60000) / 1000);
    const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    if (mainWindow) {
      mainWindow.webContents.send('update-time', {
        type: 'pomodoro',
        time: timeString,
      });
    }
  }

  finishPomodoro() {
    isPomodoroMode = false;
    pomodoroRemaining = 0;

    // 播放提示音
    if (mainWindow) {
      mainWindow.webContents.send('play-sound', 'complete');
      mainWindow.webContents.send('switch-mode', 'clock');
    }
  }

  start() {
    this.timer.start();
  }

  stop() {
    this.timer.stop();
  }

  setPomodoro(durationMinutes) {
    isPomodoroMode = true;
    pomodoroRemaining = durationMinutes * 60000;
    this.baseTime = Date.now();
    this.lastUpdateTime = performance.now();
  }

  resetToClock() {
    isPomodoroMode = false;
    pomodoroRemaining = 0;
    this.baseTime = Date.now();
    this.lastUpdateTime = performance.now();
  }
}

// 截图管理器
class ScreenshotManager {
  constructor() {
    this.screenshotDir = this.getOrCreateScreenshotDir();
  }

  getOrCreateScreenshotDir() {
    const fs = require('fs');
    const path = require('path');
    const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD格式
    const dirPath = path.join(__dirname, '../../screenshots', date);

    try {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
        logger.info('Screenshot', '创建截图目录', { path: dirPath });
      }
      return dirPath;
    } catch (error) {
      logger.error('Screenshot', '创建截图目录失败', { error: error.message });
      // 如果创建失败，回退到原始目录
      return path.join(__dirname, '../../');
    }
  }

  async cleanupOldScreenshots() {
    const fs = require('fs');
    const path = require('path');
    const currentDir = path.dirname(this.screenshotDir);
    const today = new Date().toISOString().split('T')[0];

    try {
      const dirs = fs.readdirSync(currentDir, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name);

      for (const dir of dirs) {
        const dirPath = path.join(currentDir, dir);
        if (dir !== today) {
          logger.info('Screenshot', '清理过期截图目录', { path: dirPath });
          fs.rmSync(dirPath, { recursive: true, force: true });
        }
      }
    } catch (error) {
      logger.error('Screenshot', '清理过期截图失败', { error: error.message });
    }
  }
}

// AI专注度检测器
class AIDetector {
  constructor() {
    this.apiClient = new APIClient();
    this.timer = null;
    this.screenshotManager = new ScreenshotManager();
    this.currentInterval = null;
    this.isRunning = false;
  }

  async captureScreen() {
    try {
      const { desktopCapturer } = require('electron');

      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: appConfig.detection.screenshotQuality, // 从配置读取
      });

      const primaryDisplay = sources.find(source =>
        source.id.startsWith('screen:'),
      );

      if (primaryDisplay) {
        const thumbnail = primaryDisplay.thumbnail;
        // 压缩图片并转为Base64
        const imageData = thumbnail.toPNG();
        const base64 = imageData.toString('base64');

        // 保存截图到指定目录
        const fs = require('fs');
        const path = require('path');
        const timestamp = new Date().toISOString().replace(/:/g, '-');
        const filename = `screenshot_${timestamp}.png`;
        const filepath = path.join(this.screenshotManager.screenshotDir, filename);

        fs.writeFileSync(filepath, imageData);
        logger.info('Screenshot', '截图成功', {
          file: filename,
          size: `${Math.round(base64.length / 1024)}KB`
        });

        return base64;
      }
      logger.warn('Screenshot', '未找到主显示屏');
      return null;
    } catch (error) {
      logger.error('Screenshot', '截图失败', { error: error.message });
      return null;
    }
  }

  async analyzeFocus(imageBase64) {
    try {
      const result = await this.apiClient.analyzeImage(imageBase64);
      logger.info('AI', 'AI分析完成', { result });
      return result;
    } catch (error) {
      logger.error('AI', 'AI分析失败', { error: error.message });
      return 'IDLE'; // 失败时默认为非工作状态
    }
  }

  async checkFocus() {
    const startTime = Date.now();
    logger.info('AI', '开始专注度检测');

    const imageBase64 = await this.captureScreen();
    if (imageBase64) {
      const result = await this.analyzeFocus(imageBase64);

      if (result === 'WORK') {
        if (lastDetectedState === 'WORK') {
          // 连续工作：流速递减，最低配置值
          timeFlowRate = Math.max(appConfig.timeFlow.workFlowMin, timeFlowRate - appConfig.timeFlow.workFlowDecrement);
          logger.info('TimeFlow', '连续工作', {
            flowRate: timeFlowRate.toFixed(2),
            trend: '↓'
          });
        } else {
          // 从其他状态切换到工作：从 1.0 开始
          timeFlowRate = 1.0;
          logger.info('TimeFlow', '切换到工作状态', {
            flowRate: timeFlowRate.toFixed(2),
            from: lastDetectedState || 'NONE'
          });
        }
        lastDetectedState = 'WORK';
      } else if (result === 'ENTERTAINMENT') {
        if (lastDetectedState === 'ENTERTAINMENT') {
          // 连续娱乐：流速递增，最高配置值
          timeFlowRate = Math.min(appConfig.timeFlow.entertainmentFlowMax, timeFlowRate + appConfig.timeFlow.entertainmentFlowIncrement);
          logger.info('TimeFlow', '连续娱乐', {
            flowRate: timeFlowRate.toFixed(2),
            trend: '↑'
          });
        } else {
          // 从其他状态切换到娱乐：从 1.0 开始
          timeFlowRate = 1.0;
          logger.info('TimeFlow', '切换到娱乐状态', {
            flowRate: timeFlowRate.toFixed(2),
            from: lastDetectedState || 'NONE'
          });
        }
        lastDetectedState = 'ENTERTAINMENT';
      } else {
        // IDLE：流速重置为配置值，状态清零
        timeFlowRate = appConfig.timeFlow.idleFlow;
        lastDetectedState = null;
        logger.info('TimeFlow', '检测到空闲状态', {
          flowRate: timeFlowRate.toFixed(2),
          reset: true
        });
      }

      if (mainWindow) {
        mainWindow.webContents.send('update-flow-rate', timeFlowRate);
      }
    } else {
      logger.warn('AI', '截图失败，跳过本次检测');
    }

    const elapsedTime = Date.now() - startTime;
    logger.info('AI', '专注度检测完成', {
      耗时: `${(elapsedTime / 1000).toFixed(2)}秒`,
      下次检测: `${this.currentInterval / 1000}秒后`
    });

    // AI 分析完成后，等待配置的间隔时间再进行下一次检测
    this.scheduleNext();
  }

  scheduleNext() {
    if (this.isRunning) {
      this.timer = setTimeout(() => this.checkFocus(), this.currentInterval);
    }
  }

  start() {
    // 从用户设置中读取截图间隔，如果没有则使用默认值
    const settings = store.get('settings');
    const interval = settings.screenshotInterval || 60000; // 默认60秒
    this.currentInterval = interval;
    this.isRunning = true;

    logger.info('AI', '启动专注度检测', { interval: `${interval / 1000}秒` });

    // 立即执行第一次检测（checkFocus 内部会调用 scheduleNext 安排下一次）
    this.checkFocus();
  }

  stop() {
    this.isRunning = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
      logger.info('AI', '停止专注度检测');
    }
  }

  restart() {
    logger.info('AI', '重启专注度检测（应用新配置）');
    this.stop();
    this.start();
  }
}

// API客户端
class APIClient {
  constructor() {
    this.apiKey = appConfig.api.apiKey; // 从配置文件读取
    this.endpoint = appConfig.api.endpoint;
    this.model = appConfig.api.model;
    this.loadCredentials();
  }

  async loadCredentials() {
    try {
      // 由于API密钥已内置，这里只检查是否需要从存储中加载用户自定义的密钥
      const storedKey = await keytar.getPassword('ZoneClock', 'api-key');
      if (storedKey) {
        this.apiKey = storedKey;
      }
    } catch (error) {
      // Capture error for debugging but don't log to console in production
    }
  }

  async saveCredentials(key) {
    try {
      await keytar.setPassword('ZoneClock', 'api-key', key);
      this.apiKey = key;
    } catch (error) {
      throw new Error('保存API凭据失败');
    }
  }

  async clearCredentials() {
    try {
      await keytar.deletePassword('ZoneClock', 'api-key');
      // 清除后恢复配置文件中的密钥
      this.apiKey = appConfig.api.apiKey;
    } catch (error) {
      // Capture error for debugging but don't log to console in production
    }
  }

  async analyzeImage(imageBase64) {
    if (!this.apiKey) {
      throw new Error('API凭据未设置');
    }

    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'user',
            content: [
              {
                image_url: {
                  url: `data:image/png;base64,${imageBase64}`
                },
                type: 'image_url'
              },
              {
                text: '你是一个专注度分析助手。请分析这张电脑屏幕截图，判断用户当前状态：\n' +
                      '1. WORK - 用户正在高度专注工作（编码、写作、阅读文档、使用专业设计软件、学习等）\n' +
                      '2. ENTERTAINMENT - 用户正在娱乐（浏览社交媒体、观看视频、玩游戏、聊天等）\n' +
                      '3. IDLE - 用户处于空闲状态（桌面、锁屏、无明显活动等）\n' +
                      '请你只回答 WORK、ENTERTAINMENT 或 IDLE 三个词中的一个，不要任何多余的解释。',
                type: 'text'
              }
            ]
          }
        ]
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API请求失败: ${response.status} - ${response.statusText}. 响应内容: ${errorText}`);
    }

    const data = await response.json();

    // 检查响应结构
    let result = 'IDLE';
    if (data.choices && Array.isArray(data.choices) && data.choices.length > 0) {
      const firstChoice = data.choices[0];
      if (firstChoice.message && firstChoice.message.content) {
        result = firstChoice.message.content.trim();
      }
    }

    return result;
  }

  generateSignature(timestamp, data) {
    // 豆包API不需要签名，保留此方法用于兼容性
    return '';
  }
}

// 时间流速控制器实例
const timeFlowController = new TimeFlowController();
const aiDetector = new AIDetector();

// Electron事件处理
ipcMain.handle('get-settings', () => {
  return store.get('settings');
});

ipcMain.handle('save-settings', (event, settings) => {
  const oldSettings = store.get('settings');
  store.set('settings', settings);

  // 如果截图间隔发生变化，重启AI检测器以应用新间隔
  if (oldSettings.screenshotInterval !== settings.screenshotInterval) {
    logger.info('Settings', '截图间隔已更改', {
      from: `${oldSettings.screenshotInterval / 1000}秒`,
      to: `${settings.screenshotInterval / 1000}秒`
    });
    aiDetector.restart();
  }

  return true;
});

ipcMain.handle('save-api-credentials', async(event, { key }) => {
  try {
    await aiDetector.apiClient.saveCredentials(key);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('clear-api-credentials', async() => {
  try {
    await aiDetector.apiClient.clearCredentials();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('start-pomodoro', async (event, duration) => {
  try {
    logger.info('Pomodoro', '启动番茄钟', { duration: `${duration}分钟` });
    timeFlowController.setPomodoro(duration);
    if (mainWindow) {
      mainWindow.webContents.send('switch-mode', 'pomodoro');
    }
    return { success: true };
  } catch (error) {
    logger.error('Pomodoro', '设置番茄钟失败', { error: error.message });
    return { success: false, error: error.message };
  }
});

ipcMain.handle('stop-pomodoro', () => {
  timeFlowController.resetToClock();
  if (mainWindow) {
    mainWindow.webContents.send('switch-mode', 'clock');
  }
  return true;
});

ipcMain.handle('get-api-status', async() => {
  const hasCredentials = !!(await keytar.getPassword('ZoneClock', 'api-key'));
  return {
    hasCredentials,
    apiKey: hasCredentials ? '***' : '',
    apiSecret: hasCredentials ? '***' : '',
  };
});

// 窗口拖动处理
ipcMain.on('startDrag', (event) => {
  mainWindow.setIgnoreMouseEvents(false);
  mainWindow.webContents.executeJavaScript(`
    const container = document.getElementById('clock-display');
    if (container) {
      container.style.cursor = 'grabbing';
    }
  `);
});

let isDragging = false;

// 退出应用
ipcMain.on('quit-app', () => {
  app.quit();
});

ipcMain.on('dragWindow', (event, delta) => {
  if (mainWindow && delta && typeof delta.x === 'number' && typeof delta.y === 'number') {
    try {
      // 获取当前位置
      const [currentX, currentY] = mainWindow.getPosition();
      // 计算新位置（增量移动）
      const newX = currentX + delta.x;
      const newY = currentY + delta.y;
      // 立即设置新位置
      mainWindow.setPosition(Math.round(newX), Math.round(newY));
    } catch (error) {
      logger.error('Window', '设置窗口位置失败', { error: error.message });
    }
  }
});

// 应用生命周期
app.whenReady().then(() => {
  logger.info('App', '应用启动');

  // 启动时清理过期截图和日志
  if (aiDetector && aiDetector.screenshotManager) {
    aiDetector.screenshotManager.cleanupOldScreenshots();
  }
  logger.cleanOldLogs();

  mainWindow = createWindow();
  timeFlowController.start();
  aiDetector.start();

  logger.info('App', '所有服务已启动', {
    timeFlowRate: timeFlowRate.toFixed(2),
    checkInterval: '10s'
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  timeFlowController.stop();
  aiDetector.stop();
});
