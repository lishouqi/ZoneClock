// 使用Electron内置模块的豆包API测试脚本
const fs = require('fs');
const path = require('path');

async function testDoubaoAPI() {
  console.log('开始测试豆包API连接...');

  const apiKey = '7da816bb-4842-49dc-b932-99007dac3ea2';
  const endpoint = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
  const model = 'ep-20250424170354-52mbn';

  try {
    // 查找项目中的截图文件
    const files = fs.readdirSync('.');
    const screenshotFiles = files.filter(file =>
      file.startsWith('screenshot_') && file.endsWith('.png')
    );

    if (screenshotFiles.length === 0) {
      console.log('❌ 未找到截图文件，使用测试图片');
      // 使用测试图片
      const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
      await callAPIWithImage(testImageBase64, '测试图片');
      return;
    }

    // 使用最新的截图文件
    const latestScreenshot = screenshotFiles.sort().pop();
    console.log(`📁 使用截图文件: ${latestScreenshot}`);

    // 读取图片文件并转换为base64
    const imagePath = path.join('.', latestScreenshot);
    const imageBuffer = fs.readFileSync(imagePath);
    const imageBase64 = imageBuffer.toString('base64');

    console.log('调用API进行专注度分析...');
    await callAPIWithImage(imageBase64, latestScreenshot);

  } catch (error) {
    console.error('❌ 测试过程中出现错误:', error.message);
  }
}

async function callAPIWithImage(imageBase64, imageName) {
  const apiKey = '7da816bb-4842-49dc-b932-99007dac3ea2';
  const endpoint = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
  const model = 'ep-20250424170354-52mbn';

  try {
    // 使用Electron的fetch（在Electron环境中可用）
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model,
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
                text: '你是一个专注度分析助手。请分析这张电脑屏幕截图，判断用户当前是否处于高度专注的工作状态' +
                      '（例如：编码、写作、阅读文档、使用专业设计软件）。如果用户在浏览社交媒体、观看视频、' +
                      '聊天或处于桌面，则视为非工作状态。请你只回答 WORK 或 IDLE 两个词中的一个，不要任何多余的解释。',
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
    console.log('✅ API调用成功！');
    console.log(`📄 图片: ${imageName}`);
    console.log('🔍 完整响应数据:', JSON.stringify(data, null, 2));

    // 检查响应结构
    let result = 'IDLE';
    if (data.choices && Array.isArray(data.choices) && data.choices.length > 0) {
      const firstChoice = data.choices[0];
      if (firstChoice.message && firstChoice.message.content) {
        result = firstChoice.message.content.trim();
      }
    }

    console.log(`🎯 解析后的结果: ${result}`);

    if (result === 'WORK' || result === 'IDLE') {
      console.log('✅ API连接和响应解析正常');
    } else {
      console.log(`⚠️  响应格式可能不符合预期，返回内容: ${result}`);
    }

  } catch (error) {
    console.error(`❌ API调用失败 (${imageName}):`, error.message);

    // 检查是否是网络错误或认证错误
    if (error.message.includes('401')) {
      console.error('❌ 认证失败，请检查API密钥是否正确');
    } else if (error.message.includes('404')) {
      console.error('❌ API端点错误，请检查URL是否正确');
    } else if (error.message.includes('网络')) {
      console.error('❌ 网络连接问题，请检查网络连接');
    }
  }
}

// 运行测试
testDoubaoAPI();