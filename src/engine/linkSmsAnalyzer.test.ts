import { describe, expect, it } from 'vitest';
import { analyzeSmsOrLink, SMS_LINK_PRESETS } from './linkSmsAnalyzer';

describe('Satark Suspicious SMS & UPI Link Inspector', () => {
  it('flags .apk malware download links as RED with plain spoken warning', () => {
    const res = analyzeSmsOrLink(SMS_LINK_PRESETS[0].samples.hinglish, 'hinglish');
    expect(res.tier).toBe('red');
    expect(res.riskScore).toBeGreaterThanOrEqual(80);
    expect(res.findings.some((f) => f.id === 'apk_payload')).toBe(true);
    expect(res.verdict.spokenSummary).toContain('APK');
  });

  it('parses upi://pay deep link and exposes hidden debit intent disguised as refund', () => {
    const res = analyzeSmsOrLink(SMS_LINK_PRESETS[1].samples['en-IN'], 'en-IN');
    expect(res.tier).toBe('red');
    expect(res.upiDetails?.isDebitIntent).toBe(true);
    expect(res.upiDetails?.pa).toBe('refund.desk88@okaxis');
    expect(res.upiDetails?.am).toBe('4999');
    expect(res.verdict.spokenSummary).toContain('4999');
    expect(res.verdict.spokenSummary).toContain('refund.desk88@okaxis');
  });

  it('detects lookalike bank domains, non-HTTPS, and URL shorteners', () => {
    const res = analyzeSmsOrLink(SMS_LINK_PRESETS[2].samples.hinglish, 'hinglish');
    expect(res.tier).toBe('red');
    expect(res.findings.some((f) => f.id === 'url_shortener')).toBe(true);
    expect(res.findings.some((f) => f.id.startsWith('lookalike_'))).toBe(true);
    expect(res.findings.some((f) => f.id === 'non_https')).toBe(true);
  });

  it('recognizes verified official banking domains as safe when no threat markers exist', () => {
    const res = analyzeSmsOrLink(
      'Check your passbook safely at https://onlinesbi.sbi or https://rbi.org.in',
      'en-IN',
    );
    expect(res.tier).toBe('green');
    expect(res.findings.some((f) => f.severity === 'safe')).toBe(true);
  });
});
