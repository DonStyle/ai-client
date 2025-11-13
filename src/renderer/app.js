document.addEventListener('DOMContentLoaded', () => {
    // 添加错误处理
    window.addEventListener('error', (event) => {
        console.error('全局错误:', event.error);
    });
    
    // 全局未处理的Promise拒绝
    window.addEventListener('unhandledrejection', (event) => {
        console.error('未处理的Promise拒绝:', event.reason);
    });
    
    // 测试正则表达式
    function testRegexPatterns() {
        try {
            console.log('测试正则表达式...');
            
            // 测试第218行附近的正则表达式
            const testText = "AI助手 </think>这是一个测试，内容。";
            const pattern1 = /^AI助手\s*[^\uFF0C\u3002\uFF01\uFF1F\n]*?\uFF0C/g;
            const result1 = testText.replace(pattern1, '');
            console.log('正则表达式1测试结果:', result1);
            
            // 测试分割句子的正则表达式
            const testText2 = "这是第一句。这是第二句！这是第三句？";
            const pattern2 = /[\u3002\uFF01\uFF1F]/;
            const sentences = testText2.split(pattern2);
            console.log('正则表达式2测试结果:', sentences);
            
            console.log('所有正则表达式测试通过');
        } catch (error) {
            console.error('正则表达式测试失败:', error);
        }
    }
    
    // 在页面加载后测试正则表达式
    setTimeout(testRegexPatterns, 1000);
    
    // DOM元素
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const messagesContainer = document.getElementById('messages-container');
    const connectionStatus = document.getElementById('connection-status');
    const statusText = document.getElementById('status-text');
    const toolsList = document.getElementById('tools-list');
    
    // 应用状态
    let isLoading = false;
    let availableTools = [];
    
    // 当前流式输出的清理函数
    let currentStreamCleanup = null;
    
    // 当前AI消息元素
    let currentAIMessageElement = null;
    
    // 累积的响应文本
    let accumulatedResponse = '';
    
    // 初始化应用
    init();
    
    async function init() {
        try {
            // 加载可用工具
            await loadAvailableTools();
            
            // 更新连接状态
            updateConnectionStatus(true);
            
            // 设置事件监听器
            setupEventListeners();
            
            console.log('应用初始化完成');
        } catch (error) {
            console.error('应用初始化失败:', error);
            updateConnectionStatus(false);
            showError('应用初始化失败，请检查Ollama是否正在运行');
        }
    }
    
    function setupEventListeners() {
        // 发送按钮点击事件
        sendButton.addEventListener('click', sendMessage);
        
        // 输入框事件
        messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        
        // 自动调整输入框高度
        messageInput.addEventListener('input', () => {
            messageInput.style.height = 'auto';
            messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
        });
    }
    
    async function loadAvailableTools() {
        try {
            const result = await window.electronAPI.getAvailableTools();
            if (result.success) {
                availableTools = result.tools;
                renderTools();
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('加载工具失败:', error);
        }
    }
    
    function renderTools() {
        toolsList.innerHTML = '';
        
        availableTools.forEach(tool => {
            const toolElement = document.createElement('div');
            toolElement.className = 'tool-item';
            toolElement.innerHTML = `
                <div class="tool-name">${tool.name}</div>
                <div class="tool-description">${tool.description}</div>
                <div class="tool-server">服务器: ${tool.server}</div>
            `;
            
            toolElement.addEventListener('click', () => {
                // 根据工具类型生成不同的提示
                let prompt;
                if (tool.name === 'get_weather') {
                    // 随机选择一个城市
                    const cities = ['北京', '上海', '广州', '深圳', '杭州'];
                    const randomCity = cities[Math.floor(Math.random() * cities.length)];
                    prompt = `${randomCity}的天气怎么样？`;
                } else {
                    prompt = `请使用${tool.name}工具`;
                }
                messageInput.value = prompt;
                messageInput.focus();
            });
            
            toolsList.appendChild(toolElement);
        });
    }
    
    async function sendMessage() {
        const message = messageInput.value.trim();
        if (!message || isLoading) return;
        
        // 清空输入框
        messageInput.value = '';
        messageInput.style.height = 'auto';
        
        // 添加用户消息到界面
        addMessageToUI('user', message);
        
        // 设置加载状态
        setLoadingState(true);
        
        // 重置流式输出相关变量
        currentAIMessageElement = null;
        accumulatedResponse = '';
        
        try {
            // 使用流式API发送消息
            const cleanupStream = window.electronAPI.sendMessageStream(message, (data) => {
                if (data.isError) {
                    throw new Error(data.error);
                }
                
                if (data.isComplete) {
                    // 流式输出完成
                    setLoadingState(false);
                } else {
                    // 处理流式数据块
                    handleStreamChunk(data.chunk);
                }
            });
            
            // 存储清理函数，以便在需要时取消流
            currentStreamCleanup = cleanupStream;
        } catch (error) {
            console.error('发送消息失败:', error);
            showError(`发送消息失败: ${error.message}`);
            setLoadingState(false);
        }
    }
    
    // 处理流式数据块
    function handleStreamChunk(chunk) {
        if (!chunk) return;
        
        // 如果没有当前AI消息元素，创建一个
        if (!currentAIMessageElement) {
            currentAIMessageElement = addMessageToUI('ai', '', true);
        }
        
        // 累积文本并清理思考标签
        accumulatedResponse += chunk;
        const { cleanedResponse, thinkingContent } = cleanAIResponse(accumulatedResponse);
        
        // 更新消息内容
        const messageContent = currentAIMessageElement.querySelector('.message-content');
        messageContent.textContent = cleanedResponse;
        
        // 如果有思考内容，更新或创建思考区域
        updateThinkingSection(currentAIMessageElement, thinkingContent);
        
        // 滚动到底部
        scrollToBottom();
    }
    
    // 更新思考内容区域
    function updateThinkingSection(messageElement, thinkingContent) {
        let thinkingSection = messageElement.querySelector('.thinking-section');
        
        // 如果有思考内容但没有思考区域，创建一个
        if (thinkingContent && !thinkingSection) {
            thinkingSection = createThinkingSection(thinkingContent);
            messageElement.appendChild(thinkingSection);
        } 
        // 如果有思考内容且思考区域已存在，更新内容
        else if (thinkingContent && thinkingSection) {
            const thinkingContentElement = thinkingSection.querySelector('.thinking-content');
            thinkingContentElement.textContent = thinkingContent;
        }
        // 如果没有思考内容但思考区域存在，移除它
        else if (!thinkingContent && thinkingSection) {
            thinkingSection.remove();
        }
    }
    
    // 创建思考内容区域
    function createThinkingSection(thinkingContent) {
        const thinkingSection = document.createElement('div');
        thinkingSection.className = 'thinking-section';
        
        const thinkingHeader = document.createElement('div');
        thinkingHeader.className = 'thinking-header';
        thinkingHeader.innerHTML = `
            <span>AI 思考过程</span>
            <button class="thinking-toggle">展开</button>
        `;
        
        const thinkingContentElement = document.createElement('div');
        thinkingContentElement.className = 'thinking-content';
        
        // 清理思考内容，移除特殊标记和格式化
        let cleanedThinking = thinkingContent
            // 移除"AI助手 </think>"标记
            .replace(/^AI\u52a9\u624b\s*[^\uFF0C\u3002\uFF01\uFF1F\n]*?\uFF0C/g, '')
            // 移除"好的，用户问的是"前缀
            .replace(/^\u597d\u7684\uff0c\u7528\u6237\u95ee\u7684\u662f/g, '')
            // 移除单独的"</think>"标记
            .replace(/\s*&lt;\/think&gt;\s*/g, '')
            // 将连续句号替换为单个句号
            .replace(/\u3002{2,}/g, '\u3002')
            // 移除多余的空白字符
            .trim();
        
        // 将思考内容按句分割并编号
        const sentences = cleanedThinking.split(/[\u3002\uFF01\uFF1F]/).filter(s => s.trim());
        const formattedThinking = sentences.map((sentence, index) => {
            if (sentence.trim()) {
                return `${index + 1}. ${sentence.trim()}\u3002`;
            }
            return '';
        }).join('\n\n');
        
        thinkingContentElement.innerHTML = `<pre><code>${escapeHtml(formattedThinking)}</code></pre>`;
        
        thinkingSection.appendChild(thinkingHeader);
        thinkingSection.appendChild(thinkingContentElement);
        
        // 添加点击事件来切换折叠状态
        thinkingHeader.addEventListener('click', () => {
            const isCollapsed = thinkingSection.classList.toggle('collapsed');
            const toggleButton = thinkingHeader.querySelector('.thinking-toggle');
            toggleButton.textContent = isCollapsed ? '展开' : '折叠';
        });
        
        // 默认折叠状态
        thinkingSection.classList.add('collapsed');
        
        return thinkingSection;
    }
    
    function extractLocation(message) {
        // 简单的地点提取逻辑，实际应用中可能需要更复杂的NLP处理
        const locations = ['北京', '上海', '广州', '深圳', '杭州', '南京', '武汉', '成都', '西安', '重庆'];
        
        for (const location of locations) {
            if (message.includes(location)) {
                return location;
            }
        }
        
        return null;
    }
    
    function cleanAIResponse(response) {
        // 提取思考内容用于折叠显示
        let thinkingContent = null;
        let cleanedResponse = response;
        
        // 检查是否包含思考内容（以"AI助手 </think>"开头）
        const aiThinkingMatch = response.match(/^AI\u52a9\u624b\s*[^\uFF0C\u3002\uFF01\uFF1F\n]*?\uFF0C([\s\S]*?)(?:\u5de5\u5177\u7ed3\u679c:|\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c)/m);
        
        if (aiThinkingMatch) {
            thinkingContent = aiThinkingMatch[1].trim();
            
            // 从响应中移除思考内容，保留工具结果和最终回答
                const toolResultMatch = response.match(/\u5de5\u5177\u7ed3\u679c:([\s\S]*?)\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c\u56de\u7b54\u7528\u6237\u95ee\u9898\uff0c\u7528\u81ea\u7136\u8bed\u8a00\u603b\u7ed3\u5929\u6c14\u4fe1\u606f\uff1a([\s\S]*)/m);
            
            if (toolResultMatch) {
                // 直接返回最终的自然语言回答
                cleanedResponse = toolResultMatch[2].trim();
            } else {
                // 如果没有匹配到工具结果格式，尝试其他方式
                    const finalAnswerMatch = response.match(/\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c\u56de\u7b54\u7528\u6237\u95ee\u9898\uff0c\u7528\u81ea\u7136\u8bed\u8a00\u603b\u7ed3\u5929\u6c14\u4fe1\u606f\uff1a([\s\S]*)/m);
                if (finalAnswerMatch) {
                    cleanedResponse = finalAnswerMatch[1].trim();
                } else {
                    // 如果没有匹配到任何格式，尝试移除思考内容部分
                    const afterThinking = response.replace(/^AI\u52a9\u624b\s*[^\uFF0C\u3002\uFF01\uFF1F\n]*?\uFF0C[\s\S]*?(?:\u5de5\u5177\u7ed3\u679c:|\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c)/m, '');
                    cleanedResponse = afterThinking.trim();
                }
            }
        } else {
            // 检查是否包含思考内容（以"好的，用户问的是"开头）
            const thinkingMatch = response.match(/^(\u597d\u7684\uff0c\u7528\u6237\u95ee\u7684\u662f[\s\S]*?)(?:\u5de5\u5177\u7ed3\u679c:|\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c)/m);
            
            if (thinkingMatch) {
                thinkingContent = thinkingMatch[1].trim();
                
                // 从响应中移除思考内容，保留工具结果和最终回答
                const toolResultMatch = response.match(/\u5de5\u5177\u7ed3\u679c:([\s\S]*?)\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c\u56de\u7b54\u7528\u6237\u95ee\u9898\uff0c\u7528\u81ea\u7136\u8bed\u8a00\u603b\u7ed3\u5929\u6c14\u4fe1\u606f\uff1a([\s\S]*)/m);
                
                if (toolResultMatch) {
                    // 直接返回最终的自然语言回答
                    cleanedResponse = toolResultMatch[2].trim();
                } else {
                    // 如果没有匹配到工具结果格式，尝试其他方式
                    const finalAnswerMatch = response.match(/\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c\u56de\u7b54\u7528\u6237\u95ee\u9898\uff0c\u7528\u81ea\u7136\u8bed\u8a00\u603b\u7ed3\u5929\u6c14\u4fe1\u606f\uff1a([\s\S]*)/m);
                    if (finalAnswerMatch) {
                        cleanedResponse = finalAnswerMatch[1].trim();
                    } else {
                        // 如果没有匹配到任何格式，尝试移除思考内容部分
                    const afterThinking = response.replace(/^(\u597d\u7684\uff0c\u7528\u6237\u95ee\u7684\u662f[\s\S]*?)(?:\u5de5\u5177\u7ed3\u679c:|\u8bf7\u57fa\u4e8e\u5de5\u5177\u7ed3\u679c)/m, '');
                        cleanedResponse = afterThinking.trim();
                    }
                }
            } else {
                // 尝试匹配标准的<thinking>标签格式
                const standardThinkingMatch = response.match(/<thinking>([\s\S]*?)<\/thinking>/i);
                if (standardThinkingMatch) {
                    thinkingContent = standardThinkingMatch[1].trim();
                    const thinkingRegex = /<thinking>[\s\S]*?<\/thinking>/gi;
                    cleanedResponse = cleanedResponse.replace(thinkingRegex, '');
                }
            }
        }
        
        // 移除可能残留的空行和特殊标记
        cleanedResponse = cleanedResponse
            .replace(/^\s*[\r\n]/gm, '')
            .replace(/\s*&lt;\/think&gt;\s*/g, '')
            .replace(/^AI助手\s*[^\uFF0C\u3002\uFF01\uFF1F\n]*?\uFF0C/g, '')
            .trim();
        
        // 去除首尾空白
        cleanedResponse = cleanedResponse.trim();
        
        // 返回清理后的响应和思考内容
        return {
            cleanedResponse,
            thinkingContent
        };
    }
    
    function addMessageToUI(sender, content, isStreaming = false) {
        // 移除欢迎消息
        const welcomeMessage = document.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }
        
        const messageElement = document.createElement('div');
        messageElement.className = `message ${sender}-message`;
        
        const senderName = sender === 'user' ? '您' : 'AI助手';
        const timestamp = new Date().toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        messageElement.innerHTML = `
            <div class="message-sender">${senderName}</div>
            <div class="message-content">${escapeHtml(content)}</div>
            <div class="message-time">${timestamp}</div>
        `;
        
        messagesContainer.appendChild(messageElement);
        
        // 如果不是流式消息，滚动到底部
        if (!isStreaming) {
            scrollToBottom();
        }
        
        // 返回消息元素以便流式更新
        return messageElement;
    }
    
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    function scrollToBottom() {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    function setLoadingState(loading) {
        isLoading = loading;
        sendButton.disabled = loading;
        
        if (loading) {
            sendButton.innerHTML = `
                <div class="loading-dots">
                    <div class="loading-dot"></div>
                    <div class="loading-dot"></div>
                    <div class="loading-dot"></div>
                </div>
            `;
        } else {
            sendButton.innerHTML = `
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                </svg>
            `;
        }
    }
    
    function updateConnectionStatus(isConnected) {
        if (isConnected) {
            connectionStatus.classList.remove('offline');
            connectionStatus.classList.add('online');
            statusText.textContent = '在线';
        } else {
            connectionStatus.classList.remove('online');
            connectionStatus.classList.add('offline');
            statusText.textContent = '离线';
        }
    }
    
    function showError(message) {
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.textContent = message;
        
        messagesContainer.appendChild(errorElement);
        scrollToBottom();
        
        // 5秒后自动移除错误消息
        setTimeout(() => {
            if (errorElement.parentNode) {
                errorElement.parentNode.removeChild(errorElement);
            }
        }, 5000);
    }
});