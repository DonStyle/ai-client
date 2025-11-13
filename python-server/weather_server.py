#!/usr/bin/env python3
"""
MCP Server for Weather Information
提供天气信息的MCP服务器
"""

import json
import sys
import asyncio
import logging
from typing import Any, Dict, List, Optional, Sequence
from datetime import datetime

# 设置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 模拟天气数据
MOCK_WEATHER_DATA = {
    "北京": {
        "condition": "晴天",
        "temperature": "22°C",
        "humidity": "45%",
        "windSpeed": "10 km/h",
        "feelsLike": "24°C",
        "uvIndex": "5",
        "visibility": "10 km",
        "pressure": "1013 hPa"
    },
    "上海": {
        "condition": "多云",
        "temperature": "25°C",
        "humidity": "65%",
        "windSpeed": "15 km/h",
        "feelsLike": "27°C",
        "uvIndex": "3",
        "visibility": "8 km",
        "pressure": "1010 hPa"
    },
    "广州": {
        "condition": "小雨",
        "temperature": "28°C",
        "humidity": "80%",
        "windSpeed": "8 km/h",
        "feelsLike": "31°C",
        "uvIndex": "2",
        "visibility": "5 km",
        "pressure": "1008 hPa"
    },
    "深圳": {
        "condition": "阴天",
        "temperature": "27°C",
        "humidity": "75%",
        "windSpeed": "12 km/h",
        "feelsLike": "30°C",
        "uvIndex": "4",
        "visibility": "7 km",
        "pressure": "1009 hPa"
    },
    "杭州": {
        "condition": "晴天",
        "temperature": "24°C",
        "humidity": "55%",
        "windSpeed": "9 km/h",
        "feelsLike": "26°C",
        "uvIndex": "6",
        "visibility": "10 km",
        "pressure": "1012 hPa"
    },
    "南京": {
        "condition": "多云",
        "temperature": "23°C",
        "humidity": "60%",
        "windSpeed": "11 km/h",
        "feelsLike": "25°C",
        "uvIndex": "4",
        "visibility": "9 km",
        "pressure": "1011 hPa"
    },
    "武汉": {
        "condition": "晴天",
        "temperature": "26°C",
        "humidity": "50%",
        "windSpeed": "7 km/h",
        "feelsLike": "28°C",
        "uvIndex": "7",
        "visibility": "10 km",
        "pressure": "1014 hPa"
    },
    "成都": {
        "condition": "阴天",
        "temperature": "21°C",
        "humidity": "70%",
        "windSpeed": "5 km/h",
        "feelsLike": "22°C",
        "uvIndex": "2",
        "visibility": "6 km",
        "pressure": "1007 hPa"
    },
    "西安": {
        "condition": "晴天",
        "temperature": "20°C",
        "humidity": "40%",
        "windSpeed": "13 km/h",
        "feelsLike": "19°C",
        "uvIndex": "6",
        "visibility": "10 km",
        "pressure": "1015 hPa"
    },
    "重庆": {
        "condition": "雾",
        "temperature": "22°C",
        "humidity": "85%",
        "windSpeed": "4 km/h",
        "feelsLike": "24°C",
        "uvIndex": "1",
        "visibility": "3 km",
        "pressure": "1006 hPa"
    }
}

class WeatherMCPServer:
    """MCP天气服务器"""
    
    def __init__(self):
        self.server_info = {
            "name": "weather-server",
            "version": "1.0.0",
            "description": "提供天气信息的MCP服务器"
        }
    
    def get_server_info(self) -> Dict[str, Any]:
        """获取服务器信息"""
        return self.server_info
    
    def list_tools(self) -> List[Dict[str, Any]]:
        """列出可用工具"""
        return [
            {
                "name": "get_weather",
                "description": "获取指定地点的天气信息",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "location": {
                            "type": "string",
                            "description": "城市名称或地点"
                        }
                    },
                    "required": ["location"]
                }
            }
        ]
    
    def call_tool(self, name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """调用工具"""
        if name == "get_weather":
            return self.get_weather(arguments.get("location", ""))
        else:
            raise ValueError(f"未知工具: {name}")
    
    def get_weather(self, location: str) -> Dict[str, Any]:
        """获取天气信息"""
        if not location:
            return {
                "error": "请提供有效的地点名称"
            }
        
        # 查找天气数据
        weather_data = MOCK_WEATHER_DATA.get(location)
        
        if not weather_data:
            # 如果找不到，返回默认数据
            weather_data = {
                "condition": "未知",
                "temperature": "N/A",
                "humidity": "N/A",
                "windSpeed": "N/A",
                "feelsLike": "N/A",
                "uvIndex": "N/A",
                "visibility": "N/A",
                "pressure": "N/A"
            }
        
        # 添加更新时间
        weather_data["location"] = location
        weather_data["lastUpdated"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        return {
            "content": [
                {
                    "type": "text",
                    "text": f"{location}的天气信息：\n\n天气状况：{weather_data['condition']}\n温度：{weather_data['temperature']}\n湿度：{weather_data['humidity']}\n风速：{weather_data['windSpeed']}\n体感温度：{weather_data['feelsLike']}\n紫外线指数：{weather_data['uvIndex']}\n能见度：{weather_data['visibility']}\n气压：{weather_data['pressure']}\n更新时间：{weather_data['lastUpdated']}"
                }
            ]
        }

async def main():
    """主函数"""
    import http.server
    import socketserver
    import urllib.parse
    
    PORT = 3001
    server = WeatherMCPServer()
    
    class WeatherHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path == '/health':
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "ok"}).encode())
                return
            
            if self.path.startswith('/weather'):
                # 解析查询参数
                query = urllib.parse.urlparse(self.path).query
                params = urllib.parse.parse_qs(query)
                location = params.get('location', [''])[0]
                
                try:
                    # 获取天气信息
                    result = server.call_tool("get_weather", {"location": location})
                    
                    self.send_response(200)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps(result).encode())
                except Exception as e:
                    self.send_response(500)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": str(e)}).encode())
                return
            
            # 处理MCP协议请求
            if self.path == '/mcp/info':
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps(server.get_server_info()).encode())
                return
            
            if self.path == '/mcp/tools':
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"tools": server.list_tools()}).encode())
                return
            
            # 默认响应
            self.send_response(404)
            self.end_headers()
        
        def do_POST(self):
            if self.path == '/mcp/call':
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                
                try:
                    request = json.loads(post_data.decode('utf-8'))
                    tool_name = request.get('name')
                    arguments = request.get('arguments', {})
                    
                    result = server.call_tool(tool_name, arguments)
                    
                    self.send_response(200)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps(result).encode())
                except Exception as e:
                    self.send_response(500)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": str(e)}).encode())
                return
            
            # 默认响应
            self.send_response(404)
            self.end_headers()
    
    with socketserver.TCPServer(("", PORT), WeatherHTTPRequestHandler) as httpd:
        print(f"天气MCP服务器运行在端口 {PORT}")
        print(f"访问 http://localhost:{PORT}/weather?location=北京 获取天气信息")
        print("按 Ctrl+C 停止服务器")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n服务器已停止")

if __name__ == "__main__":
    asyncio.run(main())