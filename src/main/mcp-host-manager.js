const { spawn } = require('child_process');
const path = require('path');
const axios = require('axios');

class MCPHostManager {
  constructor() {
    this.servers = new Map();
    this.weatherServerPort = 3001;
  }

  async startWeatherServer() {
    const pythonServerPath = path.join(__dirname, '../../python-server/weather_server.py');
    
    return new Promise((resolve, reject) => {
      const weatherServer = spawn('python', [pythonServerPath], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      weatherServer.stdout.on('data', (data) => {
        console.log(`Weather Server: ${data}`);
        if (data.toString().includes('Server running on port')) {
          this.servers.set('weather', weatherServer);
          resolve();
        }
      });

      weatherServer.stderr.on('data', (data) => {
        console.error(`Weather Server Error: ${data}`);
        reject(new Error(`Weather server error: ${data}`));
      });

      weatherServer.on('close', (code) => {
        console.log(`Weather Server exited with code ${code}`);
        this.servers.delete('weather');
      });

      // 设置超时
      setTimeout(() => {
        if (!this.servers.has('weather')) {
          weatherServer.kill();
          reject(new Error('Weather server failed to start within timeout'));
        }
      }, 10000);
    });
  }

  async callWeatherService(location) {
    try {
      // 确保天气服务器正在运行
      if (!this.servers.has('weather')) {
        await this.startWeatherServer();
        // 等待服务器完全启动
        await new Promise(resolve => setTimeout(resolve, 3000));
      }

      const response = await axios.get(`http://localhost:${this.weatherServerPort}/weather`, {
        params: { location }
      });

      return response.data;
    } catch (error) {
      throw new Error(`Failed to get weather data: ${error.message}`);
    }
  }

  async getAvailableTools() {
    return [
      {
        name: 'weather',
        description: '获取指定地点的天气信息',
        parameters: {
          location: {
            type: 'string',
            description: '城市名称或地点'
          }
        }
      }
    ];
  }

  async stopAllServers() {
    for (const [name, server] of this.servers) {
      server.kill();
      console.log(`Stopped ${name} server`);
    }
    this.servers.clear();
  }
}

module.exports = { MCPHostManager };