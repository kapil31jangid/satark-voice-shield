import { useState, type FormEvent } from 'react';
import { Loader2, Mic, MicOff, PhoneIncoming, Send, Square } from 'lucide-react';
import { UI_STRINGS } from '../data/i18n';
import type { LanguageCode, VoiceState } from '../types/satark';

interface MicHeroProps {
  language: LanguageCode;
  voiceState: VoiceState;
  interimTranscript: string;
  silenceMessage: string | null;
  micSupported: boolean;
  permissionDenied: boolean;
  micLevel: number;
  micBars: number[];
  isLiveAudio: boolean;
  onMicTap: () => void;
  onDoneSpeaking: () => void;
  onCancelListening: () => void;
  onSubmitText: (text: string) => void;
  onOpenCallSimulator: () => void;
}

export function MicHero({
  language,
  voiceState,
  interimTranscript,
  silenceMessage,
  micSupported,
  permissionDenied,
  micLevel,
  micBars,
  isLiveAudio,
  onMicTap,
  onDoneSpeaking,
  onCancelListening,
  onSubmitText,
  onOpenCallSimulator,
}: MicHeroProps) {
  const [textInput, setTextInput] = useState('');
  const strings = UI_STRINGS[language];

  const isListening =
    voiceState === 'listening' ||
    voiceState === 'awaiting_followup' ||
    voiceState === 'awaiting_clarification';
  const isAnalyzing = voiceState === 'analyzing';
  const isSpeaking = voiceState === 'speaking';

  let headline = strings.idleTitle;
  let subline = strings.idleSubtitle;
  if (voiceState === 'listening') {
    headline = strings.listeningTitle;
    subline = strings.listeningSubtitle;
  } else if (voiceState === 'awaiting_followup') {
    headline = strings.followupTitle;
    subline = strings.listeningSubtitle;
  } else if (voiceState === 'awaiting_clarification') {
    headline = strings.clarificationTitle;
    subline = strings.listeningSubtitle;
  } else if (voiceState === 'analyzing') {
    headline = strings.analyzingTitle;
  } else if (voiceState === 'speaking') {
    headline = strings.speakingTitle;
  }

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = textInput.trim();
    if (!cleaned) return;
    setTextInput('');
    onSubmitText(cleaned);
  };

  const dynamicScale = isListening && isLiveAudio ? 1.05 + micLevel * 0.45 : 1.15;

  return (
    <section
      aria-label="Voice Scam Check"
      className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        {/* Large 140px x 140px Central Microphone Button with Real-Time Audio Amplitude Ring */}
        <div className="relative my-3 flex items-center justify-center">
          {isListening && (
            <>
              <span
                aria-hidden="true"
                style={
                  isLiveAudio
                    ? {
                        transform: `scale(${dynamicScale.toFixed(3)})`,
                        transition: 'transform 75ms ease-out',
                      }
                    : undefined
                }
                className={`absolute h-[140px] w-[140px] rounded-full bg-rose-500/30 ${
                  isLiveAudio ? '' : 'satark-pulse-ring'
                }`}
              />
              <span
                aria-hidden="true"
                className="satark-pulse-ring-delay absolute h-[140px] w-[140px] rounded-full bg-rose-500/20"
              />
            </>
          )}

          <button
            type="button"
            onClick={isListening ? onDoneSpeaking : onMicTap}
            disabled={isAnalyzing}
            aria-label={isListening ? strings.doneSpeakingBtn : strings.idleTitle}
            className={`relative z-10 flex h-[140px] w-[140px] flex-col items-center justify-center rounded-full text-white shadow-xl transition-transform active:scale-95 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0F172A] ${
              isListening
                ? 'bg-rose-700 hover:bg-rose-800'
                : isSpeaking
                  ? 'bg-sky-700 hover:bg-sky-800'
                  : isAnalyzing
                    ? 'cursor-wait bg-slate-700'
                    : 'bg-[#0F172A] hover:bg-slate-800'
            }`}
          >
            {isAnalyzing ? (
              <Loader2 className="h-14 w-14 animate-spin" />
            ) : isListening ? (
              <Mic className="h-14 w-14" />
            ) : permissionDenied || !micSupported ? (
              <MicOff className="h-12 w-12" />
            ) : (
              <Mic className="h-14 w-14" />
            )}
            <span className="mt-1 text-sm font-extrabold uppercase tracking-wider">
              {isListening
                ? 'Listening'
                : isSpeaking
                  ? 'Speaking'
                  : isAnalyzing
                    ? 'Checking'
                    : 'Tap Mic'}
            </span>
          </button>
        </div>

        {/* Real-Time AnalyserNode Bars (or Graceful CSS Fallback) */}
        {(isListening || isSpeaking) && (
          <div
            aria-hidden="true"
            className="my-2 flex h-9 items-center justify-center gap-1.5"
          >
            {(isListening && isLiveAudio
              ? micBars
              : [0.35, 0.6, 0.85, 1, 0.8, 0.55, 0.35]
            ).map((val, idx) => (
              <span
                key={idx}
                style={
                  isListening && isLiveAudio
                    ? { height: `${Math.round(10 + val * 26)}px` }
                    : { animationDelay: `${idx * 0.1}s` }
                }
                className={`w-2 rounded-full transition-[height] duration-75 ${
                  isListening && isLiveAudio ? '' : 'satark-wave-bar h-7'
                } ${isListening ? 'bg-rose-600' : 'bg-sky-600'}`}
              />
            ))}
          </div>
        )}

        <h2 className="mt-3 text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
          {headline}
        </h2>
        <p className="mt-1.5 max-w-2xl text-lg font-medium text-slate-700">
          {subline}
        </p>

        {/* Live Interim Transcript Ticker */}
        {interimTranscript && (
          <div
            aria-live="polite"
            className="mt-4 w-full max-w-2xl rounded-2xl border-2 border-sky-300 bg-sky-50 px-5 py-3.5 text-left text-xl font-semibold text-[#0F172A]"
          >
            &ldquo;{interimTranscript}&rdquo;
          </div>
        )}

        {/* Active Listening Controls */}
        {isListening && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onDoneSpeaking}
              className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-emerald-700 px-6 text-lg font-extrabold text-white shadow-sm hover:bg-emerald-800"
            >
              <Send className="h-5 w-5" />
              {strings.doneSpeakingBtn}
            </button>
            <button
              type="button"
              onClick={onCancelListening}
              className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-slate-300 bg-white px-5 text-lg font-bold text-[#0F172A] hover:bg-slate-100"
            >
              <Square className="h-5 w-5" />
              {strings.stopListeningBtn}
            </button>
          </div>
        )}

        {/* Calm Silence Reassurance Banner */}
        {silenceMessage && (
          <div
            role="status"
            aria-live="polite"
            className="satark-fade-up mt-4 w-full max-w-2xl rounded-2xl border-2 border-sky-200 bg-sky-50 px-5 py-3 text-lg font-bold text-sky-950"
          >
            {silenceMessage}
          </div>
        )}

        {(permissionDenied || !micSupported) && (
          <p className="mt-3 text-base font-semibold text-amber-900">
            {strings.micUnsupportedHint}
          </p>
        )}

        {/* Accessible Voice-Text Input Bar (Wispr Flow / Keyboard Backup) */}
        <form
          onSubmit={handleTextSubmit}
          className="mt-6 flex w-full max-w-2xl flex-col gap-3 sm:flex-row"
        >
          <label htmlFor="wispr-text-input" className="sr-only">
            {strings.inputPlaceholder}
          </label>
          <input
            id="wispr-text-input"
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={strings.inputPlaceholder}
            className="min-h-[60px] flex-1 rounded-2xl border-2 border-slate-300 bg-[#FAF9F6] px-4 text-lg font-semibold text-[#0F172A] placeholder:text-slate-500 focus:border-[#0F172A] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!textInput.trim() || isAnalyzing}
            className="inline-flex min-h-[60px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#0F172A] px-6 text-lg font-extrabold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
            <span>{strings.inputSubmitBtn}</span>
          </button>
        </form>

        {/* Flagship Live Scam Call Simulator Trigger */}
        <div className="mt-4 w-full max-w-2xl">
          <button
            type="button"
            onClick={onOpenCallSimulator}
            className="inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-rose-700/40 bg-rose-50 px-5 text-lg font-extrabold text-rose-950 transition hover:border-rose-700 hover:bg-rose-100"
          >
            <PhoneIncoming className="h-6 w-6 text-rose-700" />
            <span>Simulate Incoming Scam Call (Live Audio Demo)</span>
          </button>
        </div>
      </div>
    </section>
  );
}
