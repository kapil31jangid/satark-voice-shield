import type {
  AnalysisResult,
  DoDontItem,
  InterrogationQuestionId,
  InterrogationState,
  LanguageCode,
  ManipulationTrigger,
  ScamCategory,
  VerdictTier,
} from '../types/satark.js';

export interface ClassifyOptions {
  language?: LanguageCode;
  confidence?: number;
  guardianName?: string;
  guardianRelation?: string;
}

interface RuleDefinition {
  category: Exclude<ScamCategory, 'ambiguous_caution'>;
  tier: VerdictTier;
  baseWeight: number;
  primaryTerms: Array<{ term: string; weight: number; label: string }>;
  supportingTerms: Array<{ term: string; weight: number; label: string }>;
}

interface LocalizedCategoryCopy {
  categoryTag: string;
  title: string;
  explanation: string;
  spokenSummary: string;
  dosAndDonts: DoDontItem[];
  clarifyingQuestion?: string;
  helplineNote?: string;
}

const SCRIPT_WORD_MAP: Array<[RegExp, string]> = [
  // Devanagari Hindi scam & banking terms
  [/बिजली/g, ' bijli '],
  [/मीटर/g, ' meter '],
  [/बिल/g, ' bill '],
  [/कनेक्शन|कनेक्सन/g, ' disconnect '],
  [/कट\s*जाएगा|कटने/g, ' kat jayega '],
  [/रात/g, ' raat '],
  [/बजे/g, ' baje '],
  [/ओटीपी|ओ\s*टी\s*पी/g, ' otp '],
  [/केवाईसी|के\s*वाई\s*सी/g, ' kyc '],
  [/खाता|अकाउंट/g, ' account '],
  [/बंद|ब्लॉक/g, ' block '],
  [/बैंक/g, ' bank '],
  [/पुलिस/g, ' police '],
  [/सीबीआई/g, ' cbi '],
  [/कस्टम्स|कस्टम/g, ' customs '],
  [/पार्सल/g, ' parcel '],
  [/ड्रग्स/g, ' drugs '],
  [/गिरफ्तार|अरेस्ट/g, ' arrest '],
  [/डिजिटल/g, ' digital '],
  [/वीडियो\s*कॉल/g, ' video call '],
  [/वारंट/g, ' warrant '],
  [/यूपीआई/g, ' upi '],
  [/पिन/g, ' pin '],
  [/क्यूआर|क्यू\s*आर/g, ' qr '],
  [/स्कैन/g, ' scan '],
  [/पैसे|रुपये/g, ' paise '],
  [/वापस/g, ' wapas '],
  [/गलती\s*से/g, ' galti se '],
  [/लॉटरी|इनाम/g, ' lottery '],
  [/लोन/g, ' loan '],
  [/पेंशन/g, ' pension '],
  [/पासबुक/g, ' passbook '],
  [/कस्टमर\s*केयर/g, ' customer care '],
  [/हेल्पलाइन/g, ' helpline '],
  [/लिंक/g, ' link '],
  [/दब\s*गया|क्लिक/g, ' link click '],
  [/डर/g, ' dar '],
  [/घबरा/g, ' ghabra '],
  [/जल्दबाजी/g, ' jaldbazi '],
  [/अनजान/g, ' anjaan '],
  [/एनीडेस्क/g, ' anydesk '],
  [/ऐप/g, ' app '],
  [/डाउनलोड/g, ' download '],
  [/रिफंड/g, ' refund '],
  [/हाँ|हां/g, ' haan '],
  [/जी/g, ' ji '],
  [/नहीं/g, ' nahi '],
  [/ना/g, ' na '],
  // Gujarati scam & banking terms
  [/વીજળી|લાઈટ/g, ' bijli '],
  [/મીટર/g, ' meter '],
  [/બિલ/g, ' bill '],
  [/ઓટીપી/g, ' otp '],
  [/કેવાયસી/g, ' kyc '],
  [/ખાતું|બેંક/g, ' bank account '],
  [/બંધ|બ્લોક/g, ' block '],
  [/પોલીસ/g, ' police '],
  [/પાર્સલ/g, ' parcel '],
  [/ધરપકડ/g, ' arrest '],
  [/યુપીઆઈ/g, ' upi '],
  [/પિન/g, ' pin '],
  [/ક્યુઆર/g, ' qr '],
  [/સ્કેન/g, ' scan '],
  [/પૈસા/g, ' paise '],
  [/પેન્શન/g, ' pension '],
  [/પાસબુક/g, ' passbook '],
  [/લિંક/g, ' link '],
  [/લોટરી|ઇનામ/g, ' lottery '],
  [/હા/g, ' haan '],
  [/ના/g, ' na '],
];

const PHONETIC_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\b(?:kay\s+why\s+see|k\s*\.?\s*y\s*\.?\s*c|ke\s+wai\s+si|kaay\s+wai\s+si)\b/g, 'kyc'],
  [/\b(?:o\s+tee\s+pee|o\s*\.?\s*t\s*\.?\s*p|otipi|oh\s+tea\s+pea|o\s+t\s+b)\b/g, 'otp'],
  [/\b(?:you\s+pee\s+eye|u\s*\.?\s*p\s*\.?\s*i|upai|yoopi\s*ai)\b/g, 'upi'],
  [/\b(?:queue\s+are|q\s*\.?\s*r|kyu\s+aar|que\s+r)\b/g, 'qr'],
  [/\b(?:c\s*\.?\s*b\s*\.?\s*i|see\s+bee\s+eye)\b/g, 'cbi'],
  [/\b(?:t\s*\.?\s*r\s*\.?\s*a\s*\.?\s*i|tray)\b/g, 'trai'],
  [/\b(?:fed\s+ex|fedx|fadex)\b/g, 'fedex'],
  [/\b(?:any\s+desk|anidesk|anydisk|anny\s*desk)\b/g, 'anydesk'],
  [/\b(?:team\s+viewer|teamvewer)\b/g, 'teamviewer'],
  [/\b(?:quick\s+support|quik\s*support)\b/g, 'quicksupport'],
  [/\b(?:a\s*\.?\s*p\s*\.?\s*k|apk\s+file)\b/g, 'apk'],
  [/\b(?:light\s+bill|electricity\s+bill|current\s+bill|bijlee|bijli\s+ka\s+bill|bijli\s+bill)\b/g, 'bijli bill'],
  [/\b(?:upi\s+pin|m\s*pin|mpin|pin\s+number|secret\s+pin)\b/g, 'upi_pin'],
  [/\b(?:c\s*\.?\s*v\s*\.?\s*v|see\s+vee\s+vee)\b/g, 'cvv'],
  [/\b(?:digital\s+arrest|digitally\s+arrest|house\s+arrest)\b/g, 'digital arrest'],
  [/\b(?:screen\s+share|share\s+screen|screen\s+sharing)\b/g, 'screen share'],
  [/\b(?:video\s+call|whatsapp\s+video|skype\s+call)\b/g, 'video call'],
  [/\b(?:customer\s+care|customercare|toll\s*free)\b/g, 'customer care'],
  [/\b(?:life\s+certificate|jeevan\s+pramaan)\b/g, 'life certificate'],
  [/\b(?:link\s+dab\s+gaya|link\s+click\s+ho\s+gaya|link\s+par\s+click|clicked\s+a?\s*link)\b/g, 'link click'],
  [/\b(?:khata\s+band|account\s+band|account\s+block|account\s+freeze|account\s+suspend)\b/g, 'account block'],
  [/\b(?:kat\s+jayega|kat\s+jaayega|kaat\s+denge|disconnect\s+ho\s+jayega)\b/g, 'disconnect'],
  [/\b(?:galti\s+se\s+paise|by\s+mistake\s+sent|mistakenly\s+sent)\b/g, 'galti se paise'],
  [/\b(?:paise\s+wapas|refund\s+lene|paise\s+lene|receive\s+money)\b/g, 'receive money'],
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'to', 'of', 'in', 'on', 'for', 'and', 'or',
  'me', 'my', 'i', 'you', 'he', 'she', 'they', 'it', 'this', 'that', 'with', 'from', 'by', 'at',
  'hai', 'hain', 'ho', 'hu', 'hoon', 'ka', 'ki', 'ke', 'ko', 'se', 'mein', 'me', 'par', 'pe',
  'ne', 'aur', 'ya', 'ek', 'ye', 'yeh', 'wo', 'woh', 'kya', 'kaise', 'kab', 'bolo', 'bol',
  'raha', 'rahi', 'rahe', 'hua', 'hui', 'gaya', 'gayi', 'karo', 'karen', 'karein', 'bhai', 'sir',
  'madam', 'hello', 'ji', 'haan', 'uh', 'um', 'hmm', 'che', 'chhe', 'ane', 'pan', 'ma',
]);

const CRITICAL_HIGH_SIGNAL_TOKENS = new Set([
  'otp', 'kyc', 'anydesk', 'teamviewer', 'quicksupport', 'apk', 'upi_pin', 'cvv', 'cbi',
  'fedex', 'bijli', 'arrest', 'lottery', 'pension', 'passbook',
]);

const SCAM_RULES: RuleDefinition[] = [
  {
    category: 'electricity_scam',
    tier: 'red',
    baseWeight: 10,
    primaryTerms: [
      { term: 'bijli', weight: 35, label: 'Bijli / Electricity threat' },
      { term: 'meter', weight: 28, label: 'Electricity meter reference' },
      { term: 'gas bill', weight: 30, label: 'Utility disconnection threat' },
      { term: 'disconnect', weight: 32, label: 'Urgent disconnection threat' },
    ],
    supportingTerms: [
      { term: 'bill', weight: 14, label: 'Bill update claim' },
      { term: 'update', weight: 12, label: 'Forced immediate update' },
      { term: '9 baje', weight: 18, label: 'Tonight deadline panic' },
      { term: 'raat', weight: 12, label: 'Late-night urgency' },
      { term: 'aaj', weight: 10, label: 'Same-day pressure' },
      { term: 'link', weight: 15, label: 'Suspicious payment link' },
      { term: '10 rupaye', weight: 22, label: 'Small ₹10 token trap' },
      { term: 'officer', weight: 10, label: 'Fake utility officer' },
    ],
  },
  {
    category: 'digital_arrest_scam',
    tier: 'red',
    baseWeight: 10,
    primaryTerms: [
      { term: 'digital arrest', weight: 50, label: '"Digital Arrest" intimidation' },
      { term: 'cbi', weight: 36, label: 'Fake CBI / agency claim' },
      { term: 'police', weight: 30, label: 'Fake Police impersonation' },
      { term: 'customs', weight: 34, label: 'Fake Customs seizure claim' },
      { term: 'fedex', weight: 36, label: 'Fake FedEx/courier parcel scam' },
      { term: 'drugs', weight: 36, label: 'False illegal drugs allegation' },
    ],
    supportingTerms: [
      { term: 'parcel', weight: 22, label: 'Unclaimed parcel story' },
      { term: 'video call', weight: 24, label: 'Forced video-call isolation' },
      { term: 'arrest', weight: 28, label: 'Arrest threat' },
      { term: 'warrant', weight: 26, label: 'Fake arrest warrant' },
      { term: 'trai', weight: 24, label: 'Fake TRAI SIM disconnection' },
      { term: 'aadhaar', weight: 14, label: 'Aadhaar misuse scare' },
      { term: 'transfer', weight: 18, label: 'Coerced money transfer' },
      { term: 'case', weight: 12, label: 'Fake criminal case threat' },
    ],
  },
  {
    category: 'screen_share_apk_scam',
    tier: 'red',
    baseWeight: 10,
    primaryTerms: [
      { term: 'anydesk', weight: 52, label: 'AnyDesk remote access request' },
      { term: 'teamviewer', weight: 50, label: 'TeamViewer remote access request' },
      { term: 'quicksupport', weight: 50, label: 'QuickSupport screen-share trap' },
      { term: 'screen share', weight: 45, label: 'Screen sharing demand' },
      { term: 'apk', weight: 45, label: 'Malicious APK file install' },
    ],
    supportingTerms: [
      { term: 'download', weight: 20, label: 'Unverified app download' },
      { term: 'install', weight: 18, label: 'Side-loaded app prompt' },
      { term: 'remote', weight: 20, label: 'Remote control request' },
      { term: 'refund', weight: 14, label: 'Fake refund excuse' },
      { term: 'app', weight: 10, label: 'Third-party app prompt' },
    ],
  },
  {
    category: 'upi_qr_trap',
    tier: 'red',
    baseWeight: 10,
    primaryTerms: [
      { term: 'qr', weight: 34, label: 'QR code scan trap' },
      { term: 'collect', weight: 30, label: 'UPI Collect request trick' },
      { term: 'galti se paise', weight: 36, label: '"Sent money by mistake" pretext' },
      { term: 'receive money', weight: 32, label: 'PIN demanded to "receive" money' },
    ],
    supportingTerms: [
      { term: 'scan', weight: 22, label: 'Scan-to-receive lie' },
      { term: 'upi_pin', weight: 26, label: 'UPI PIN requested by caller' },
      { term: 'pin', weight: 18, label: 'Secret PIN demand' },
      { term: 'upi', weight: 14, label: 'UPI payment manipulation' },
      { term: 'paise', weight: 12, label: 'Money transfer pressure' },
      { term: 'wapas', weight: 14, label: 'Fake return-money request' },
      { term: 'olx', weight: 20, label: 'Marketplace QR buyer scam' },
    ],
  },
  {
    category: 'kyc_otp_scam',
    tier: 'red',
    baseWeight: 10,
    primaryTerms: [
      { term: 'otp', weight: 38, label: 'OTP sharing demand' },
      { term: 'kyc', weight: 34, label: 'Fake KYC expiry threat' },
      { term: 'account block', weight: 36, label: 'Account freeze intimidation' },
      { term: 'cvv', weight: 42, label: 'Card CVV demand' },
    ],
    supportingTerms: [
      { term: 'expire', weight: 20, label: 'Fake expiry urgency' },
      { term: 'pan', weight: 16, label: 'PAN update pretext' },
      { term: 'aadhaar', weight: 14, label: 'Aadhaar verification pretext' },
      { term: 'sim', weight: 18, label: 'SIM block threat' },
      { term: 'bank', weight: 12, label: 'Impersonated bank caller' },
      { term: 'card', weight: 14, label: 'Debit/credit card detail ask' },
      { term: 'link', weight: 14, label: 'Phishing KYC link' },
      { term: 'batao', weight: 12, label: 'Pressuring to read code aloud' },
    ],
  },
  {
    category: 'panicked_partial_input',
    tier: 'amber',
    baseWeight: 8,
    primaryTerms: [
      { term: 'link click', weight: 40, label: 'Accidental unknown link tap' },
      { term: 'jaldbazi', weight: 28, label: 'Rushed/panicked action' },
      { term: 'ghabra', weight: 28, label: 'Caller-induced panic' },
      { term: 'dar', weight: 24, label: 'Fear / uncertainty expressed' },
    ],
    supportingTerms: [
      { term: 'link', weight: 18, label: 'Unverified SMS/WhatsApp link' },
      { term: 'anjaan', weight: 18, label: 'Unknown sender/caller' },
      { term: 'unknown', weight: 18, label: 'Unknown caller/link' },
      { term: 'galti', weight: 16, label: 'Accidental tap reported' },
      { term: 'message', weight: 10, label: 'Suspicious SMS/message' },
      { term: 'kya karu', weight: 16, label: 'Asking for urgent next step' },
    ],
  },
  {
    category: 'lottery_loan_offer',
    tier: 'amber',
    baseWeight: 8,
    primaryTerms: [
      { term: 'lottery', weight: 40, label: 'Unsolicited lottery claim' },
      { term: 'kbc', weight: 42, label: 'Fake KBC prize scam' },
      { term: 'prize', weight: 32, label: 'Surprise prize lure' },
      { term: 'cashback', weight: 28, label: 'Fake cashback lure' },
      { term: 'instant loan', weight: 32, label: 'Predatory loan offer' },
    ],
    supportingTerms: [
      { term: 'jeeta', weight: 24, label: '"You won" claim' },
      { term: 'inaam', weight: 24, label: 'Prize money hook' },
      { term: 'loan', weight: 18, label: 'Unsolicited loan call' },
      { term: 'fees', weight: 16, label: 'Processing fee trap' },
      { term: 'double', weight: 20, label: 'Double-money scheme' },
      { term: 'bonus', weight: 16, label: 'Bonus payout lure' },
    ],
  },
  {
    category: 'safe_banking_guidance',
    tier: 'green',
    baseWeight: 10,
    primaryTerms: [
      { term: 'pension', weight: 38, label: 'Pension routine query' },
      { term: 'passbook', weight: 36, label: 'Passbook check guidance' },
      { term: 'life certificate', weight: 40, label: 'Jeevan Pramaan / Life certificate query' },
      { term: 'customer care', weight: 34, label: 'Official bank helpline query' },
      { term: 'helpline', weight: 30, label: 'Official helpline guidance' },
      { term: 'official number', weight: 34, label: 'Official bank contact check' },
      { term: 'kab dalna', weight: 48, label: 'Asking when UPI PIN is needed' },
      { term: 'kab daalna', weight: 48, label: 'Asking when UPI PIN is needed' },
      { term: 'when is upi pin', weight: 48, label: 'Asking when UPI PIN is needed' },
      { term: 'when to enter upi', weight: 48, label: 'Asking when UPI PIN is needed' },
    ],
    supportingTerms: [
      { term: 'branch', weight: 20, label: 'Bank branch visit query' },
      { term: 'balance', weight: 18, label: 'Account balance check' },
      { term: 'atm', weight: 16, label: 'ATM safety query' },
      { term: 'kaise', weight: 14, label: 'How-to banking question' },
      { term: 'kya hota', weight: 14, label: 'Educational banking question' },
      { term: 'hota hai', weight: 16, label: 'Educational banking question' },
      { term: 'fd', weight: 16, label: 'Fixed Deposit query' },
      { term: 'nominee', weight: 18, label: 'Nominee update guidance' },
      { term: 'cheque', weight: 16, label: 'Cheque clearing query' },
    ],
  },
];

export function normalizeHinglishTranscript(raw: string): {
  normalized: string;
  tokens: string[];
  meaningfulTokens: string[];
} {
  let text = raw.toLowerCase();

  for (const [pattern, replacement] of SCRIPT_WORD_MAP) {
    text = text.replace(pattern, replacement);
  }

  // Collapse punctuation into spaces while keeping underscores created later
  text = text.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

  for (const [pattern, replacement] of PHONETIC_NORMALIZATIONS) {
    text = text.replace(pattern, replacement);
  }

  text = text.replace(/\s+/g, ' ').trim();
  const tokens = text ? text.split(' ') : [];
  const meaningfulTokens = tokens.filter(
    (tok) => tok.length >= 2 && !STOP_WORDS.has(tok) && !/^\d+$/.test(tok),
  );

  return { normalized: text, tokens, meaningfulTokens };
}

export function parseYesNoIntent(raw: string): 'yes' | 'no' | 'unknown' {
  const { normalized, tokens } = normalizeHinglishTranscript(raw);
  const yesWords = new Set([
    'haan', 'ha', 'han', 'ji', 'yes', 'yeah', 'yep', 'ok', 'okay', 'bhej', 'bhejo',
    'bhejde', 'karo', 'kardo', 'send', 'alert', 'zaroor', 'bilkul', 'moklo', 'theek',
  ]);
  const noWords = new Set([
    'nahi', 'na', 'no', 'nope', 'mat', 'cancel', 'rehne', 'rahne', 'stop', 'ruk',
    'ruko', 'nahin', 'nako',
  ]);

  if (/\b(?:nahi|na\s+bhej|mat\s+bhej|rehne\s+do|no\s+thanks|dont\s+send)\b/.test(normalized)) {
    return 'no';
  }
  if (/\b(?:haan|ha\s+bhej|ji\s+haan|bhej\s+do|yes\s+send)\b/.test(normalized)) {
    return 'yes';
  }

  for (const token of tokens) {
    if (noWords.has(token)) return 'no';
  }
  for (const token of tokens) {
    if (yesWords.has(token)) return 'yes';
  }
  return 'unknown';
}

function formatGuardianRef(name: string, relation: string, language: LanguageCode): string {
  const cleanName = name.trim() || 'Rohan';
  const relLower = relation.trim().toLowerCase();
  if (language === 'en-IN') {
    return `${relation || 'family member'} ${cleanName}`;
  }
  if (language === 'gujarati') {
    if (relLower === 'son') return `પુત્ર ${cleanName}`;
    if (relLower === 'daughter') return `પુત્રી ${cleanName}`;
    return `${cleanName}`;
  }
  if (relLower === 'son') return `bete ${cleanName}`;
  if (relLower === 'daughter') return `beti ${cleanName}`;
  return `${cleanName}`;
}

function getFollowUpPrompt(tier: VerdictTier, language: LanguageCode, guardianName: string, guardianRelation: string): string | undefined {
  if (tier === 'green') return undefined;
  const guardianRef = formatGuardianRef(guardianName, guardianRelation, language);
  if (language === 'en-IN') {
    return `Should I send a WhatsApp safety alert to your ${guardianRef} right now? Please say Yes or No.`;
  }
  if (language === 'gujarati') {
    return `શું હું તમારા ${guardianRef} ને અત્યારે WhatsApp એલર્ટ મોકલું? હા કે ના બોલો.`;
  }
  return `Kya main aapke ${guardianRef} ko abhi WhatsApp alert bhej doon? Haan ya Nahi bolein.`;
}

function getNoiseResult(raw: string, normalized: string, language: LanguageCode): AnalysisResult {
  const copy = {
    hinglish: {
      title: 'Awaaz Saaf Nahi Aayi',
      explanation:
        'Peeche shor thoda zyada hai ya baat adhoori rahi. Kripya ek baar phir aaram se batayein ki caller kya bol raha hai.',
      spoken:
        'Peeche shor thoda zyada hai, kripya ek baar phir aaram se batayein ki caller kya bol raha hai.',
    },
    'en-IN': {
      title: 'Background Noise Detected',
      explanation:
        'There was too much background noise or the audio was too short. Please tap the mic and calmly repeat what the caller is saying.',
      spoken:
        'There is too much background noise. Please calmly repeat what the caller is saying.',
    },
    gujarati: {
      title: 'અવાજ સ્પષ્ટ સંભળાયો નથી',
      explanation:
        'પાછળ અવાજ થોડો વધારે છે અથવા વાત અધૂરી રહી છે. કૃપા કરીને શાંતિથી ફરી જણાવો કે કોલર શું કહી રહ્યો છે.',
      spoken:
        'પાછળ અવાજ થોડો વધારે છે, કૃપા કરીને એકવાર ફરી શાંતિથી જણાવો કે કોલર શું બોલી રહ્યો છે.',
    },
  }[language];

  return {
    status: 'noise',
    title: copy.title,
    explanation: copy.explanation,
    spokenSummary: copy.spoken,
    dosAndDonts: [],
    matchedSignals: [],
    confidenceScore: 0.25,
    urgencyScore: 0,
    manipulationTriggers: [],
    normalizedTranscript: normalized,
    rawTranscript: raw,
    engineUsed: 'local',
    timestamp: new Date().toISOString(),
  };
}

const TRIGGER_PATTERNS: Array<{
  id: ManipulationTrigger['id'];
  label: string;
  severity: 'high' | 'medium';
  terms: string[];
}> = [
  {
    id: 'artificial_deadline',
    label: 'Artificial Deadline',
    severity: 'high',
    terms: ['9 baje', 'raat', 'aaj', 'tonight', 'turant', 'abhi', 'expire', 'jaldi', 'disconnect', '10 minute', 'hours'],
  },
  {
    id: 'authority_impersonation',
    label: 'Authority Impersonation',
    severity: 'high',
    terms: ['police', 'cbi', 'customs', 'trai', 'officer', 'bank', 'rbi', 'department', 'bijli', 'court', 'fedex'],
  },
  {
    id: 'credential_harvest',
    label: 'Credential/PIN Harvest',
    severity: 'high',
    terms: ['otp', 'upi_pin', 'pin', 'cvv', 'kyc', 'pan', 'aadhaar', 'card', 'account', 'password', 'batao'],
  },
  {
    id: 'remote_access_trap',
    label: 'Remote Access Trap',
    severity: 'high',
    terms: ['anydesk', 'teamviewer', 'quicksupport', 'screen share', 'apk', 'download', 'install', 'remote'],
  },
  {
    id: 'fear_intimidation',
    label: 'Fear & Isolation',
    severity: 'high',
    terms: ['arrest', 'digital arrest', 'warrant', 'drugs', 'case', 'account block', 'video call', 'dar', 'ghabra'],
  },
  {
    id: 'greed_lure',
    label: 'Greed / Prize Lure',
    severity: 'medium',
    terms: ['lottery', 'kbc', 'prize', 'jeeta', 'inaam', 'cashback', 'refund', 'double', 'bonus', 'galti se paise'],
  },
];

export function computeManipulationProfile(
  normalized: string,
  category: ScamCategory,
  tier: VerdictTier,
): { urgencyScore: number; manipulationTriggers: ManipulationTrigger[] } {
  if (tier === 'green') {
    return { urgencyScore: 10, manipulationTriggers: [] };
  }

  const triggers: ManipulationTrigger[] = [];
  for (const def of TRIGGER_PATTERNS) {
    const hits = def.terms.filter((t) => normalized.includes(t));
    if (hits.length > 0) {
      triggers.push({
        id: def.id,
        label: def.label,
        severity: def.severity,
        score: Math.min(98, 55 + hits.length * 14),
      });
    }
  }

  // Ensure category-level signature triggers appear even on concise phrasing
  if (category === 'electricity_scam' && !triggers.some((t) => t.id === 'artificial_deadline')) {
    triggers.unshift({
      id: 'artificial_deadline',
      label: 'Artificial Deadline',
      severity: 'high',
      score: 90,
    });
  }
  if (category === 'digital_arrest_scam' && !triggers.some((t) => t.id === 'authority_impersonation')) {
    triggers.unshift({
      id: 'authority_impersonation',
      label: 'Authority Impersonation',
      severity: 'high',
      score: 96,
    });
  }
  if (category === 'screen_share_apk_scam' && !triggers.some((t) => t.id === 'remote_access_trap')) {
    triggers.unshift({
      id: 'remote_access_trap',
      label: 'Remote Access Trap',
      severity: 'high',
      score: 96,
    });
  }

  const baseScore = tier === 'red' ? 78 : 44;
  const triggerBoost = Math.min(20, triggers.length * 6);
  const urgencyScore = Math.min(98, baseScore + triggerBoost);

  return { urgencyScore, manipulationTriggers: triggers.slice(0, 4) };
}

function getInterrogationPromptText(
  questionId: InterrogationQuestionId,
  language: LanguageCode,
  isSecondStep = false,
): string {
  if (questionId === 'pin_or_details') {
    if (language === 'en-IN') {
      return isSecondStep
        ? 'One more quick check — did the caller ask for your OTP, UPI PIN, or bank details? Please say Yes or No.'
        : 'Did you enter your UPI PIN, OTP, or bank details on that link? Please say Yes or No.';
    }
    if (language === 'gujarati') {
      return isSecondStep
        ? 'એક વધુ પ્રશ્ન — શું કોલરે તમારી પાસે OTP, UPI PIN કે બેંક વિગતો માંગી છે? હા કે ના બોલો.'
        : 'શું તમે તે લિંક પર તમારો UPI PIN કે બેંક વિગતો નાખી છે? હા કે ના બોલો.';
    }
    return isSecondStep
      ? 'Ek aur sawaal — kya caller ne aapse koi OTP, UPI PIN ya bank details maangi hain? Haan ya na bolein.'
      : 'Kya aapne us link par apna UPI PIN ya bank details daali hain? Haan ya na bolein.';
  }

  if (language === 'en-IN') {
    return isSecondStep
      ? 'Good. One more quick question — did the caller ask you to install AnyDesk, QuickSupport, or any app? Please say Yes or No.'
      : 'Did the caller ask you to install AnyDesk, QuickSupport, or any remote app? Please say Yes or No.';
  }
  if (language === 'gujarati') {
    return isSecondStep
      ? 'સરસ. એક વધુ પ્રશ્ન — શું કોલરે તમને AnyDesk, QuickSupport કે કોઈ એપ ઇન્સ્ટોલ કરવાનું કહ્યું છે? હા કે ના બોલો.'
      : 'શું કોલરે તમને AnyDesk, QuickSupport કે કોઈ એપ ઇન્સ્ટોલ કરવાનું કહ્યું છે? હા કે ના બોલો.';
  }
  return isSecondStep
    ? 'Achha hai. Ek aur sawaal — kya caller ne AnyDesk, QuickSupport ya koi app install karne ko kaha hai? Haan ya na bolein.'
    : 'Kya caller ne AnyDesk ya QuickSupport app install karne ko kaha hai? Haan ya na bolein.';
}

function getLocalizedCategoryCopy(
  category: ScamCategory,
  normalized: string,
  language: LanguageCode,
): LocalizedCategoryCopy {
  if (category === 'electricity_scam') {
    if (language === 'en-IN') {
      return {
        categoryTag: 'Electricity / Utility Disconnection Scam',
        title: 'KHATRA — Fraud Alert',
        explanation:
          'This is a classic fake electricity disconnection scam. Real power boards never ask you to update bills over a phone link or threaten 9 PM disconnection.',
        spokenSummary:
          'Khatra! This is an electricity bill fraud call. Do not click any link or pay money. Your power will not be cut tonight.',
        dosAndDonts: [
          { type: 'dont', text: 'Do NOT click any WhatsApp/SMS payment link or download an app.' },
          { type: 'dont', text: 'Do NOT pay ₹10 or share OTP to "update" your meter.' },
          { type: 'do', text: 'Hang up immediately and check your official electricity board app or paper bill.' },
        ],
        helplineNote: 'If money was deducted, call National Cyber Crime Helpline 1930 immediately.',
      };
    }
    if (language === 'gujarati') {
      return {
        categoryTag: 'વીજળી બિલ / મીટર કપાત ફ્રોડ',
        title: 'ખતરો — ફ્રોડ એલર્ટ',
        explanation:
          'આ નકલી વીજળી બિલ ફ્રોડ કોલ છે. કોઈ પણ સરકારી વીજ કંપની ફોન પર લિંક મોકલીને રાત્રે મીટર કાપવાની ધમકી આપતી નથી.',
        spokenSummary:
          'ખતરો! આ નકલી વીજળી બિલ ફ્રોડ છે. કોઈ લિંક પર ક્લિક ના કરો અને પૈસા ના મોકલો. તમારું મીટર નહીં કપાય.',
        dosAndDonts: [
          { type: 'dont', text: 'કોઈ પણ લિંક પર ક્લિક ના કરો અને OTP કે PIN ના આપો.' },
          { type: 'dont', text: 'મીટર અપડેટ માટે ₹10 કે કોઈ ટોકન પેમેન્ટ ના કરો.' },
          { type: 'do', text: 'તરત ફોન કાપો અને તમારા ઓફિશિયલ વીજ બિલ કે પરિવાર પાસેથી ખાતરી કરો.' },
        ],
        helplineNote: 'જો પૈસા કપાયા હોય તો તરત સાયબર હેલ્પલાઇન 1930 પર કોલ કરો.',
      };
    }
    return {
      categoryTag: 'Bijli / Utility Disconnection Scam',
      title: 'KHATRA — Fraud Alert',
      explanation:
        'Yeh ek nakli bijli bill fraud call hai. Asli bijli vibhag kabhi phone par link bhej kar raat mein meter kaatne ki dhamki nahi deta.',
      spokenSummary:
        'Savdhaan! Yeh nakli bijli bill fraud call hai. Bilkul ghabrayein nahi, aapka meter nahi katega. Kisi link par click na karein aur phone kaat dein.',
      dosAndDonts: [
        { type: 'dont', text: 'Bheje gaye kisi bhi SMS/WhatsApp link par click na karein.' },
        { type: 'dont', text: 'Meter update ke naam par ₹10 ya OTP kisi ko na dein.' },
        { type: 'do', text: 'Phone kaat dein aur apne asli bijli bill ya parivaar se check karein.' },
      ],
      helplineNote: 'Agar paise kat gaye hon toh turant 1930 Cyber Crime Helpline par call karein.',
    };
  }

  if (category === 'digital_arrest_scam') {
    if (language === 'en-IN') {
      return {
        categoryTag: 'Digital Arrest / Fake Police & Parcel Scam',
        title: 'KHATRA — Fraud Alert',
        explanation:
          'This is a "Digital Arrest" scam using fake Police, CBI, or Customs parcel threats. Indian law enforcement never conducts arrests or demands money over video calls.',
        spokenSummary:
          'Danger! This is a fake Police or Digital Arrest scam. Police never arrest anyone on video call. Cut the call immediately and do not transfer any money.',
        dosAndDonts: [
          { type: 'dont', text: 'Do NOT stay on the video call or share Aadhaar, PAN, or bank balances.' },
          { type: 'dont', text: 'Do NOT transfer money for "bail", "verification", or "RBI safe account".' },
          { type: 'do', text: 'Disconnect the call immediately and speak to your family or local police station.' },
        ],
        helplineNote: 'Report fake Police/CBI intimidation immediately at 1930 or cybercrime.gov.in.',
      };
    }
    if (language === 'gujarati') {
      return {
        categoryTag: 'ડિજિટલ અરેસ્ટ / નકલી પોલીસ પાર્સલ ફ્રોડ',
        title: 'ખતરો — ફ્રોડ એલર્ટ',
        explanation:
          'આ નકલી પોલીસ, CBI કે કસ્ટમ્સ પાર્સલના નામે "ડિજિટલ અરેસ્ટ" ફ્રોડ છે. ભારતીય પોલીસ ક્યારેય વીડિયો કોલ પર ધરપકડ કે પૈસાની માંગણી કરતી નથી.',
        spokenSummary:
          'ખતરો! આ નકલી પોલીસ અને ડિજિટલ અરેસ્ટ ફ્રોડ છે. પોલીસ ક્યારેય વીડિયો કોલ પર પૈસા માંગતી નથી. તરત ફોન કાપી નાખો.',
        dosAndDonts: [
          { type: 'dont', text: 'વીડિયો કોલ પર ચાલુ ના રહો અને આધાર કે બેંકની વિગતો ના આપો.' },
          { type: 'dont', text: '"વેરિફિકેશન" કે "કેસ બંધ કરવા" માટે એક પણ રૂપિયો ટ્રાન્સફર ના કરો.' },
          { type: 'do', text: 'તરત કોલ કાપો અને ઘરના સભ્ય સાથે વાત કરો.' },
        ],
        helplineNote: 'નકલી પોલીસ કોલની ફરિયાદ માટે 1930 સાયબર હેલ્પલાઇન પર કોલ કરો.',
      };
    }
    return {
      categoryTag: 'Digital Arrest / Fake Police & Parcel Scam',
      title: 'KHATRA — Fraud Alert',
      explanation:
        'Yeh fake Police, CBI ya Customs parcel ke naam par "Digital Arrest" fraud hai. Asli police kabhi video call par giraftari nahi karti aur na hi paisa maangti hai.',
      spokenSummary:
        'Khatra! Yeh nakli police aur digital arrest fraud hai. Asli police kabhi video call par arrest nahi karti. Turant video call kaat dein aur ek rupaya bhi transfer na karein.',
      dosAndDonts: [
        { type: 'dont', text: 'Video call par bilkul na baithein aur Aadhaar ya bank balance na batayein.' },
        { type: 'dont', text: '"Verification" ya "RBI safe account" ke naam par paisa transfer na karein.' },
        { type: 'do', text: 'Turant call disconnect karein aur parivaar ya nazdeeki police station se baat karein.' },
      ],
      helplineNote: 'Dhamki wale call ki shikayat turant 1930 Helpline par karein.',
    };
  }

  if (category === 'screen_share_apk_scam') {
    if (language === 'en-IN') {
      return {
        categoryTag: 'Screen-Share / Malicious APK Scam',
        title: 'KHATRA — Fraud Alert',
        explanation:
          'Installing remote-control apps like AnyDesk, TeamViewer, or an APK file lets fraudsters see your screen and steal your OTPs and bank money.',
        spokenSummary:
          'Danger! Never download AnyDesk, QuickSupport, or any APK file from a caller. They will take control of your phone. Hang up right now.',
        dosAndDonts: [
          { type: 'dont', text: 'Do NOT install AnyDesk, TeamViewer, QuickSupport, or WhatsApp APK files.' },
          { type: 'dont', text: 'Do NOT share the 9-digit screen code if already opened.' },
          { type: 'do', text: 'Uninstall the app immediately and turn off Wi-Fi/mobile data if already installed.' },
        ],
        helplineNote: 'If you shared screen access, call 1930 and your bank right away.',
      };
    }
    if (language === 'gujarati') {
      return {
        categoryTag: 'સ્ક્રીન-શેર / નકલી APK એપ ફ્રોડ',
        title: 'ખતરો — ફ્રોડ એલર્ટ',
        explanation:
          'AnyDesk, QuickSupport કે કોઈ APK ફાઇલ ડાઉનલોડ કરવાથી ફ્રોડ કરનાર તમારા ફોનની સ્ક્રીન જોઈને બેંક ખાતું ખાલી કરી શકે છે.',
        spokenSummary:
          'ખતરો! કોલરના કહેવાથી AnyDesk કે કોઈ APK એપ ડાઉનલોડ ના કરો. આનાથી તમારો ફોન હેક થઈ શકે છે. તરત ફોન કાપો.',
        dosAndDonts: [
          { type: 'dont', text: 'AnyDesk, TeamViewer કે WhatsApp પર આવેલી APK ફાઇલ ઇન્સ્ટોલ ના કરો.' },
          { type: 'dont', text: 'ફોન સ્ક્રીનનો કોઈ કોડ સામેની વ્યક્તિને ના જણાવો.' },
          { type: 'do', text: 'જો એપ ડાઉનલોડ થઈ ગઈ હોય તો તરત ડિલીટ કરો અને ઇન્ટરનેટ બંધ કરો.' },
        ],
        helplineNote: 'કોઈ શંકાસ્પદ એપ ઇન્સ્ટોલ થઈ હોય તો 1930 પર તરત જાણ કરો.',
      };
    }
    return {
      categoryTag: 'Screen-Share / Malicious APK Scam',
      title: 'KHATRA — Fraud Alert',
      explanation:
        'AnyDesk, QuickSupport ya kisi APK file ko install karne se thug aapke phone ki screen dekh kar bank aur OTP chura lete hain. Koi bhi bank aise app download karne ko nahi kehta.',
      spokenSummary:
        'Khatra! Caller ke kehne par AnyDesk, TeamViewer ya koi bhi APK app download na karein. Isse woh aapka phone control kar lenge. Turant phone kaat dein.',
      dosAndDonts: [
        { type: 'dont', text: 'AnyDesk, QuickSupport ya WhatsApp par bheji APK file install na karein.' },
        { type: 'dont', text: 'Screen par dikhne wala 9-digit code kisi ko na batayein.' },
        { type: 'do', text: 'Agar app download ho gaya hai toh turant uninstall karein aur mobile data band karein.' },
      ],
      helplineNote: 'Screen share hone par turant 1930 aur apne bank ko call karein.',
    };
  }

  if (category === 'upi_qr_trap') {
    if (language === 'en-IN') {
      return {
        categoryTag: 'UPI Collect / QR Receive Money Trap',
        title: 'KHATRA — Fraud Alert',
        explanation:
          'You NEVER scan a QR code or enter your UPI PIN to receive money — UPI PIN only sends money out of your account. This caller is trying to steal from you.',
        spokenSummary:
          'Danger! You never enter your UPI PIN or scan a QR code to receive money. Doing this will deduct money from your account. Decline and hang up.',
        dosAndDonts: [
          { type: 'dont', text: 'Do NOT scan any QR code or enter your UPI PIN to "receive" or "return" money.' },
          { type: 'dont', text: 'Do NOT approve unknown UPI Collect payment requests.' },
          { type: 'do', text: 'Tap Decline on the payment popup and check your bank passbook directly.' },
        ],
        helplineNote: 'If you already entered your UPI PIN, call 1930 within the golden hour.',
      };
    }
    if (language === 'gujarati') {
      return {
        categoryTag: 'UPI PIN / QR કોડ ફ્રોડ જાળ',
        title: 'ખતરો — ફ્રોડ એલર્ટ',
        explanation:
          'પૈસા મેળવવા માટે ક્યારેય QR કોડ સ્કેન કરવાનો કે UPI PIN નાખવાનો હોતો નથી. UPI PIN નાખવાથી ખાતામાંથી પૈસા કપાય છે, આવતા નથી.',
        spokenSummary:
          'ખતરો! પૈસા લેવા માટે ક્યારેય QR કોડ સ્કેન ના કરો અને UPI PIN ના નાખો. PIN નાખવાથી તમારા ખાતામાંથી પૈસા કપાઈ જશે.',
        dosAndDonts: [
          { type: 'dont', text: 'પૈસા લેવા કે "ભૂલથી આવેલા પૈસા પાછા આપવા" માટે UPI PIN ના નાખો.' },
          { type: 'dont', text: 'અજાણી UPI Collect વિનંતી સ્વીકારશો નહીં.' },
          { type: 'do', text: 'રિક્વેસ્ટ Decline કરો અને ફોન કાપી નાખો.' },
        ],
        helplineNote: 'જો PIN નંખાઈ ગયો હોય તો તરત 1930 પર કોલ કરો.',
      };
    }
    return {
      categoryTag: 'UPI Collect / QR Receive Money Trap',
      title: 'KHATRA — Fraud Alert',
      explanation:
        'Paise lene ke liye kabhi QR scan nahi kiya jata aur na hi UPI PIN daala jata hai. UPI PIN daalne se hamesha aapke khate se paise kat-te hain, aate nahi hain.',
      spokenSummary:
        'Khatra! Paise receive karne ke liye kabhi QR scan nahi karte aur UPI PIN nahi daalte. Yeh dhokha hai, aapke account se paise kat jayenge. Turant decline karein.',
      dosAndDonts: [
        { type: 'dont', text: 'Paise paane ya "galti se aaye paise wapas karne" ke liye UPI PIN na daalein.' },
        { type: 'dont', text: 'Kisi anjaan UPI Collect request par Pay button na dabayein.' },
        { type: 'do', text: 'Request ko Decline karein aur apni official passbook mein balance check karein.' },
      ],
      helplineNote: 'Agar UPI PIN daal diya hai toh turant 1930 helpline par call karein.',
    };
  }

  if (category === 'kyc_otp_scam') {
    if (language === 'en-IN') {
      return {
        categoryTag: 'Fake Bank KYC / OTP Fraud',
        title: 'KHATRA — Fraud Alert',
        explanation:
          'Banks never call asking for your OTP, CVV, or KYC update over the phone to stop an account block. Sharing this code gives scammers instant access to your money.',
        spokenSummary:
          'Danger! This is a fake bank KYC scam. Your bank never asks for OTP or card details over a phone call. Hang up immediately.',
        dosAndDonts: [
          { type: 'dont', text: 'Do NOT share any OTP, PIN, CVV, or Aadhaar/PAN photo on call or WhatsApp.' },
          { type: 'dont', text: 'Do NOT panic if they claim your bank account or SIM will block today.' },
          { type: 'do', text: 'Visit your local bank branch directly if you actually need a KYC check.' },
        ],
        helplineNote: 'Call 1930 and your bank official helpline immediately if you shared an OTP.',
      };
    }
    if (language === 'gujarati') {
      return {
        categoryTag: 'નકલી બેંક KYC / OTP ફ્રોડ',
        title: 'ખતરો — ફ્રોડ એલર્ટ',
        explanation:
          'કોઈ પણ બેંક ખાતું બંધ થવાની ધમકી આપીને ફોન પર OTP, CVV કે KYC માંગતી નથી. OTP આપવાથી ખાતામાંથી પૈસા ઉપડી શકે છે.',
        spokenSummary:
          'ખતરો! આ નકલી બેંક KYC ફ્રોડ છે. બેંક ક્યારેય ફોન પર OTP કે કાર્ડ નંબર માંગતી નથી. તરત ફોન કાપો.',
        dosAndDonts: [
          { type: 'dont', text: 'ફોન પર કોઈને OTP, CVV કે કાર્ડની વિગતો બિલકુલ ના આપો.' },
          { type: 'dont', text: 'ખાતું કે સિમ કાર્ડ બંધ થવાની ધમકીથી ગભરાશો નહીં.' },
          { type: 'do', text: 'KYC જરૂરી હોય તો સીધા તમારી બેંકની શાખામાં જઈને તપાસ કરો.' },
        ],
        helplineNote: 'જો OTP અપાઈ ગયો હોય તો તરત 1930 પર કોલ કરો.',
      };
    }
    return {
      categoryTag: 'Fake Bank KYC / OTP Fraud',
      title: 'KHATRA — Fraud Alert',
      explanation:
        'Asli bank kabhi phone par account band hone ka dar dikha kar OTP, CVV ya KYC update nahi maangta. OTP batane se turant aapke khate se paise nikal sakte hain.',
      spokenSummary:
        'Khatra! Yeh nakli bank KYC fraud hai. Bank kabhi bhi phone par OTP nahi maangta. Ghabrayein nahi, aapka khata band nahi hoga. Turant phone kaat dein.',
      dosAndDonts: [
        { type: 'dont', text: 'Phone par kisi ko bhi OTP, PIN, CVV ya card number na batayein.' },
        { type: 'dont', text: 'Account ya SIM block hone ki dhamki par bharosa na karein.' },
        { type: 'do', text: 'Zaroorat ho toh khud apni bank branch jaakar KYC check karwayein.' },
      ],
      helplineNote: 'Galti se OTP bata diya ho toh turant 1930 par call karein.',
    };
  }

  if (category === 'panicked_partial_input') {
    if (language === 'en-IN') {
      return {
        categoryTag: 'Suspicious Link / Urgent Check',
        title: 'SAVDHAAN — Verify First',
        explanation:
          'Take a deep breath — simply tapping an unknown link does not steal money on its own unless you entered a PIN, OTP, or installed an app.',
        spokenSummary:
          'Please stay calm. Have you entered your UPI PIN, OTP, or bank details on that link? Please say Yes or No.',
        clarifyingQuestion:
          'Did you enter your UPI PIN, OTP, or bank details on that link? Say Yes or No.',
        dosAndDonts: [
          { type: 'dont', text: 'Do NOT enter any PIN, password, or bank details on the opened page.' },
          { type: 'dont', text: 'Do NOT download or install any file if the link prompts you.' },
          { type: 'do', text: 'Close the browser tab immediately and answer my question below.' },
        ],
      };
    }
    if (language === 'gujarati') {
      return {
        categoryTag: 'શંકાસ્પદ લિંક / તાત્કાલિક તપાસ',
        title: 'સાવધાન — પહેલા તપાસ કરો',
        explanation:
          'ગભરાશો નહીં — માત્ર અજાણી લિંક દબાઈ જવાથી પૈસા કપાતા નથી, જ્યાં સુધી તમે તેમાં UPI PIN, OTP કે બેંક વિગતો ના નાખી હોય.',
        spokenSummary:
          'શાંત રહો, ગભરાશો નહીં. શું તમે તે લિંક પર તમારો UPI PIN કે બેંક વિગતો નાખી છે? હા કે ના બોલો.',
        clarifyingQuestion:
          'શું તમે તે લિંક પર તમારો UPI PIN કે બેંક વિગતો નાખી છે? હા કે ના બોલો.',
        dosAndDonts: [
          { type: 'dont', text: 'ખુલેલા પેજ પર કોઈ PIN, OTP કે બેંક વિગતો ના નાખો.' },
          { type: 'dont', text: 'કોઈ ફાઇલ કે એપ ડાઉનલોડ કરવાનું કહે તો તરત બંધ કરો.' },
          { type: 'do', text: 'તરત બ્રાઉઝર બંધ કરો અને નીચેના પ્રશ્નનો જવાબ આપો.' },
        ],
      };
    }
    return {
      categoryTag: 'Suspicious Link / Urgent Check',
      title: 'SAVDHAAN — Pehle Verify Karein',
      explanation:
        'Bilkul ghabrayein nahi — sirf anjaan link dab jaane se apne aap paise nahi kat-te, jab tak aapne usmein PIN, OTP ya details na daali hon.',
      spokenSummary:
        'Aaram se saans lein, ghabrayein nahi. Kya aapne us link par apna UPI PIN ya bank details daali hain? Haan ya na bolein.',
      clarifyingQuestion:
        'Kya aapne us link par apna UPI PIN ya bank details daali hain? Haan ya na bolein.',
      dosAndDonts: [
        { type: 'dont', text: 'Khule hue page par koi bhi UPI PIN, OTP ya card detail na daalein.' },
        { type: 'dont', text: 'Agar koi file ya app download hone lage toh use install na karein.' },
        { type: 'do', text: 'Browser tab band karein aur neeche diye sawaal ka jawaab dein.' },
      ],
    };
  }

  if (category === 'lottery_loan_offer') {
    if (language === 'en-IN') {
      return {
        categoryTag: 'Lottery / Cashback / Unsolicited Loan Offer',
        title: 'SAVDHAAN — Pehle Verify Karein',
        explanation:
          'Unsolicited KBC prizes, lottery wins, cashback links, or instant loans asking for an upfront "processing fee" are almost always scams.',
        spokenSummary:
          'Be careful! Free lottery prizes, cashback links, or instant loan offers on calls are usually traps. Never pay any fee to claim a prize.',
        dosAndDonts: [
          { type: 'dont', text: 'Do NOT pay any "tax", "registration", or "processing fee" to claim a prize.' },
          { type: 'dont', text: 'Do NOT share Aadhaar or bank details for unknown loan messages.' },
          { type: 'do', text: 'Check with your family or visit your bank branch if you genuinely need a loan.' },
        ],
      };
    }
    if (language === 'gujarati') {
      return {
        categoryTag: 'લોટરી / કેશબેક / લોન ઓફર ચેતવણી',
        title: 'સાવધાન — પહેલા તપાસ કરો',
        explanation:
          'ફોન કે WhatsApp પર આવતી મફત લોટરી, KBC ઇનામ, કેશબેક કે તાત્કાલિક લોનની ઓફરો મોટાભાગે છેતરપિંડી હોય છે.',
        spokenSummary:
          'સાવધાન રહો! ફોન પર આવતા મફત ઇનામ કે લોનની ઓફરમાં ક્યારેય ફી કે બેંક વિગતો ના આપશો. પહેલા પરિવારને પૂછો.',
        dosAndDonts: [
          { type: 'dont', text: 'ઇનામ મેળવવા માટે કોઈ "પ્રોસેસિંગ ફી" કે ટેક્સ ના ચૂકવો.' },
          { type: 'dont', text: 'અજાણી લોન એપમાં આધાર કે ફોટો અપલોડ ના કરો.' },
          { type: 'do', text: 'લોનની જરૂર હોય તો સીધા તમારી બેંકની શાખામાં જાઓ.' },
        ],
      };
    }
    return {
      categoryTag: 'Lottery / Cashback / Loan Offer Caution',
      title: 'SAVDHAAN — Pehle Verify Karein',
      explanation:
        'Anjaan call ya WhatsApp par aane wali lottery, KBC inaam, cashback ya bina kagaz instant loan ki baatein aksar dhokhadhadi hoti hain.',
      spokenSummary:
        'Savdhaan rahein! Muft lottery, cashback ya bina jaanch ke loan offer par bharosa na karein. Inaam paane ke liye kabhi koi fee na dein.',
      dosAndDonts: [
        { type: 'dont', text: 'Inaam ya cashback paane ke liye koi "processing fee" ya tax na bhejein.' },
        { type: 'dont', text: 'Anjaan loan message par Aadhaar, PAN ya selfie upload na karein.' },
        { type: 'do', text: 'Pehle apne parivaar se poochein ya asli bank branch se jaankari lein.' },
      ],
    };
  }

  if (category === 'safe_banking_guidance') {
    const isUpiQuestion = /\b(?:upi|upi_pin|pin)\b/.test(normalized);
    const isHelplineQuestion = /\b(?:customer care|helpline|official number)\b/.test(normalized);

    if (language === 'en-IN') {
      const explanation = isUpiQuestion
        ? 'You ONLY enter your UPI PIN when sending money out or checking your own balance inside your UPI app. You NEVER enter a PIN to receive money.'
        : isHelplineQuestion
          ? 'Always get your bank customer care number from the back of your debit card, your printed passbook, or your bank branch — never from Google search ads.'
          : 'This is a safe routine banking question. You can check your pension and passbook at your bank branch, bank ATM, or your bank’s official mobile passbook app.';
      return {
        categoryTag: 'Safe Everyday Banking Guidance',
        title: 'SURAKSHIT — Safe Routine Query',
        explanation,
        spokenSummary: explanation,
        dosAndDonts: [
          { type: 'do', text: 'Use your printed passbook, official bank app, or branch counter for pension & balance checks.' },
          { type: 'do', text: 'Find official helpline numbers only on the back of your bank card or passbook.' },
          { type: 'dont', text: 'Never search "bank customer care" on random websites or share your PIN to receive money.' },
        ],
      };
    }
    if (language === 'gujarati') {
      const explanation = isUpiQuestion
        ? 'UPI PIN ફક્ત પૈસા મોકલતી વખતે કે તમારું બેલેન્સ ચેક કરતી વખતે જ નાખવાનો હોય છે. પૈસા મેળવવા માટે ક્યારેય PIN નાખવો પડતો નથી.'
        : isHelplineQuestion
          ? 'બેંકનો સાચો કસ્ટમર કેર નંબર હંમેશા તમારી પાસબુક કે ATM કાર્ડની પાછળથી જ લો, Google પરથી અજાણ્યા નંબર ના લગાવો.'
          : 'આ સામાન્ય અને સુરક્ષિત બેંકિંગ પ્રશ્ન છે. તમે તમારી બેંકની શાખા, ATM અથવા ઓફિશિયલ પાસબુક એપ પરથી પેન્શન અને ખાતાની વિગત જોઈ શકો છો.';
      return {
        categoryTag: 'સુરક્ષિત દૈનિક બેંકિંગ માર્ગદર્શન',
        title: 'સુરક્ષિત — સલામત પ્રશ્ન',
        explanation,
        spokenSummary: explanation,
        dosAndDonts: [
          { type: 'do', text: 'પેન્શન અને પાસબુક ચેક કરવા બેંક શાખા અથવા ઓફિશિયલ બેંક એપ વાપરો.' },
          { type: 'do', text: 'કસ્ટમર કેર નંબર હંમેશા ATM કાર્ડ કે પાસબુક પાછળથી જ જુઓ.' },
          { type: 'dont', text: 'Google પરથી મળેલા અજાણ્યા હેલ્પલાઇન નંબર પર ક્યારેય OTP ના આપો.' },
        ],
      };
    }
    const explanation = isUpiQuestion
      ? 'UPI PIN sirf tab daalna hota hai jab aap kisi ko paise bhej rahe hon ya khud apna balance check kar rahe hon. Paise receive karne ke liye kabhi PIN nahi daala jata.'
      : isHelplineQuestion
        ? 'Apne bank ka asli customer care number hamesha apni passbook ya ATM card ke peeche se hi dekhein — Google par search karke mile number par bharosa na karein.'
        : 'Yeh ek surakshit aur aam banking sawaal hai. Aap apna pension aur passbook record apni bank branch, ATM, ya bank ki official mobile app se aaram se dekh sakte hain.';
    return {
      categoryTag: 'Safe Everyday Banking Guidance',
      title: 'SURAKSHIT — Safe Routine Query',
      explanation,
      spokenSummary: explanation,
      dosAndDonts: [
        { type: 'do', text: 'Pension aur passbook check karne ke liye apni bank branch ya official app ka istemal karein.' },
        { type: 'do', text: 'Asli customer care number sirf apni passbook ya ATM card ke peeche se lein.' },
        { type: 'dont', text: 'Google search ke anjaan helpline number par kabhi OTP ya PIN na batayein.' },
      ],
    };
  }

  // Fallback ambiguous caution
  if (language === 'en-IN') {
    return {
      categoryTag: 'Unknown Caller Caution',
      title: 'SAVDHAAN — Verify First',
      explanation:
        'We could not confirm this caller as safe. Never share personal, bank, or OTP details with an unverified caller before checking with your family.',
      spokenSummary:
        'Be careful! If you do not recognize this caller, do not share any personal or bank details. Speak to your family first.',
      dosAndDonts: [
        { type: 'dont', text: 'Do NOT share OTP, PIN, Aadhaar, or bank details with unknown callers.' },
        { type: 'dont', text: 'Do NOT act in a hurry even if the caller sounds urgent.' },
        { type: 'do', text: 'Hang up and confirm with your trusted family member first.' },
      ],
    };
  }
  if (language === 'gujarati') {
    return {
      categoryTag: 'અજાણ્યા કોલરની સાવચેતી',
      title: 'સાવધાન — પહેલા તપાસ કરો',
      explanation:
        'આ કોલ સુરક્ષિત છે કે નહીં તેની ખાતરી થઈ નથી. કોઈ પણ બેંક, OTP કે અંગત માહિતી આપતા પહેલા પરિવારના સભ્યને પૂછો.',
      spokenSummary:
        'સાવધાન રહો! અજાણ્યા કોલરને કોઈ બેંક વિગત કે OTP ના આપો. પહેલા પરિવાર સાથે વાત કરો.',
      dosAndDonts: [
        { type: 'dont', text: 'અજાણ્યા કોલરને OTP, PIN કે આધાર નંબર ના આપો.' },
        { type: 'dont', text: 'કોલર ઉતાવળ કરાવે તો પણ જલ્દીમાં નિર્ણય ના લો.' },
        { type: 'do', text: 'ફોન મૂકીને તમારા વિશ્વાસુ પરિવારજનને પૂછો.' },
      ],
    };
  }
  return {
    categoryTag: 'Unknown Caller Caution',
    title: 'SAVDHAAN — Pehle Verify Karein',
    explanation:
      'Yeh call poori tarah surakshit hai ya nahi, iski pushti nahi ho saki. Bina parivaar se pooche kisi anjaan vyakti ko bank ya OTP ki jaankari na dein.',
    spokenSummary:
      'Savdhaan rahein! Kisi anjaan caller ko jaldbazi mein koi bank detail ya OTP na batayein. Pehle apne parivaar se baat karein.',
    dosAndDonts: [
      { type: 'dont', text: 'Anjaan caller ko OTP, PIN, Aadhaar ya khate ki jaankari na dein.' },
      { type: 'dont', text: 'Caller kitni bhi jaldbazi dikhaye, turant paisa transfer na karein.' },
      { type: 'do', text: 'Phone rakh kar pehle apne vishwaspaatra parivaar wale se salah lein.' },
    ],
  };
}

export function escalateClarificationAnswer(
  answer: 'yes' | 'no',
  originalTranscript: string,
  language: LanguageCode = 'hinglish',
  guardianName = 'Rohan',
  guardianRelation = 'Son',
): AnalysisResult {
  const { normalized } = normalizeHinglishTranscript(originalTranscript);

  if (answer === 'yes') {
    const copy = {
      hinglish: {
        categoryTag: 'Urgent Action — Details Shared on Link',
        title: 'KHATRA — Turant Action Lein!',
        explanation:
          'Agar aapne link par PIN, OTP ya bank details daali hain toh turant National Cyber Crime Helpline 1930 par call karein aur apne bank se account/UPI freeze karwayein.',
        spokenSummary:
          'Turant savdhaan ho jayein! 1930 helpline par abhi call karein aur apne bank ko khata freeze karne ko bolein. Main aapke parivaar ko alert bhej sakta hoon.',
        dosAndDonts: [
          { type: 'do' as const, text: 'Turant 1930 Cyber Crime Helpline par call karein (golden hour mein paise bach sakte hain).' },
          { type: 'do' as const, text: 'Apne bank ke official number par call karke UPI aur net banking temporary block karwayein.' },
          { type: 'dont' as const, text: 'Us link ya caller ke dobara aane wale kisi bhi call par bharosa na karein.' },
        ],
        helplineNote: 'Emergency: Dial 1930 immediately & notify your family guardian below.',
      },
      'en-IN': {
        categoryTag: 'Urgent Action — Details Shared on Link',
        title: 'KHATRA — Take Immediate Action!',
        explanation:
          'Because you entered your PIN or bank details, call the National Cyber Crime Helpline 1930 right now and ask your bank to freeze your UPI/card immediately.',
        spokenSummary:
          'Please act immediately! Dial 1930 right now and call your bank to block your card and UPI. Let me alert your family guardian.',
        dosAndDonts: [
          { type: 'do' as const, text: 'Call 1930 Cyber Crime Helpline immediately to lock fraudulent transfers.' },
          { type: 'do' as const, text: 'Call your bank branch or card-back helpline to freeze UPI/debit card.' },
          { type: 'dont' as const, text: 'Do NOT talk to the scammer again even if they promise a refund.' },
        ],
        helplineNote: 'Emergency: Dial 1930 immediately & send the WhatsApp alert below.',
      },
      gujarati: {
        categoryTag: 'તાત્કાલિક પગલાં — લિંક પર વિગતો નાખી છે',
        title: 'ખતરો — તરત પગલાં લો!',
        explanation:
          'તમે લિંક પર PIN કે બેંક વિગતો નાખી હોવાથી, તરત સાયબર ક્રાઇમ હેલ્પલાઇન 1930 પર કોલ કરો અને બેંકમાં ખાતું/UPI ફ્રીઝ કરાવો.',
        spokenSummary:
          'તરત પગલાં લો! હમણાં જ 1930 હેલ્પલાઇન પર કોલ કરો અને બેંકને તમારું ખાતું બ્લોક કરવા કહો.',
        dosAndDonts: [
          { type: 'do' as const, text: 'તરત 1930 સાયબર હેલ્પલાઇન પર કોલ કરીને ફરિયાદ નોંધાવો.' },
          { type: 'do' as const, text: 'બેંકને કોલ કરીને UPI અને ડેબિટ કાર્ડ અસ્થાયી રૂપે બ્લોક કરાવો.' },
          { type: 'dont' as const, text: 'ઠગના ફરી આવતા કોલ પર બિલકુલ વિશ્વાસ ના કરો.' },
        ],
        helplineNote: 'ઈમરજન્સી: તરત 1930 ડાયલ કરો અને પરિવારને એલર્ટ મોકલો.',
      },
    }[language];

    return {
      status: 'verdict',
      tier: 'red',
      category: 'kyc_otp_scam',
      categoryTag: copy.categoryTag,
      title: copy.title,
      explanation: copy.explanation,
      spokenSummary: copy.spokenSummary,
      dosAndDonts: copy.dosAndDonts,
      followUpPrompt: getFollowUpPrompt('red', language, guardianName, guardianRelation),
      helplineNote: copy.helplineNote,
      matchedSignals: ['Details/PIN entered on unverified link'],
      confidenceScore: 0.98,
      urgencyScore: 98,
      manipulationTriggers: [
        {
          id: 'credential_harvest',
          label: 'Credential/PIN Harvest',
          severity: 'high',
          score: 98,
        },
        {
          id: 'artificial_deadline',
          label: 'Immediate 1930 Action Needed',
          severity: 'high',
          score: 92,
        },
      ],
      normalizedTranscript: normalized,
      rawTranscript: originalTranscript,
      engineUsed: 'local',
      timestamp: new Date().toISOString(),
    };
  }

  const safeRecovery = {
    hinglish: {
      categoryTag: 'Safe — No PIN or Details Shared',
      title: 'SURAKSHIT — Aap Safe Hain',
      explanation:
        'Bahut badhiya! Agar aapne koi UPI PIN, OTP ya bank detail nahi daali aur koi app install nahi kiya, toh aapka paisa bilkul surakshit hai.',
      spokenSummary:
        'Chinta na karein, aap bilkul surakshit hain. Sirf link khulne se paise nahi kat-te. Browser band kar dein aur woh message delete kar dein.',
      dosAndDonts: [
        { type: 'do' as const, text: 'Woh browser page turant band karein aur SMS/WhatsApp message delete kar dein.' },
        { type: 'do' as const, text: 'Check kar lein ki phone mein koi anjaan app download toh nahi hua.' },
        { type: 'dont' as const, text: 'Future mein kisi bhi anjaan link par click karne se bachein.' },
      ],
    },
    'en-IN': {
      categoryTag: 'Safe — No PIN or Details Shared',
      title: 'SURAKSHIT — You Are Safe',
      explanation:
        'Good news! Since you did not enter any PIN, OTP, or bank details and did not install an app, your money remains safe.',
      spokenSummary:
        'Do not worry, you are safe. Simply close the browser tab, delete the message, and make sure no unknown app was installed.',
      dosAndDonts: [
        { type: 'do' as const, text: 'Close the browser tab and delete the suspicious message.' },
        { type: 'do' as const, text: 'Verify no unknown APK file was downloaded in your Downloads folder.' },
        { type: 'dont' as const, text: 'Do not respond if the unknown sender messages again.' },
      ],
    },
    gujarati: {
      categoryTag: 'સુરક્ષિત — કોઈ PIN કે વિગત નથી આપી',
      title: 'સુરક્ષિત — તમે સલામત છો',
      explanation:
        'ખૂબ સરસ! જો તમે કોઈ UPI PIN, OTP કે બેંક વિગત નથી નાખી અને કોઈ એપ ઇન્સ્ટોલ નથી કરી, તો તમારા પૈસા સુરક્ષિત છે.',
      spokenSummary:
        'ચિંતા ના કરો, તમે સુરક્ષિત છો. માત્ર લિંક ખુલવાથી પૈસા કપાતા નથી. બ્રાઉઝર બંધ કરો અને મેસેજ ડિલીટ કરો.',
      dosAndDonts: [
        { type: 'do' as const, text: 'બ્રાઉઝર ટેબ બંધ કરો અને તે શંકાસ્પદ મેસેજ ડિલીટ કરો.' },
        { type: 'do' as const, text: 'ચેક કરો કે ફોનમાં કોઈ અજાણી એપ ડાઉનલોડ તો નથી થઈ ને.' },
        { type: 'dont' as const, text: 'ભવિષ્યમાં અજાણી લિંક પર ક્લિક કરવાનું ટાળો.' },
      ],
    },
  }[language];

  return {
    status: 'verdict',
    tier: 'green',
    category: 'safe_banking_guidance',
    categoryTag: safeRecovery.categoryTag,
    title: safeRecovery.title,
    explanation: safeRecovery.explanation,
    spokenSummary: safeRecovery.spokenSummary,
    dosAndDonts: safeRecovery.dosAndDonts,
    matchedSignals: ['No PIN/OTP entered'],
    confidenceScore: 0.92,
    urgencyScore: 10,
    manipulationTriggers: [],
    normalizedTranscript: normalized,
    rawTranscript: originalTranscript,
    engineUsed: 'local',
    timestamp: new Date().toISOString(),
  };
}

export function advanceInterrogation(
  current: AnalysisResult,
  answer: 'yes' | 'no',
  language: LanguageCode = 'hinglish',
  guardianName = 'Rohan',
  guardianRelation = 'Son',
): AnalysisResult {
  const activeQuestion: InterrogationQuestionId =
    current.interrogation?.questionId ?? 'pin_or_details';
  const currentStep = current.interrogation?.step ?? 1;
  const maxSteps = current.interrogation?.maxSteps ?? 2;
  const nextHistory = [
    ...(current.interrogation?.history ?? []),
    { questionId: activeQuestion, answer },
  ];

  if (answer === 'yes') {
    if (activeQuestion === 'remote_app_install') {
      const apkCopy = getLocalizedCategoryCopy(
        'screen_share_apk_scam',
        current.normalizedTranscript,
        language,
      );
      return {
        status: 'verdict',
        tier: 'red',
        category: 'screen_share_apk_scam',
        categoryTag: apkCopy.categoryTag,
        title:
          language === 'en-IN'
            ? 'KHATRA — Critical Remote-Access Scam!'
            : language === 'gujarati'
              ? 'ખતરો — રિમોટ એક્સેસ સ્કેમ!'
              : 'KHATRA — Remote Access Scam Confirmed!',
        explanation: apkCopy.explanation,
        spokenSummary: apkCopy.spokenSummary,
        dosAndDonts: apkCopy.dosAndDonts,
        followUpPrompt: getFollowUpPrompt('red', language, guardianName, guardianRelation),
        helplineNote: apkCopy.helplineNote,
        matchedSignals: ['Caller asked for AnyDesk / QuickSupport / APK install'],
        confidenceScore: 0.98,
        urgencyScore: 98,
        manipulationTriggers: [
          {
            id: 'remote_access_trap',
            label: 'Remote Access Trap',
            severity: 'high',
            score: 98,
          },
          {
            id: 'authority_impersonation',
            label: 'Escalated Threat',
            severity: 'high',
            score: 88,
          },
        ],
        normalizedTranscript: current.normalizedTranscript,
        rawTranscript: current.rawTranscript,
        engineUsed: 'local',
        timestamp: new Date().toISOString(),
      };
    }

    return escalateClarificationAnswer(
      'yes',
      current.rawTranscript,
      language,
      guardianName,
      guardianRelation,
    );
  }

  // Answer is NO — ask Turn 2 if still at step 1
  if (currentStep < maxSteps) {
    const nextQuestionId: InterrogationQuestionId =
      activeQuestion === 'pin_or_details' ? 'remote_app_install' : 'pin_or_details';
    const nextQuestionText = getInterrogationPromptText(
      nextQuestionId,
      language,
      true,
    );
    const nextInterrogation: InterrogationState = {
      step: currentStep + 1,
      maxSteps,
      questionId: nextQuestionId,
      questionText: nextQuestionText,
      history: nextHistory,
    };

    return {
      ...current,
      tier: 'amber',
      clarifyingQuestion: nextQuestionText,
      spokenSummary: nextQuestionText,
      interrogation: nextInterrogation,
      followUpPrompt: undefined,
      matchedSignals: [
        ...current.matchedSignals,
        activeQuestion === 'pin_or_details'
          ? 'No PIN/OTP entered'
          : 'No remote app installed',
      ].slice(0, 5),
      urgencyScore: 48,
      timestamp: new Date().toISOString(),
    };
  }

  // Both checks cleared -> calm safe closure
  return escalateClarificationAnswer(
    'no',
    current.rawTranscript,
    language,
    guardianName,
    guardianRelation,
  );
}

export function classifyTranscript(
  rawTranscript: string,
  options: ClassifyOptions = {},
): AnalysisResult {
  const language: LanguageCode = options.language ?? 'hinglish';
  const guardianName = options.guardianName ?? 'Rohan';
  const guardianRelation = options.guardianRelation ?? 'Son';
  const { normalized, tokens, meaningfulTokens } = normalizeHinglishTranscript(rawTranscript);

  const hasCriticalSignal = tokens.some((tok) => CRITICAL_HIGH_SIGNAL_TOKENS.has(tok));
  const isLowConfidence = options.confidence !== undefined && options.confidence < 0.45;
  const isTooShortOrGarbled = meaningfulTokens.length < 3 && !hasCriticalSignal;

  if (!normalized || isLowConfidence || isTooShortOrGarbled) {
    return getNoiseResult(rawTranscript, normalized, language);
  }

  let bestRule: RuleDefinition | null = null;
  let bestScore = 0;
  let bestSignals: string[] = [];

  for (const rule of SCAM_RULES) {
    let score = 0;
    let primaryHits = 0;
    const signals: string[] = [];

    for (const item of rule.primaryTerms) {
      if (normalized.includes(item.term)) {
        score += item.weight;
        primaryHits += 1;
        signals.push(item.label);
      }
    }

    for (const item of rule.supportingTerms) {
      if (normalized.includes(item.term)) {
        score += item.weight;
        signals.push(item.label);
      }
    }

    if (signals.length > 0) {
      score += rule.baseWeight;
    }

    // Require either a primary hit or >= 2 supporting signals to fire a rule confidently
    const isEducationalUpiQuery =
      rule.category === 'upi_qr_trap' &&
      primaryHits === 0 &&
      /\b(?:kab dalna|kab daalna|when is upi pin|when to enter upi|kya hota|hota hai)\b/.test(
        normalized,
      );

    const qualifies = !isEducationalUpiQuery && (primaryHits > 0 || signals.length >= 2);
    if (qualifies && score > bestScore) {
      bestScore = score;
      bestRule = rule;
      bestSignals = signals;
    }
  }

  // Safety guard: if caller demands UPI PIN or OTP even alongside a routine banking term, never classify as safe
  const hasScamDemand =
    bestRule?.category === 'safe_banking_guidance' &&
    /\b(?:otp|kyc|anydesk|teamviewer|quicksupport|arrest|cbi|fedex|disconnect|bijli|kat jayega)\b/.test(
      normalized,
    );

  if (hasScamDemand) {
    const redRules = SCAM_RULES.filter((r) => r.tier === 'red');
    for (const rule of redRules) {
      const matched = [...rule.primaryTerms, ...rule.supportingTerms].filter((t) =>
        normalized.includes(t.term),
      );
      if (matched.length > 0) {
        bestRule = rule;
        bestScore = matched.reduce((acc, m) => acc + m.weight, rule.baseWeight);
        bestSignals = matched.map((m) => m.label);
        break;
      }
    }
  }

  const chosenCategory: ScamCategory = bestRule ? bestRule.category : 'ambiguous_caution';
  const chosenTier: VerdictTier = bestRule ? bestRule.tier : 'amber';
  const copy = getLocalizedCategoryCopy(chosenCategory, normalized, language);
  const { urgencyScore, manipulationTriggers } = computeManipulationProfile(
    normalized,
    chosenCategory,
    chosenTier,
  );

  let interrogation: InterrogationState | undefined;
  let clarifyingQuestion = copy.clarifyingQuestion;

  if (chosenCategory === 'panicked_partial_input') {
    const qText = clarifyingQuestion || getInterrogationPromptText('pin_or_details', language, false);
    clarifyingQuestion = qText;
    interrogation = {
      step: 1,
      maxSteps: 2,
      questionId: 'pin_or_details',
      questionText: qText,
      history: [],
    };
  } else if (chosenCategory === 'ambiguous_caution') {
    const qText = getInterrogationPromptText('remote_app_install', language, false);
    clarifyingQuestion = qText;
    interrogation = {
      step: 1,
      maxSteps: 2,
      questionId: 'remote_app_install',
      questionText: qText,
      history: [],
    };
  }

  const followUpPrompt =
    interrogation
      ? undefined
      : getFollowUpPrompt(chosenTier, language, guardianName, guardianRelation);

  const confidenceScore = Math.min(0.99, Math.max(0.58, bestScore / 85));

  return {
    status: 'verdict',
    tier: chosenTier,
    category: chosenCategory,
    categoryTag: copy.categoryTag,
    title: copy.title,
    explanation: copy.explanation,
    spokenSummary: interrogation
      ? `${copy.spokenSummary} ${clarifyingQuestion}`
      : copy.spokenSummary,
    dosAndDonts: copy.dosAndDonts,
    followUpPrompt,
    clarifyingQuestion,
    helplineNote: copy.helplineNote,
    matchedSignals: bestSignals.slice(0, 5),
    confidenceScore: Number(confidenceScore.toFixed(2)),
    urgencyScore,
    manipulationTriggers,
    interrogation,
    normalizedTranscript: normalized,
    rawTranscript,
    engineUsed: 'local',
    timestamp: new Date().toISOString(),
  };
}
