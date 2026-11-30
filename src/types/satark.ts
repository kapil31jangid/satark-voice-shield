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

export type ManipulationTriggerId =
  | 'artificial_deadline'
  | 'authority_impersonation'
  | 'credential_harvest'
  | 'remote_access_trap'
  | 'fear_intimidation'
  | 'greed_lure';

export interface ManipulationTrigger {
  id: ManipulationTriggerId;
  label: string;
  severity: 'high' | 'medium';
  score: number;
}

export type InterrogationQuestionId = 'pin_or_details' | 'remote_app_install';

export interface InterrogationTurn {
  questionId: InterrogationQuestionId;
  answer: 'yes' | 'no';
}

export interface InterrogationState {
  step: number;
  maxSteps: number;
  questionId: InterrogationQuestionId;
  questionText: string;
  history: InterrogationTurn[];
}

export interface DoDontItem {
  type: 'do' | 'dont';
  text: string;
}

export interface GuardianContact {
  name: string;
  relation: string;
  phone: string;
}

export interface TrustedContactRecord extends GuardianContact {
  id: string;
  isPrimary?: boolean;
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
  urgencyScore: number;
  manipulationTriggers: ManipulationTrigger[];
  interrogation?: InterrogationState;
  sourceType?: 'voice' | 'sms_link' | 'live_call';
  normalizedTranscript: string;
  rawTranscript: string;
  engineUsed: 'local' | 'cloud';
  cloudFallbackReason?: string;
  timestamp: string;
}

export interface SmsLinkFinding {
  id: string;
  severity: 'critical' | 'warning' | 'safe';
  label: string;
  detail: string;
}

export interface UpiDeepLinkDetails {
  pa?: string;
  pn?: string;
  am?: string;
  tn?: string;
  isDebitIntent: boolean;
}

export interface SmsLinkAnalysisResult {
  tier: VerdictTier;
  riskScore: number;
  detectedUrls: string[];
  upiDetails?: UpiDeepLinkDetails;
  findings: SmsLinkFinding[];
  verdict: AnalysisResult;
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

export interface PersistedAlertRecord extends GuardianAlertPayload {
  id: string;
  status: 'active' | 'safe';
  urgencyScore: number;
  manipulationTriggers: ManipulationTrigger[];
  reassuranceNote?: string;
  markedSafeAt?: string;
}

export interface PersistedHistoryEntry {
  id: string;
  transcript: string;
  tier: VerdictTier | 'noise';
  categoryTag: string;
  urgencyScore: number;
  sourceType: 'voice' | 'sms_link' | 'live_call';
  timestamp: string;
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
