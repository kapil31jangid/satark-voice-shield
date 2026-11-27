import { CheckCheck, ExternalLink, MessageCircle, PhoneCall } from 'lucide-react';
import type { GuardianAlertPayload } from '../types/satark';

interface GuardianAlertCardProps {
  alert: GuardianAlertPayload;
}

export function GuardianAlertCard({ alert }: GuardianAlertCardProps) {
  const telDigits = alert.guardian.phone.replace(/[^\d+]/g, '');

  return (
    <section
      aria-live="polite"
      className="satark-fade-up overflow-hidden rounded-3xl border-3 border-emerald-700 bg-[#ECE5DD] shadow-lg"
    >
      {/* WhatsApp-Style Guardian Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#075E54] px-6 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
            <MessageCircle className="h-7 w-7" />
          </div>
          <div>
            <div className="text-sm font-bold uppercase tracking-wider text-emerald-200">
              WhatsApp Guardian Alert Dispatched
            </div>
            <h3 className="text-xl font-extrabold">
              Sent to {alert.guardian.name} ({alert.guardian.relation}) •{' '}
              {alert.guardian.phone}
            </h3>
          </div>
        </div>
        <span className="rounded-xl bg-white/15 px-3 py-1 text-sm font-bold">
          {alert.alertId} • {alert.dispatchedAt}
        </span>
      </div>

      {/* WhatsApp Bubble Preview */}
      <div className="p-5 sm:p-6">
        <div className="rounded-2xl rounded-tl-none border border-emerald-200 bg-[#DCF8C6] p-4 text-lg text-[#0F172A] shadow-xs">
          <pre className="whitespace-pre-wrap font-sans text-lg font-medium leading-relaxed">
            {alert.messageText}
          </pre>
          <div className="mt-2 flex items-center justify-end gap-1.5 text-sm font-bold text-sky-700">
            <span>{alert.dispatchedAt}</span>
            <CheckCheck className="h-5 w-5" />
          </div>
        </div>

        <p className="mt-4 text-lg font-extrabold text-emerald-950">
          Alert bhej diya gaya hai. Ab aap phone kaat sakte hain, sab surakshit hai.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <a
            href={`tel:${telDigits || '+919825041892'}`}
            className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 text-lg font-extrabold text-white shadow-sm hover:bg-emerald-800"
          >
            <PhoneCall className="h-5 w-5" />
            Call {alert.guardian.name} Directly
          </a>
          <a
            href={alert.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[58px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#075E54] bg-white px-5 text-lg font-extrabold text-[#075E54] hover:bg-emerald-50"
          >
            <ExternalLink className="h-5 w-5" />
            Open in WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
