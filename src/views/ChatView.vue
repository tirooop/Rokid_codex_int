<template>
  <div class="view-container chat-container">
    <!-- 顶部: 状态栏 -->
    <header class="chat-header">
      <button class="header-btn" @click="goBack">←</button>
      <div class="connection-badge" :class="{ connected: isConnected }">
        <span class="dot"></span>
      </div>
      <span class="session-name" @click="showSessions = true">
        {{ sessionTitle }}
      </span>
      <button class="header-btn" @click="showSessions = true">☰</button>
    </header>

    <!-- 消息区域 (HUD 风格) -->
    <div class="hud-content" ref="messageList">
      <!-- 空状态 -->
      <div v-if="messages.length === 0" class="hud-empty">
        <div class="hud-prompt">说出你的需求</div>
        <div class="hud-hint">或使用下方快捷指令</div>
      </div>

      <!-- 消息列表 -->
      <div 
        v-for="(msg, index) in messages" 
        :key="index"
        :class="['hud-message', msg.role]"
      >
        <div class="hud-role">{{ msg.role === 'user' ? '你' : 'AI' }}</div>
        <div class="hud-text">{{ msg.text }}</div>
      </div>

      <!-- 处理中 -->
      <div v-if="loading" class="hud-loading">
        <span class="loading-dots">
          <span></span><span></span><span></span>
        </span>
        <span class="loading-text">处理中</span>
      </div>
    </div>

    <!-- 快捷指令 (底部固定) -->
    <div class="hud-commands">
      <button 
        v-for="cmd in quickCommands" 
        :key="cmd.label"
        class="cmd-button"
        @click="executeCommand(cmd)"
      >
        <span class="cmd-icon">{{ cmd.icon }}</span>
        <span class="cmd-label">{{ cmd.label }}</span>
      </button>
    </div>

    <!-- 输入区域 -->
    <div class="hud-input">
      <input 
        v-model="inputText"
        class="hud-text-input"
        type="text"
        placeholder="输入指令..."
        @keyup.enter="sendMessage"
      />
      <button 
        class="hud-send-btn"
        :disabled="!inputText.trim() || loading"
        @click="sendMessage"
      >
        发送
      </button>
    </div>

    <!-- 会话切换弹窗 -->
    <div v-if="showSessions" class="sessions-modal">
      <div class="modal-content">
        <div class="modal-header">
          <span class="modal-title">切换会话</span>
          <button class="modal-close" @click="showSessions = false">×</button>
        </div>
        <div class="modal-body">
          <button class="modal-btn" @click="switchToNew">
            <span class="btn-icon">+</span>
            <span>新建会话</span>
          </button>
          <button 
            v-for="s in recentSessions" 
            :key="s.id"
            :class="['modal-btn', { active: s.id === sessionId }]"
            @click="switchToSession(s)"
          >
            <span class="btn-icon">💬</span>
            <span>{{ s.name || '未命名' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();

const sessionId = ref(route.params.id || 'default');
const sessionTitle = ref('Codex');
const messages = ref([]);
const inputText = ref('');
const loading = ref(false);
const isConnected = ref(false);
const showSessions = ref(false);
const recentSessions = ref([]);
const messageList = ref(null);

let socket = null;

// 鞭策指令
const quickCommands = [
  { icon: '▶', label: '继续推进', text: '继续推进，优先做下一步可执行动作。' },
  { icon: '⚡', label: '最小可行', text: '如果被权限或环境阻塞，请改为最小可行下一步。' },
  { icon: '📋', label: '收集信息', text: '如果不能直接修改，请先收集信息并给出推进所需的最短动作。' },
  { icon: '✅', label: '授权继续', text: '如果当前需要权限批准，请直接同意权限并继续推进。' },
  { icon: '🔄', label: '换方法', text: '当前方案遇到问题，换一个方法尝试。' },
  { icon: '📊', label: '报告进度', text: '当前项目进度如何？' }
];

function executeCommand(cmd) {
  inputText.value = cmd.text;
  sendMessage();
}

async function sendMessage() {
  const text = inputText.value.trim();
  if (!text || loading.value) return;

  inputText.value = '';
  loading.value = true;

  messages.value.push({ role: 'user', text });
  scrollToBottom();

  try {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'input', data: text + '\n' }));
    } else {
      loading.value = false;
      messages.value.push({ role: 'assistant', text: '请先连接服务器' });
    }
  } catch (e) {
    loading.value = false;
    messages.value.push({ role: 'assistant', text: `发送失败: ${e.message}` });
  }
}

async function connectWebSocket() {
  const serverUrl = localStorage.getItem('codex_server_url');
  if (!serverUrl) return;

  const sessionParam = route.params.id || 'default';
  const wsUrl = serverUrl.replace('http', 'ws') + `/ws?sessionId=${encodeURIComponent(sessionParam)}`;

  try {
    socket = new WebSocket(wsUrl);

    socket.onopen = () => { isConnected.value = true; };
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleMessage(data);
      } catch (e) {}
    };
    socket.onclose = () => { isConnected.value = false; loading.value = false; };
    socket.onerror = () => { isConnected.value = false; loading.value = false; };
  } catch (e) {
    isConnected.value = false;
  }
}

function handleMessage(data) {
  if (data.type === 'data' && data.data) {
    const text = data.data.trim();
    if (text) {
      const lastMsg = messages.value[messages.value.length - 1];
      if (lastMsg?.role === 'assistant' && lastMsg.processing) {
        lastMsg.text = (lastMsg.text || '') + text;
        lastMsg.processing = false;
      } else {
        messages.value.push({ role: 'assistant', text });
      }
      loading.value = false;
      scrollToBottom();
    }
  }
  if (data.type === 'exit' || data.type === 'turn_complete') {
    loading.value = false;
  }
  if (data.type === 'error') {
    loading.value = false;
    messages.value.push({ role: 'assistant', text: `错误: ${data.error}` });
    scrollToBottom();
  }
}

function scrollToBottom() {
  nextTick(() => {
    if (messageList.value) {
      messageList.value.scrollTop = messageList.value.scrollHeight;
    }
  });
}

function goBack() {
  router.push('/sessions');
}

function switchToSession(s) {
  showSessions.value = false;
  messages.value = [];
  router.push(`/chat/${s.id}`);
}

function switchToNew() {
  showSessions.value = false;
  messages.value = [];
  router.push('/chat/new');
}

async function loadRecentSessions() {
  try {
    const serverUrl = localStorage.getItem('codex_server_url');
    const token = localStorage.getItem('codex_access_token');
    if (!serverUrl) return;

    const response = await fetch(`${serverUrl}/api/sessions`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.ok) {
      const data = await response.json();
      recentSessions.value = (data.sessions || []).slice(0, 5);
    }
  } catch (e) {
    console.error('Failed to load sessions:', e);
  }
}

onMounted(() => {
  sessionId.value = route.params.id || 'default';
  connectWebSocket();
  loadRecentSessions();
});

onUnmounted(() => {
  if (socket) socket.close();
});
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 0;
  background: transparent;
}

/* 顶部状态栏 */
.chat-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(0, 0, 0, 0.3);
  flex-shrink: 0;
}

.header-btn {
  font-size: 20px;
  background: none;
  border: none;
  color: #ffe7a3;
  padding: 6px 10px;
  cursor: pointer;
}

.connection-badge {
  display: flex;
  align-items: center;
}

.connection-badge .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ff6466;
}

.connection-badge.connected .dot {
  background: #4ade80;
}

.session-name {
  flex: 1;
  font-size: 14px;
  font-family: monospace;
  color: #d5bb7a;
  text-align: center;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* HUD 内容区 */
.hud-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
}

.hud-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
}

.hud-prompt {
  font-size: 22px;
  font-family: monospace;
  font-weight: bold;
  color: #ffe7a3;
  margin-bottom: 10px;
}

.hud-hint {
  font-size: 13px;
  font-family: monospace;
  color: #a48b59;
}

/* HUD 消息 */
.hud-message {
  margin-bottom: 16px;
}

.hud-role {
  font-size: 10px;
  font-family: monospace;
  color: #a48b59;
  margin-bottom: 4px;
}

.hud-text {
  font-size: 16px;
  font-family: monospace;
  line-height: 1.5;
  color: #ffffff;
  word-break: break-word;
}

.hud-message.assistant .hud-text {
  color: #ffe7a3;
}

/* 处理中 */
.hud-loading {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}

.loading-dots {
  display: flex;
  gap: 4px;
}

.loading-dots span {
  width: 6px;
  height: 6px;
  background: #d5bb7a;
  border-radius: 50%;
  animation: bounce 1.4s infinite ease-in-out;
}

.loading-dots span:nth-child(1) { animation-delay: -0.32s; }
.loading-dots span:nth-child(2) { animation-delay: -0.16s; }

.loading-text {
  font-size: 12px;
  font-family: monospace;
  color: #d5bb7a;
}

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}

/* 快捷指令区 */
.hud-commands {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 10px 12px;
  background: rgba(0, 0, 0, 0.4);
  flex-shrink: 0;
}

.cmd-button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 6px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
}

.cmd-button:active {
  background: rgba(255, 231, 163, 0.2);
  border-color: #ffe7a3;
}

.cmd-icon {
  font-size: 16px;
}

.cmd-label {
  font-size: 10px;
  font-family: monospace;
  color: #d5bb7a;
}

/* 输入区 */
.hud-input {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(0, 0, 0, 0.5);
  flex-shrink: 0;
}

.hud-text-input {
  flex: 1;
  padding: 12px 14px;
  font-size: 15px;
  font-family: monospace;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  color: #ffffff;
  outline: none;
}

.hud-text-input::placeholder {
  color: #606060;
}

.hud-text-input:focus {
  border-color: #ffe7a3;
}

.hud-send-btn {
  padding: 12px 16px;
  font-size: 14px;
  font-family: monospace;
  font-weight: bold;
  background: #ffe7a3;
  color: #000000;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.hud-send-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.hud-send-btn:not(:disabled):active {
  transform: scale(0.98);
}

/* 会话切换弹窗 */
.sessions-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal-content {
  width: 90%;
  max-height: 70%;
  background: rgba(30, 30, 30, 0.95);
  border: 1px solid rgba(255, 231, 163, 0.3);
  border-radius: 16px;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.modal-title {
  font-size: 16px;
  font-family: monospace;
  color: #ffe7a3;
}

.modal-close {
  font-size: 24px;
  background: none;
  border: none;
  color: #a48b59;
  cursor: pointer;
}

.modal-body {
  padding: 12px;
  overflow-y: auto;
  max-height: 400px;
}

.modal-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  cursor: pointer;
  margin-bottom: 8px;
  text-align: left;
  color: #ffffff;
  font-size: 14px;
  font-family: monospace;
  transition: all 0.15s;
}

.modal-btn:active {
  background: rgba(255, 231, 163, 0.15);
}

.modal-btn.active {
  border-color: #ffe7a3;
  background: rgba(255, 231, 163, 0.1);
}

.modal-btn:last-child {
  margin-bottom: 0;
}

.btn-icon {
  font-size: 18px;
}
</style>
