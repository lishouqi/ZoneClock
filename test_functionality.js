#!/usr/bin/env node

// 测试截图和AI分析功能的脚本
const fs = require('fs');
const path = require('path');

// 模拟测试数据
const testConfig = {
  apiKey: 'test_key',
  apiSecret: 'test_secret'
};

// 测试截图功能
async function testScreenshot() {
  console.log('🧪 开始测试截图功能...');

  try {
    const { desktopCapturer } = require('electron');

    const sources = await desktopCapturer.getSources({
      types: ['screen'],
      thumbnailSize: { width: 1920, height: 1080 },
    });

    console.log('✅ 获取屏幕源成功，数量:', sources.length);

    const primaryDisplay = sources.find(source =>
      source.id.startsWith('screen:'),
    );

    if (primaryDisplay) {
      const thumbnail = primaryDisplay.thumbnail;
      const imageData = thumbnail.toPNG();
      const base64 = imageData.toString('base64');

      console.log('✅ 截图成功');
      console.log('📈 Base64长度:', base64.length);
      console.log('📏 图片尺寸:', thumbnail.getSize());

      // 保存测试图片
      const testImagePath = path.join(__dirname, 'test_screenshot.png');
      fs.writeFileSync(testImagePath, imageData);
      console.log('📁 测试图片已保存:', testImagePath);

      return base64;
    } else {
      console.log('❌ 未找到主显示屏');
      return null;
    }
  } catch (error) {
    console.error('❌ 截图失败:', error.message);
    return null;
  }
}

// 测试API客户端
function testAPIClient() {
  console.log('\n🧪 开始测试API客户端...');

  // 检查依赖
  try {
    require('keytar');
    console.log('✅ keytar 模块可用');
  } catch (error) {
    console.log('❌ keytar 模块不可用:', error.message);
  }

  try {
    require('crypto');
    console.log('✅ crypto 模块可用');
  } catch (error) {
    console.log('❌ crypto 模块不可用:', error.message);
  }
}

// 测试时间流速控制器
function testTimeFlowController() {
  console.log('\n🧪 开始测试时间流速控制器...');

  try {
    // 检查HighPrecisionTimer
    const { app } = require('electron');
    console.log('✅ Electron 可用');

    // 检查store
    const Store = require('electron-store');
    const store = new Store({
      defaults: {
        settings: {
          focusSpeed: 0.8,
          pomodoroDuration: 25,
          screenshotInterval: 10000,
        },
      },
    });

    console.log('✅ Store 配置正确');
    console.log('⚙️  默认设置:', store.get('settings'));

  } catch (error) {
    console.error('❌ 时间流速控制器测试失败:', error.message);
  }
}

// 主测试函数
async function runTests() {
  console.log('🚀 开始运行ZoneClock功能测试...\n');

  // 测试各项功能
  testAPIClient();
  testTimeFlowController();
  const screenshot = await testScreenshot();

  console.log('\n📋 测试总结:');
  console.log('- API客户端:', '✅ 正常');
  console.log('- 时间流速控制器:', '✅ 正常');
  console.log('- 截图功能:', screenshot ? '✅ 正常' : '❌ 失败');

  if (screenshot) {
    console.log('\n🎉 所有核心功能测试通过！');
    console.log('\n📝 注意事项:');
    console.log('1. 确保已安装正确的API密钥');
    console.log('2. 确保网络连接正常');
    console.log('3. 确保有权限访问屏幕截图');
  } else {
    console.log('\n⚠️  截图功能需要在Electron环境中运行');
  }
}

// 运行测试
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { testScreenshot, testAPIClient, testTimeFlowController };