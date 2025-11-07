// 全局函数，用于HTML中的onclick事件
let currentAppInstance = null;

function startPomodoro() {
  if (currentAppInstance) {
    currentAppInstance.startPomodoro();
  }
}

function closePomodoroModal() {
  if (currentAppInstance) {
    currentAppInstance.closePomodoroModal();
  }
}

function cancelPomodoro() {
  if (currentAppInstance) {
    currentAppInstance.cancelPomodoro();
  }
}

function closeCancelPomodoroModal() {
  if (currentAppInstance) {
    currentAppInstance.closeCancelPomodoroModal();
  }
}

function closePomodoroSettings() {
  if (currentAppInstance) {
    currentAppInstance.closePomodoroSettings();
  }
}

function closeCancelSettings() {
  if (currentAppInstance) {
    currentAppInstance.closeCancelSettings();
  }
}

function quitApp() {
  if (currentAppInstance) {
    currentAppInstance.quitApp();
  }
}

// 简单时钟应用
class ZoneClockApp {
  constructor() {
    this.currentMode = 'clock';
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.initializeEventListeners();
    this.initializeDrag();
  }

  initializeEventListeners() {
    // 只保留基本的时间更新监听
    window.electronAPI.onUpdateTime((event, data) => {
      this.updateTimeDisplay(data);
    });

    // 监听模式切换
    window.electronAPI.onSwitchMode((event, mode) => {
      this.switchMode(mode);
    });
  }

  initializeDrag() {
    const clockDisplay = document.getElementById('clock-display');
    const pomodoroDisplay = document.getElementById('pomodoro-display');

    // 为普通时钟和番茄钟添加拖动功能
    const addDragListeners = (element) => {
      element.addEventListener('mousedown', (e) => {
        if (e.button === 0) { // 只处理左键
          this.isDragging = true;
          this.dragOffset.x = e.clientX;
          this.dragOffset.y = e.clientY;
          element.style.opacity = '0.7';
        }
      });
    };

    addDragListeners(clockDisplay);
    addDragListeners(pomodoroDisplay);

    // 鼠标移动事件 - 直接更新，无节流延迟
    document.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        const deltaX = e.clientX - this.dragOffset.x;
        const deltaY = e.clientY - this.dragOffset.y;

        // 更新偏移量
        this.dragOffset.x = e.clientX;
        this.dragOffset.y = e.clientY;

        // 立即更新窗口位置
        window.electronAPI.dragWindow({ x: Math.round(deltaX), y: Math.round(deltaY) });
      }
    });

    // 鼠标释放事件
    document.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.isDragging = false;
        clockDisplay.style.opacity = '1';
        pomodoroDisplay.style.opacity = '1';
      }
    });

    // 右键单击事件 - 为正常模式添加
    const clockContainer = document.getElementById('clock-container');
    clockContainer.addEventListener('contextmenu', (e) => {
      console.log('=== 正常模式右键点击！===');
      e.preventDefault();
      e.stopPropagation();
      this.showPomodoroSettings();
      return false;
    }, false);

    // 右键单击事件 - 为番茄钟模式添加
    const pomodoroMode = document.getElementById('pomodoro-mode');
    pomodoroMode.addEventListener('contextmenu', (e) => {
      console.log('=== 番茄钟模式右键点击！===');
      e.preventDefault();
      e.stopPropagation();
      this.showCancelSettings();
      return false;
    }, false);
  }

  showPomodoroSettings() {
    const clockDisplay = document.getElementById('clock-display');
    const settingsDisplay = document.getElementById('pomodoro-settings');
    clockDisplay.style.display = 'none';
    settingsDisplay.classList.add('active');
  }

  closePomodoroSettings() {
    const clockDisplay = document.getElementById('clock-display');
    const settingsDisplay = document.getElementById('pomodoro-settings');
    clockDisplay.style.display = 'flex';
    settingsDisplay.classList.remove('active');
  }

  showCancelSettings() {
    const cancelSettings = document.getElementById('cancel-pomodoro-settings');
    cancelSettings.style.display = 'flex';
  }

  closeCancelSettings() {
    const cancelSettings = document.getElementById('cancel-pomodoro-settings');
    cancelSettings.style.display = 'none';
  }

  showPomodoroModal() {
    // 兼容旧代码，实际调用新的设置界面
    this.showPomodoroSettings();
  }

  showCancelPomodoroModal() {
    // 兼容旧代码
    this.showCancelSettings();
  }

  closePomodoroModal() {
    // 兼容旧代码
    this.closePomodoroSettings();
  }

  async startPomodoro() {
    const durationInput = document.getElementById('pomodoro-input');
    const duration = parseInt(durationInput.value) || 45;

    try {
      // 等待主进程完成番茄钟设置
      const result = await window.electronAPI.startPomodoro(duration);

      if (result.success) {
        // 主进程设置成功后才关闭设置界面
        this.closePomodoroSettings();
        console.log('番茄钟设置成功');
      } else {
        throw new Error(result.error || '未知错误');
      }
    } catch (error) {
      console.error('启动番茄钟失败:', error);
      alert('启动番茄钟失败: ' + error.message);
    }
  }

  updateTimeDisplay(data) {
    if (data.type === 'clock') {
      this.updateClockDisplay(data.time);
    } else if (data.type === 'pomodoro') {
      this.updatePomodoroDisplay(data);
    }
  }

  updateClockDisplay(timeString) {
    // 解析时间字符串 "HH:MM:SS"
    const timeParts = timeString.split(':');
    if (timeParts.length === 3) {
      document.getElementById('hours').textContent = timeParts[0];
      document.getElementById('minutes').textContent = timeParts[1];
      document.getElementById('seconds').textContent = timeParts[2];
    }
  }

  updatePomodoroDisplay(data) {
    // 更新番茄钟时间显示
    if (data.time) {
      const timeParts = data.time.split(':');
      if (timeParts.length === 2) {
        document.getElementById('pomodoro-minutes').textContent = timeParts[0];
        document.getElementById('pomodoro-seconds').textContent = timeParts[1];
      }
    }
  }

  switchMode(mode) {
    if (mode === 'clock') {
      document.getElementById('normal-mode').style.display = 'block';
      document.getElementById('pomodoro-mode').style.display = 'none';
      this.currentMode = 'clock';
    } else if (mode === 'pomodoro') {
      document.getElementById('normal-mode').style.display = 'none';
      document.getElementById('pomodoro-mode').style.display = 'block';
      this.currentMode = 'pomodoro';
    }
  }

  cancelPomodoro() {
    window.electronAPI.stopPomodoro();
    this.closeCancelSettings();
  }

  closeCancelPomodoroModal() {
    this.closeCancelSettings();
  }

  quitApp() {
    if (confirm('确定要退出应用吗？')) {
      window.electronAPI.quitApp();
    }
  }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
  const app = new ZoneClockApp();
  currentAppInstance = app; // 设置全局实例
});
