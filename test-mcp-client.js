/**
 * 测试MCP客户端与服务器之间的工具调用
 */

const { MCPOfficialClient } = require('./src/main/mcp-official-client');

async function testMCPClient() {
    console.log('开始测试MCP客户端...');
    
    const mcpClient = new MCPOfficialClient();
    
    try {
        // 初始化客户端
        console.log('初始化MCP客户端...');
        await mcpClient.initialize();
        
        // 获取所有可用工具
        console.log('获取所有可用工具...');
        const tools = await mcpClient.getAllAvailableTools();
        console.log('可用工具:', JSON.stringify(tools, null, 2));
        
        // 测试天气工具调用
        if (tools.length > 0 && tools[0].name === 'get_weather') {
            console.log('测试天气工具调用...');
            const weatherResult = await mcpClient.callTool('get_weather', { city: '北京' }, 'weather');
            console.log('天气查询结果:', JSON.stringify(weatherResult, null, 2));
        }
        
        // 测试完整的消息处理流程
        console.log('测试完整的消息处理流程...');
        const messageResponse = await mcpClient.processMessage('北京的天气怎么样？');
        console.log('消息处理响应:', messageResponse);
        
        console.log('测试完成！');
    } catch (error) {
        console.error('测试失败:', error);
    } finally {
        // 关闭客户端
        await mcpClient.close();
        console.log('MCP客户端已关闭');
        process.exit(0);
    }
}

// 运行测试
testMCPClient();