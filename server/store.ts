import fs from 'node:fs';
import path from 'node:path';
import type {
  GuardianContact,
  ManipulationTrigger,
  PersistedAlertRecord,
  PersistedHistoryEntry,
  TrustedContactRecord,
  VerdictTier,
} from '../src/types/satark.js';

export interface SatarkStoreState {
  alerts: PersistedAlertRecord[];
  history: PersistedHistoryEntry[];
  contacts: TrustedContactRecord[];
}

export interface AddAlertInput {
  alertId: string;
  dispatchedAt: string;
  guardian: GuardianContact;
  messageText: string;
  whatsappUrl: string;
  categoryTag: string;
  tier: VerdictTier;
  callerQuote: string;
  urgencyScore?: number;
  manipulationTriggers?: ManipulationTrigger[];
}

export interface SatarkStore {
  getState: () => SatarkStoreState;
  addAlert: (input: AddAlertInput) => PersistedAlertRecord;
  reassureAlert: (id: string, note?: string) => PersistedAlertRecord | null;
  addHistory: (entry: Omit<PersistedHistoryEntry, 'id'>) => PersistedHistoryEntry;
  addContact: (contact: GuardianContact) => TrustedContactRecord;
  deleteContact: (id: string) => boolean;
}

const DEFAULT_CONTACTS: TrustedContactRecord[] = [
  {
    id: 'contact-primary-rohan',
    name: 'Rohan',
    relation: 'Son',
    phone: '+91 98250-41892',
    isPrimary: true,
  },
];

function createDefaultState(): SatarkStoreState {
  return {
    alerts: [],
    history: [],
    contacts: [...DEFAULT_CONTACTS],
  };
}

function resolveWritablePath(customFilePath?: string): string {
  const target =
    customFilePath ||
    path.resolve(process.cwd(), 'data', 'satark-store.json');
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.accessSync(path.dirname(target), fs.constants.W_OK);
    return target;
  } catch {
    const fallback = '/tmp/satark-store.json';
    fs.mkdirSync(path.dirname(fallback), { recursive: true });
    return fallback;
  }
}

export function createStore(customFilePath?: string): SatarkStore {
  const filePath = resolveWritablePath(customFilePath);
  let state: SatarkStoreState = createDefaultState();

  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<SatarkStoreState>;
      state = {
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        contacts:
          Array.isArray(parsed.contacts) && parsed.contacts.length > 0
            ? parsed.contacts
            : [...DEFAULT_CONTACTS],
      };
    }
  } catch {
    state = createDefaultState();
  }

  const persist = () => {
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf8');
    } catch {
      // Keep in-memory state working even on ephemeral read-only filesystems
    }
  };

  return {
    getState() {
      return {
        alerts: [...state.alerts],
        history: [...state.history],
        contacts: [...state.contacts],
      };
    },

    addAlert(input: AddAlertInput): PersistedAlertRecord {
      const record: PersistedAlertRecord = {
        id: input.alertId || `STK-${Date.now().toString().slice(-6)}`,
        alertId: input.alertId,
        dispatchedAt: input.dispatchedAt,
        guardian: input.guardian,
        messageText: input.messageText,
        whatsappUrl: input.whatsappUrl,
        categoryTag: input.categoryTag,
        tier: input.tier,
        callerQuote: input.callerQuote,
        status: 'active',
        urgencyScore:
          typeof input.urgencyScore === 'number'
            ? input.urgencyScore
            : input.tier === 'red'
              ? 90
              : input.tier === 'amber'
                ? 60
                : 10,
        manipulationTriggers: Array.isArray(input.manipulationTriggers)
          ? input.manipulationTriggers
          : [],
      };
      state.alerts = [record, ...state.alerts].slice(0, 100);
      persist();
      return record;
    },

    reassureAlert(id: string, note?: string): PersistedAlertRecord | null {
      const idx = state.alerts.findIndex(
        (item) => item.id === id || item.alertId === id,
      );
      if (idx === -1) return null;

      const updated: PersistedAlertRecord = {
        ...state.alerts[idx],
        status: 'safe',
        markedSafeAt: new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'Asia/Kolkata',
        }),
        reassuranceNote:
          note?.trim() ||
          'Sab theek hai — maine check kar liya hai, aap bilkul chinta na karein.',
      };
      state.alerts[idx] = updated;
      persist();
      return updated;
    },

    addHistory(entry: Omit<PersistedHistoryEntry, 'id'>): PersistedHistoryEntry {
      const record: PersistedHistoryEntry = {
        id: `CHK-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...entry,
      };
      state.history = [record, ...state.history].slice(0, 50);
      persist();
      return record;
    },

    addContact(contact: GuardianContact): TrustedContactRecord {
      const record: TrustedContactRecord = {
        id: `contact-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: contact.name.trim() || 'Family Member',
        relation: contact.relation.trim() || 'Family Member',
        phone: contact.phone.trim() || '+91 98250-41892',
        isPrimary: false,
      };
      state.contacts = [...state.contacts, record];
      persist();
      return record;
    },

    deleteContact(id: string): boolean {
      const target = state.contacts.find((c) => c.id === id);
      if (!target || target.isPrimary) return false;
      state.contacts = state.contacts.filter((c) => c.id !== id);
      persist();
      return true;
    },
  };
}
