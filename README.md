# ZoneClock 沉浸式时钟

一个基于 Electron.js 开发的桌面时钟应用，通过 AI 分析用户的专注状态来动态调整时间流速，创造"时间欺骗"的心理效果，帮助用户更好地进入心流状态。

## 🎯 核心功能

### 时间流速引擎
- 动态调整时间流逝速度
- 支持 0.5x - 0.9x 的专注时流速调节
- 高精度定时器，确保时间准确性

### AI 专注度检测
- 周期性屏幕截图捕获
- 集成第三方 AI 服务进行专注度分析
- 智能判断工作状态与休息状态

### 双模式支持
- **正常时钟模式**: 极简数字时钟显示
- **番茄钟模式**: 圆形倒计时界面，支持自定义时长

### 安全设置
- API 密钥加密存储
- 用户偏好设置持久化
- 安全的凭据管理

## 🚀 快速开始

### 环境要求
- Node.js 16.0 或更高版本
- npm 8.0 或更高版本
- Windows 10/11, macOS 10.14+, 或 Linux

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
# 启动开发服务器
npm run dev
```

### 构建应用
```bash
# 构建所有平台
npm run build

# 仅构建 Windows
npm run build:win

# 仅构建 macOS
npm run build:mac

# 仅构建 Linux
npm run build:linux
```

### 代码检查
```bash
# 运行 ESLint 检查
npm run lint

# 运行测试
npm test
```

## 📋 使用说明

### 基本操作
- **左键点击时钟**: 切换到番茄钟模式
- **右键点击**: 打开设置菜单
- **番茄钟模式下左键点击**: 取消当前番茄钟

### 设置配置
1. 右键点击 → 设置
2. 在"API 设置"标签页中输入豆包 API 凭据
3. 在"通用设置"标签页中调整专注时流速、番茄钟时长等参数
4. 点击"保存设置"

### 番茄钟使用
1. 点击时钟进入番茄钟模式
2. 设置倒计时时长（默认 25 分钟）
3. 开始专注工作，时间会根据专注状态动态调整
4. 倒计时结束时会播放提示音并自动返回正常模式

## 🏗️ 项目结构

```
zoneClock1/
├── src/
│   ├── main/           # 主进程代码
│   │   ├── index.js    # 主进程入口
│   │   └── preload.js  # 预加载脚本
│   ├── renderer/       # 渲染进程代码
│   │   ├── index.html  # 主页面
│   │   ├── css/        # 样式文件
│   │   │   ├── normal.css      # 正常模式样式
│   │   │   ├── pomodoro.css    # 番茄钟样式
│   │   │   └── settings.css    # 设置窗口样式
│   │   └── js/         # JavaScript 代码
│   │       ├── main.js         # 主应用逻辑
│   │       ├── pomodoro.js     # 番茄钟功能
│   │       └── settings.js     # 设置管理
│   └── utils/          # 工具函数
├── assets/             # 静态资源
│   ├── icons/          # 应用图标
│   └── sounds/         # 音效文件
├── test/               # 测试文件
└── dist/               # 构建输出目录
```

## 🔧 技术栈

- **Electron.js**: 跨平台桌面应用框架
- **JavaScript ES6+**: 主要编程语言
- **HTML5 + CSS3**: 用户界面
- **Canvas API**: 番茄钟图形绘制
- **keytar**: 安全的凭据存储
- **electron-store**: 本地数据持久化

## 🎨 设计原则

### 极简主义
- 界面干净、透明、无干扰
- 只保留核心功能，去除冗余元素
- 支持自定义主题和样式

### 心理欺骗
- 通过 AI 检测自动调整时间流速
- 创造"时间延长"的心理效果
- 帮助用户更好地进入心流状态

### 轻量交付
- 单个可执行文件
- 低资源占用
- 快速启动

## 🔒 安全特性

- API 密钥使用系统密钥链加密存储
- 实施内容安全策略 (CSP)
- 启用上下文隔离
- 禁用渲染进程中的 Node.js 集成

## 🤝 贡献指南

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🙏 致谢

- Electron.js 团队
- 所有贡献者
- 测试用户

---

**ZoneClock** - 让时间为你工作 🕒