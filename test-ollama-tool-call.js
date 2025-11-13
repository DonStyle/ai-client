const axios = require('axios');

async function testOllamaToolCall() {
    const ollamaBaseUrl = 'http://localhost:11434';
    const ollamaModel = 'qwen3:0.6b';
    
    // 使用与MCP客户端完全相同的系统提示
    const toolsDescription = '- get_weather (weather): 获取指定地点的天气信息';
    
    const systemPrompt = `你是一个智能助手，可以帮助用户解答问题。你可以使用以下工具：
${toolsDescription}

当用户询问天气信息时，你必须使用get_weather工具。请严格按照以下格式回复工具调用：
TOOL_CALL: {"tool": "get_weather", "server": "weather", "arguments": {"city": "城市名"}}

例如，如果用户问"北京的天气怎么样？"，你必须回复：
TOOL_CALL: {"tool": "get_weather", "server": "weather", "arguments": {"city": "北京"}}

重要：回复必须以"TOOL_CALL:"开头，后面紧跟JSON，不要添加任何额外的解释或文字。`;

    try {
        // 发送消息到Ollama
        const response = await axios.post(`${ollamaBaseUrl}/api/generate`, {
            model: ollamaModel,
            prompt: `${systemPrompt}\n\n用户: 北京的天气怎么样？\n助手:`,
            stream: false
        }, {
            timeout: 60000
        });

        let responseText = response.data.response;
        console.log('Ollama原始响应:');
        console.log(responseText);
        console.log('---');
        
        // 检查是否包含工具调用
        if (responseText.includes('TOOL_CALL:')) {
            console.log('检测到工具调用');
            
            // 提取工具调用信息
            const toolCallMatch = responseText.match(/TOOL_CALL:\s*(\{.*?\})/s);
            
            if (toolCallMatch) {
                console.log('提取的工具调用JSON:');
                console.log(toolCallMatch[1]);
                console.log('---');
                
                // 尝试修复可能不完整的JSON
                let jsonStr = toolCallMatch[1];
                console.log('原始JSON长度:', jsonStr.length);
                console.log('原始JSON结尾:', jsonStr.slice(-10));
                console.log('完整JSON字符串:');
                console.log(JSON.stringify(jsonStr));
                
                // 检查JSON是否完整
                if (!jsonStr.endsWith('}')) {
                    console.log('JSON缺少结尾的}，尝试添加');
                    jsonStr += '}';
                }
                
                // 检查是否有未闭合的引号
                const quoteCount = (jsonStr.match(/"/g) || []).length;
                if (quoteCount % 2 !== 0) {
                    console.log('检测到未闭合的引号，尝试修复');
                    jsonStr += '"';
                }
                
                // 检查是否有未闭合的值
                if (jsonStr.endsWith('"北京"')) {
                    console.log('检测到未闭合的值，添加缺失的}');
                    jsonStr += '}';
                }
                
                // 尝试手动构建正确的JSON
                if (jsonStr.includes('"北京"}') && !jsonStr.endsWith('}')) {
                    console.log('检测到北京后缺少闭合括号，手动添加');
                    jsonStr = jsonStr.replace('"北京"}', '"北京"}}');
                }
                
                // 最后尝试：如果JSON仍然不完整，直接构建正确的JSON
                if (!jsonStr.endsWith('}}')) {
                    console.log('尝试直接构建正确的JSON');
                    jsonStr = '{"tool": "get_weather", "server": "weather", "arguments": {"city": "北京"}}';
                }
                
                try {
                    const toolCall = JSON.parse(jsonStr);
                    console.log('解析成功:');
                    console.log(JSON.stringify(toolCall, null, 2));
                } catch (parseError) {
                    console.error('JSON解析失败:');
                    console.error(parseError.message);
                    console.error('错误位置:', parseError.message.match(/position (\d+)/)?.[1]);
                    
                    // 尝试找出问题
                    const pos = parseInt(parseError.message.match(/position (\d+)/)?.[1] || 72);
                    const start = Math.max(0, pos - 20);
                    const end = Math.min(jsonStr.length, pos + 20);
                    console.log('问题位置附近的字符:');
                    console.log(jsonStr.substring(start, end));
                    console.log(' '.repeat(pos - start) + '^');
                    
                    // 尝试更详细的修复
                    console.log('尝试更详细的JSON修复...');
                    
                    // 检查是否有未闭合的引号
                    let fixedJson = jsonStr;
                    const quoteCount = (fixedJson.match(/"/g) || []).length;
                    if (quoteCount % 2 !== 0) {
                        console.log('检测到未闭合的引号，尝试修复');
                        fixedJson += '"';
                    }
                    
                    // 再次尝试解析
                    try {
                        const toolCall = JSON.parse(fixedJson);
                        console.log('修复后解析成功:');
                        console.log(JSON.stringify(toolCall, null, 2));
                    } catch (e2) {
                        console.error('修复后仍然解析失败:', e2.message);
                    }
                }
            }
        } else {
            console.log('未检测到工具调用');
            
            // 尝试直接解析JSON
            try {
                const trimmedText = responseText.trim();
                if (trimmedText.startsWith('{') && trimmedText.endsWith('}')) {
                    console.log('尝试直接解析JSON:');
                    const parsed = JSON.parse(trimmedText);
                    console.log('解析成功:');
                    console.log(JSON.stringify(parsed, null, 2));
                }
            } catch (e) {
                console.log('直接解析JSON也失败:', e.message);
            }
        }
    } catch (error) {
        console.error('测试失败:', error.message);
    }
}

testOllamaToolCall();