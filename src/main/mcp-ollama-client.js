const axios = require('axios');

class MCPOllamaClient {
  constructor(baseUrl, model) {
    this.baseUrl = baseUrl;
    this.model = model;
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: 60000, // 60秒超时
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  async sendMessage(message) {
    try {
      const response = await this.client.post('/api/generate', {
        model: this.model,
        prompt: message,
        stream: false
      });
      
      return response.data.response;
    } catch (error) {
      console.error('Error communicating with Ollama:', error);
      throw new Error(`Failed to get response from Ollama: ${error.message}`);
    }
  }

  async checkConnection() {
    try {
      const response = await this.client.get('/api/tags');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to connect to Ollama: ${error.message}`);
    }
  }

  async getModelInfo() {
    try {
      const response = await this.client.post('/api/show', {
        name: this.model
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get model info: ${error.message}`);
    }
  }
}

module.exports = { MCPOllamaClient };