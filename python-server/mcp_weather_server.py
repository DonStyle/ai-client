#!/usr/bin/env python3
"""
MCP Server for Weather Information
提供天气信息的MCP服务器
使用MCP官方协议实现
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
            "version": "1.0.0"
        }
    
    def get_weather(self, location: str) -> Dict[str, Any]:
        """获取天气信息"""
        if not location:
            return {
                "content": [
                    {
                        "type": "text",
                        "text": "请提供有效的地点名称"
                    }
                ],
                "isError": True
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
        
        # 构建返回内容，符合MCP协议格式
        weather_text = f"{location}的天气信息：\n\n天气状况：{weather_data['condition']}\n温度：{weather_data['temperature']}\n湿度：{weather_data['humidity']}\n风速：{weather_data['windSpeed']}\n体感温度：{weather_data['feelsLike']}\n紫外线指数：{weather_data['uvIndex']}\n能见度：{weather_data['visibility']}\n气压：{weather_data['pressure']}\n更新时间：{weather_data['lastUpdated']}"
        
        return {
            "content": [
                {
                    "type": "text",
                    "text": weather_text
                }
            ],
            "_meta": {
                "location": location,
                "timestamp": weather_data["lastUpdated"]
            }
        }

async def main():
    """主函数 - 实现MCP协议通信"""
    server = WeatherMCPServer()
    
    # 设置编码
    if sys.platform == "win32":
        import locale
        # 尝试设置UTF-8编码
        try:
            locale.setlocale(locale.LC_ALL, 'zh_CN.UTF-8')
        except:
            try:
                locale.setlocale(locale.LC_ALL, 'Chinese')
            except:
                pass  # 如果设置失败，使用默认编码
    
    # 读取来自stdin的请求
    while True:
        try:
            line = await asyncio.get_event_loop().run_in_executor(
                None, sys.stdin.readline
            )
            
            if not line:
                break
                
            # 确保使用UTF-8解码
            try:
                line = line.decode('utf-8') if isinstance(line, bytes) else line
            except:
                pass  # 如果解码失败，使用原始字符串
                
            request = json.loads(line.strip())
            logger.info(f"收到请求: {request}")
            
            # 处理初始化请求
            if request.get("method") == "initialize":
                response = {
                    "jsonrpc": "2.0",
                    "id": request.get("id"),
                    "result": {
                        "protocolVersion": "2024-11-05",
                        "capabilities": {
                            "tools": {},
                            "logging": {}
                        },
                        "serverInfo": server.server_info
                    }
                }
                print(json.dumps(response, ensure_ascii=False), flush=True)
                continue
            
            # 处理初始化通知
            if request.get("method") == "notifications/initialized":
                # 不需要回复，只是确认客户端已初始化
                continue
            
            # 处理工具列表请求
            if request.get("method") == "tools/list":
                response = {
                    "jsonrpc": "2.0",
                    "id": request.get("id"),
                    "result": {
                        "tools": [
                            {
                                "name": "get_weather",
                                "description": "获取指定地点的天气信息",
                                "inputSchema": {
                                    "type": "object",
                                    "properties": {
                                        "city": {
                                            "type": "string",
                                            "description": "城市名称或地点"
                                        }
                                    },
                                    "required": ["city"]
                                }
                            }
                        ]
                    }
                }
                print(json.dumps(response, ensure_ascii=False), flush=True)
                continue
            
            # 处理工具调用请求
            if request.get("method") == "tools/call":
                params = request.get("params", {})
                tool_name = params.get("name")
                arguments = params.get("arguments", {})
                
                if tool_name == "get_weather":
                    city = arguments.get("city", "")
                    logger.info(f"查询城市天气: {city}")
                    result = server.get_weather(city)
                    
                    response = {
                        "jsonrpc": "2.0",
                        "id": request.get("id"),
                        "result": result
                    }
                    print(json.dumps(response, ensure_ascii=False), flush=True)
                    continue
                else:
                    response = {
                        "jsonrpc": "2.0",
                        "id": request.get("id"),
                        "error": {
                            "code": -32601,
                            "message": f"未知工具: {tool_name}"
                        }
                    }
                    print(json.dumps(response, ensure_ascii=False), flush=True)
                    continue
            
            # 处理日志消息
            if request.get("method") == "notifications/message":
                # 可以在这里处理客户端发送的日志消息
                logger.info(f"收到日志消息: {request.get('params', {})}")
                continue
            
            # 处理资源请求（如果需要）
            if request.get("method") == "resources/list":
                response = {
                    "jsonrpc": "2.0",
                    "id": request.get("id"),
                    "result": {
                        "resources": []
                    }
                }
                print(json.dumps(response, ensure_ascii=False), flush=True)
                continue
            
            # 处理未知方法
            response = {
                "jsonrpc": "2.0",
                "id": request.get("id"),
                "error": {
                    "code": -32601,
                    "message": f"未知方法: {request.get('method')}"
                }
            }
            print(json.dumps(response, ensure_ascii=False), flush=True)
            
        except Exception as e:
            logger.error(f"处理请求时出错: {e}")
            error_response = {
                "jsonrpc": "2.0",
                "error": {
                    "code": -32603,
                    "message": f"内部错误: {str(e)}"
                }
            }
            print(json.dumps(error_response, ensure_ascii=False), flush=True)

if __name__ == "__main__":
    asyncio.run(main())