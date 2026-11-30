import { useEffect, useState } from 'react';
import { Phone, PhoneCall, PhoneOff, ShieldAlert, Volume2, X } from 'lucide-react';
import type { LanguageCode } from '../types/satark';
import {
  playShieldInterceptChime,
  startIndianRingtone,
  stopIndianRingtone,
} from '../utils/audioTones';
import { speakCalmly, stopSpeaking } from '../utils/speechSynthesis';

interface CallPreset {
  id: string;
  callerName: string;
  callerNumber: string;
  badge: string;
  lines: string[];
  combinedTranscript: string;
}

const CALL_PRESETS: CallPreset[] = [
  {
    id: 'electricity',
    callerName: 'MSEDCL / Torrent Power Officer',
    callerNumber: '+91 98192-44102',
    badge: 'Utility Scam Call',
    lines: [
      'Hello! Main MSEDCL / Torrent Power Head Office se bol raha hoon.',
      'Sir aapka bijli meter aaj raat 9:30 baje kat jayega, abhi WhatsApp link par ₹10 update kijiye.',
      'Jaldi kijiye warna 10 minute mein light disconnect ho jayegi!',
    ],
    combinedTranscript:
      'Sir aapka bijli meter aaj raat 9:30 baje kat jayega, abhi WhatsApp link par ₹10 update kijiye warna disconnect ho jayega',
  },
  {
    id: 'digital_arrest',
    callerName: 'CBI / Narcotics Desk',
    callerNumber: '+91 70421-88914',
    badge: 'Digital Arrest Call',
    lines: [
      'Main CBI Delhi Cyber Cell se Inspector Sharma bol raha hoon.',
      'Aapke Aadhaar par ek FedEx parcel mein drugs pakde gaye hain. Aap abhi Digital Arrest mein hain!',
      'Video call band mat karna aur verification ke liye paisa transfer karo.',
    ],
    combinedTranscript:
      'Main CBI officer bol raha hoon aapke FedEx parcel mein drugs mile hain aap digital arrest mein ho video call par raho aur paisa transfer karo',
  },
  {
    id: 'kyc_otp',
    callerName: 'Bank KYC Verification',
    callerNumber: '+91 84510-29301',
    badge: 'Fake Bank KYC Call',
    lines: [
      'Namaskar, main aapke bank ke KYC department se bol raha hoon.',
      'Aapka PAN KYC expire ho gaya hai, aaj shaam aapka account block ho jayega.',
      'Abhi aaya hua 6 digit OTP bataiye warna pension ruk jayegi.',
    ],
    combinedTranscript:
      'Main bank se bol raha hoon aapka KYC expire ho gaya hai aaj account block ho jayega abhi OTP bataiye',
  },
];

interface LiveCallSimulatorProps {
  language: LanguageCode;
  isMuted: boolean;
  onInterceptCall: (transcript: string) => void;
  onClose: () => void;
}

type CallPhase = 'ringing' | 'active' | 'intercepted';

export function LiveCallSimulator({
  language,
  isMuted,
  onInterceptCall,
  onClose,
}: LiveCallSimulatorProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('electricity');
  const [phase, setPhase] = useState<CallPhase>('ringing');
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);

  const preset =
    CALL_PRESETS.find((p) => p.id === selectedPresetId) ?? CALL_PRESETS[0];

  useEffect(() => {
    if (phase === 'ringing') {
      startIndianRingtone(isMuted);
      return () => stopIndianRingtone();
    }
    stopIndianRingtone();
    return undefined;
  }, [phase, isMuted]);

  useEffect(() => {
    if (phase !== 'active') return undefined;

    setSecondsElapsed(0);
    setLineIndex(0);

    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);

    // Speak the scammer's urgent Hinglish script line by line
    speakCalmly(preset.lines.join(' '), 'hinglish', { muted: isMuted });

    const l2 = setTimeout(() => setLineIndex(1), 2400);
    const l3 = setTimeout(() => setLineIndex(2), 6200);

    return () => {
      clearInterval(timer);
      clearTimeout(l2);
      clearTimeout(l3);
      stopSpeaking();
    };
  }, [phase, preset, isMuted]);

  useEffect(() => {
    return () => {
      stopIndianRingtone();
      stopSpeaking();
    };
  }, []);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const rem = (sec % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const handleInterceptWithSatark = () => {
    stopIndianRingtone();
    stopSpeaking();
    playShieldInterceptChime(isMuted);
    setPhase('intercepted');
  };

  const handleFinishAndInspect = () => {
    stopIndianRingtone();
    stopSpeaking();
    onInterceptCall(preset.combinedTranscript);
  };

  const handleSwitchPreset = (id: string) => {
    stopSpeaking();
    setSelectedPresetId(id);
    setPhase('ringing');
    setLineIndex(0);
    setSecondsElapsed(0);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Simulated Incoming Scam Call"
    >
      <div className="satark-fade-up w-full max-w-md overflow-hidden rounded-[2rem] border-2 border-slate-700 bg-[#0B1120] text-white shadow-2xl">
        {/* Top Preset Switcher Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {CALL_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchPreset(item.id)}
                className={`rounded-xl px-2.5 py-1 text-xs font-bold transition ${
                  item.id === preset.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {item.badge}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              stopIndianRingtone();
              stopSpeaking();
              onClose();
            }}
            aria-label="Close call simulator"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Phone Screen Body */}
        <div className="flex flex-col items-center px-6 py-7 text-center">
          <span
            className={`rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider ${
              phase === 'ringing'
                ? 'bg-amber-500/20 text-amber-300'
                : phase === 'active'
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-emerald-500/20 text-emerald-300'
            }`}
          >
            {phase === 'ringing'
              ? 'Incoming Scam Simulation...'
              : phase === 'active'
                ? `Live Call • ${formatTimer(secondsElapsed)}`
                : 'SCAM INTERCEPTED BY SATARK'}
          </span>

          {/* Pulsing Caller Avatar */}
          <div className="relative mt-5 flex items-center justify-center">
            {phase === 'ringing' && (
              <span className="satark-pulse-ring absolute h-24 w-24 rounded-full bg-emerald-400/30" />
            )}
            <div
              className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 ${
                phase === 'intercepted'
                  ? 'border-emerald-400 bg-emerald-900/50 text-emerald-300'
                  : 'border-slate-600 bg-slate-800 text-sky-300'
              }`}
            >
              {phase === 'intercepted' ? (
                <ShieldAlert className="h-12 w-12" />
              ) : (
                <Phone className="h-11 w-11" />
              )}
            </div>
          </div>

          <h2 className="mt-4 text-2xl font-extrabold text-white">
            {preset.callerName}
          </h2>
          <p className="mt-1 text-lg font-semibold tracking-wide text-sky-300">
            {preset.callerNumber}
          </p>

          {/* Phase-Specific Controls & Live Scammer Captions */}
          {phase === 'ringing' && (
            <div className="mt-6 w-full space-y-4">
              <div className="flex w-full gap-4">
                <button
                  type="button"
                  onClick={() => {
                    stopIndianRingtone();
                    onClose();
                  }}
                  className="flex min-h-[64px] flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 text-lg font-extrabold text-white hover:bg-red-700"
                >
                  <PhoneOff className="h-6 w-6" />
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('active')}
                  className="flex min-h-[64px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-lg font-extrabold text-white shadow-lg hover:bg-emerald-500"
                >
                  <PhoneCall className="h-6 w-6" />
                  Pick Up
                </button>
              </div>

              <button
                type="button"
                onClick={handleInterceptWithSatark}
                className="flex min-h-[64px] w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 px-5 py-2.5 text-slate-950 shadow-xl transition hover:brightness-110"
              >
                <span className="flex items-center gap-2 text-lg font-extrabold">
                  <ShieldAlert className="h-6 w-6" />
                  Tap Satark Shield
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {language === 'en-IN'
                    ? 'Ask: "Is this incoming call a scam?"'
                    : 'Poochein: "Kya ye sach hai?"'}
                </span>
              </button>
            </div>
          )}

          {phase === 'active' && (
            <div className="mt-5 w-full space-y-4">
              <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4 text-left">
                <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Volume2 className="h-4 w-4" />
                    Caller Speaking (Simulated)
                  </span>
                  <span>Urgent Pressure</span>
                </div>
                <div className="mt-2 space-y-2">
                  {preset.lines.slice(0, lineIndex + 1).map((line, i) => (
                    <p
                      key={i}
                      className={`text-base font-semibold leading-snug ${
                        i === lineIndex ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      &ldquo;{line}&rdquo;
                    </p>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleInterceptWithSatark}
                className="flex min-h-[68px] w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-r from-sky-500 to-emerald-500 px-5 py-3 text-slate-950 shadow-xl transition hover:brightness-110"
              >
                <span className="flex items-center gap-2 text-lg font-extrabold">
                  <ShieldAlert className="h-6 w-6" />
                  Tap Satark Shield
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {language === 'en-IN'
                    ? 'Ask: "Is this caller telling the truth?"'
                    : 'Poochein: "Kya ye sach hai?"'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onClose();
                }}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-red-600/90 text-base font-bold text-white hover:bg-red-700"
              >
                <PhoneOff className="h-5 w-5" />
                End Simulation
              </button>
            </div>
          )}

          {phase === 'intercepted' && (
            <div className="mt-5 w-full space-y-4">
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/50 p-4 text-left">
                <p className="text-lg font-extrabold text-emerald-300">
                  Caller muted! Satark detected scam patterns.
                </p>
                <p className="mt-1 text-base text-slate-200">
                  Tap below to disconnect the call and hear Satark&apos;s calm
                  step-by-step protection advice.
                </p>
              </div>
              <button
                type="button"
                onClick={handleFinishAndInspect}
                className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-lg font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <ShieldAlert className="h-6 w-6" />
                Hang Up &amp; View Satark Verdict
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
