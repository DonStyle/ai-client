#!/bin/bash

echo "启动MCP Host Chat应用..."
echo

echo "1. 启动Python天气服务器..."
python python-server/weather_server.py &
SERVER_PID=$!

echo "2. 等待服务器启动..."
sleep 3

echo "3. 启动Electron应用..."
npm start

echo
echo "应用已关闭，正在停止服务器..."
kill $SERVER_PID 2>/dev/null
echo "完成。"