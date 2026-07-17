/**
 * 语音转文字 (STT) 服务
 * 支持 Capacitor Speech 插件和 Web Speech API
 */

class SpeechToTextService {
  constructor() {
    this.isListening = false;
    this.recognition = null;
    this.onResult = null;
    this.onError = null;
  }

  /**
   * 初始化 STT 服务
   */
  async init() {
    // 尝试使用 Capacitor Speech 插件
    try {
      if (typeof window !== 'undefined' && window.Capacitor) {
        const { Speech } = await import('@capacitor/speech');
        this.capacitorSpeech = Speech;
        console.log('Capacitor Speech initialized');
        return true;
      }
    } catch (e) {
      console.log('Capacitor Speech not available');
    }

    // 回退到 Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.lang = 'zh-CN';
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;

      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (this.onResult) {
          this.onResult(transcript, event.results[0].isFinal);
        }
      };

      this.recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (this.onError) {
          this.onError(event.error);
        }
      };

      this.recognition.onend = () => {
        if (this.isListening) {
          // 自动重新开始监听
          try {
            this.recognition.start();
          } catch (e) {}
        }
      };

      console.log('Web Speech Recognition initialized');
      return true;
    }

    console.warn('No STT available');
    return false;
  }

  /**
   * 开始监听
   * @param {function} onResult - 识别结果回调 (text, isFinal)
   * @param {function} onError - 错误回调
   */
  async start(onResult, onError) {
    if (this.isListening) return;

    this.onResult = onResult;
    this.onError = onError;
    this.isListening = true;

    try {
      if (this.capacitorSpeech) {
        // Capacitor Speech
        await this.capacitorSpeech.start();
        
        // Capacitor 需要事件监听
        this.capacitorSpeech.addListener('speechRecognized', (result) => {
          if (this.onResult) {
            this.onResult(result.value, true);
          }
        });
      } else if (this.recognition) {
        // Web Speech API
        this.recognition.start();
      } else {
        throw new Error('No speech recognition available');
      }
    } catch (e) {
      this.isListening = false;
      console.error('Failed to start speech recognition:', e);
      throw e;
    }
  }

  /**
   * 停止监听
   */
  stop() {
    this.isListening = false;

    if (this.capacitorSpeech) {
      this.capacitorSpeech.stop?.();
    } else if (this.recognition) {
      this.recognition.stop();
    }

    this.onResult = null;
    this.onError = null;
  }

  /**
   * 设置语言
   * @param {string} lang - 语言代码
   */
  setLanguage(lang) {
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }

  /**
   * 设置是否连续识别
   * @param {boolean} continuous
   */
  setContinuous(continuous) {
    if (this.recognition) {
      this.recognition.continuous = continuous;
    }
  }

  /**
   * 设置是否返回临时结果
   * @param {boolean} interimResults
   */
  setInterimResults(interimResults) {
    if (this.recognition) {
      this.recognition.interimResults = interimResults;
    }
  }
}

export const sttService = new SpeechToTextService();
export default sttService;
