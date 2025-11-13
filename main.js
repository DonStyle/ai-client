const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const MCPOfficialClient = require('./src/main/mcp-official-client');

// 保持对窗口对象的全局引用，如果不这样做，当JavaScript对象被垃圾回收时，窗口将自动关闭
let mainWindow;
let mcpClient;

function createWindow() {
  // 创建浏览器窗口
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // 加载应用的 index.html
  mainWindow.loadFile('src/renderer/index.html');

  // 打开开发者工具
  mainWindow.webContents.openDevTools();
  
  // 启用远程调试
  mainWindow.webContents.debugger.attach('1.3', '9222');
}

// 当Electron完成初始化并准备创建浏览器窗口时调用此方法
app.whenReady().then(async () => {
  try {
    // 初始化MCP客户端
    mcpClient = new MCPOfficialClient();
    await mcpClient.initialize();
    
    // 启动天气服务器
    await mcpClient.startWeatherServer();
    
    createWindow();

    app.on('activate', function () {
      // 在macOS上，当点击dock图标并且没有其他窗口打开时，
      // 通常会重新创建一个窗口
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  } catch (error) {
    console.error('初始化失败:', error);
  }
});

// 当所有窗口都关闭时退出应用
app.on('window-all-closed', function () {
  // 在macOS上，应用程序和它们的菜单栏通常保持活动状态，
  // 直到用户使用Cmd + Q明确退出
  if (process.platform !== 'darwin') app.quit();
});

// 在应用退出前关闭MCP连接
app.on('before-quit', async () => {
  if (mcpClient) {
    await mcpClient.close();
  }
});

// 处理发送消息请求
ipcMain.handle('send-message', async (event, message) => {
  try {
    const response = await mcpClient.processMessage(message);
    return { success: true, response };
  } catch (error) {
    console.error('处理消息失败:', error);
    return { success: false, error: error.message };
  }
});

// 处理流式发送消息请求
ipcMain.handle('send-message-stream', async (event, message) => {
  try {
    // 创建一个唯一的流ID
    const streamId = Date.now().toString();
    
    // 启动流式处理
    processMessageStream(streamId, message);
    
    return { success: true, streamId };
  } catch (error) {
    console.error('启动流式处理失败:', error);
    return { success: false, error: error.message };
  }
});

// 流式处理消息
async function processMessageStream(streamId, message) {
  try {
    // 获取完整响应
    const response = await mcpClient.processMessage(message);
    
    // 模拟流式输出，将响应分成小块发送
    const chunkSize = 10; // 每次发送的字符数
    let currentPosition = 0;
    
    const sendChunk = () => {
      if (currentPosition < response.length) {
        const chunk = response.substring(currentPosition, currentPosition + chunkSize);
        mainWindow.webContents.send('message-chunk', {
          streamId,
          chunk,
          isComplete: false
        });
        
        currentPosition += chunkSize;
        
        // 延迟发送下一个块，模拟流式效果
        setTimeout(sendChunk, 50);
      } else {
        // 发送完成信号
        mainWindow.webContents.send('message-chunk', {
          streamId,
          chunk: '',
          isComplete: true
        });
      }
    };
    
    // 开始发送块
    sendChunk();
  } catch (error) {
    console.error('流式处理消息失败:', error);
    mainWindow.webContents.send('message-chunk', {
      streamId,
      error: error.message,
      isComplete: true,
      isError: true
    });
  }
}

ipcMain.handle('get-weather', async (event, location) => {
  try {
    const result = await mcpClient.getWeather(location);
    return { success: true, data: result };
  } catch (error) {
    console.error('获取天气失败:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-available-tools', async () => {
  try {
    const tools = await mcpClient.getAllAvailableTools();
    return { success: true, tools };
  } catch (error) {
    console.error('获取工具列表失败:', error);
    return { success: false, error: error.message };
  }
});