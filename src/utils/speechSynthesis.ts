import type { LanguageCode } from '../types/satark.js';

let cachedVoices: SpeechSynthesisVoice[] = [];
let safetyTimer: ReturnType<typeof setTimeout> | null = null;

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    loadVoices();
  };
}

function selectIndianVoice(
  voices: SpeechSynthesisVoice[],
  language: LanguageCode,
): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;

  const preferredLangs =
    language === 'gujarati'
      ? ['gu-in', 'hi-in', 'en-in', 'gu', 'hi']
      : language === 'en-IN'
        ? ['en-in', 'hi-in', 'en-gb', 'en']
        : ['hi-in', 'en-in', 'hi', 'en'];

  for (const tag of preferredLangs) {
    const exact = voices.find((v) => v.lang.toLowerCase() === tag);
    if (exact) return exact;
    const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(tag));
    if (prefix) return prefix;
  }

  return voices.find((v) => /india|hindi|gujarati/i.test(v.name)) ?? voices[0];
}

export function stopSpeaking(): void {
  if (safetyTimer) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakCalmly(
  text: string,
  language: LanguageCode,
  options: {
    muted?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  } = {},
): void {
  stopSpeaking();

  const cleanText = text.trim();
  if (!cleanText || options.muted) {
    options.onEnd?.();
    return;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onEnd?.();
    return;
  }

  const voices = loadVoices();
  const utterance = new SpeechSynthesisUtterance(cleanText);
  const selectedVoice = selectIndianVoice(voices, language);

  if (selectedVoice) {
    utterance.voice = selectedVoice;
    utterance.lang = selectedVoice.lang;
  } else {
    utterance.lang =
      language === 'gujarati' ? 'gu-IN' : language === 'en-IN' ? 'en-IN' : 'hi-IN';
  }

  // Calm, unhurried senior-friendly speech parameters
  utterance.rate = 0.92;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    options.onEnd?.();
  };

  utterance.onstart = () => {
    options.onStart?.();
  };
  utterance.onend = finish;
  utterance.onerror = finish;

  // Fallback timer in case headless/Linux environment lacks TTS audio sinks and never fires onend
  const estimatedMs = Math.min(18000, Math.max(2500, cleanText.length * 75));
  safetyTimer = setTimeout(finish, estimatedMs);

  options.onStart?.();
  window.speechSynthesis.speak(utterance);
}
