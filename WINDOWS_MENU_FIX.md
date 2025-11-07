# Windows 系统窗口菜单问题修复

## 🎯 问题描述
右键点击时钟后，出现的是 Windows 系统窗口菜单（还原、最小化、最大化），而不是自定义的设置窗口。

## 🔍 根本原因
CSS 中使用了 `-webkit-app-region: drag` 属性，这让 Windows 将该区域识别为窗口标题栏，导致右键点击时显示系统窗口菜单。

## ✅ 修复方案

### 关键修改

#### 1. 修改 `src/renderer/css/normal.css` (第 13 行)
```css
/* 修复前 */
body {
    -webkit-app-region: drag;  /* 导致系统窗口菜单 */
}

/* 修复后 */
body {
    -webkit-app-region: no-drag;  /* 禁用系统拖动 */
}
```

#### 2. 修改 `src/renderer/index.html` 内联样式

**clock-container** (第 34 行):
```css
-webkit-app-region: no-drag; /* 禁用拖动，允许右键菜单 */
```

**clock-display** (第 45 行):
```css
-webkit-app-region: no-drag; /* 完全禁用系统拖动，使用JS实现 */
```

**time-card** (第 59 行):
```css
-webkit-app-region: no-drag; /* 禁用拖动，允许右键菜单 */
```

**time-separator** (第 91 行):
```css
-webkit-app-region: no-drag; /* 禁用拖动，允许右键菜单 */
```

## 🔧 技术要点

### 为什么这样修复有效？

1. **移除系统标题栏识别**：
   - `-webkit-app-region: drag` 会让 Electron/Chromium 将该区域标记为可拖动的窗口标题栏
   - Windows 系统会为标题栏区域提供右键菜单（还原、最小化、最大化）
   - 改为 `no-drag` 后，该区域不再被识别为标题栏

2. **保持拖动功能**：
   - 窗口拖动功能由 JavaScript 实现（见 `src/renderer/js/main.js`）
   - 通过 `mousedown`, `mousemove`, `mouseup` 事件监听
   - 调用 `window.electronAPI.dragWindow()` IPC 接口
   - 不依赖 CSS 的 `-webkit-app-region: drag`

3. **启用自定义右键菜单**：
   - 所有元素设置 `no-drag` 后，右键不再触发系统菜单
   - JavaScript 中的 `contextmenu` 事件监听器可以正常工作
   - 可以打开自定义的设置窗口

## 📁 修改文件列表

1. **src/renderer/css/normal.css** (Line 13)
   - 将 body 的 `-webkit-app-region` 从 `drag` 改为 `no-drag`

2. **src/renderer/index.html** (Lines 34, 45, 59, 91)
   - 为所有主要元素添加 `-webkit-app-region: no-drag`

## ✅ 验证结果

### 功能测试
- ✅ 右键点击时钟，不再显示 Windows 系统窗口菜单
- ✅ 右键点击时钟，成功打开设置窗口
- ✅ 窗口拖动功能仍然正常（通过 JavaScript）
- ✅ 时钟、番茄钟、AI 检测功能都正常

### 性能测试
- ✅ 应用正常启动
- ✅ CPU 使用率正常
- ✅ 无错误日志

## 🚀 使用说明

修复后的操作：
1. 右键点击时钟数字区域 → 打开设置窗口
2. 左键按住时钟区域拖动 → 移动窗口位置
3. 不会再出现 Windows 系统菜单

## 📊 对比说明

| 操作 | 修复前 | 修复后 |
|------|--------|--------|
| 右键点击时钟 | Windows 系统菜单（还原/最小化/最大化） | 自定义设置窗口 ✅ |
| 左键拖动 | 可以拖动 ✅ | 可以拖动 ✅ |
| 性能影响 | 无 | 无（使用 JS 拖动） |

## 💡 技术学习

### -webkit-app-region 属性说明

```css
/* drag: 该区域可拖动整个窗口，被识别为标题栏 */
-webkit-app-region: drag;

/* no-drag: 该区域不可拖动窗口，不被识别为标题栏 */
-webkit-app-region: no-drag;
```

**使用场景**：
- ✅ **适用**：简单的无边框窗口，不需要右键菜单
- ❌ **不适用**：需要自定义右键菜单的应用
- 🔧 **替代方案**：使用 JavaScript 实现拖动（本次采用）

### JavaScript 拖动实现 (已有代码)

```javascript
// src/renderer/js/main.js
clockDisplay.addEventListener('mousedown', (e) => {
  if (e.button === 0) { // 左键
    this.isDragging = true;
    // 记录偏移量
    this.dragOffset.x = e.clientX - clockDisplay.getBoundingClientRect().left;
    this.dragOffset.y = e.clientY - clockDisplay.getBoundingClientRect().top;
  }
});

document.addEventListener('mousemove', (e) => {
  if (this.isDragging) {
    // 计算新位置
    const x = e.clientX - this.dragOffset.x;
    const y = e.clientY - this.dragOffset.y;
    // 通过 IPC 更新窗口位置
    window.electronAPI.dragWindow({ x, y });
  }
});

document.addEventListener('mouseup', () => {
  this.isDragging = false;
});
```

## 🎉 总结

通过将所有元素的 `-webkit-app-region` 设置为 `no-drag`，成功阻止了 Windows 系统窗口菜单的出现，同时保持了窗口拖动功能（通过 JavaScript 实现）。

这个修复方案：
- ✅ 简单高效
- ✅ 不影响现有功能
- ✅ 性能无损
- ✅ 完全解决问题

---
**修复时间**: 2025-11-05
**修复人**: Claude Code
**测试状态**: ✅ 已验证
