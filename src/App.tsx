import { useCallback, useEffect, useRef, useState } from 'react';
import { DemoScenarios } from './components/DemoScenarios';
import { GuardianAlertCard } from './components/GuardianAlertCard';
import { GuardianModal } from './components/GuardianModal';
import { Header } from './components/Header';
import { MicHero } from './components/MicHero';
import { VerdictCard } from './components/VerdictCard';
import { UI_STRINGS } from './data/i18n';
import {
  classifyTranscript,
  escalateClarificationAnswer,
  parseYesNoIntent,
} from './engine/scamClassifier';
import { useVoiceAssistant, type ListenMode } from './hooks/useVoiceAssistant';
import type {
  AnalysisResult,
  CheckHistoryItem,
  GuardianAlertPayload,
  GuardianContact,
  LanguageCode,
  VoiceState,
} from './types/satark';
import { speakCalmly, stopSpeaking } from './utils/speechSynthesis';

const GUARDIAN_STORAGE_KEY = 'satark.guardian.v1';
const DEFAULT_GUARDIAN: GuardianContact = {
  name: 'Rohan',
  relation: 'Son',
  phone: '+91 98250-41892',
};

function loadSavedGuardian(): GuardianContact {
  try {
    const raw = localStorage.getItem(GUARDIAN_STORAGE_KEY);
    if (!raw) return DEFAULT_GUARDIAN;
    const parsed = JSON.parse(raw) as Partial<GuardianContact>;
    if (parsed.name && parsed.phone) {
      return {
        name: parsed.name,
        relation: parsed.relation || 'Son',
        phone: parsed.phone,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return DEFAULT_GUARDIAN;
}

export function App() {
  const [language, setLanguage] = useState<LanguageCode>('hinglish');
  const [guardian, setGuardian] = useState<GuardianContact>(loadSavedGuardian);
  const [isGuardianModalOpen, setIsGuardianModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [useCloudAi, setUseCloudAi] = useState(false);
  const [cloudAiConfigured, setCloudAiConfigured] = useState(
    Boolean(import.meta.env.VITE_LLM_API_KEY),
  );

  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [silenceMessage, setSilenceMessage] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<AnalysisResult | null>(null);
  const [guardianAlert, setGuardianAlert] = useState<GuardianAlertPayload | null>(null);
  const [alertDeclined, setAlertDeclined] = useState(false);
  const [history, setHistory] = useState<CheckHistoryItem[]>([]);

  const simulateSilenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentResultRef = useRef<AnalysisResult | null>(null);
  currentResultRef.current = currentResult;

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { cloudAiConfigured?: boolean } | null) => {
        if (data && typeof data.cloudAiConfigured === 'boolean') {
          setCloudAiConfigured(data.cloudAiConfigured);
        }
      })
      .catch(() => {
        // Keep client-side fallback state if backend is unreachable
      });
  }, []);

  const saveGuardian = (updated: GuardianContact) => {
    setGuardian(updated);
    try {
      localStorage.setItem(GUARDIAN_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const dispatchGuardianAlert = useCallback(
    async (verdict: AnalysisResult) => {
      stopSpeaking();
      const strings = UI_STRINGS[language];
      let payload: GuardianAlertPayload;

      try {
        const res = await fetch('/api/guardian-alert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guardian,
            categoryTag: verdict.categoryTag,
            tier: verdict.tier ?? 'amber',
            callerQuote: verdict.rawTranscript,
          }),
        });
        if (!res.ok) throw new Error('Alert endpoint error');
        payload = (await res.json()) as GuardianAlertPayload;
      } catch {
        const now = new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        });
        const digits = guardian.phone.replace(/[^\d]/g, '');
        const waDigits = digits.length === 10 ? `91${digits}` : digits;
        const messageText = `🚨 SATARK FAMILY SHIELD\nNamaste ${guardian.name}, ${verdict.categoryTag || 'Suspicious Call'} detected:\n"${verdict.rawTranscript}"\nSatark ne unhe phone kaatne ki salah di hai.`;
        payload = {
          alertId: `STK-${Date.now().toString().slice(-6)}`,
          dispatchedAt: now,
          guardian,
          messageText,
          whatsappUrl: `https://wa.me/${waDigits || '919825041892'}?text=${encodeURIComponent(messageText)}`,
          categoryTag: verdict.categoryTag || 'Fraud Alert',
          tier: verdict.tier ?? 'amber',
          callerQuote: verdict.rawTranscript,
        };
      }

      setGuardianAlert(payload);
      setAlertDeclined(false);
      setVoiceState('speaking');
      speakCalmly(strings.alertSentSpoken(guardian.name), language, {
        muted: isMuted,
        onEnd: () => setVoiceState('idle'),
      });
    },
    [guardian, isMuted, language],
  );

  // Voice helper callbacks need ref indirection so startListening can trigger cleanly
  const startListeningRef = useRef<(mode?: ListenMode) => boolean>(() => false);

  const speakVerdictAndAutoListen = useCallback(
    (result: AnalysisResult) => {
      const textToSpeak = result.clarifyingQuestion
        ? result.spokenSummary
        : result.followUpPrompt
          ? `${result.spokenSummary} ${result.followUpPrompt}`
          : result.spokenSummary;

      setVoiceState('speaking');
      speakCalmly(textToSpeak, language, {
        muted: isMuted,
        onEnd: () => {
          if (result.clarifyingQuestion) {
            const started = startListeningRef.current('clarification');
            setVoiceState(started ? 'awaiting_clarification' : 'idle');
          } else if (result.followUpPrompt) {
            const started = startListeningRef.current('followup');
            setVoiceState(started ? 'awaiting_followup' : 'idle');
          } else {
            setVoiceState('idle');
          }
        },
      });
    },
    [isMuted, language],
  );

  const runAnalysis = useCallback(
    async (transcript: string, confidence?: number) => {
      if (simulateSilenceTimerRef.current) {
        clearTimeout(simulateSilenceTimerRef.current);
        simulateSilenceTimerRef.current = null;
      }

      stopSpeaking();
      setSilenceMessage(null);
      setGuardianAlert(null);
      setAlertDeclined(false);
      setVoiceState('analyzing');

      let result: AnalysisResult;
      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript,
            language,
            confidence,
            useCloudAi,
            guardianName: guardian.name,
            guardianRelation: guardian.relation,
          }),
        });
        if (!res.ok) throw new Error('Analyze request failed');
        result = (await res.json()) as AnalysisResult;
      } catch {
        result = classifyTranscript(transcript, {
          language,
          confidence,
          guardianName: guardian.name,
          guardianRelation: guardian.relation,
        });
        if (useCloudAi && !cloudAiConfigured) {
          result.cloudFallbackReason = UI_STRINGS[language].noKeyBadge;
        }
      }

      setCurrentResult(result);
      setHistory((prev) => [
        { id: `${Date.now()}`, transcript, result },
        ...prev.slice(0, 4),
      ]);

      speakVerdictAndAutoListen(result);
    },
    [cloudAiConfigured, guardian.name, guardian.relation, language, speakVerdictAndAutoListen, useCloudAi],
  );

  const handleClarificationReply = useCallback(
    (answer: 'yes' | 'no') => {
      const base = currentResultRef.current;
      if (!base) return;
      stopSpeaking();
      const escalated = escalateClarificationAnswer(
        answer,
        base.rawTranscript,
        language,
        guardian.name,
        guardian.relation,
      );
      setCurrentResult(escalated);
      setGuardianAlert(null);
      setAlertDeclined(false);
      speakVerdictAndAutoListen(escalated);
    },
    [guardian.name, guardian.relation, language, speakVerdictAndAutoListen],
  );

  const handleDeclineAlert = useCallback(() => {
    stopSpeaking();
    setAlertDeclined(true);
    setVoiceState('speaking');
    speakCalmly(UI_STRINGS[language].alertDeclinedSpoken, language, {
      muted: isMuted,
      onEnd: () => setVoiceState('idle'),
    });
  }, [isMuted, language]);

  const handleSilenceTimeout = useCallback(
    (mode: ListenMode) => {
      if (mode !== 'main') {
        setVoiceState('idle');
        return;
      }
      const prompt = UI_STRINGS[language].silenceReassurance;
      setSilenceMessage(prompt);
      setVoiceState('idle');
      speakCalmly(prompt, language, { muted: isMuted });
    },
    [isMuted, language],
  );

  const handleFinalTranscript = useCallback(
    (transcript: string, confidence: number, mode: ListenMode) => {
      if (mode === 'followup') {
        const intent = parseYesNoIntent(transcript);
        if (intent === 'yes' && currentResultRef.current) {
          void dispatchGuardianAlert(currentResultRef.current);
          return;
        }
        if (intent === 'no') {
          handleDeclineAlert();
          return;
        }
        // If user asked a whole new question instead of yes/no, analyze it
        void runAnalysis(transcript, confidence);
        return;
      }

      if (mode === 'clarification') {
        const intent = parseYesNoIntent(transcript);
        if (intent === 'yes' || intent === 'no') {
          handleClarificationReply(intent);
          return;
        }
        void runAnalysis(transcript, confidence);
        return;
      }

      void runAnalysis(transcript, confidence);
    },
    [dispatchGuardianAlert, handleClarificationReply, handleDeclineAlert, runAnalysis],
  );

  const voice = useVoiceAssistant({
    language,
    onFinalTranscript: handleFinalTranscript,
    onSilenceTimeout: handleSilenceTimeout,
  });

  startListeningRef.current = voice.startListening;

  const handleMicTap = () => {
    if (simulateSilenceTimerRef.current) {
      clearTimeout(simulateSilenceTimerRef.current);
      simulateSilenceTimerRef.current = null;
    }
    stopSpeaking();
    setSilenceMessage(null);
    const started = voice.startListening('main');
    if (started) {
      setVoiceState('listening');
    } else {
      // Friendly fallback if browser lacks Web Speech API
      setSilenceMessage(UI_STRINGS[language].micUnsupportedHint);
      setVoiceState('idle');
    }
  };

  const handleCancelListening = () => {
    if (simulateSilenceTimerRef.current) {
      clearTimeout(simulateSilenceTimerRef.current);
      simulateSilenceTimerRef.current = null;
    }
    voice.stopListening();
    setVoiceState('idle');
  };

  const handleSimulateSilence = () => {
    voice.stopListening();
    stopSpeaking();
    setSilenceMessage(null);
    setVoiceState('listening');
    simulateSilenceTimerRef.current = setTimeout(() => {
      simulateSilenceTimerRef.current = null;
      handleSilenceTimeout('main');
    }, 1800);
  };

  const handleNewCheck = () => {
    voice.stopListening();
    stopSpeaking();
    setCurrentResult(null);
    setGuardianAlert(null);
    setAlertDeclined(false);
    setSilenceMessage(null);
    setVoiceState('idle');
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (nextMuted) {
      stopSpeaking();
      if (voiceState === 'speaking') {
        setVoiceState('idle');
      }
    }
  };

  useEffect(() => {
    return () => {
      if (simulateSilenceTimerRef.current) {
        clearTimeout(simulateSilenceTimerRef.current);
      }
      stopSpeaking();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0F172A]">
      <Header
        language={language}
        onLanguageChange={setLanguage}
        guardian={guardian}
        onOpenGuardianModal={() => setIsGuardianModalOpen(true)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        useCloudAi={useCloudAi}
        onToggleCloudAi={() => setUseCloudAi((prev) => !prev)}
        cloudAiConfigured={cloudAiConfigured}
      />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-14 sm:px-6">
        <MicHero
          language={language}
          voiceState={voiceState}
          interimTranscript={voice.interimTranscript}
          silenceMessage={silenceMessage}
          micSupported={voice.isSupported}
          permissionDenied={voice.permissionDenied}
          onMicTap={handleMicTap}
          onDoneSpeaking={voice.finishEarly}
          onCancelListening={handleCancelListening}
          onSubmitText={(txt) => void runAnalysis(txt, 0.98)}
        />

        {currentResult && (
          <VerdictCard
            result={currentResult}
            language={language}
            guardian={guardian}
            isAwaitingFollowup={voiceState === 'awaiting_followup'}
            isAwaitingClarification={voiceState === 'awaiting_clarification'}
            alertSent={Boolean(guardianAlert)}
            alertDeclined={alertDeclined}
            onReplayVoice={() => speakVerdictAndAutoListen(currentResult)}
            onNewCheck={handleNewCheck}
            onClarificationAnswer={handleClarificationReply}
            onSendGuardianAlert={() => void dispatchGuardianAlert(currentResult)}
            onDeclineGuardianAlert={handleDeclineAlert}
          />
        )}

        {guardianAlert && <GuardianAlertCard alert={guardianAlert} />}

        <DemoScenarios
          language={language}
          history={history}
          onRunScenario={(transcript, conf) => void runAnalysis(transcript, conf)}
          onSimulateSilence={handleSimulateSilence}
          onSelectHistory={(item) => {
            setCurrentResult(item.result);
            setGuardianAlert(null);
            setAlertDeclined(false);
            speakVerdictAndAutoListen(item.result);
          }}
        />
      </main>

      {isGuardianModalOpen && (
        <GuardianModal
          guardian={guardian}
          onSave={saveGuardian}
          onClose={() => setIsGuardianModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
