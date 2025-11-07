// 豆包API配置示例
// 使用你的豆包API凭据

const DOUBAO_API_KEY = '7da816bb-4842-49dc-b932-99007dac3ea2';
const DOUBAO_ENDPOINT = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
const DOUBAO_MODEL = 'ep-20250424170354-52mbn';

// 豆包API调用示例
async function callDoubaoAPI(imageBase64) {
  const response = await fetch(DOUBAO_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DOUBAO_API_KEY}`,
    },
    body: JSON.stringify({
      model: DOUBAO_MODEL,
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
    throw new Error(`API请求失败: ${response.status} - ${response.statusText}`);
  }

  const data = await response.json();

  // 解析响应
  let result = 'IDLE';
  if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
    result = data.choices[0].message.content.trim();
  }

  return result;
}

// 测试函数
async function testDoubaoAPI() {
  try {
    // 这里需要一个有效的base64图片
    const testImageBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const result = await callDoubaoAPI(testImageBase64);
    console.log('豆包API测试结果:', result);
  } catch (error) {
    console.error('豆包API测试失败:', error);
  }
}

module.exports = {
  callDoubaoAPI,
  testDoubaoAPI
};