import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { TrustedContactRecord } from '../src/types/satark.js';
import { createApp } from './app.js';

describe('Satark Express Alert Persistence & Family Dashboard APIs', () => {
  const tempFiles: string[] = [];

  afterEach(() => {
    for (const file of tempFiles) {
      try {
        fs.unlinkSync(file);
      } catch {
        // Ignore cleanup errors
      }
    }
    tempFiles.length = 0;
  });

  it('persists alerts, marks them safe with reassurance, and manages contacts', async () => {
    const storePath = path.join(
      os.tmpdir(),
      `satark-test-store-${Date.now()}.json`,
    );
    tempFiles.push(storePath);

    const { app } = createApp({ storePath });
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });

    try {
      const port = (server.address() as AddressInfo).port;
      const base = `http://127.0.0.1:${port}`;

      // 1. Trigger a new alert via POST /api/alerts
      const createRes = await fetch(`${base}/api/alerts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guardian: { name: 'Rohan', relation: 'Son', phone: '+91 98250-41892' },
          categoryTag: 'Electricity Scam',
          tier: 'red',
          urgencyScore: 94,
          callerQuote: 'Bijli meter aaj raat 9:30 baje kat jayega',
        }),
      });
      expect(createRes.status).toBe(201);
      const created = (await createRes.json()) as { id: string; status: string };
      expect(created.status).toBe('active');

      // 2. Verify GET /api/alerts returns persisted alert & summary
      const listRes = await fetch(`${base}/api/alerts`);
      expect(listRes.status).toBe(200);
      const listData = (await listRes.json()) as {
        alerts: Array<{ id: string; status: string }>;
        summary: { activeAlerts: number; redCount: number };
      };
      expect(listData.alerts.length).toBe(1);
      expect(listData.summary.activeAlerts).toBe(1);
      expect(listData.summary.redCount).toBe(1);

      // 3. Mark alert safe with reassurance note via PATCH /api/alerts/:id/reassure
      const reassureRes = await fetch(
        `${base}/api/alerts/${encodeURIComponent(created.id)}/reassure`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note: 'Maine bijli bill check kar liya, sab safe hai.' }),
        },
      );
      expect(reassureRes.status).toBe(200);
      const updated = (await reassureRes.json()) as {
        status: string;
        reassuranceNote: string;
        markedSafeAt?: string;
      };
      expect(updated.status).toBe('safe');
      expect(updated.reassuranceNote).toContain('sab safe hai');
      expect(updated.markedSafeAt).toBeTruthy();

      // Verify GET /api/alerts reflects reassuranceNote and markedSafeAt
      const afterReassure = await (await fetch(`${base}/api/alerts`)).json() as {
        alerts: Array<{ status: string; reassuranceNote?: string; markedSafeAt?: string }>;
        summary: { activeAlerts: number };
      };
      expect(afterReassure.summary.activeAlerts).toBe(0);
      expect(afterReassure.alerts[0]?.reassuranceNote).toContain('sab safe hai');
      expect(afterReassure.alerts[0]?.markedSafeAt).toBeTruthy();

      // Verify POST /api/analyze-sms inspects upi://pay and logs history
      const smsRes = await fetch(`${base}/api/analyze-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: 'Refund ready: upi://pay?pa=refund@okaxis&am=4999',
          language: 'hinglish',
        }),
      });
      expect(smsRes.status).toBe(200);
      const smsPayload = (await smsRes.json()) as { tier: string; upiDetails?: { am?: string } };
      expect(smsPayload.tier).toBe('red');
      expect(smsPayload.upiDetails?.am).toBe('4999');

      // 4. Add a new trusted contact via POST /api/contacts
      const contactRes = await fetch(`${base}/api/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Priya',
          relation: 'Daughter',
          phone: '+91 98111-22334',
        }),
      });
      expect(contactRes.status).toBe(201);

      // 5. Confirm state persists across fresh createApp reload
      const { store: reloadedStore } = createApp({ storePath });
      const reloaded = reloadedStore.getState();
      expect(reloaded.alerts[0]?.status).toBe('safe');
      expect(
        reloaded.contacts.some((c: TrustedContactRecord) => c.name === 'Priya'),
      ).toBe(true);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
