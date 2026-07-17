<template>
  <div class="view-container connect-container">
    <!-- Logo 区域 -->
    <div class="logo-section">
      <div class="logo-icon">C</div>
      <div class="logo-text">CODEX</div>
    </div>

    <!-- 连接状态 -->
    <div class="status-bar">
      <div class="status-indicator" :class="{ connected: isConnected }">
        <span class="dot"></span>
        {{ isConnected ? '已连接' : '未连接' }}
      </div>
    </div>

    <!-- 输入表单 -->
    <div class="form-section">
      <div class="input-group">
        <label class="input-label">服务器地址</label>
        <input 
          v-model="serverUrl" 
          class="hud-input"
          type="url"
          placeholder="http://100.x.x.x:3210"
        />
      </div>

      <div class="input-group">
        <label class="input-label">访问令牌</label>
        <input 
          v-model="accessToken" 
          class="hud-input"
          type="password"
          placeholder="输入 ACCESS_TOKEN"
        />
      </div>
    </div>

    <!-- 连接按钮 -->
    <button 
      class="connect-btn"
      :disabled="!canConnect || connecting"
      @click="handleConnect"
    >
      {{ connecting ? '连接中...' : '连接' }}
    </button>

    <!-- 错误提示 -->
    <div v-if="error" class="error-message">
      {{ error }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const serverUrl = ref('');
const accessToken = ref('');
const isConnected = ref(false);
const connecting = ref(false);
const error = ref('');

const canConnect = computed(() => {
  return serverUrl.value.trim() && accessToken.value.trim();
});

async function handleConnect() {
  if (!canConnect.value || connecting.value) return;

  connecting.value = true;
  error.value = '';

  try {
    localStorage.setItem('codex_server_url', serverUrl.value.trim());
    localStorage.setItem('codex_access_token', accessToken.value.trim());

    const response = await fetch(`${serverUrl.value}/api/health`);
    
    if (response.ok) {
      isConnected.value = true;
      router.push('/chat/new');
    } else {
      throw new Error('服务器响应异常');
    }
  } catch (e) {
    error.value = `连接失败: ${e.message}`;
    isConnected.value = false;
  } finally {
    connecting.value = false;
  }
}

onMounted(() => {
  const savedUrl = localStorage.getItem('codex_server_url');
  const savedToken = localStorage.getItem('codex_access_token');
  if (savedUrl) serverUrl.value = savedUrl;
  if (savedToken) accessToken.value = savedToken;
});
</script>

<style scoped>
.connect-container {
  background: transparent;
  padding: 20px;
}

.logo-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 30px;
  margin-top: 20px;
}

.logo-icon {
  width: 60px;
  height: 60px;
  border: 3px solid #ffe7a3;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: bold;
  font-family: monospace;
  color: #ffe7a3;
  margin-bottom: 12px;
}

.logo-text {
  font-size: 18px;
  font-family: monospace;
  letter-spacing: 4px;
  color: #d5bb7a;
}

.status-bar {
  display: flex;
  justify-content: center;
  margin-bottom: 24px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(255, 100, 100, 0.2);
  border-radius: 20px;
  font-size: 12px;
  font-family: monospace;
  color: #ff6466;
}

.status-indicator.connected {
  background: rgba(74, 222, 128, 0.2);
  color: #4ade80;
}

.status-indicator .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}

.form-section {
  margin-bottom: 20px;
}

.input-group {
  margin-bottom: 16px;
}

.input-label {
  display: block;
  font-size: 12px;
  font-family: monospace;
  color: #a48b59;
  margin-bottom: 8px;
}

.hud-input {
  width: 100%;
  padding: 14px 16px;
  font-size: 16px;
  font-family: monospace;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  color: #ffffff;
  outline: none;
}

.hud-input::placeholder {
  color: #606060;
}

.hud-input:focus {
  border-color: #ffe7a3;
}

.connect-btn {
  width: 100%;
  padding: 16px;
  font-size: 16px;
  font-family: monospace;
  font-weight: bold;
  background: #ffe7a3;
  color: #000000;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.15s;
}

.connect-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.connect-btn:not(:disabled):active {
  transform: scale(0.98);
  background: #d5bb7a;
}

.error-message {
  margin-top: 16px;
  padding: 12px;
  background: rgba(255, 100, 100, 0.2);
  border-radius: 8px;
  font-size: 13px;
  font-family: monospace;
  color: #ff6466;
  text-align: center;
}
</style>
