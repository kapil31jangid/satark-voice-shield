import { describe, expect, it } from 'vitest';
import {
  advanceInterrogation,
  classifyTranscript,
  escalateClarificationAnswer,
  normalizeHinglishTranscript,
  parseYesNoIntent,
} from './scamClassifier';

describe('Satark Scam Classifier & Phonetic Normalizer', () => {
  it('normalizes regional STT phonetic variations and Devanagari words', () => {
    const { normalized } = normalizeHinglishTranscript(
      'Sir aapka kay why see expire ho gaya hai o tee pee batao warna बिजली meter cut jayega',
    );
    expect(normalized).toContain('kyc');
    expect(normalized).toContain('otp');
    expect(normalized).toContain('bijli');
    expect(normalized).toContain('meter');
  });

  it('detects RED Electricity/Utility Disconnection Scam with manipulation triggers', () => {
    const res = classifyTranscript(
      'Aapka bijli bill update nahi hua hai aaj raat 9 baje meter kat jayega link bheja hai 10 rupaye bharo',
    );
    expect(res.status).toBe('verdict');
    expect(res.tier).toBe('red');
    expect(res.category).toBe('electricity_scam');
    expect(res.followUpPrompt).toContain('Rohan');
    expect(res.urgencyScore).toBeGreaterThanOrEqual(80);
    expect(res.manipulationTriggers.some((t) => t.id === 'artificial_deadline')).toBe(true);
  });

  it('detects RED Fake Bank KYC / OTP Scam including phonetic STT', () => {
    const res = classifyTranscript(
      'Main SBI bank se bol raha hoon aapka kay why see expire ho gaya hai abhi o tee pee batao warna account block ho jayega',
    );
    expect(res.status).toBe('verdict');
    expect(res.tier).toBe('red');
    expect(res.category).toBe('kyc_otp_scam');
    expect(res.matchedSignals.length).toBeGreaterThanOrEqual(2);
    expect(res.manipulationTriggers.some((t) => t.id === 'credential_harvest')).toBe(true);
  });

  it('detects RED Digital Arrest / Fake Police / Customs Parcel Scam', () => {
    const res = classifyTranscript(
      'Main CBI officer bol raha hoon aapke FedEx parcel mein drugs mile hain aap digital arrest mein ho video call par raho aur paisa transfer karo',
    );
    expect(res.status).toBe('verdict');
    expect(res.tier).toBe('red');
    expect(res.category).toBe('digital_arrest_scam');
    expect(res.manipulationTriggers.some((t) => t.id === 'authority_impersonation')).toBe(true);
  });

  it('detects RED UPI Collect / QR Receive Money Trap', () => {
    const res = classifyTranscript(
      'Maine aapko galti se paise bhej diye hain wapas lene ke liye yeh QR scan karke apna UPI PIN daalo',
    );
    expect(res.status).toBe('verdict');
    expect(res.tier).toBe('red');
    expect(res.category).toBe('upi_qr_trap');
  });

  it('detects RED Screen-Sharing / Malicious APK Scam', () => {
    const res = classifyTranscript(
      'Refund paane ke liye phone mein AnyDesk app download karke 9 digit code bataiye',
    );
    expect(res.status).toBe('verdict');
    expect(res.tier).toBe('red');
    expect(res.category).toBe('screen_share_apk_scam');
    expect(res.manipulationTriggers.some((t) => t.id === 'remote_access_trap')).toBe(true);
  });

  it('detects AMBER Panicked Partial Input and starts multi-turn interrogation', () => {
    const res = classifyTranscript(
      'Beta jaldbazi mein mujhse ek anjaan link dab gaya hai bahut dar lag raha hai',
    );
    expect(res.status).toBe('verdict');
    expect(res.tier).toBe('amber');
    expect(res.category).toBe('panicked_partial_input');
    expect(res.clarifyingQuestion).toContain('UPI PIN');
    expect(res.interrogation?.step).toBe(1);
    expect(res.interrogation?.maxSteps).toBe(2);
    expect(res.interrogation?.questionId).toBe('pin_or_details');
  });

  it('advances multi-turn interrogation: NO on PIN -> asks AnyDesk -> YES escalates to CRITICAL RED', () => {
    const turn1 = classifyTranscript(
      'Beta jaldbazi mein mujhse ek anjaan link dab gaya hai bahut dar lag raha hai',
    );
    const turn2 = advanceInterrogation(turn1, 'no', 'hinglish', 'Rohan', 'Son');
    expect(turn2.tier).toBe('amber');
    expect(turn2.interrogation?.step).toBe(2);
    expect(turn2.interrogation?.questionId).toBe('remote_app_install');
    expect(turn2.clarifyingQuestion).toContain('AnyDesk');

    const escalated = advanceInterrogation(turn2, 'yes', 'hinglish', 'Rohan', 'Son');
    expect(escalated.tier).toBe('red');
    expect(escalated.category).toBe('screen_share_apk_scam');
    expect(escalated.urgencyScore).toBeGreaterThanOrEqual(95);
    expect(escalated.followUpPrompt).toContain('Rohan');
  });

  it('resolves multi-turn interrogation to GREEN when both PIN and AnyDesk checks are NO', () => {
    const turn1 = classifyTranscript(
      'Beta jaldbazi mein mujhse ek anjaan link dab gaya hai bahut dar lag raha hai',
    );
    const turn2 = advanceInterrogation(turn1, 'no', 'hinglish', 'Rohan', 'Son');
    const safeClosure = advanceInterrogation(turn2, 'no', 'hinglish', 'Rohan', 'Son');
    expect(safeClosure.tier).toBe('green');
    expect(safeClosure.urgencyScore).toBeLessThanOrEqual(15);
  });

  it('escalates clarifying answer YES to RED emergency and NO to reassuring safe guidance', () => {
    const yesRes = escalateClarificationAnswer('yes', 'link dab gaya', 'hinglish', 'Rohan', 'Son');
    expect(yesRes.tier).toBe('red');
    expect(yesRes.explanation).toContain('1930');
    expect(yesRes.followUpPrompt).toContain('Rohan');

    const noRes = escalateClarificationAnswer('no', 'link dab gaya', 'hinglish', 'Rohan', 'Son');
    expect(noRes.tier).toBe('green');
    expect(noRes.followUpPrompt).toBeUndefined();
  });

  it('detects AMBER Lottery / Cashback / Loan Offer', () => {
    const res = classifyTranscript(
      'Caller bol raha hai aap KBC lottery mein 25 lakh jeete hain processing fee bhejo',
    );
    expect(res.status).toBe('verdict');
    expect(res.tier).toBe('amber');
    expect(res.category).toBe('lottery_loan_offer');
  });

  it('detects GREEN Safe Routine Banking Queries', () => {
    const pension = classifyTranscript('Mera pension passbook mein entry kaise check karein');
    expect(pension.status).toBe('verdict');
    expect(pension.tier).toBe('green');
    expect(pension.category).toBe('safe_banking_guidance');
    expect(pension.followUpPrompt).toBeUndefined();
    expect(pension.urgencyScore).toBeLessThanOrEqual(15);

    const upiRule = classifyTranscript('UPI PIN kab dalna hota hai paise aane par ya bhejne par');
    expect(upiRule.status).toBe('verdict');
    expect(upiRule.tier).toBe('green');
    expect(upiRule.explanation.toLowerCase()).toContain('receive');
  });

  it('handles noisy, low-confidence, or garbled short inputs gently', () => {
    const lowConf = classifyTranscript('hello bijli meter bill', { confidence: 0.25 });
    expect(lowConf.status).toBe('noise');
    expect(lowConf.spokenSummary).toContain('Peeche shor thoda zyada hai');

    const garbled = classifyTranscript('uh hmm hello ji');
    expect(garbled.status).toBe('noise');
  });

  it('parses Yes/No intent across Hinglish, English, Hindi, and Gujarati', () => {
    expect(parseYesNoIntent('Haan ji bhej do')).toBe('yes');
    expect(parseYesNoIntent('Yes please send')).toBe('yes');
    expect(parseYesNoIntent('हाँ')).toBe('yes');
    expect(parseYesNoIntent('હા મોકલો')).toBe('yes');
    expect(parseYesNoIntent('Nahi abhi nahi')).toBe('no');
    expect(parseYesNoIntent('No cancel')).toBe('no');
    expect(parseYesNoIntent('ना')).toBe('no');
  });

  it('localizes verdicts cleanly for English (India) and Gujarati', () => {
    const en = classifyTranscript('Electricity bill will disconnect tonight click link', {
      language: 'en-IN',
      guardianName: 'Priya',
      guardianRelation: 'Daughter',
    });
    expect(en.tier).toBe('red');
    expect(en.followUpPrompt).toContain('Daughter Priya');

    const gu = classifyTranscript('વીજળી બિલ અપડેટ નથી થયું મીટર કપાઈ જશે', {
      language: 'gujarati',
      guardianName: 'Rohan',
      guardianRelation: 'Son',
    });
    expect(gu.tier).toBe('red');
    expect(gu.title).toContain('ખતરો');
    expect(gu.followUpPrompt).toContain('પુત્ર Rohan');
  });
});
