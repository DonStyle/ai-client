# 项目结构

```
mcp-host-chat/
├── main.js                     # Electron主进程入口
├── preload.js                  # 预加载脚本，桥接主进程和渲染进程
├── package.json                # 项目配置和依赖
├── start.bat                    # Windows启动脚本
├── start.sh                     # Linux/macOS启动脚本
├── README.md                    # 项目说明文档
├── src/
│   ├── main/                   # 主进程代码
│   │   ├── mcp-ollama-client.js # Ollama客户端实现
│   │   └── mcp-host-manager.js # MCP主机管理器
│   └── renderer/               # 渲染进程代码
│       ├── index.html          # 主页面HTML
│       ├── styles.css          # 样式文件
│       └── app.js              # 前端逻辑
└── python-server/              # Python MCP服务器
    ├── weather_server.py       # 天气服务实现
    └── requirements.txt        # Python依赖
```

## 组件说明

### Electron主进程
- **main.js**: 应用程序入口点，创建窗口和处理IPC通信
- **preload.js**: 安全地暴露主进程API给渲染进程

### MCP客户端
- **mcp-ollama-client.js**: 连接到Ollama API的客户端
- **mcp-host-manager.js**: 管理MCP服务器和工具调用

### 渲染进程 (前端)
- **index.html**: 应用程序UI结构
- **styles.css**: 美观的界面样式
- **app.js**: 前端交互逻辑

### Python MCP服务器
- **weather_server.py**: 实现天气信息的MCP服务器
- **requirements.txt**: Python依赖列表 (仅使用标准库)

## 数据流

1. 用户在UI中输入消息
2. 渲染进程通过IPC将消息发送到主进程
3. 主进程判断是普通聊天还是工具调用
4. 如果是工具调用，通过MCP协议调用Python服务器
5. 如果是普通聊天，发送到Ollama API
6. 响应通过IPC返回到渲染进程
7. 渲染进程更新UI显示响应