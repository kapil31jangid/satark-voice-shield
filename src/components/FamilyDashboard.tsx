import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  GuardianContact,
  PersistedAlertRecord,
  PersistedHistoryEntry,
  TrustedContactRecord,
} from '../types/satark';

interface AlertsApiResponse {
  alerts: PersistedAlertRecord[];
  history: PersistedHistoryEntry[];
  contacts: TrustedContactRecord[];
  summary: {
    totalAlerts: number;
    activeAlerts: number;
    redCount: number;
    amberCount: number;
    greenCount: number;
  };
}

interface FamilyDashboardProps {
  guardian: GuardianContact;
  onAlertsUpdated: (activeCount: number, latestReassurance?: string) => void;
  onBackToShield: () => void;
}

export function FamilyDashboard({
  guardian,
  onAlertsUpdated,
  onBackToShield,
}: FamilyDashboardProps) {
  const [data, setData] = useState<AlertsApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [reassuringId, setReassuringId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState('Daughter');
  const [newPhone, setNewPhone] = useState('');

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch('/api/alerts');
      if (!res.ok) return;
      const payload = (await res.json()) as AlertsApiResponse;
      setData(payload);
      onAlertsUpdated(payload.summary.activeAlerts);
    } catch {
      // Keep last state
    } finally {
      setLoading(false);
    }
  }, [onAlertsUpdated]);

  useEffect(() => {
    void fetchAlerts();
    const poll = setInterval(() => {
      void fetchAlerts();
    }, 5000);
    return () => clearInterval(poll);
  }, [fetchAlerts]);

  const handleMarkSafe = async (alertId: string) => {
    setReassuringId(alertId);
    const customNote =
      noteById[alertId]?.trim() ||
      `Sab theek hai — ${guardian.name} ne check kar liya hai, phone kaat dein aur bilkul chinta na karein.`;
    try {
      const res = await fetch(
        `/api/alerts/${encodeURIComponent(alertId)}/reassure`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note: customNote }),
        },
      );
      if (res.ok) {
        onAlertsUpdated(
          Math.max(0, (data?.summary.activeAlerts ?? 1) - 1),
          customNote,
        );
        await fetchAlerts();
      }
    } finally {
      setReassuringId(null);
    }
  };

  const handleSimulateDemoAlert = async () => {
    await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        guardian,
        categoryTag: 'Bijli / Utility Disconnection Scam',
        tier: 'red',
        urgencyScore: 94,
        callerQuote:
          'Aapka bijli meter aaj raat 9:30 baje kat jayega, WhatsApp link par ₹10 update kijiye.',
        manipulationTriggers: [
          {
            id: 'artificial_deadline',
            label: 'Artificial Deadline',
            severity: 'high',
            score: 94,
          },
          {
            id: 'authority_impersonation',
            label: 'Authority Impersonation',
            severity: 'high',
            score: 88,
          },
        ],
      }),
    });
    await fetchAlerts();
  };

  const handleAddContact = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    const res = await fetch('/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName.trim(),
        relation: newRelation,
        phone: newPhone.trim(),
      }),
    });
    if (res.ok) {
      setNewName('');
      setNewPhone('');
      await fetchAlerts();
    }
  };

  const handleDeleteContact = async (id: string) => {
    await fetch(`/api/contacts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    await fetchAlerts();
  };

  const summary = data?.summary ?? {
    totalAlerts: 0,
    activeAlerts: 0,
    redCount: 0,
    amberCount: 0,
    greenCount: 0,
  };

  return (
    <div className="satark-fade-up space-y-6">
      {/* Top Guardian Banner */}
      <section className="rounded-3xl border-2 border-[#0F172A] bg-[#0F172A] p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-bold uppercase tracking-wider text-sky-300">
              Family Guardian Dashboard • /family
            </div>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              Namaste {guardian.name} ({guardian.relation})
            </h2>
            <p className="mt-1 text-base text-slate-300">
              Live scam alerts, risk breakdown, and Hinglish transcripts from your parent&apos;s Satark Shield.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void fetchAlerts()}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-white/15 px-4 text-base font-bold text-white hover:bg-white/25"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
            <button
              type="button"
              onClick={onBackToShield}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-sky-400 px-4 text-base font-extrabold text-slate-950 hover:bg-sky-300"
            >
              Back to Senior Shield
            </button>
          </div>
        </div>

        {/* 4-Metric Risk Breakdown */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="text-xs font-bold uppercase text-rose-300">
              Active Alerts
            </div>
            <div className="mt-1 text-3xl font-extrabold">
              {summary.activeAlerts}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="text-xs font-bold uppercase text-red-300">
              High Risk (RED)
            </div>
            <div className="mt-1 text-3xl font-extrabold">
              {summary.redCount}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="text-xs font-bold uppercase text-amber-300">
              Caution (AMBER)
            </div>
            <div className="mt-1 text-3xl font-extrabold">
              {summary.amberCount}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="text-xs font-bold uppercase text-emerald-300">
              Safe Queries
            </div>
            <div className="mt-1 text-3xl font-extrabold">
              {summary.greenCount}
            </div>
          </div>
        </div>
      </section>

      {/* Incoming Scam Alerts Feed */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-6 w-6 text-red-700" />
            <h3 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
              Incoming Family Alerts ({data?.alerts.length ?? 0})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void handleSimulateDemoAlert()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-slate-300 bg-[#FAF9F6] px-4 text-sm font-bold text-[#0F172A] hover:border-slate-500"
          >
            <Plus className="h-4 w-4" />
            Add Demo Alert
          </button>
        </div>

        {loading ? (
          <p className="mt-4 text-lg font-medium text-slate-600">
            Loading alerts...
          </p>
        ) : !data || data.alerts.length === 0 ? (
          <div className="mt-4 rounded-2xl border-2 border-dashed border-slate-300 bg-[#FAF9F6] p-6 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-emerald-700" />
            <p className="mt-2 text-lg font-bold text-[#0F172A]">
              No active scam alerts yet.
            </p>
            <p className="mt-1 text-base text-slate-600">
              When your parent says &ldquo;Haan&rdquo; to escalate a scam check, it appears here immediately.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {data.alerts.map((alert) => {
              const isSafe = alert.status === 'safe';
              return (
                <article
                  key={alert.id}
                  className={`rounded-2xl border-2 p-5 ${
                    isSafe
                      ? 'border-emerald-300 bg-emerald-50/50'
                      : alert.tier === 'red'
                        ? 'border-red-400 bg-red-50/50'
                        : 'border-amber-400 bg-amber-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg px-3 py-1 text-xs font-extrabold uppercase text-white ${
                          isSafe
                            ? 'bg-emerald-700'
                            : alert.tier === 'red'
                              ? 'bg-red-700'
                              : 'bg-amber-700'
                        }`}
                      >
                        {isSafe
                          ? 'MARKED SAFE'
                          : alert.tier === 'red'
                            ? 'ACTIVE RED ALERT'
                            : 'ACTIVE CAUTION'}
                      </span>
                      <span className="text-base font-extrabold text-[#0F172A]">
                        {alert.categoryTag}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-600">
                      <Clock className="h-4 w-4" />
                      {alert.dispatchedAt}
                    </span>
                  </div>

                  <p className="mt-3 rounded-xl border border-slate-200 bg-white p-3.5 text-base font-semibold text-[#0F172A]">
                    &ldquo;{alert.callerQuote}&rdquo;
                  </p>

                  {/* Manipulation Triggers & Urgency */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-extrabold text-white">
                      Urgency: {alert.urgencyScore}%
                    </span>
                    {alert.manipulationTriggers.map((trig) => (
                      <span
                        key={trig.id}
                        className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-bold text-rose-900"
                      >
                        {trig.label}
                      </span>
                    ))}
                  </div>

                  {isSafe ? (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-white p-3.5 text-base font-bold text-emerald-900">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                      <div>
                        <div>
                          Reassurance sent ({alert.markedSafeAt}):
                        </div>
                        <div className="font-medium text-[#0F172A]">
                          {alert.reassuranceNote}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                      <input
                        type="text"
                        value={noteById[alert.id] ?? ''}
                        onChange={(e) =>
                          setNoteById((prev) => ({
                            ...prev,
                            [alert.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional reassurance (e.g. Maine check kar liya, phone kaat dein)"
                        className="min-h-[52px] flex-1 rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base font-medium text-[#0F172A] focus:border-[#0F172A] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={reassuringId === alert.id}
                        onClick={() => void handleMarkSafe(alert.id)}
                        className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-base font-extrabold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-5 w-5" />
                        {reassuringId === alert.id
                          ? 'Sending...'
                          : 'Acknowledge & Send Reassurance'}
                      </button>
                      <a
                        href={`tel:${alert.guardian.phone.replace(/[^\d+]/g, '')}`}
                        className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border-2 border-[#0F172A] bg-white px-4 text-base font-bold text-[#0F172A] hover:bg-slate-100"
                      >
                        <PhoneCall className="h-4 w-4" />
                        Call Parent
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Two-Column Bottom: Trusted Contacts + Timestamped Transcript Log */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Trusted Contacts Management */}
        <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-6 w-6 text-emerald-700" />
            <h3 className="text-xl font-extrabold text-[#0F172A]">
              Trusted Family Contacts
            </h3>
          </div>

          <ul className="mt-4 space-y-2.5">
            {(data?.contacts ?? []).map((contact) => (
              <li
                key={contact.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] px-4 py-3"
              >
                <div>
                  <div className="text-base font-extrabold text-[#0F172A]">
                    {contact.name} ({contact.relation})
                    {contact.isPrimary && (
                      <span className="ml-2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-900">
                        Primary
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-slate-600">
                    {contact.phone}
                  </div>
                </div>
                {!contact.isPrimary && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteContact(contact.id)}
                    aria-label={`Remove ${contact.name}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>

          <form onSubmit={handleAddContact} className="mt-4 space-y-2.5">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Name (e.g. Priya)"
                className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-[#FAF9F6] px-3.5 text-base font-semibold text-[#0F172A]"
              />
              <select
                value={newRelation}
                onChange={(e) => setNewRelation(e.target.value)}
                className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-[#FAF9F6] px-3.5 text-base font-semibold text-[#0F172A]"
              >
                <option value="Daughter">Daughter</option>
                <option value="Son">Son</option>
                <option value="Spouse">Spouse</option>
                <option value="Family Member">Family Member</option>
              </select>
            </div>
            <div className="flex gap-2.5">
              <input
                type="tel"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98XXX-XXXXX"
                className="min-h-[48px] flex-1 rounded-xl border-2 border-slate-300 bg-[#FAF9F6] px-3.5 text-base font-semibold text-[#0F172A]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-base font-extrabold text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
          </form>
        </section>

        {/* Timestamped Hinglish Check History */}
        <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2.5">
            <Clock className="h-6 w-6 text-sky-700" />
            <h3 className="text-xl font-extrabold text-[#0F172A]">
              Timestamped Shield Log
            </h3>
          </div>

          {!data || data.history.length === 0 ? (
            <p className="mt-4 text-base text-slate-600">
              Recent voice, live-call, and SMS checks will appear here automatically.
            </p>
          ) : (
            <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {data.history.slice(0, 12).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#0F172A]">
                      {entry.categoryTag}
                    </span>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-xs font-extrabold uppercase text-white ${
                        entry.tier === 'red'
                          ? 'bg-red-700'
                          : entry.tier === 'green'
                            ? 'bg-emerald-700'
                            : 'bg-amber-600'
                      }`}
                    >
                      {entry.tier}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-slate-700">
                    &ldquo;{entry.transcript}&rdquo;
                  </p>
                  <div className="mt-1 text-xs font-semibold text-slate-500">
                    {new Date(entry.timestamp).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    • Source: {entry.sourceType}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
