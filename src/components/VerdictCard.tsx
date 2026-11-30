import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  XCircle,
} from 'lucide-react';
import { UI_STRINGS } from '../data/i18n';
import type { AnalysisResult, GuardianContact, LanguageCode } from '../types/satark';

interface VerdictCardProps {
  result: AnalysisResult;
  language: LanguageCode;
  guardian: GuardianContact;
  isAwaitingFollowup: boolean;
  isAwaitingClarification: boolean;
  alertSent: boolean;
  alertDeclined: boolean;
  onReplayVoice: () => void;
  onNewCheck: () => void;
  onClarificationAnswer: (answer: 'yes' | 'no') => void;
  onSendGuardianAlert: () => void;
  onDeclineGuardianAlert: () => void;
}

export function VerdictCard({
  result,
  language,
  guardian,
  isAwaitingFollowup,
  isAwaitingClarification,
  alertSent,
  alertDeclined,
  onReplayVoice,
  onNewCheck,
  onClarificationAnswer,
  onSendGuardianAlert,
  onDeclineGuardianAlert,
}: VerdictCardProps) {
  const strings = UI_STRINGS[language];

  if (result.status === 'noise') {
    return (
      <section
        aria-live="polite"
        className="satark-fade-up rounded-3xl border-2 border-amber-500 bg-amber-50 p-6 shadow-md"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-600 text-white">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <div className="flex-1">
            <h3 className="text-2xl font-extrabold text-amber-950">
              {result.title}
            </h3>
            <p className="mt-2 text-xl font-medium leading-relaxed text-[#0F172A]">
              {result.explanation}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onReplayVoice}
                className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-[#0F172A] px-5 text-lg font-bold text-white hover:bg-slate-800"
              >
                <Volume2 className="h-5 w-5" />
                {strings.replayVoiceBtn}
              </button>
              <button
                type="button"
                onClick={onNewCheck}
                className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-slate-400 bg-white px-5 text-lg font-bold text-[#0F172A] hover:bg-slate-100"
              >
                <RotateCcw className="h-5 w-5" />
                {strings.newCheckBtn}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const tier = result.tier ?? 'amber';
  const theme =
    tier === 'red'
      ? {
          border: 'border-red-700',
          bg: 'bg-red-50/70',
          bannerBg: 'bg-red-700',
          badgeBg: 'bg-red-100 text-red-950 border-red-300',
          meterFill: 'bg-red-600',
          Icon: ShieldAlert,
        }
      : tier === 'green'
        ? {
            border: 'border-emerald-700',
            bg: 'bg-emerald-50/70',
            bannerBg: 'bg-emerald-700',
            badgeBg: 'bg-emerald-100 text-emerald-950 border-emerald-300',
            meterFill: 'bg-emerald-600',
            Icon: ShieldCheck,
          }
        : {
            border: 'border-amber-600',
            bg: 'bg-amber-50/80',
            bannerBg: 'bg-amber-700',
            badgeBg: 'bg-amber-100 text-amber-950 border-amber-300',
            meterFill: 'bg-amber-600',
            Icon: AlertTriangle,
          };

  const ShieldIcon = theme.Icon;
  const urgency = typeof result.urgencyScore === 'number' ? result.urgencyScore : 0;
  const triggers = result.manipulationTriggers ?? [];
  const isRemoteQuestion =
    result.interrogation?.questionId === 'remote_app_install';

  const yesButtonLabel = isRemoteQuestion
    ? language === 'en-IN'
      ? 'Yes — Asked to Install App'
      : language === 'gujarati'
        ? 'હા — એપ ઇન્સ્ટોલ કરવાનું કહ્યું'
        : 'Haan — App Install Karne Ko Kaha'
    : strings.clarifyYesBtn;

  const noButtonLabel = isRemoteQuestion
    ? language === 'en-IN'
      ? 'No — No App Asked'
      : language === 'gujarati'
        ? 'ના — કોઈ એપ નથી કહી'
        : 'Nahi — Koi App Nahi Kaha'
    : strings.clarifyNoBtn;

  return (
    <section
      aria-live="polite"
      className={`satark-fade-up overflow-hidden rounded-3xl border-3 ${theme.border} ${theme.bg} shadow-lg`}
    >
      {/* High-Contrast Shield Banner */}
      <div
        className={`${theme.bannerBg} flex flex-col gap-3 px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <ShieldIcon className="h-9 w-9" />
          </div>
          <div>
            <div className="text-sm font-bold uppercase tracking-wider text-white/90">
              {result.categoryTag}
            </div>
            <h3 className="text-2xl font-extrabold sm:text-3xl">
              {result.title}
            </h3>
          </div>
        </div>
        <span className="inline-flex w-fit items-center rounded-xl bg-white/20 px-3.5 py-1.5 text-sm font-bold text-white">
          {result.engineUsed === 'cloud'
            ? 'Cloud AI + Local Guard'
            : 'Local Satark Guard Engine'}
        </span>
      </div>

      <div className="space-y-5 p-6">
        {result.cloudFallbackReason && (
          <div className="rounded-2xl border-2 border-amber-500/60 bg-amber-100/70 px-4 py-2.5 text-base font-bold text-amber-950">
            {result.cloudFallbackReason}
          </div>
        )}

        {/* Quoted Transcript + Matched Red Flags */}
        <div className="rounded-2xl border border-slate-300 bg-white p-4">
          <div className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Checked Statement
          </div>
          <p className="mt-1 text-lg font-semibold text-[#0F172A]">
            &ldquo;{result.rawTranscript}&rdquo;
          </p>
          {result.matchedSignals.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {result.matchedSignals.map((signal) => (
                <span
                  key={signal}
                  className={`rounded-xl border px-3 py-1 text-sm font-bold ${theme.badgeBg}`}
                >
                  {signal}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Urgency & Manipulation Signal Meter */}
        {(urgency > 0 || triggers.length > 0) && (
          <div className="rounded-2xl border border-slate-300 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
                <Gauge className="h-5 w-5 text-slate-700" />
                <span>Psychological Trigger &amp; Urgency Meter</span>
              </div>
              <span className="text-lg font-extrabold text-[#0F172A]">
                {urgency}%
              </span>
            </div>
            <div className="mt-2.5 h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                style={{ width: `${Math.max(6, urgency)}%` }}
                className={`h-full rounded-full transition-all duration-300 ${theme.meterFill}`}
              />
            </div>
            {triggers.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {triggers.map((trig) => (
                  <span
                    key={trig.id}
                    className={`rounded-xl border px-3 py-1 text-sm font-extrabold ${
                      trig.severity === 'high'
                        ? 'border-red-300 bg-red-50 text-red-900'
                        : 'border-amber-300 bg-amber-50 text-amber-950'
                    }`}
                  >
                    {trig.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Calm 2-Sentence Explanation */}
        <p className="text-xl font-semibold leading-relaxed text-[#0F172A] sm:text-2xl">
          {result.explanation}
        </p>

        {/* 3 Do's & Don'ts Bullet Icons */}
        {result.dosAndDonts.length > 0 && (
          <ul className="space-y-3" aria-label="Safety Actions">
            {result.dosAndDonts.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                {item.type === 'do' ? (
                  <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-700" />
                ) : (
                  <XCircle className="mt-0.5 h-7 w-7 shrink-0 text-red-700" />
                )}
                <span className="text-lg font-bold text-[#0F172A] sm:text-xl">
                  {item.text}
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* 1930 Cyber Crime Helpline Notice */}
        {result.helplineNote && (
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-red-700 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-lg font-extrabold text-red-900">
              {result.helplineNote}
            </p>
            <a
              href="tel:1930"
              className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-red-700 px-5 text-lg font-extrabold text-white hover:bg-red-800"
            >
              <PhoneCall className="h-5 w-5" />
              Call 1930
            </a>
          </div>
        )}

        {/* Multi-Turn Clarifying Interrogation Box */}
        {result.clarifyingQuestion && (
          <div className="rounded-2xl border-2 border-amber-700 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-extrabold uppercase tracking-wider text-amber-800">
                {result.interrogation
                  ? `Safety Interrogation • Question ${result.interrogation.step} of ${result.interrogation.maxSteps}`
                  : '1 Quick Safety Question'}
              </span>
              {isAwaitingClarification && (
                <span className="rounded-full bg-rose-100 px-3 py-1 text-sm font-bold text-rose-800">
                  Listening for Haan / Nahi...
                </span>
              )}
            </div>
            <p className="mt-2 text-xl font-extrabold text-[#0F172A]">
              {result.clarifyingQuestion}
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onClarificationAnswer('yes')}
                className="min-h-[60px] flex-1 rounded-2xl bg-red-700 px-5 text-lg font-extrabold text-white hover:bg-red-800"
              >
                {yesButtonLabel}
              </button>
              <button
                type="button"
                onClick={() => onClarificationAnswer('no')}
                className="min-h-[60px] flex-1 rounded-2xl bg-emerald-700 px-5 text-lg font-extrabold text-white hover:bg-emerald-800"
              >
                {noButtonLabel}
              </button>
            </div>
          </div>
        )}

        {/* One-Word Family Alert Escalation Prompt */}
        {result.followUpPrompt &&
          !result.clarifyingQuestion &&
          !alertSent &&
          !alertDeclined && (
            <div className="rounded-2xl border-2 border-[#0F172A] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-extrabold uppercase tracking-wider text-sky-800">
                  Family Shield • {guardian.name} ({guardian.relation})
                </span>
                {isAwaitingFollowup && (
                  <span className="rounded-full bg-rose-100 px-3 py-1 text-sm font-bold text-rose-800">
                    Listening for &ldquo;Haan&rdquo; / &ldquo;Nahi&rdquo;...
                  </span>
                )}
              </div>
              <p className="mt-2 text-xl font-extrabold text-[#0F172A]">
                {result.followUpPrompt}
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onSendGuardianAlert}
                  className="min-h-[60px] flex-1 rounded-2xl bg-emerald-700 px-5 text-lg font-extrabold text-white shadow-sm hover:bg-emerald-800"
                >
                  {strings.sendAlertYesBtn}
                </button>
                <button
                  type="button"
                  onClick={onDeclineGuardianAlert}
                  className="min-h-[60px] flex-1 rounded-2xl border-2 border-slate-300 bg-slate-50 px-5 text-lg font-bold text-[#0F172A] hover:bg-slate-100"
                >
                  {strings.sendAlertNoBtn}
                </button>
              </div>
            </div>
          )}

        {/* Replay Voice & Reset Actions */}
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={onReplayVoice}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-[#0F172A] px-6 text-lg font-extrabold text-white hover:bg-slate-800"
          >
            <Volume2 className="h-5 w-5" />
            {strings.replayVoiceBtn}
          </button>
          <button
            type="button"
            onClick={onNewCheck}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-slate-400 bg-white px-6 text-lg font-bold text-[#0F172A] hover:bg-slate-100"
          >
            <RotateCcw className="h-5 w-5" />
            {strings.newCheckBtn}
          </button>
        </div>
      </div>
    </section>
  );
}
