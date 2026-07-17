/**
 * API 服务 - 与 Codex 后端 HTTP 通信
 */

const STORAGE_KEYS = {
  SERVER_URL: 'codex_server_url',
  ACCESS_TOKEN: 'codex_access_token'
};

class ApiService {
  constructor() {
    this.baseUrl = '';
    this.token = '';
  }

  /**
   * 配置 API
   */
  configure() {
    this.baseUrl = localStorage.getItem(STORAGE_KEYS.SERVER_URL) || '';
    this.token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) || '';
  }

  /**
   * 设置服务器地址
   */
  setServerUrl(url) {
    this.baseUrl = url;
    localStorage.setItem(STORAGE_KEYS.SERVER_URL, url);
  }

  /**
   * 设置访问令牌
   */
  setToken(token) {
    this.token = token;
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
  }

  /**
   * 获取认证头
   */
  getAuthHeaders() {
    return {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * 通用请求
   */
  async request(endpoint, options = {}) {
    if (!this.baseUrl) {
      this.configure();
    }

    const url = `${this.baseUrl}${endpoint}`;
    const defaultOptions = {
      headers: this.getAuthHeaders(),
      credentials: 'same-origin'
    };

    const response = await fetch(url, { ...defaultOptions, ...options });

    if (response.status === 401) {
      throw new Error('Unauthorized - invalid token');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: response.statusText }));
      throw new Error(error.error || response.statusText);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  /**
   * GET 请求
   */
  async get(endpoint) {
    return this.request(endpoint);
  }

  /**
   * POST 请求
   */
  async post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body)
    });
  }

  /**
   * 健康检查
   */
  async healthCheck() {
    try {
      const data = await this.get('/api/health');
      return { ok: true, data };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  /**
   * 获取配置
   */
  async getConfig() {
    return this.get('/api/config');
  }

  /**
   * 获取会话列表
   */
  async getSessions() {
    const data = await this.get('/api/sessions');
    return data.sessions || [];
  }

  /**
   * 创建新会话
   */
  async createSession(provider = 'codex', cwd = '', name = '') {
    const data = await this.post('/api/sessions', { provider, cwd, name });
    return data.session;
  }

  /**
   * 获取单个会话
   */
  async getSession(sessionId) {
    const data = await this.get(`/api/sessions/${encodeURIComponent(sessionId)}`);
    return data.session;
  }

  /**
   * 获取历史消息
   */
  async getHistoryMessages(provider, resumeSessionId) {
    const params = new URLSearchParams({ provider, resumeSessionId });
    const data = await this.get(`/api/history-messages?${params}`);
    return data.messages || [];
  }

  /**
   * 登录
   */
  async login(token) {
    const data = await this.post('/api/login', { token });
    this.setToken(token);
    return data;
  }

  /**
   * 登出
   */
  async logout() {
    this.token = '';
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  }
}

export const apiService = new ApiService();
export default apiService;
