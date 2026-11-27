import {
  AlertTriangle,
  History,
  MicOff,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { UI_STRINGS } from '../data/i18n';
import { DEMO_SCENARIOS, EDGE_CASE_SCENARIOS } from '../data/scenarios';
import type { CheckHistoryItem, LanguageCode } from '../types/satark';

interface DemoScenariosProps {
  language: LanguageCode;
  history: CheckHistoryItem[];
  onRunScenario: (transcript: string, confidence?: number) => void;
  onSimulateSilence: () => void;
  onSelectHistory: (item: CheckHistoryItem) => void;
}

export function DemoScenarios({
  language,
  history,
  onRunScenario,
  onSimulateSilence,
  onSelectHistory,
}: DemoScenariosProps) {
  const strings = UI_STRINGS[language];

  return (
    <div className="space-y-6">
      {/* 4 One-Tap Simulated Voice Scenarios */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2.5">
          <Radio className="h-6 w-6 text-sky-700" />
          <h3 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
            {strings.demoSectionTitle}
          </h3>
        </div>
        <p className="mt-1 text-base font-medium text-slate-600">
          {strings.demoSectionSubtitle}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {DEMO_SCENARIOS.map((scenario) => {
            const isRed = scenario.tierHint === 'red';
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onRunScenario(scenario.transcripts[language], 0.96)}
                className={`flex min-h-[84px] flex-col justify-between rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] ${
                  isRed
                    ? 'border-red-200 bg-red-50/50 hover:border-red-500'
                    : 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-600'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider ${
                      isRed
                        ? 'bg-red-700 text-white'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {isRed ? (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    {scenario.badge}
                  </span>
                  <Volume2 className="h-5 w-5 text-slate-500" />
                </div>
                <div className="mt-2 text-lg font-extrabold text-[#0F172A]">
                  {scenario.titles[language]}
                </div>
                <p className="mt-1 line-clamp-2 text-sm font-medium text-slate-700">
                  &ldquo;{scenario.transcripts[language]}&rdquo;
                </p>
              </button>
            );
          })}
        </div>

        {/* Edge-Case & Resilience Handlers */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h4 className="text-lg font-extrabold text-[#0F172A]">
            {strings.edgeSectionTitle}
          </h4>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                onRunScenario(
                  EDGE_CASE_SCENARIOS.noisyRoom.transcript,
                  EDGE_CASE_SCENARIOS.noisyRoom.confidence,
                )
              }
              className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-slate-300 bg-[#FAF9F6] px-4 text-base font-bold text-[#0F172A] hover:border-slate-500 hover:bg-slate-100"
            >
              <Volume2 className="h-5 w-5 text-amber-700" />
              {EDGE_CASE_SCENARIOS.noisyRoom.labels[language]}
            </button>

            <button
              type="button"
              onClick={() =>
                onRunScenario(
                  EDGE_CASE_SCENARIOS.panickedPartial.transcripts[language],
                  0.88,
                )
              }
              className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-amber-400 bg-amber-50 px-4 text-base font-bold text-amber-950 hover:border-amber-600 hover:bg-amber-100"
            >
              <AlertTriangle className="h-5 w-5 text-amber-700" />
              {EDGE_CASE_SCENARIOS.panickedPartial.labels[language]}
            </button>

            <button
              type="button"
              onClick={onSimulateSilence}
              className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl border-2 border-slate-300 bg-[#FAF9F6] px-4 text-base font-bold text-[#0F172A] hover:border-slate-500 hover:bg-slate-100"
            >
              <MicOff className="h-5 w-5 text-slate-600" />
              {EDGE_CASE_SCENARIOS.silenceTap.labels[language]}
            </button>
          </div>
        </div>
      </section>

      {/* Recent Checks History */}
      {history.length > 0 && (
        <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2.5">
            <History className="h-6 w-6 text-slate-700" />
            <h3 className="text-xl font-extrabold text-[#0F172A]">
              {strings.recentChecksTitle}
            </h3>
          </div>
          <div className="mt-3 space-y-2.5">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectHistory(item)}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 py-3 text-left hover:border-slate-400 hover:bg-slate-100"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-bold text-[#0F172A]">
                    {item.result.categoryTag || item.result.title}
                  </div>
                  <div className="truncate text-sm text-slate-600">
                    &ldquo;{item.transcript}&rdquo;
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-xl px-3 py-1 text-xs font-extrabold uppercase ${
                    item.result.tier === 'red'
                      ? 'bg-red-700 text-white'
                      : item.result.tier === 'green'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-amber-600 text-white'
                  }`}
                >
                  {item.result.status === 'noise'
                    ? 'NOISE'
                    : (item.result.tier ?? 'AMBER').toUpperCase()}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
