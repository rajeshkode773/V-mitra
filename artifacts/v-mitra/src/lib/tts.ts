let utteranceQueue: SpeechSynthesisUtterance[] = [];
let isPlaying = false;
let keepAliveInterval: ReturnType<typeof setInterval> | null = null;

function processQueue() {
  if (utteranceQueue.length === 0) {
    isPlaying = false;
    if (keepAliveInterval) {
      clearInterval(keepAliveInterval);
      keepAliveInterval = null;
    }
    return;
  }
  isPlaying = true;
  const utterance = utteranceQueue.shift()!;
  utterance.onend = () => processQueue();
  utterance.onerror = () => processQueue();
  window.speechSynthesis.speak(utterance);
}

export const speak = (text: string, langCode: string = "hi-IN") => {
  if (!window.speechSynthesis) return;
  stopSpeaking();

  const sentences = text
    .replace(/\n/g, ". ")
    .match(/[^.!?।]+[.!?।]+|\s*[^.!?।]+$/g) || [text];

  utteranceQueue = sentences
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((sentence) => {
      const u = new SpeechSynthesisUtterance(sentence);
      u.lang = langCode;
      u.rate = 0.88;
      u.pitch = 1;
      return u;
    });

  if (keepAliveInterval) clearInterval(keepAliveInterval);
  keepAliveInterval = setInterval(() => {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      window.speechSynthesis.resume();
    }
  }, 10000);

  processQueue();
};

export const stopSpeaking = () => {
  utteranceQueue = [];
  isPlaying = false;
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
};

export const isSpeaking = () => isPlaying || window.speechSynthesis?.speaking;
