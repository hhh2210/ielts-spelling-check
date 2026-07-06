window.SpeechCoach = (() => {
  const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  let voices = [];

  function loadVoices() {
    if (!supported) return [];
    voices = window.speechSynthesis.getVoices();
    return voices;
  }

  function pickVoice() {
    if (!voices.length) loadVoices();
    return voices.find((voice) => voice.lang === "en-GB")
      || voices.find((voice) => voice.lang === "en-US")
      || voices.find((voice) => voice.lang?.startsWith("en"))
      || null;
  }

  function speak(text, callbacks = {}) {
    if (!supported) {
      callbacks.onUnsupported?.();
      return false;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || "en-GB";
    utterance.rate = 0.82;
    utterance.pitch = 1;
    utterance.onstart = () => callbacks.onStart?.(utterance.lang);
    utterance.onend = () => callbacks.onEnd?.();
    utterance.onerror = () => callbacks.onError?.();
    window.speechSynthesis.speak(utterance);
    return true;
  }

  if (supported) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  return { supported, speak };
})();
