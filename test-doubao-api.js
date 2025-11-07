// 豆包API测试脚本
const APIClient = require('./src/main/index.js');

async function testDoubaoAPI() {
  console.log('开始测试豆包API连接...');

  try {
    const apiClient = new APIClient();

    // 测试用的base64图片（一个简单的红色像素）
    const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

    console.log('调用API进行专注度分析...');
    const result = await apiClient.analyzeImage(testImageBase64);

    console.log('API调用成功！');
    console.log('分析结果:', result);

    if (result === 'WORK' || result === 'IDLE') {
      console.log('✅ API连接和响应解析正常');
    } else {
      console.log('⚠️  响应格式可能不符合预期，返回内容:', result);
    }

  } catch (error) {
    console.error('❌ API调用失败:', error.message);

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