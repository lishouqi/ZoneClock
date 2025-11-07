// 番茄钟专用功能
class PomodoroTimer {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.center = { x: 0, y: 0 };
    this.radius = 0;
    this.animationFrame = null;
    this.isAnimating = false;
  }

  initializeCanvas() {
    this.canvas = document.getElementById('pomodoro-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.updateCanvasSize();
    this.drawBaseClock();
  }

  updateCanvasSize() {
    // 获取容器尺寸
    const container = this.canvas.parentElement;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    // 设置canvas尺寸
    const size = Math.min(containerWidth, containerHeight - 50); // 留出时间显示的空间
    this.canvas.width = size;
    this.canvas.height = size;

    // 更新中心点和半径
    this.center = {
      x: size / 2,
      y: size / 2,
    };
    this.radius = Math.min(this.center.x, this.center.y) - 10;
  }

  drawBaseClock() {
    if (!this.ctx) {
      return;
    }

    const { ctx, center, radius } = this;

    // 清空画布
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 绘制背景圆环
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 8;
    ctx.stroke();

    // 绘制刻度标记
    this.drawTicks();

    // 绘制中心点
    ctx.beginPath();
    ctx.arc(center.x, center.y, 4, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fill();
  }

  drawTicks() {
    const { ctx, center, radius } = this;
    const tickCount = 60; // 每分钟一个刻度

    for (let i = 0; i < tickCount; i++) {
      const angle = (i * Math.PI * 2 / tickCount) - Math.PI / 2;
      const isMajorTick = i % 5 === 0; // 每5分钟一个长刻度

      const startRadius = isMajorTick ? radius - 8 : radius - 6;
      const endRadius = radius;

      const startX = center.x + Math.cos(angle) * startRadius;
      const startY = center.y + Math.sin(angle) * startRadius;
      const endX = center.x + Math.cos(angle) * endRadius;
      const endY = center.y + Math.sin(angle) * endRadius;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = isMajorTick ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = isMajorTick ? 2 : 1;
      ctx.stroke();
    }
  }

  updateProgress(progress) {
    if (!this.ctx) {
      return;
    }

    const { ctx, center, radius } = this;

    // 清除之前的进度
    this.drawBaseClock();

    // 绘制进度圆环
    if (progress > 0) {
      ctx.beginPath();
      ctx.arc(center.x, center.y, radius, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * progress);
      ctx.strokeStyle = '#007acc';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // 添加渐变效果
    this.addProgressGlow(progress);
  }

  addProgressGlow(progress) {
    if (progress <= 0) {
      return;
    }

    const { ctx, center, radius } = this;

    // 创建渐变
    const gradient = ctx.createRadialGradient(
      center.x, center.y, radius - 10,
      center.x, center.y, radius + 10,
    );
    gradient.addColorStop(0, 'rgba(0, 122, 204, 0.1)');
    gradient.addColorStop(1, 'rgba(0, 122, 204, 0)');

    // 绘制发光效果
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius + 5, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * progress);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  startAnimation() {
    if (this.isAnimating) {
      return;
    }

    this.isAnimating = true;
    this.animate();
  }

  stopAnimation() {
    this.isAnimating = false;
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  animate() {
    if (!this.isAnimating) {
      return;
    }

    // 这里可以添加指针动画或其他视觉效果
    // 暂时使用简单的呼吸效果
    this.pulseEffect();

    this.animationFrame = requestAnimationFrame(() => this.animate());
  }

  pulseEffect() {
    const container = document.querySelector('.pomodoro-container');
    if (container) {
      container.style.transform = 'scale(1.02)';
      setTimeout(() => {
        if (container) {
          container.style.transform = 'scale(1)';
        }
      }, 1000);
    }
  }

  resize() {
    this.updateCanvasSize();
    this.drawBaseClock();
  }

  destroy() {
    this.stopAnimation();
    this.canvas = null;
    this.ctx = null;
  }
}

// 全局番茄钟实例
let pomodoroTimer = null;

// 初始化番茄钟
function initializePomodoro() {
  pomodoroTimer = new PomodoroTimer();
  pomodoroTimer.initializeCanvas();

  // 监听窗口大小变化
  window.addEventListener('resize', () => {
    if (pomodoroTimer) {
      pomodoroTimer.resize();
    }
  });
}

// 销毁番茄钟
function destroyPomodoro() {
  if (pomodoroTimer) {
    pomodoroTimer.destroy();
    pomodoroTimer = null;
  }
}

// 更新番茄钟进度
function updatePomodoroProgress(progress) {
  if (pomodoroTimer) {
    pomodoroTimer.updateProgress(progress);
  }
}

// 开始番茄钟动画
function startPomodoroAnimation() {
  if (pomodoroTimer) {
    pomodoroTimer.startAnimation();
  }
}

// 停止番茄钟动画
function stopPomodoroAnimation() {
  if (pomodoroTimer) {
    pomodoroTimer.stopAnimation();
  }
}

// 导出函数供其他模块使用
window.PomodoroTimer = PomodoroTimer;
window.initializePomodoro = initializePomodoro;
window.destroyPomodoro = destroyPomodoro;
window.updatePomodoroProgress = updatePomodoroProgress;
window.startPomodoroAnimation = startPomodoroAnimation;
window.stopPomodoroAnimation = stopPomodoroAnimation;
