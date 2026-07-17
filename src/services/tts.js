/**
 * 文字转语音 (TTS) 服务
 * 支持 Capacitor 插件和 Web Speech API
 */

class TextToSpeechService {
  constructor() {
    this.isSpeaking = false;
    this.queue = [];
    this.currentUtterance = null;
  }

  /**
   * 初始化 TTS 服务
   */
  async init() {
    try {
      // 尝试使用 Capacitor TTS 插件
      if (typeof window !== 'undefined' && window.Capacitor) {
        const { TextToSpeech } = await import('@capacitor/text-to-speech');
        this.tts = TextToSpeech;
        
        // 检查可用性
        await this.tts.getSupportedLocales();
        console.log('Capacitor TTS initialized');
        return true;
      }
    } catch (e) {
      console.log('Capacitor TTS not available, using Web Speech API');
    }
    
    // 回退到 Web Speech API
    if ('speechSynthesis' in window) {
      this.tts = null; // 使用 Web API
      console.log('Web Speech TTS initialized');
      return true;
    }
    
    console.warn('No TTS available');
    return false;
  }

  /**
   * 说话
   * @param {string} text - 要说的话
   * @param {object} options - 选项
   */
  async speak(text, options = {}) {
    const {
      lang = 'zh-CN',
      rate = 1.0,
      pitch = 1.0,
      volume = 1.0
    } = options;

    this.isSpeaking = true;

    try {
      if (this.tts) {
        // Capacitor TTS
        await this.tts.speak({
          text,
          lang,
          rate,
          pitch,
          volume
        });
      } else {
        // Web Speech API
        await this._speakWithWebAPI(text, { lang, rate, pitch, volume });
      }
    } catch (e) {
      console.error('TTS error:', e);
      throw e;
    } finally {
      this.isSpeaking = false;
    }
  }

  /**
   * Web Speech API 实现
   */
  _speakWithWebAPI(text, options) {
    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = options.lang;
      utterance.rate = options.rate;
      utterance.pitch = options.pitch;
      utterance.volume = options.volume;

      utterance.onend = () => resolve();
      utterance.onerror = (e) => reject(e);

      this.currentUtterance = utterance;
      speechSynthesis.speak(utterance);
    });
  }

  /**
   * 停止说话
   */
  stop() {
    if (this.tts) {
      this.tts.stop?.();
    } else {
      speechSynthesis.cancel();
    }
    this.isSpeaking = false;
    this.currentUtterance = null;
  }

  /**
   * 暂停
   */
  pause() {
    if (!this.tts && speechSynthesis) {
      speechSynthesis.pause();
    }
  }

  /**
   * 继续
   */
  resume() {
    if (!this.tts && speechSynthesis) {
      speechSynthesis.resume();
    }
  }

  /**
   * 获取可用语言
   */
  async getAvailableLanguages() {
    if (this.tts) {
      try {
        const locales = await this.tts.getSupportedLocales();
        return locales;
      } catch (e) {
        return [];
      }
    } else {
      // Web API
      return speechSynthesis.getVoices?.() || [];
    }
  }
}

export const ttsService = new TextToSpeechService();
export default ttsService;
