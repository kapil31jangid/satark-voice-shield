import {
  Pencil,
  PhoneCall,
  PhoneIncoming,
  ShieldCheck,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UI_STRINGS } from '../data/i18n';
import type { GuardianContact, LanguageCode } from '../types/satark';

interface HeaderProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  guardian: GuardianContact;
  onOpenGuardianModal: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  useCloudAi: boolean;
  onToggleCloudAi: () => void;
  cloudAiConfigured: boolean;
  currentRoute: '/' | '/family';
  onNavigate: (route: '/' | '/family') => void;
  activeAlertCount: number;
  onOpenCallSimulator: () => void;
}

const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'hinglish', label: 'Hinglish / हिंदी' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'gujarati', label: 'ગુજરાતી' },
];

export function Header({
  language,
  onLanguageChange,
  guardian,
  onOpenGuardianModal,
  isMuted,
  onToggleMute,
  useCloudAi,
  onToggleCloudAi,
  cloudAiConfigured,
  currentRoute,
  onNavigate,
  activeAlertCount,
  onOpenCallSimulator,
}: HeaderProps) {
  const strings = UI_STRINGS[language];

  return (
    <header className="sticky top-0 z-30 border-b-2 border-slate-200 bg-[#FAF9F6]/95 backdrop-blur-md">
      <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Brand Logo + Tagline */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
          >
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0F172A] text-white shadow-md"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 36 36"
                className="h-9 w-9"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M18 3L6 8V16.5C6 24.4 11.1 31.3 18 33.5C24.9 31.3 30 24.4 30 16.5V8L18 3Z"
                  fill="#0EA5E9"
                  fillOpacity="0.22"
                  stroke="#38BDF8"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <path
                  d="M18 11V23M13.5 14.5V19.5M22.5 14.5V19.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
                  Satark
                </h1>
                <span className="text-xl font-bold text-sky-700">सतर्क</span>
              </div>
              <p className="text-base font-semibold text-slate-700">
                {strings.tagline}
              </p>
            </div>
          </button>

          {/* Trusted Family Guardian Top-Right Card */}
          <button
            type="button"
            onClick={onOpenGuardianModal}
            className="flex min-h-[60px] items-center justify-between gap-3 rounded-2xl border-2 border-emerald-700/30 bg-emerald-50/90 px-4 py-2.5 text-left transition hover:border-emerald-700 hover:bg-emerald-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
            aria-label={`${strings.guardianLabel}: ${guardian.name} (${guardian.relation}) ${guardian.phone}. Tap to edit`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                <PhoneCall className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  {strings.guardianLabel}
                </div>
                <div className="text-base font-bold text-[#0F172A]">
                  {guardian.name} ({guardian.relation}) • {guardian.phone}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-sm font-bold text-emerald-800 shadow-xs">
              <Pencil className="h-4 w-4" />
              {strings.editGuardian}
            </span>
          </button>
        </div>

        {/* Language Selector + Simulate Call, Voice, Cloud AI & Elder/Family Switch */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/80 pt-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Language Selector"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onLanguageChange(opt.code)}
                  className={`min-h-[48px] rounded-xl px-3.5 py-2 text-base font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] ${
                    active
                      ? 'bg-[#0F172A] text-white shadow-sm'
                      : 'border-2 border-slate-300 bg-white text-[#0F172A] hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenCallSimulator}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border-2 border-rose-600/50 bg-rose-50 px-3 py-2 text-sm font-extrabold text-rose-950 transition hover:border-rose-700 hover:bg-rose-100"
            >
              <PhoneIncoming className="h-4 w-4 text-rose-700" />
              <span>Simulate Call</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-sm font-bold transition ${
                isMuted
                  ? 'border-slate-400 bg-slate-100 text-slate-700'
                  : 'border-sky-700 bg-sky-50 text-sky-900'
              }`}
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
              <span>{isMuted ? strings.voiceMuted : strings.voiceOn}</span>
            </button>

            <button
              type="button"
              onClick={onToggleCloudAi}
              aria-pressed={useCloudAi}
              className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-sm font-bold transition ${
                useCloudAi
                  ? 'border-amber-700 bg-amber-50 text-amber-950'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-slate-500'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>{strings.cloudAiLabel}</span>
            </button>

            {/* Segmented Elder View / Family Guardian Toggle */}
            <div
              role="group"
              aria-label="Elder View / Family Guardian"
              className="inline-flex min-h-[48px] items-center rounded-xl border-2 border-slate-300 bg-white p-1"
            >
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className={`rounded-lg px-3 py-1.5 text-sm font-extrabold transition ${
                  currentRoute === '/'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                Elder View
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/family')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-extrabold transition ${
                  currentRoute === '/family'
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Family Guardian</span>
                {activeAlertCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1.5 text-xs font-extrabold text-white">
                    {activeAlertCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Friendly Zero-Key Cloud Fallback Status Badge */}
        {useCloudAi && (
          <div
            role="status"
            className={`mt-2.5 flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-base font-bold ${
              cloudAiConfigured
                ? 'border-emerald-700/40 bg-emerald-50 text-emerald-900'
                : 'border-amber-600/50 bg-amber-50 text-amber-950'
            }`}
          >
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <span>
              {cloudAiConfigured ? strings.cloudReadyBadge : strings.noKeyBadge}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
