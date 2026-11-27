import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { classifyTranscript } from '../src/engine/scamClassifier.js';
import type {
  AnalysisResult,
  GuardianAlertPayload,
  GuardianContact,
  LanguageCode,
  VerdictTier,
} from '../src/types/satark.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = path.resolve(process.cwd(), 'dist');

app.use(express.json({ limit: '1mb' }));

interface CloudConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

function getCloudApiConfig(): CloudConfig {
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

    // Enforce safety floor: never downgrade a deterministic RED alert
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

app.get('/api/health', (_req: Request, res: Response) => {
  const { apiKey } = getCloudApiConfig();
  res.json({
    status: 'ok',
    service: 'satark-voice-shield',
    tagline: 'Aapki Awaaz, Aapki Suraksha',
    engine: 'satark-local-guard',
    cloudAiConfigured: Boolean(apiKey),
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

  const baseline = classifyTranscript(transcript, {
    language,
    confidence,
    guardianName,
    guardianRelation,
  });

  if (useCloudAi && baseline.status === 'verdict') {
    const cloudConfig = getCloudApiConfig();
    if (!cloudConfig.apiKey) {
      res.json({
        ...baseline,
        engineUsed: 'local',
        cloudFallbackReason:
          'API key not set — running local Satark Guard Engine',
      });
      return;
    }

    const enhanced = await enhanceWithCloudAi(baseline, language, cloudConfig);
    res.json(enhanced);
    return;
  }

  res.json(baseline);
});

app.post('/api/guardian-alert', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as {
    guardian?: Partial<GuardianContact>;
    categoryTag?: unknown;
    tier?: unknown;
    callerQuote?: unknown;
  };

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
  const alertId = `STK-${now.getTime().toString().slice(-6)}`;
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

  const payload: GuardianAlertPayload = {
    alertId,
    dispatchedAt,
    guardian,
    messageText,
    whatsappUrl,
    categoryTag,
    tier,
    callerQuote,
  };

  res.json(payload);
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

app.listen(PORT, '0.0.0.0', () => {
  const { apiKey } = getCloudApiConfig();
  console.log(
    `[Satark] Server listening on http://0.0.0.0:${PORT} | Engine: Local Satark Guard | Cloud AI key: ${apiKey ? 'configured' : 'not set (zero-key mode)'}`,
  );
});
