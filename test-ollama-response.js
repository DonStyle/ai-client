/**
 * 测试Ollama响应格式
 */

const axios = require('axios');

async function testOllamaResponse() {
    const systemPrompt = `你是一个智能助手，可以帮助用户解答问题。你可以使用以下工具：
- get_weather (weather): 获取指定地点的天气信息

当你需要使用工具时，请按照以下格式回复：
TOOL_CALL: {"tool": "工具名", "server": "服务器名", "arguments": {"参数名": "参数值"}}

例如：
TOOL_CALL: {"tool": "get_weather", "server": "weather", "arguments": {"city": "北京"}}

如果你不需要使用工具，可以直接回答用户的问题。`;

    try {
        // 发送消息到Ollama
        const response = await axios.post(`http://localhost:11434/api/generate`, {
            model: 'qwen3:0.6b',
            prompt: `${systemPrompt}\n\n用户: 北京的天气怎么样？\n助手:`,
            stream: false
        }, {
            timeout: 60000
        });

        console.log('Ollama响应:', response.data.response);
    } catch (error) {
        console.error('请求失败:', error);
    }
}

testOllamaResponse();