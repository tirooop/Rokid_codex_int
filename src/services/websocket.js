/**
 * WebSocket 服务 - 处理与 Codex 后端的连接
 */

class WebSocketService {
  constructor() {
    this.socket = null;
    this.serverUrl = '';
    this.sessionId = '';
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
    this.listeners = new Map();
    this.isConnected = false;
  }

  /**
   * 连接 WebSocket
   * @param {string} serverUrl - 服务器地址
   * @param {string} sessionId - 会话 ID
   */
  connect(serverUrl, sessionId) {
    return new Promise((resolve, reject) => {
      this.serverUrl = serverUrl;
      this.sessionId = sessionId;

      const wsUrl = serverUrl.replace('http', 'ws') + `/ws?sessionId=${encodeURIComponent(sessionId)}`;
      console.log('Connecting to:', wsUrl);

      try {
        this.socket = new WebSocket(wsUrl);
      } catch (e) {
        reject(e);
        return;
      }

      this.socket.onopen = () => {
        console.log('WebSocket connected');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.emit('connected');
        resolve();
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (e) {
          console.error('Failed to parse message:', e);
        }
      };

      this.socket.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        this.isConnected = false;
        this.emit('disconnected', { code: event.code, reason: event.reason });
        
        // 自动重连
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
      };

      this.socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', error);
        reject(error);
      };
    });
  }

  /**
   * 处理收到的消息
   */
  handleMessage(data) {
    this.emit('message', data);

    switch (data.type) {
      case 'snapshot':
        this.emit('snapshot', data.buffer);
        break;
      case 'session_updated':
        this.emit('sessionUpdated', data.session);
        break;
      case 'data':
        this.emit('data', data.data);
        break;
      case 'message_part':
        this.emit('messagePart', data.part);
        break;
      case 'turn_complete':
        this.emit('turnComplete');
        break;
      case 'event_msg':
        this.emit('event', data);
        break;
      case 'error':
        this.emit('error', data.error);
        break;
      case 'exit':
        this.emit('exit', data);
        break;
    }
  }

  /**
   * 发送消息
   */
  send(data) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket not connected');
    }
    this.socket.send(JSON.stringify(data));
  }

  /**
   * 发送输入
   */
  sendInput(text) {
    this.send({ type: 'input', data: text });
  }

  /**
   * 发送中断
   */
  sendInterrupt() {
    this.send({ type: 'input', data: '\u001b' }); // Ctrl+C
  }

  /**
   * 关闭连接
   */
  close() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.isConnected = false;
    this.reconnectAttempts = this.maxReconnectAttempts; // 防止自动重连
  }

  /**
   * 安排重连
   */
  scheduleReconnect() {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Scheduling reconnect attempt ${this.reconnectAttempts} in ${delay}ms`);
    
    setTimeout(() => {
      if (!this.isConnected && this.reconnectAttempts <= this.maxReconnectAttempts) {
        this.connect(this.serverUrl, this.sessionId).catch((e) => {
          console.error('Reconnect failed:', e);
        });
      }
    }, delay);
  }

  /**
   * 添加事件监听
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  /**
   * 移除事件监听
   */
  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  /**
   * 触发事件
   */
  emit(event, ...args) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => callback(...args));
    }
  }
}

export const wsService = new WebSocketService();
export default wsService;
