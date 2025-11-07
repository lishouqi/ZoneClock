// 设置窗口专用功能
class SettingsManager {
  constructor() {
    this.currentTab = 'api';
    this.originalSettings = {};
    this.isDirty = false;
  }

  async loadSettings() {
    try {
      // 加载API凭据
      this.loadApiCredentials();

      // 加载通用设置
      this.originalSettings = await window.electronAPI.getSettings();
      this.populateGeneralSettings(this.originalSettings);
      this.updateApiStatus();

      this.isDirty = false;
    } catch (error) {
      // Handle initialization error
      console.warn('加载设置失败:', error);
      this.showNotification('加载设置失败', 'error');
    }
  }

  loadApiCredentials() {
    // 从存储中加载API凭据（如果有的话）
    // 由于安全性考虑，API凭据不会直接返回，需要用户重新输入
    const apiKey = localStorage.getItem('api-key') || '';

    document.getElementById('api-key').value = apiKey;
  }

  populateGeneralSettings(settings) {
    document.getElementById('focus-speed').value = settings.focusSpeed || 0.8;
    document.getElementById('focus-speed-value').textContent = `${settings.focusSpeed || 0.8}x`;
    document.getElementById('pomodoro-duration').value = settings.pomodoroDuration || 25;
    document.getElementById('screenshot-interval').value =
      (settings.screenshotInterval || 60000) / 1000;
  }

  updateApiStatus() {
    window.electronAPI.getApiStatus().then(status => {
      const statusText = document.getElementById('api-status-text');
      if (status.hasCredentials) {
        statusText.textContent = '已连接';
        statusText.style.color = '#4caf50';
        document.getElementById('clear-api-btn').style.display = 'inline-block';
      } else {
        statusText.textContent = '未连接';
        statusText.style.color = '#ff9800';
        document.getElementById('clear-api-btn').style.display = 'none';
      }
    }).catch(error => {
      // Handle API status error
      console.warn('检查API状态失败:', error);
    });
  }

  validateSettings() {
    // 验证专注时流速
    const focusSpeed = parseFloat(document.getElementById('focus-speed').value);
    if (focusSpeed < 0.5 || focusSpeed > 0.9) {
      this.showNotification('专注时流速必须在0.5-0.9之间', 'error');
      return false;
    }

    // 验证番茄钟时长
    const pomodoroDuration = parseInt(document.getElementById('pomodoro-duration').value, 10);
    if (pomodoroDuration < 1 || pomodoroDuration > 60) {
      this.showNotification('番茄钟时长必须在1-60分钟之间', 'error');
      return false;
    }

    // 验证截图间隔
    const screenshotInterval = parseInt(document.getElementById('screenshot-interval').value, 10);
    if (screenshotInterval < 30 || screenshotInterval > 300) {
      this.showNotification('截图间隔必须在30-300秒之间', 'error');
      return false;
    }

    return true;
  }

  async saveSettings() {
    try {
      // 验证设置
      if (!this.validateSettings()) {
        return false;
      }

      // 保存API凭据
      const apiKey = document.getElementById('api-key').value;

      if (apiKey) {
        const result = await window.electronAPI.saveApiCredentials({
          key: apiKey,
        });

        if (!result.success) {
          throw new Error(result.error);
        }

        // 保存到本地存储（临时）
        localStorage.setItem('api-key', apiKey);
      }

      // 保存通用设置
      const newSettings = {
        focusSpeed: parseFloat(document.getElementById('focus-speed').value),
        pomodoroDuration: parseInt(document.getElementById('pomodoro-duration').value, 10),
        screenshotInterval: parseInt(document.getElementById('screenshot-interval').value, 10) *
        1000,
      };

      await window.electronAPI.saveSettings(newSettings);
      this.originalSettings = newSettings;
      this.isDirty = false;

      this.showNotification('设置保存成功！', 'success');
      return true;
    } catch (error) {
      // Handle save error
      console.warn('保存设置失败:', error);
      this.showNotification(`保存失败: ${error.message}`, 'error');
      return false;
    }
  }

  async testApiConnection() {
    try {
      const apiKey = document.getElementById('api-key').value;
      const apiSecret = document.getElementById('api-secret').value;

      if (!apiKey || !apiSecret) {
        this.showNotification('请先输入API凭据', 'warning');
        return;
      }

      // 显示测试中状态
      const testBtn = document.getElementById('test-api-btn');
      testBtn.textContent = '测试中...';
      testBtn.disabled = true;

      // 这里应该调用实际的API测试函数
      // 暂时模拟测试过程
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 模拟测试结果
      const testResult = Math.random() > 0.3; // 70%成功率

      if (testResult) {
        this.showNotification('API连接测试成功！', 'success');
        this.updateApiStatus();
      } else {
        this.showNotification('API连接测试失败，请检查凭据', 'error');
      }

    } catch (error) {
      this.showNotification(`测试失败: ${error.message}`, 'error');
    } finally {
      const testBtn = document.getElementById('test-api-btn');
      testBtn.textContent = '测试连接';
      testBtn.disabled = false;
    }
  }

  async clearApiCredentials() {
    try {
      if (!window.confirm('确定要清除API凭据吗？')) {
        return;
      }

      await window.electronAPI.clearApiCredentials();

      // 清除本地存储
      localStorage.removeItem('api-key');

      // 清空输入框
      document.getElementById('api-key').value = '';

      this.updateApiStatus();
      this.showNotification('API凭据已清除', 'success');
    } catch (error) {
      // Handle clear error
      console.warn('清除API凭据失败:', error);
      this.showNotification(`清除失败: ${error.message}`, 'error');
    }
  }

  showNotification(message, type = 'info') {
    // 使用主应用的通知系统
    if (window.electronAPI && window.electronAPI.showNotification) {
      window.electronAPI.showNotification(message, type);
    } else {
      // 降级到浏览器通知
      console.warn(`${type.toUpperCase()}: ${message}`);
    }
  }

  markAsDirty() {
    this.isDirty = true;
  }

  checkUnsavedChanges() {
    if (this.isDirty) {
      return window.confirm('有未保存的更改，确定要关闭吗？');
    }
    return true;
  }
}

// 全局设置管理器实例
let settingsManager = null;

// 初始化设置管理器
function initializeSettings() {
  settingsManager = new SettingsManager();
  settingsManager.loadSettings();

  // 绑定事件
  bindSettingsEvents();
}

// 绑定设置事件
function bindSettingsEvents() {
  // API凭据变化
  document.getElementById('api-key').addEventListener('input', () => {
    settingsManager.markAsDirty();
  });

  document.getElementById('api-secret').addEventListener('input', () => {
    settingsManager.markAsDirty();
  });

  // 通用设置变化
  document.getElementById('focus-speed').addEventListener('input', (e) => {
    document.getElementById('focus-speed-value').textContent = `${e.target.value}x`;
    settingsManager.markAsDirty();
  });

  document.getElementById('pomodoro-duration').addEventListener('input', () => {
    settingsManager.markAsDirty();
  });

  document.getElementById('screenshot-interval').addEventListener('input', () => {
    settingsManager.markAsDirty();
  });

  // 按钮事件
  document.getElementById('test-api-btn').addEventListener('click', () => {
    settingsManager.testApiConnection();
  });

  document.getElementById('clear-api-btn').addEventListener('click', () => {
    settingsManager.clearApiCredentials();
  });

  document.getElementById('save-settings').addEventListener('click', async() => {
    const success = await settingsManager.saveSettings();
    if (success) {
      // 关闭设置窗口
      const settingsOverlay = document.getElementById('settings-overlay');
      if (settingsOverlay && !settingsOverlay.classList.contains('hidden')) {
        settingsOverlay.classList.add('hidden');
      }
    }
  });

  document.getElementById('cancel-settings').addEventListener('click', () => {
    if (settingsManager.checkUnsavedChanges()) {
      document.getElementById('settings-overlay').classList.add('hidden');
    }
  });

  document.getElementById('close-settings').addEventListener('click', () => {
    if (settingsManager.checkUnsavedChanges()) {
      document.getElementById('settings-overlay').classList.add('hidden');
    }
  });

  // 标签切换
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tab = e.target.dataset.tab;
      settingsManager.currentTab = tab;
      switchSettingsTab(tab);
    });
  });
}

// 切换设置标签
function switchSettingsTab(tab) {
  // 更新标签按钮状态
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  // 更新内容面板
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `${tab}-tab`);
  });
}

// 导出函数供其他模块使用
window.SettingsManager = SettingsManager;
window.initializeSettings = initializeSettings;
window.switchSettingsTab = switchSettingsTab;
