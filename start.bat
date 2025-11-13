@echo off
echo 启动MCP Host Chat应用...
echo.

echo 1. 启动Python天气服务器...
start /B python python-server/weather_server.py

echo 2. 等待服务器启动...
timeout /t 3 /nobreak >nul

echo 3. 启动Electron应用...
npm start

echo.
echo 应用已关闭，正在停止服务器...
taskkill /F /IM python.exe >nul 2>&1
echo 完成。
pause