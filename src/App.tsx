import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Link2, Mic } from 'lucide-react';
import { DemoScenarios } from './components/DemoScenarios';
import { FamilyDashboard } from './components/FamilyDashboard';
import { GuardianAlertCard } from './components/GuardianAlertCard';
import { GuardianModal } from './components/GuardianModal';
import { Header } from './components/Header';
import { LiveCallSimulator } from './components/LiveCallSimulator';
import { MicHero } from './components/MicHero';
import { SmsLinkInspector } from './components/SmsLinkInspector';
import { VerdictCard } from './components/VerdictCard';
import { UI_STRINGS } from './data/i18n';
import {
  advanceInterrogation,
  classifyTranscript,
  parseYesNoIntent,
} from './engine/scamClassifier';
import { useMicVisualizer } from './hooks/useMicVisualizer';
import { useVoiceAssistant, type ListenMode } from './hooks/useVoiceAssistant';
import type {
  AnalysisResult,
  CheckHistoryItem,
  GuardianAlertPayload,
  GuardianContact,
  LanguageCode,
  SmsLinkAnalysisResult,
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

function getInitialRoute(): '/' | '/family' {
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/family')) {
    return '/family';
  }
  return '/';
}

export function App() {
  const [route, setRoute] = useState<'/' | '/family'>(getInitialRoute);
  const [activeTab, setActiveTab] = useState<'voice' | 'sms'>('voice');
  const [language, setLanguage] = useState<LanguageCode>('hinglish');
  const [guardian, setGuardian] = useState<GuardianContact>(loadSavedGuardian);
  const [isGuardianModalOpen, setIsGuardianModalOpen] = useState(false);
  const [isCallSimulatorOpen, setIsCallSimulatorOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [useCloudAi, setUseCloudAi] = useState(false);
  const [cloudAiConfigured, setCloudAiConfigured] = useState(
    Boolean(import.meta.env.VITE_LLM_API_KEY),
  );
  const [activeAlertCount, setActiveAlertCount] = useState(0);
  const [familyReassuranceBanner, setFamilyReassuranceBanner] = useState<string | null>(
    null,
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
  const acknowledgedAlertIdsRef = useRef<Set<string>>(new Set());
  const hasSeededAlertsRef = useRef(false);

  const visualizer = useMicVisualizer();

  const navigate = useCallback((nextRoute: '/' | '/family') => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const syncAlerts = async () => {
      try {
        const res = await fetch('/api/alerts');
        if (!res.ok) return;
        const data = (await res.json()) as {
          alerts?: Array<{
            id: string;
            status: string;
            reassuranceNote?: string;
          }>;
          summary?: { activeAlerts?: number };
        };
        if (typeof data.summary?.activeAlerts === 'number') {
          setActiveAlertCount(data.summary.activeAlerts);
        }
        const safeAlerts = (data.alerts ?? []).filter(
          (a) => a.status === 'safe' && a.reassuranceNote,
        );
        if (!hasSeededAlertsRef.current) {
          hasSeededAlertsRef.current = true;
          safeAlerts.forEach((a) => acknowledgedAlertIdsRef.current.add(a.id));
          return;
        }
        for (const alert of safeAlerts) {
          if (!acknowledgedAlertIdsRef.current.has(alert.id)) {
            acknowledgedAlertIdsRef.current.add(alert.id);
            if (route === '/' && alert.reassuranceNote) {
              setFamilyReassuranceBanner(alert.reassuranceNote);
              speakCalmly(alert.reassuranceNote, language, { muted: isMuted });
            }
          }
        }
      } catch {
        // Ignore offline polling errors
      }
    };

    void syncAlerts();
    const timer = setInterval(() => {
      void syncAlerts();
    }, 3000);
    return () => clearInterval(timer);
  }, [isMuted, language, route]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            cloudAiConfigured?: boolean;
            activeAlertCount?: number;
          } | null,
        ) => {
          if (!data) return;
          if (typeof data.cloudAiConfigured === 'boolean') {
            setCloudAiConfigured(data.cloudAiConfigured);
          }
          if (typeof data.activeAlertCount === 'number') {
            setActiveAlertCount(data.activeAlertCount);
          }
        },
      )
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
            urgencyScore: verdict.urgencyScore,
            manipulationTriggers: verdict.manipulationTriggers,
          }),
        });
        if (!res.ok) throw new Error('Alert endpoint error');
        payload = (await res.json()) as GuardianAlertPayload;
        setActiveAlertCount((prev) => prev + 1);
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
            if (started) void visualizer.startVisualizer();
            setVoiceState(started ? 'awaiting_clarification' : 'idle');
          } else if (result.followUpPrompt) {
            const started = startListeningRef.current('followup');
            if (started) void visualizer.startVisualizer();
            setVoiceState(started ? 'awaiting_followup' : 'idle');
          } else {
            setVoiceState('idle');
          }
        },
      });
    },
    [isMuted, language, visualizer],
  );

  const runAnalysis = useCallback(
    async (
      transcript: string,
      confidence?: number,
      sourceType: 'voice' | 'sms_link' | 'live_call' = 'voice',
    ) => {
      if (simulateSilenceTimerRef.current) {
        clearTimeout(simulateSilenceTimerRef.current);
        simulateSilenceTimerRef.current = null;
      }

      visualizer.stopVisualizer();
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
            sourceType,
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
    [
      cloudAiConfigured,
      guardian.name,
      guardian.relation,
      language,
      speakVerdictAndAutoListen,
      useCloudAi,
      visualizer,
    ],
  );

  const handleClarificationReply = useCallback(
    (answer: 'yes' | 'no') => {
      const base = currentResultRef.current;
      if (!base) return;
      visualizer.stopVisualizer();
      stopSpeaking();
      const nextVerdict = advanceInterrogation(
        base,
        answer,
        language,
        guardian.name,
        guardian.relation,
      );
      setCurrentResult(nextVerdict);
      setGuardianAlert(null);
      setAlertDeclined(false);
      speakVerdictAndAutoListen(nextVerdict);
    },
    [guardian.name, guardian.relation, language, speakVerdictAndAutoListen, visualizer],
  );

  const handleDeclineAlert = useCallback(() => {
    visualizer.stopVisualizer();
    stopSpeaking();
    setAlertDeclined(true);
    setVoiceState('speaking');
    speakCalmly(UI_STRINGS[language].alertDeclinedSpoken, language, {
      muted: isMuted,
      onEnd: () => setVoiceState('idle'),
    });
  }, [isMuted, language, visualizer]);

  const handleSilenceTimeout = useCallback(
    (mode: ListenMode) => {
      visualizer.stopVisualizer();
      if (mode !== 'main') {
        setVoiceState('idle');
        return;
      }
      const prompt = UI_STRINGS[language].silenceReassurance;
      setSilenceMessage(prompt);
      setVoiceState('idle');
      speakCalmly(prompt, language, { muted: isMuted });
    },
    [isMuted, language, visualizer],
  );

  const handleFinalTranscript = useCallback(
    (transcript: string, confidence: number, mode: ListenMode) => {
      visualizer.stopVisualizer();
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
    [
      dispatchGuardianAlert,
      handleClarificationReply,
      handleDeclineAlert,
      runAnalysis,
      visualizer,
    ],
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
      void visualizer.startVisualizer();
      setVoiceState('listening');
    } else {
      setSilenceMessage(UI_STRINGS[language].micUnsupportedHint);
      setVoiceState('idle');
    }
  };

  const handleCancelListening = () => {
    if (simulateSilenceTimerRef.current) {
      clearTimeout(simulateSilenceTimerRef.current);
      simulateSilenceTimerRef.current = null;
    }
    visualizer.stopVisualizer();
    voice.stopListening();
    setVoiceState('idle');
  };

  const handleSimulateSilence = () => {
    voice.stopListening();
    visualizer.stopVisualizer();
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
    visualizer.stopVisualizer();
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

  const handleSmsInspectorResult = (analysis: SmsLinkAnalysisResult) => {
    setCurrentResult(analysis.verdict);
    setGuardianAlert(null);
    setAlertDeclined(false);
    setHistory((prev) => [
      {
        id: `${Date.now()}`,
        transcript: analysis.verdict.rawTranscript,
        result: analysis.verdict,
      },
      ...prev.slice(0, 4),
    ]);
    speakVerdictAndAutoListen(analysis.verdict);
  };

  useEffect(() => {
    return () => {
      if (simulateSilenceTimerRef.current) {
        clearTimeout(simulateSilenceTimerRef.current);
      }
      visualizer.stopVisualizer();
      stopSpeaking();
    };
  }, [visualizer]);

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
        currentRoute={route}
        onNavigate={navigate}
        activeAlertCount={activeAlertCount}
        onOpenCallSimulator={() => {
          stopSpeaking();
          setIsCallSimulatorOpen(true);
        }}
      />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-14 sm:px-6">
        {route === '/family' ? (
          <FamilyDashboard
            guardian={guardian}
            onAlertsUpdated={(count, note) => {
              setActiveAlertCount(count);
              if (note) {
                setFamilyReassuranceBanner(note);
              }
            }}
            onBackToShield={() => navigate('/')}
          />
        ) : (
          <>
            {/* Family Reassurance Toast Banner when Rohan marks an alert safe */}
            {familyReassuranceBanner && (
              <div
                role="status"
                className="satark-fade-up flex items-start justify-between gap-3 rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-4 text-emerald-950 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                  <div>
                    <div className="text-sm font-extrabold uppercase tracking-wider text-emerald-800">
                      Message from {guardian.name} ({guardian.relation})
                    </div>
                    <p className="text-lg font-bold">{familyReassuranceBanner}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFamilyReassuranceBanner(null)}
                  className="rounded-xl bg-white px-3 py-1 text-sm font-bold text-emerald-900"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Senior-Friendly Tool Switcher: Voice Shield vs SMS / UPI Link Inspector */}
            <div
              role="tablist"
              aria-label="Satark Protection Modes"
              className="grid grid-cols-2 gap-3 rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-2xs"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'voice'}
                onClick={() => setActiveTab('voice')}
                className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl px-4 text-lg font-extrabold transition ${
                  activeTab === 'voice'
                    ? 'bg-[#0F172A] text-white shadow-sm'
                    : 'text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <Mic className="h-5 w-5" />
                <span>Voice Scam Shield</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sms'}
                onClick={() => setActiveTab('sms')}
                className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl px-4 text-lg font-extrabold transition ${
                  activeTab === 'sms'
                    ? 'bg-[#0F172A] text-white shadow-sm'
                    : 'text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <Link2 className="h-5 w-5" />
                <span>Verify SMS / UPI Link</span>
              </button>
            </div>

            {activeTab === 'voice' ? (
              <MicHero
                language={language}
                voiceState={voiceState}
                interimTranscript={voice.interimTranscript}
                silenceMessage={silenceMessage}
                micSupported={voice.isSupported}
                permissionDenied={voice.permissionDenied}
                micLevel={visualizer.level}
                micBars={visualizer.bars}
                isLiveAudio={visualizer.isLiveAudio}
                onMicTap={handleMicTap}
                onDoneSpeaking={voice.finishEarly}
                onCancelListening={handleCancelListening}
                onSubmitText={(txt) => void runAnalysis(txt, 0.98)}
                onOpenCallSimulator={() => {
                  stopSpeaking();
                  setIsCallSimulatorOpen(true);
                }}
              />
            ) : (
              <SmsLinkInspector
                language={language}
                guardianName={guardian.name}
                guardianRelation={guardian.relation}
                onAnalysisReady={handleSmsInspectorResult}
              />
            )}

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
                onSendGuardianAlert={() =>
                  void dispatchGuardianAlert(currentResult)
                }
                onDeclineGuardianAlert={handleDeclineAlert}
              />
            )}

            {guardianAlert && <GuardianAlertCard alert={guardianAlert} />}

            <DemoScenarios
              language={language}
              history={history}
              onRunScenario={(transcript, conf) =>
                void runAnalysis(transcript, conf)
              }
              onSimulateSilence={handleSimulateSilence}
              onSelectHistory={(item) => {
                setCurrentResult(item.result);
                setGuardianAlert(null);
                setAlertDeclined(false);
                speakVerdictAndAutoListen(item.result);
              }}
            />
          </>
        )}
      </main>

      {isGuardianModalOpen && (
        <GuardianModal
          guardian={guardian}
          onSave={saveGuardian}
          onClose={() => setIsGuardianModalOpen(false)}
        />
      )}

      {isCallSimulatorOpen && (
        <LiveCallSimulator
          language={language}
          isMuted={isMuted}
          onInterceptCall={(transcript) => {
            setIsCallSimulatorOpen(false);
            setActiveTab('voice');
            void runAnalysis(transcript, 0.97, 'live_call');
          }}
          onClose={() => setIsCallSimulatorOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
