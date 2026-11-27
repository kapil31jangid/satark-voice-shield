export type LanguageCode = 'hinglish' | 'en-IN' | 'gujarati';

export type VerdictTier = 'red' | 'amber' | 'green';

export type ScamCategory =
  | 'electricity_scam'
  | 'kyc_otp_scam'
  | 'digital_arrest_scam'
  | 'upi_qr_trap'
  | 'screen_share_apk_scam'
  | 'panicked_partial_input'
  | 'lottery_loan_offer'
  | 'safe_banking_guidance'
  | 'ambiguous_caution';

export interface DoDontItem {
  type: 'do' | 'dont';
  text: string;
}

export interface GuardianContact {
  name: string;
  relation: string;
  phone: string;
}

export interface AnalysisResult {
  status: 'verdict' | 'noise';
  tier?: VerdictTier;
  category?: ScamCategory;
  categoryTag?: string;
  title: string;
  explanation: string;
  spokenSummary: string;
  dosAndDonts: DoDontItem[];
  followUpPrompt?: string;
  clarifyingQuestion?: string;
  helplineNote?: string;
  matchedSignals: string[];
  confidenceScore: number;
  normalizedTranscript: string;
  rawTranscript: string;
  engineUsed: 'local' | 'cloud';
  cloudFallbackReason?: string;
  timestamp: string;
}

export interface GuardianAlertPayload {
  alertId: string;
  dispatchedAt: string;
  guardian: GuardianContact;
  messageText: string;
  whatsappUrl: string;
  categoryTag: string;
  tier: VerdictTier;
  callerQuote: string;
}

export type VoiceState =
  | 'idle'
  | 'listening'
  | 'analyzing'
  | 'speaking'
  | 'awaiting_followup'
  | 'awaiting_clarification';

export interface CheckHistoryItem {
  id: string;
  transcript: string;
  result: AnalysisResult;
  alertSent?: boolean;
}
