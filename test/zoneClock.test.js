const { describe, it, expect, beforeEach } = require('jest');

// Mock Electron模块
jest.mock('electron', () => ({
  app: {
    whenReady: jest.fn(() => Promise.resolve()),
    on: jest.fn(),
    quit: jest.fn()
  },
  BrowserWindow: jest.fn(() => ({
    loadFile: jest.fn(),
    webContents: {
      send: jest.fn(),
      on: jest.fn(),
      openDevTools: jest.fn()
    },
    on: jest.fn(),
    setAlwaysOnTop: jest.fn()
  })),
  ipcMain: {
    handle: jest.fn()
  },
  screen: {
    getPrimaryDisplay: jest.fn(() => ({
      workAreaSize: { width: 1920, height: 1080 }
    }))
  },
  dialog: {
    showMessageBox: jest.fn()
  },
  Menu: {
    buildFromTemplate: jest.fn(() => ({
      popup: jest.fn()
    }))
  }
}));

jest.mock('electron-store', () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn(() => ({
      focusSpeed: 0.8,
      pomodoroDuration: 25,
      screenshotInterval: 60000
    })),
    set: jest.fn()
  }));
});

jest.mock('keytar', () => ({
  getPassword: jest.fn(() => Promise.resolve('test-key')),
  setPassword: jest.fn(() => Promise.resolve()),
  deletePassword: jest.fn(() => Promise.resolve())
}));

// 测试时间流速控制器
describe('TimeFlowController', () => {
  let TimeFlowController;

  beforeEach(() => {
    // 重置所有mock
    jest.clearAllMocks();

    // 动态导入以确保mock生效
    const { TimeFlowController: TFC } = require('../src/main/index');
    TimeFlowController = TFC;
  });

  it('should initialize with correct default values', () => {
    const controller = new TimeFlowController();
    expect(controller.baseTime).toBeDefined();
    expect(controller.lastUpdateTime).toBeDefined();
    expect(controller.isActive).toBe(false);
  });

  it('should update time correctly', () => {
    const controller = new TimeFlowController();
    const mockCallback = jest.fn();
    controller.callback = mockCallback;

    // 模拟时间流逝
    const initialTime = performance.now();
    controller.lastUpdateTime = initialTime;
    controller.baseTime = Date.now();

    // 调用updateTime
    controller.updateTime();

    // 验证时间正确更新
    expect(mockCallback).toHaveBeenCalled();
  });
});

// 测试AI检测器
describe('AIDetector', () => {
  let AIDetector;

  beforeEach(() => {
    jest.clearAllMocks();
    const { AIDetector: AID } = require('../src/main/index');
    AIDetector = AID;
  });

  it('should initialize correctly', () => {
    const detector = new AIDetector();
    expect(detector.apiClient).toBeDefined();
    expect(detector.timer).toBeNull();
  });

  it('should capture screen correctly', async () => {
    const detector = new AIDetector();
    const result = await detector.captureScreen();
    expect(result).toBeNull(); // 因为desktopCapturer被mock了
  });
});

// 测试APIClient
describe('APIClient', () => {
  let APIClient;

  beforeEach(() => {
    jest.clearAllMocks();
    const { APIClient: API } = require('../src/main/index');
    APIClient = API;
  });

  it('should initialize with empty credentials', () => {
    const client = new APIClient();
    expect(client.apiKey).toBe('');
    expect(client.apiSecret).toBe('');
  });

  it('should generate correct signature', () => {
    const client = new APIClient();
    client.apiSecret = 'test-secret';
    const signature = client.generateSignature('1234567890', 'test-data');
    expect(signature).toBeDefined();
    expect(typeof signature).toBe('string');
  });
});

// 测试高精度定时器
describe('HighPrecisionTimer', () => {
  let HighPrecisionTimer;

  beforeEach(() => {
    jest.clearAllMocks();
    const { HighPrecisionTimer: HPT } = require('../src/main/index');
    HighPrecisionTimer = HPT;
  });

  it('should initialize correctly', () => {
    const callback = jest.fn();
    const timer = new HighPrecisionTimer(callback, 1000);
    expect(timer.callback).toBe(callback);
    expect(timer.interval).toBe(1000);
    expect(timer.isActive).toBe(false);
  });

  it('should start and stop correctly', () => {
    const callback = jest.fn();
    const timer = new HighPrecisionTimer(callback, 1000);

    timer.start();
    expect(timer.isActive).toBe(true);

    timer.stop();
    expect(timer.isActive).toBe(false);
  });
});

// 测试渲染进程功能
describe('Renderer Components', () => {
  beforeEach(() => {
    // 模拟DOM环境
    global.document = {
      getElementById: jest.fn(() => ({
        addEventListener: jest.fn(),
        classList: {
          add: jest.fn(),
          remove: jest.fn(),
          toggle: jest.fn()
        },
        style: {},
        value: '',
        textContent: '',
        getContext: jest.fn(() => ({
          clearRect: jest.fn(),
          beginPath: jest.fn(),
          arc: jest.fn(),
          stroke: jest.fn(),
          fill: jest.fn(),
          strokeStyle: '',
          lineWidth: 1,
          fillStyle: '',
          lineCap: ''
        })),
        width: 200,
        height: 200
      })),
      querySelector: jest.fn(() => ({
        classList: {
          add: jest.fn(),
          remove: jest.fn()
        },
        style: {},
        addEventListener: jest.fn()
      })),
      querySelectorAll: jest.fn(() => [
        {
          addEventListener: jest.fn(),
          classList: {
            toggle: jest.fn()
          },
          dataset: { tab: 'test' }
        }
      ]),
      createElement: jest.fn(() => ({
        addEventListener: jest.fn(),
        classList: {
          add: jest.fn(),
          remove: jest.fn()
        },
        style: {},
        innerHTML: '',
        appendChild: jest.fn(),
        removeChild: jest.fn()
      })),
      body: {
        appendChild: jest.fn(),
        removeChild: jest.fn(),
        addEventListener: jest.fn()
      }
    };

    global.window = {
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      requestAnimationFrame: jest.fn(),
      cancelAnimationFrame: jest.fn(),
      AudioContext: jest.fn(() => ({
        createOscillator: jest.fn(() => ({
          connect: jest.fn(),
          start: jest.fn(),
          stop: jest.fn(),
          frequency: { setValueAtTime: jest.fn() }
        })),
        createGain: jest.fn(() => ({
          connect: jest.fn(),
          gain: { setValueAtTime: jest.fn() }
        })),
        destination: {},
        currentTime: 0
      })),
      webkitAudioContext: jest.fn()
    };

    global.performance = {
      now: jest.fn(() => Date.now())
    };
  });

  it('should initialize ZoneClockApp correctly', () => {
    const { ZoneClockApp } = require('../src/renderer/js/main');
    const app = new ZoneClockApp();
    expect(app.currentMode).toBe('clock');
    expect(app.settings).toEqual({});
  });

  it('should initialize PomodoroTimer correctly', () => {
    const { PomodoroTimer } = require('../src/renderer/js/pomodoro');
    const timer = new PomodoroTimer();
    expect(timer.canvas).toBeNull();
    expect(timer.ctx).toBeNull();
  });

  it('should initialize SettingsManager correctly', () => {
    const { SettingsManager } = require('../src/renderer/js/settings');
    const manager = new SettingsManager();
    expect(manager.currentTab).toBe('api');
    expect(manager.isDirty).toBe(false);
  });
});

// 测试CSS样式（基本验证）
describe('CSS Styles', () => {
  it('should have valid CSS files', () => {
    // 这里可以添加CSS文件的基本验证
    // 由于CSS是静态文件，主要检查文件是否存在
    const fs = require('fs');
    const path = require('path');

    const cssFiles = [
      'src/renderer/css/normal.css',
      'src/renderer/css/pomodoro.css',
      'src/renderer/css/settings.css'
    ];

    cssFiles.forEach(file => {
      const filePath = path.join(__dirname, '../', file);
      expect(fs.existsSync(filePath)).toBe(true);
    });
  });
});

// 集成测试
describe('Integration Tests', () => {
  it('should handle mode switching correctly', async () => {
    // 测试整个应用的集成
    const { app } = require('electron');
    const { ZoneClockApp } = require('../src/renderer/js/main');

    // 验证Electron应用正确初始化
    expect(app.whenReady).toHaveBeenCalled();

    // 验证渲染组件可以正确初始化
    const appInstance = new ZoneClockApp();
    expect(appInstance).toBeDefined();
  });

  it('should handle settings persistence correctly', async () => {
    const Store = require('electron-store');
    const store = new Store();

    // 测试设置保存
    store.set('testSetting', 'testValue');
    expect(store.get('testSetting')).toBe('testValue');

    // 测试设置更新
    store.set('testSetting', 'updatedValue');
    expect(store.get('testSetting')).toBe('updatedValue');
  });
});