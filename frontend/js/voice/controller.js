export class VoiceController {
  constructor({ onResult, onState, onInterim } = {}) {
    this.onResult = onResult;
    this.onState = onState;
    this.onInterim = onInterim;
    this.recognition = null;
    this.authorized = false;
    this.active = false;
    this.attempts = 0;
    this.maxAttempts = 2;
    this.language = "en";
    this.speed = 1;
    this.speechToken = 0;
    this.alwaysListening = false;
    this.restartTimer = null;
    this.finalResultReceived = false;
  }

  supported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  setLanguage(language) {
    this.language = language;
    if (this.recognition) this.recognition.lang = language === "hi" ? "hi-IN" : "en-IN";
  }

  setAlwaysListening(enabled) {
    this.alwaysListening = Boolean(enabled);
    if (!this.alwaysListening) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    } else {
      this.attempts = 0;
    }
  }

  scheduleRestart(delay = 500) {
    if (!this.alwaysListening || !this.authorized || !this.supported()) return;
    clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      if (this.alwaysListening && !this.active && !window.speechSynthesis?.speaking) {
        this.startListening();
      }
    }, delay);
  }

  setSpeed(speed) {
    this.speed = Math.min(1.5, Math.max(.7, Number(speed) || 1));
  }

  setState(state, detail = "") {
    this.onState?.({ state, detail });
  }

  async requestPermission() {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.setState("unsupported", "microphone-api");
      return { granted: false, reason: "unsupported" };
    }
    this.setState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      this.authorized = true;
      this.setState(this.supported() ? "ready" : "unsupported", this.supported() ? "" : "speech-recognition");
      return { granted: true, recognitionAvailable: this.supported() };
    } catch (error) {
      const reason = error?.name === "NotAllowedError" || error?.name === "SecurityError" ? "denied" : "error";
      this.setState(reason, error?.name || "permission");
      return { granted: false, reason };
    }
  }

  createRecognition() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return null;
    const recognition = new Recognition();
    recognition.lang = this.language === "hi" ? "hi-IN" : "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => this.setState("listening");
    recognition.onresult = event => {
      let interim = "";
      let finalText = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const text = event.results[index][0]?.transcript || "";
        if (event.results[index].isFinal) finalText += text;
        else interim += text;
      }
      if (interim) this.onInterim?.(interim);
      if (finalText.trim()) {
        this.finalResultReceived = true;
        this.attempts = 0;
        this.onResult?.(finalText.trim(), interim.trim());
      }
    };
    recognition.onerror = event => {
      const state = event.error === "not-allowed" || event.error === "service-not-allowed" ? "denied"
        : event.error === "network" ? "network-error"
          : event.error === "no-speech" ? "no-speech" : "error";
      this.active = false;
      if (state === "network-error" || state === "no-speech") this.attempts += 1;
      this.setState(state, event.error);
      if (this.alwaysListening && state !== "denied") this.scheduleRestart(state === "network-error" ? 1500 : 500);
    };
    recognition.onend = () => {
      if (!this.active) return;
      this.active = false;
      if (this.finalResultReceived) {
        this.attempts = 0;
        if (this.alwaysListening) this.setState("ready");
        if (this.alwaysListening) this.scheduleRestart(700);
        return;
      }
      if (this.alwaysListening) {
        this.setState("no-speech");
        this.scheduleRestart(500);
        return;
      }
      this.attempts += 1;
      this.setState(this.attempts >= this.maxAttempts ? "manual-fallback" : "no-speech");
    };
    return recognition;
  }

  startListening({ retry = false } = {}) {
    if (!this.authorized) {
      this.setState("denied", "permission-required");
      return false;
    }
    if (!this.supported()) {
      this.setState("unsupported", "speech-recognition");
      return false;
    }
    if (window.speechSynthesis?.speaking) {
      this.setState("speaking");
      return false;
    }
    if (!this.alwaysListening && this.attempts >= this.maxAttempts) {
      this.setState("manual-fallback");
      return false;
    }
    if (retry) this.attempts += 1;
    if (!this.recognition) this.recognition = this.createRecognition();
    this.recognition.lang = this.language === "hi" ? "hi-IN" : "en-IN";
    this.finalResultReceived = false;
    clearTimeout(this.restartTimer);
    this.restartTimer = null;
    this.active = true;
    try {
      this.recognition.start();
      return true;
    } catch (error) {
      this.active = false;
      this.setState("error", error?.name || "recognition-start");
      if (this.alwaysListening) this.scheduleRestart(1000);
      return false;
    }
  }

  speak(text, { resume = false, newTurn = false, onEnd } = {}) {
    if (newTurn) this.attempts = 0;
    this.stopRecognition();
    if (!("speechSynthesis" in window) || !text) {
      this.setState("unsupported", "speech-synthesis");
      if ((resume || this.alwaysListening) && this.authorized) this.startListening();
      return false;
    }
    const token = ++this.speechToken;
    let finished = false;
    const finish = error => {
      if (finished) return;
      finished = true;
      onEnd?.(error);
    };
    this.setState("speaking");
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = this.language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = this.speed;
    utterance.onend = () => {
      if (token !== this.speechToken) return;
      if ((resume || this.alwaysListening) && this.authorized && this.supported()) this.startListening();
      else this.setState("ready");
      finish(null);
    };
    utterance.onerror = () => {
      if (token !== this.speechToken) return;
      this.setState("error", "speech-synthesis");
      if (this.alwaysListening) this.scheduleRestart(500);
      finish(new Error("Speech synthesis failed."));
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return true;
  }

  stopRecognition() {
    clearTimeout(this.restartTimer);
    this.restartTimer = null;
    if (!this.recognition || !this.active) return;
    this.active = false;
    try {
      this.recognition.abort();
    } catch {
      this.setState("error", "recognition-stop");
    }
  }

  pause() {
    this.setAlwaysListening(false);
    this.stopRecognition();
    this.speechToken += 1;
    window.speechSynthesis?.cancel();
    this.setState("paused");
  }

  resume() {
    return this.startListening({ retry: true });
  }

  stop() {
    this.setAlwaysListening(false);
    this.stopRecognition();
    this.speechToken += 1;
    window.speechSynthesis?.cancel();
    this.setState("ready");
  }
}
