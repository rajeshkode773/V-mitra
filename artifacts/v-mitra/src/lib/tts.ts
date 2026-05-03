export const speak = (text: string, langCode: string = 'hi-IN') => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  
  const chunks = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  chunks.forEach((chunk) => {
    const utterance = new SpeechSynthesisUtterance(chunk.trim());
    utterance.lang = langCode;
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  });
};

export const stopSpeaking = () => {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
};
