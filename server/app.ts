import express, { type Express, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeSmsOrLink } from '../src/engine/linkSmsAnalyzer.js';
import { classifyTranscript } from '../src/engine/scamClassifier.js';
import type {
  AnalysisResult,
  GuardianAlertPayload,
  GuardianContact,
  LanguageCode,
  ManipulationTrigger,
  VerdictTier,
} from '../src/types/satark.js';
import { createStore, type SatarkStore } from './store.js';

interface CloudConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export function getCloudApiConfig(): CloudConfig {
  const apiKey = (
    process.env.OPENAI_API_KEY ||
    process.env.VITE_LLM_API_KEY ||
    ''
  ).trim();
  const baseUrl = (
    process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
  ).replace(/\/+$/, '');
  const model = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
  return { apiKey, baseUrl, model };
}

async function enhanceWithCloudAi(
  baseline: AnalysisResult,
  language: LanguageCode,
  config: CloudConfig,
): Promise<AnalysisResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are Satark, a calm Indian senior-citizen anti-scam voice advisor. Return valid JSON with keys: tier ("red"|"amber"|"green"), explanation (2 calm sentences in requested language), spokenSummary (1-2 short spoken sentences), dosAndDonts (array of 3 items {type:"do"|"dont", text:string}). Never downgrade a confirmed fraud call to green.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              language,
              transcript: baseline.rawTranscript,
              localClassification: {
                tier: baseline.tier,
                category: baseline.category,
                signals: baseline.matchedSignals,
              },
            }),
          },
        ],
      }),
    });

    if (!response.ok) {
      return {
        ...baseline,
        engineUsed: 'local',
        cloudFallbackReason: `Cloud AI unavailable (${response.status}) — running local Satark Guard Engine`,
      };
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = payload.choices?.[0]?.message?.content;
    if (!rawContent) {
      return baseline;
    }

    const parsed = JSON.parse(rawContent) as Partial<{
      tier: VerdictTier;
      explanation: string;
      spokenSummary: string;
      dosAndDonts: Array<{ type: 'do' | 'dont'; text: string }>;
    }>;

    const safeTier: VerdictTier =
      baseline.tier === 'red'
        ? 'red'
        : parsed.tier === 'red' || parsed.tier === 'amber' || parsed.tier === 'green'
          ? parsed.tier
          : (baseline.tier ?? 'amber');

    return {
      ...baseline,
      tier: safeTier,
      explanation:
        typeof parsed.explanation === 'string' && parsed.explanation.trim()
          ? parsed.explanation.trim()
          : baseline.explanation,
      spokenSummary:
        typeof parsed.spokenSummary === 'string' && parsed.spokenSummary.trim()
          ? parsed.spokenSummary.trim()
          : baseline.spokenSummary,
      dosAndDonts:
        Array.isArray(parsed.dosAndDonts) && parsed.dosAndDonts.length > 0
          ? parsed.dosAndDonts.slice(0, 3)
          : baseline.dosAndDonts,
      engineUsed: 'cloud',
    };
  } catch {
    return {
      ...baseline,
      engineUsed: 'local',
      cloudFallbackReason:
        'Cloud AI check timed out — running local Satark Guard Engine',
    };
  } finally {
    clearTimeout(timer);
  }
}

function buildAlertPayload(body: {
  guardian?: Partial<GuardianContact>;
  categoryTag?: unknown;
  tier?: unknown;
  callerQuote?: unknown;
  urgencyScore?: unknown;
  manipulationTriggers?: unknown;
}): GuardianAlertPayload & {
  urgencyScore: number;
  manipulationTriggers: ManipulationTrigger[];
} {
  const guardian: GuardianContact = {
    name:
      typeof body.guardian?.name === 'string' && body.guardian.name.trim()
        ? body.guardian.name.trim()
        : 'Rohan',
    relation:
      typeof body.guardian?.relation === 'string' && body.guardian.relation.trim()
        ? body.guardian.relation.trim()
        : 'Son',
    phone:
      typeof body.guardian?.phone === 'string' && body.guardian.phone.trim()
        ? body.guardian.phone.trim()
        : '+91 98250-41892',
  };

  const tier: VerdictTier =
    body.tier === 'red' || body.tier === 'green' ? body.tier : 'amber';
  const categoryTag =
    typeof body.categoryTag === 'string' && body.categoryTag.trim()
      ? body.categoryTag.trim()
      : 'Suspicious Call Alert';
  const callerQuote =
    typeof body.callerQuote === 'string' && body.callerQuote.trim()
      ? body.callerQuote.trim()
      : 'Suspicious caller interaction';

  const now = new Date();
  const dispatchedAt = now.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });
  const alertId = `STK-${now.getTime().toString().slice(-6)}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
  const riskLabel =
    tier === 'red' ? 'HIGH RISK SCAM ALERT' : 'CAUTION VERIFICATION ALERT';

  const messageText = [
    `🚨 *SATARK FAMILY SHIELD — ${riskLabel}*`,
    `Alert ID: ${alertId} | Time: ${dispatchedAt}`,
    ``,
    `Namaste ${guardian.name},`,
    `Aapke family member ne abhi ek suspicious call/message Satark par check kiya hai:`,
    `• *Detected Threat:* ${categoryTag}`,
    `• *Caller said:* "${callerQuote.slice(0, 180)}"`,
    ``,
    `Satark ne unhe phone kaatne aur koi OTP/UPI PIN share na karne ki salah di hai. Kripya unhe ek baar call karke check kar lein.`,
  ].join('\n');

  const digits = guardian.phone.replace(/[^\d]/g, '');
  const waDigits = digits.length === 10 ? `91${digits}` : digits;
  const whatsappUrl = `https://wa.me/${waDigits || '919825041892'}?text=${encodeURIComponent(messageText)}`;

  const urgencyScore =
    typeof body.urgencyScore === 'number'
      ? body.urgencyScore
      : tier === 'red'
        ? 90
        : tier === 'amber'
          ? 60
          : 10;

  const manipulationTriggers = Array.isArray(body.manipulationTriggers)
    ? (body.manipulationTriggers as ManipulationTrigger[])
    : [];

  return {
    alertId,
    dispatchedAt,
    guardian,
    messageText,
    whatsappUrl,
    categoryTag,
    tier,
    callerQuote,
    urgencyScore,
    manipulationTriggers,
  };
}

export function createApp(options: { storePath?: string; distDir?: string } = {}): {
  app: Express;
  store: SatarkStore;
} {
  const app = express();
  const store = createStore(options.storePath);
  const DIST_DIR = options.distDir || path.resolve(process.cwd(), 'dist');

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const { apiKey } = getCloudApiConfig();
    const { alerts } = store.getState();
    res.json({
      status: 'ok',
      service: 'satark-voice-shield',
      tagline: 'Aapki Awaaz, Aapki Suraksha',
      engine: 'satark-local-guard',
      cloudAiConfigured: Boolean(apiKey),
      activeAlertCount: alerts.filter((a) => a.status === 'active').length,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      transcript?: unknown;
      language?: unknown;
      confidence?: unknown;
      useCloudAi?: unknown;
      guardianName?: unknown;
      guardianRelation?: unknown;
      sourceType?: unknown;
    };

    const transcript = typeof body.transcript === 'string' ? body.transcript : '';
    const language: LanguageCode =
      body.language === 'en-IN' || body.language === 'gujarati'
        ? body.language
        : 'hinglish';
    const confidence =
      typeof body.confidence === 'number' ? body.confidence : undefined;
    const useCloudAi = Boolean(body.useCloudAi);
    const guardianName =
      typeof body.guardianName === 'string' && body.guardianName.trim()
        ? body.guardianName.trim()
        : 'Rohan';
    const guardianRelation =
      typeof body.guardianRelation === 'string' && body.guardianRelation.trim()
        ? body.guardianRelation.trim()
        : 'Son';
    const sourceType =
      body.sourceType === 'live_call' || body.sourceType === 'sms_link'
        ? body.sourceType
        : 'voice';

    let result = classifyTranscript(transcript, {
      language,
      confidence,
      guardianName,
      guardianRelation,
    });
    result = { ...result, sourceType };

    if (useCloudAi && result.status === 'verdict') {
      const cloudConfig = getCloudApiConfig();
      if (!cloudConfig.apiKey) {
        result = {
          ...result,
          engineUsed: 'local',
          cloudFallbackReason:
            'API key not set — running local Satark Guard Engine',
        };
      } else {
        result = await enhanceWithCloudAi(result, language, cloudConfig);
      }
    }

    if (result.status === 'verdict') {
      store.addHistory({
        transcript: result.rawTranscript,
        tier: result.tier ?? 'amber',
        categoryTag: result.categoryTag || result.title,
        urgencyScore: result.urgencyScore,
        sourceType,
        timestamp: result.timestamp,
      });
    }

    res.json(result);
  });

  app.post('/api/analyze-sms', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      input?: unknown;
      language?: unknown;
      guardianName?: unknown;
      guardianRelation?: unknown;
    };

    const rawInput = typeof body.input === 'string' ? body.input : '';
    const language: LanguageCode =
      body.language === 'en-IN' || body.language === 'gujarati'
        ? body.language
        : 'hinglish';
    const guardianName =
      typeof body.guardianName === 'string' && body.guardianName.trim()
        ? body.guardianName.trim()
        : 'Rohan';
    const guardianRelation =
      typeof body.guardianRelation === 'string' && body.guardianRelation.trim()
        ? body.guardianRelation.trim()
        : 'Son';

    const analysis = analyzeSmsOrLink(
      rawInput,
      language,
      guardianName,
      guardianRelation,
    );

    if (rawInput.trim()) {
      store.addHistory({
        transcript: rawInput.trim(),
        tier: analysis.tier,
        categoryTag: analysis.verdict.categoryTag || analysis.verdict.title,
        urgencyScore: analysis.verdict.urgencyScore,
        sourceType: 'sms_link',
        timestamp: analysis.verdict.timestamp,
      });
    }

    res.json(analysis);
  });

  app.post('/api/guardian-alert', (req: Request, res: Response) => {
    const payload = buildAlertPayload((req.body ?? {}) as Record<string, unknown>);
    const persisted = store.addAlert(payload);
    res.json(persisted);
  });

  app.get('/api/alerts', (_req: Request, res: Response) => {
    const { alerts, history, contacts } = store.getState();
    const activeAlerts = alerts.filter((a) => a.status === 'active').length;
    const redCount = alerts.filter((a) => a.tier === 'red').length +
      history.filter((h) => h.tier === 'red').length;
    const amberCount = alerts.filter((a) => a.tier === 'amber').length +
      history.filter((h) => h.tier === 'amber').length;
    const greenCount = history.filter((h) => h.tier === 'green').length;

    res.json({
      alerts,
      history,
      contacts,
      summary: {
        totalAlerts: alerts.length,
        activeAlerts,
        redCount,
        amberCount,
        greenCount,
      },
    });
  });

  app.post('/api/alerts', (req: Request, res: Response) => {
    const payload = buildAlertPayload((req.body ?? {}) as Record<string, unknown>);
    const persisted = store.addAlert(payload);
    res.status(201).json(persisted);
  });

  app.patch('/api/alerts/:id/reassure', (req: Request, res: Response) => {
    const idParam = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    const body = (req.body ?? {}) as { note?: unknown };
    const note = typeof body.note === 'string' ? body.note : undefined;

    const updated = store.reassureAlert(idParam, note);
    if (!updated) {
      res.status(404).json({ error: 'Alert not found' });
      return;
    }
    res.json(updated);
  });

  app.get('/api/contacts', (_req: Request, res: Response) => {
    const { contacts } = store.getState();
    res.json({ contacts });
  });

  app.post('/api/contacts', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Partial<GuardianContact>;
    if (typeof body.name !== 'string' || !body.name.trim() || typeof body.phone !== 'string' || !body.phone.trim()) {
      res.status(400).json({ error: 'Name and phone are required' });
      return;
    }
    const created = store.addContact({
      name: body.name,
      relation: typeof body.relation === 'string' ? body.relation : 'Family Member',
      phone: body.phone,
    });
    res.status(201).json(created);
  });

  app.delete('/api/contacts/:id', (req: Request, res: Response) => {
    const idParam = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    const removed = store.deleteContact(idParam);
    if (!removed) {
      res.status(404).json({ error: 'Contact not found or cannot remove primary contact' });
      return;
    }
    res.json({ deleted: true, id: idParam });
  });

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  return { app, store };
}
