<template>
  <div class="view-container sessions-container">
    <!-- 顶部 -->
    <header class="sessions-header">
      <button class="back-btn" @click="goBack">←</button>
      <span class="header-title">选择会话</span>
    </header>

    <!-- 内容 -->
    <div class="sessions-content">
      <div v-if="loading" class="loading-state">
        <span>加载中</span>
      </div>

      <div v-else>
        <!-- 新建会话 -->
        <button class="new-session-btn" @click="startNewSession">
          <span class="btn-icon">+</span>
          <span class="btn-text">新建会话</span>
        </button>

        <!-- 会话列表 -->
        <div class="session-list">
          <button 
            v-for="session in sessions" 
            :key="session.id"
            :class="['session-item', { active: currentSession === session.id }]"
            @click="openSession(session)"
          >
            <div class="session-main">
              <span class="session-name">{{ session.name || '未命名会话' }}</span>
              <span class="session-time">{{ formatTime(session.updatedAt) }}</span>
            </div>
            <span class="session-arrow">›</span>
          </button>

          <div v-if="sessions.length === 0" class="empty-sessions">
            暂无会话记录
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();
const loading = ref(true);
const sessions = ref([]);

const currentSession = computed(() => route.params.id);

async function loadSessions() {
  loading.value = true;
  try {
    const serverUrl = localStorage.getItem('codex_server_url');
    const token = localStorage.getItem('codex_access_token');

    if (!serverUrl) {
      router.push('/connect');
      return;
    }

    const response = await fetch(`${serverUrl}/api/sessions`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (response.ok) {
      const data = await response.json();
      sessions.value = data.sessions || [];
    }
  } catch (e) {
    console.error('Failed to load sessions:', e);
  } finally {
    loading.value = false;
  }
}

function openSession(session) {
  router.push(`/chat/${session.id}`);
}

function startNewSession() {
  router.push('/chat/new');
}

function goBack() {
  router.push('/connect');
}

function formatTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;

  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
  return date.toLocaleDateString('zh-CN');
}

onMounted(() => {
  loadSessions();
});
</script>

<style scoped>
.sessions-container {
  background: transparent;
}

.sessions-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.3);
}

.back-btn {
  font-size: 24px;
  background: none;
  border: none;
  color: #ffe7a3;
  padding: 8px;
  cursor: pointer;
}

.header-title {
  font-size: 16px;
  font-family: monospace;
  color: #d5bb7a;
}

.sessions-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.loading-state {
  text-align: center;
  padding: 40px;
  font-size: 14px;
  font-family: monospace;
  color: #a48b59;
}

.new-session-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 16px;
  background: rgba(255, 231, 163, 0.15);
  border: 1px dashed #ffe7a3;
  border-radius: 12px;
  cursor: pointer;
  margin-bottom: 16px;
  transition: all 0.15s;
}

.new-session-btn:active {
  background: rgba(255, 231, 163, 0.25);
}

.btn-icon {
  font-size: 20px;
  color: #ffe7a3;
}

.btn-text {
  font-size: 16px;
  font-family: monospace;
  color: #ffe7a3;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.session-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.session-item:active {
  background: rgba(255, 231, 163, 0.1);
  border-color: rgba(255, 231, 163, 0.3);
}

.session-item.active {
  border-color: #ffe7a3;
  background: rgba(255, 231, 163, 0.1);
}

.session-main {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.session-name {
  font-size: 15px;
  font-family: monospace;
  color: #ffffff;
}

.session-time {
  font-size: 11px;
  font-family: monospace;
  color: #a48b59;
}

.session-arrow {
  font-size: 20px;
  color: #a48b59;
}

.empty-sessions {
  text-align: center;
  padding: 40px;
  font-size: 14px;
  font-family: monospace;
  color: #606060;
}
</style>
