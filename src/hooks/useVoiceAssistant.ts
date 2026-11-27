import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../types/satark.js';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export type ListenMode = 'main' | 'followup' | 'clarification';

interface UseVoiceAssistantParams {
  language: LanguageCode;
  onFinalTranscript: (transcript: string, confidence: number, mode: ListenMode) => void;
  onSilenceTimeout: (mode: ListenMode) => void;
}

const PAUSE_BUFFER_MS = 2500;
const INITIAL_SILENCE_MS = 6000;

function getSpeechLocale(language: LanguageCode): string {
  if (language === 'en-IN') return 'en-IN';
  if (language === 'gujarati') return 'gu-IN';
  return 'hi-IN';
}

export function useVoiceAssistant({
  language,
  onFinalTranscript,
  onSilenceTimeout,
}: UseVoiceAssistantParams) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [activeMode, setActiveMode] = useState<ListenMode>('main');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalBufferRef = useRef('');
  const interimBufferRef = useRef('');
  const confidenceSumRef = useRef(0);
  const confidenceCountRef = useRef(0);
  const hasSpeechRef = useRef(false);
  const manualCancelRef = useRef(false);
  const finalizedRef = useRef(false);
  const modeRef = useRef<ListenMode>('main');

  const callbacksRef = useRef({ onFinalTranscript, onSilenceTimeout });
  callbacksRef.current = { onFinalTranscript, onSilenceTimeout };

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const clearTimers = useCallback(() => {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const finalizeSession = useCallback(() => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    clearTimers();

    const combined = `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
    const avgConfidence =
      confidenceCountRef.current > 0
        ? confidenceSumRef.current / confidenceCountRef.current
        : 0.9;

    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already stopped
    }

    setIsListening(false);
    setInterimTranscript('');

    if (combined.length > 0) {
      callbacksRef.current.onFinalTranscript(combined, avgConfidence, modeRef.current);
    } else if (!manualCancelRef.current) {
      callbacksRef.current.onSilenceTimeout(modeRef.current);
    }
  }, [clearTimers]);

  const stopListening = useCallback(() => {
    manualCancelRef.current = true;
    finalizedRef.current = true;
    clearTimers();
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
    setInterimTranscript('');
  }, [clearTimers]);

  const startListening = useCallback(
    (mode: ListenMode = 'main'): boolean => {
      const Ctor =
        typeof window !== 'undefined'
          ? window.SpeechRecognition || window.webkitSpeechRecognition
          : undefined;

      if (!Ctor) {
        return false;
      }

      stopListening();

      modeRef.current = mode;
      setActiveMode(mode);
      manualCancelRef.current = false;
      finalizedRef.current = false;
      hasSpeechRef.current = false;
      finalBufferRef.current = '';
      interimBufferRef.current = '';
      confidenceSumRef.current = 0;
      confidenceCountRef.current = 0;
      setPermissionDenied(false);
      setInterimTranscript('');

      const recognition = new Ctor();
      recognition.lang = getSpeechLocale(language);
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        hasSpeechRef.current = true;
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = null;
        }

        let newFinals = '';
        let latestInterim = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const alt = result[0];
          if (!alt) continue;
          if (result.isFinal) {
            newFinals += ` ${alt.transcript}`;
            if (typeof alt.confidence === 'number' && alt.confidence > 0) {
              confidenceSumRef.current += alt.confidence;
              confidenceCountRef.current += 1;
            }
          } else {
            latestInterim += ` ${alt.transcript}`;
          }
        }

        if (newFinals.trim()) {
          finalBufferRef.current = `${finalBufferRef.current} ${newFinals}`.trim();
        }
        interimBufferRef.current = latestInterim.trim();

        const liveDisplay = `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
        setInterimTranscript(liveDisplay);

        // 2.5s silence buffer after last speech update before finalizing
        if (pauseTimerRef.current) {
          clearTimeout(pauseTimerRef.current);
        }
        pauseTimerRef.current = setTimeout(() => {
          finalizeSession();
        }, PAUSE_BUFFER_MS);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed'
        ) {
          setPermissionDenied(true);
          manualCancelRef.current = true;
          clearTimers();
          setIsListening(false);
          return;
        }

        if (event.error === 'no-speech' && !hasSpeechRef.current) {
          finalizedRef.current = true;
          clearTimers();
          setIsListening(false);
          callbacksRef.current.onSilenceTimeout(modeRef.current);
        }
      };

      recognition.onend = () => {
        if (manualCancelRef.current || finalizedRef.current) {
          setIsListening(false);
          return;
        }
        finalizeSession();
      };

      recognitionRef.current = recognition;

      try {
        recognition.start();
        setIsListening(true);

        // 6-second initial silence / accidental tap timeout
        silenceTimerRef.current = setTimeout(() => {
          if (!hasSpeechRef.current && !finalizedRef.current) {
            finalizedRef.current = true;
            clearTimers();
            try {
              recognition.stop();
            } catch {
              // Ignore
            }
            setIsListening(false);
            callbacksRef.current.onSilenceTimeout(modeRef.current);
          }
        }, INITIAL_SILENCE_MS);

        return true;
      } catch {
        setIsListening(false);
        return false;
      }
    },
    [clearTimers, finalizeSession, language, stopListening],
  );

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    isSupported,
    isListening,
    activeMode,
    interimTranscript,
    permissionDenied,
    startListening,
    stopListening,
    finishEarly: finalizeSession,
  };
}
