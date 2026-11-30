import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  Mic,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Square,
} from 'lucide-react';
import { analyzeSmsOrLink, SMS_LINK_PRESETS } from '../engine/linkSmsAnalyzer';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';
import type { LanguageCode, SmsLinkAnalysisResult } from '../types/satark';

interface SmsLinkInspectorProps {
  language: LanguageCode;
  guardianName: string;
  guardianRelation: string;
  onAnalysisReady: (result: SmsLinkAnalysisResult) => void;
}

export function SmsLinkInspector({
  language,
  guardianName,
  guardianRelation,
  onAnalysisReady,
}: SmsLinkInspectorProps) {
  const [input, setInput] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [inspection, setInspection] = useState<SmsLinkAnalysisResult | null>(
    null,
  );

  const dictateVoice = useVoiceAssistant({
    language,
    onFinalTranscript: (transcript) => {
      setInput(transcript);
      void runInspection(transcript);
    },
    onSilenceTimeout: () => {},
  });

  const runInspection = async (textToInspect: string) => {
    const cleaned = textToInspect.trim();
    if (!cleaned) return;
    setIsChecking(true);

    let data: SmsLinkAnalysisResult;
    try {
      const res = await fetch('/api/analyze-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: cleaned,
          language,
          guardianName,
          guardianRelation,
        }),
      });
      if (!res.ok) throw new Error('SMS inspect error');
      data = (await res.json()) as SmsLinkAnalysisResult;
    } catch {
      data = analyzeSmsOrLink(
        cleaned,
        language,
        guardianName,
        guardianRelation,
      );
    } finally {
      setIsChecking(false);
    }

    setInspection(data);
    onAnalysisReady(data);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runInspection(input);
  };

  const handlePresetClick = (sample: string) => {
    setInput(sample);
    void runInspection(sample);
  };

  return (
    <section
      aria-label="Suspicious SMS and UPI Link Inspector"
      className="satark-fade-up rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0F172A] text-white">
          <Link2 className="h-7 w-7" />
        </div>
        <div>
          <h2 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Check Suspicious SMS / UPI Link
          </h2>
          <p className="mt-1 text-lg font-medium text-slate-700">
            WhatsApp ya SMS mein aaya link paste karein — Satark bolkar batayega ki woh safe hai ya fraud (.apk, upi://pay, ya nakli bank link).
          </p>
        </div>
      </div>

      {/* 3 Realistic Indian Scam SMS Presets */}
      <div className="mt-5">
        <div className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
          1-Click Indian Scam SMS Presets
        </div>
        <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
          {SMS_LINK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset.samples[language])}
              className="flex min-h-[76px] flex-col justify-between rounded-2xl border-2 border-red-200 bg-red-50/50 p-3.5 text-left transition hover:border-red-600 hover:bg-red-50"
            >
              <span className="w-fit rounded-lg bg-red-700 px-2.5 py-0.5 text-xs font-extrabold uppercase text-white">
                {preset.badge}
              </span>
              <span className="mt-2 text-base font-extrabold text-[#0F172A]">
                {preset.titles[language]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Paste / Dictate SMS Form */}
      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <label
          htmlFor="sms-link-textarea"
          className="block text-lg font-bold text-[#0F172A]"
        >
          Paste SMS, WhatsApp forward, or URL / UPI link
        </label>
        <textarea
          id="sms-link-textarea"
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Example: upi://pay?pa=refund@okaxis&am=4999 ya http://sbi-kyc.xyz..."
          className="w-full rounded-2xl border-2 border-slate-300 bg-[#FAF9F6] p-4 text-lg font-semibold text-[#0F172A] placeholder:text-slate-500 focus:border-[#0F172A] focus:bg-white focus:outline-none"
        />
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={!input.trim() || isChecking}
            className="inline-flex min-h-[58px] items-center gap-2 rounded-2xl bg-[#0F172A] px-6 text-lg font-extrabold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
          >
            <SearchCheck className="h-5 w-5" />
            {isChecking ? 'Inspecting...' : 'Inspect & Speak Danger'}
          </button>
          {dictateVoice.isSupported && (
            <button
              type="button"
              onClick={() =>
                dictateVoice.isListening
                  ? dictateVoice.finishEarly()
                  : dictateVoice.startListening('main')
              }
              className={`inline-flex min-h-[58px] items-center gap-2 rounded-2xl border-2 px-5 text-lg font-extrabold transition ${
                dictateVoice.isListening
                  ? 'border-rose-700 bg-rose-700 text-white'
                  : 'border-sky-700 bg-sky-50 text-sky-950 hover:bg-sky-100'
              }`}
            >
              {dictateVoice.isListening ? (
                <>
                  <Square className="h-5 w-5" />
                  <span>Stop Dictation</span>
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  <span>Dictate SMS</span>
                </>
              )}
            </button>
          )}
          {input && (
            <button
              type="button"
              onClick={() => {
                setInput('');
                setInspection(null);
              }}
              className="min-h-[58px] rounded-2xl border-2 border-slate-300 bg-white px-5 text-lg font-bold text-[#0F172A] hover:bg-slate-100"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {/* Forensic Link & UPI Breakdown */}
      {inspection && (
        <div className="satark-fade-up mt-6 space-y-4 rounded-2xl border-2 border-slate-200 bg-[#FAF9F6] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-lg font-extrabold text-[#0F172A]">
              <Smartphone className="h-5 w-5 text-sky-700" />
              <span>Local Link &amp; SMS Forensic Check</span>
            </div>
            <span
              className={`rounded-xl px-3 py-1 text-sm font-extrabold uppercase ${
                inspection.tier === 'red'
                  ? 'bg-red-700 text-white'
                  : inspection.tier === 'green'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-amber-600 text-white'
              }`}
            >
              Risk Score: {inspection.riskScore}/100
            </span>
          </div>

          {/* Dedicated UPI Debit Intent Alert */}
          {inspection.upiDetails && (
            <div className="rounded-2xl border-2 border-red-700 bg-red-50 p-4">
              <div className="text-sm font-extrabold uppercase tracking-wider text-red-800">
                UPI Deep-Link Trap Detected (upi://pay = MONEY OUT)
              </div>
              <div className="mt-2 grid gap-2 text-base font-bold text-[#0F172A] sm:grid-cols-3">
                <div>Payee VPA: {inspection.upiDetails.pa || 'Unknown'}</div>
                <div>
                  Debit Amount:{' '}
                  {inspection.upiDetails.am
                    ? `₹${inspection.upiDetails.am}`
                    : 'Not fixed'}
                </div>
                <div>Note: {inspection.upiDetails.tn || 'None'}</div>
              </div>
            </div>
          )}

          {/* Extracted URLs */}
          {inspection.detectedUrls.length > 0 && (
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Extracted Links ({inspection.detectedUrls.length})
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {inspection.detectedUrls.map((url) => (
                  <code
                    key={url}
                    className="break-all rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900"
                  >
                    {url}
                  </code>
                ))}
              </div>
            </div>
          )}

          {/* Forensic Findings */}
          {inspection.findings.length > 0 && (
            <ul className="space-y-2.5">
              {inspection.findings.map((finding) => (
                <li
                  key={finding.id}
                  className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5"
                >
                  {finding.severity === 'critical' ? (
                    <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-700" />
                  ) : finding.severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                  )}
                  <div>
                    <div className="text-base font-extrabold text-[#0F172A]">
                      {finding.label}
                    </div>
                    <div className="text-sm font-medium text-slate-700">
                      {finding.detail}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {inspection.findings.length === 0 && (
            <div className="flex items-center gap-2 text-base font-semibold text-slate-700">
              <ShieldCheck className="h-5 w-5 text-sky-700" />
              <span>
                Text patterns analyzed via Local Satark Guard Engine (see full verdict card below).
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
