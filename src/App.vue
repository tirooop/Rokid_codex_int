<template>
  <div class="app-shell">
    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
    
    <!-- 全局语音状态指示器 -->
    <div v-if="speaking" class="voice-indicator speaking">
      <div class="pulse-ring"></div>
      <div class="pulse-ring delay"></div>
    </div>
    
    <div v-if="listening" class="voice-indicator listening">
      <div class="mic-icon">🎤</div>
    </div>
  </div>
</template>

<script setup>
import { ref, provide } from 'vue';

const speaking = ref(false);
const listening = ref(false);

const showSpeaking = () => { speaking.value = true; };
const hideSpeaking = () => { speaking.value = false; };
const showListening = () => { listening.value = true; };
const hideListening = () => { listening.value = false; };

provide('voice', { speaking, listening, showSpeaking, hideSpeaking, showListening, hideListening });
</script>

<style>
.app-shell {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

.voice-indicator {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1000;
}

.voice-indicator.speaking {
  width: 40px;
  height: 40px;
}

.voice-indicator.listening {
  width: 50px;
  height: 50px;
  background: rgba(255, 100, 100, 0.9);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  box-shadow: 0 0 20px rgba(255, 100, 100, 0.5);
}

.mic-icon {
  animation: pulse 1s infinite;
}

.pulse-ring {
  width: 40px;
  height: 40px;
  border: 3px solid #4ade80;
  border-radius: 50%;
  position: absolute;
  animation: ring-pulse 1.5s ease-out infinite;
}

.pulse-ring.delay {
  animation-delay: 0.5s;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

@keyframes ring-pulse {
  0% { transform: scale(1); opacity: 1; }
  100% { transform: scale(2); opacity: 0; }
}
</style>
