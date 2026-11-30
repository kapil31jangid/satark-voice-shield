import { classifyTranscript, computeManipulationProfile, normalizeHinglishTranscript } from './scamClassifier.js';
import type {
  AnalysisResult,
  DoDontItem,
  LanguageCode,
  ManipulationTrigger,
  SmsLinkAnalysisResult,
  SmsLinkFinding,
  UpiDeepLinkDetails,
  VerdictTier,
} from '../types/satark.js';

export interface SmsLinkPreset {
  id: string;
  badge: string;
  titles: Record<LanguageCode, string>;
  samples: Record<LanguageCode, string>;
}

export const SMS_LINK_PRESETS: SmsLinkPreset[] = [
  {
    id: 'apk_electricity',
    badge: 'RED • Fake .APK',
    titles: {
      hinglish: 'Fake Bijli .APK Malware SMS',
      'en-IN': 'Fake Electricity .APK SMS',
      gujarati: 'નકલી વીજળી .APK મેસેજ',
    },
    samples: {
      hinglish:
        'URGENT: Aapka bijli bill update nahi hua hai, aaj raat 9:30 PM meter disconnect hoga. Turant app download karein: http://ebill-update-india.top/MSEB-QuickPay.apk',
      'en-IN':
        'URGENT: Your electricity meter will be disconnected tonight at 9:30 PM. Install the official update app immediately: http://ebill-update-india.top/MSEB-QuickPay.apk',
      gujarati:
        'તાત્કાલિક: તમારું વીજળી બિલ અપડેટ નથી થયું, આજે રાત્રે 9:30 વાગ્યે મીટર કપાશે. તરત એપ ડાઉનલોડ કરો: http://ebill-update-india.top/MSEB-QuickPay.apk',
    },
  },
  {
    id: 'upi_collect_refund',
    badge: 'RED • upi://pay Trap',
    titles: {
      hinglish: 'UPI Collect Disguised as Refund',
      'en-IN': 'upi://pay Refund Collect Trap',
      gujarati: 'રિફંડના નામે UPI પૈસા કાપતી લિંક',
    },
    samples: {
      hinglish:
        'Aapka ₹4,999 bijli refund approve ho gaya hai! Paise receive karne ke liye is link par click karke UPI PIN daalein: upi://pay?pa=refund.desk88@okaxis&pn=BillRefundDept&am=4999&cu=INR&tn=CashbackRefund',
      'en-IN':
        'Congratulations! Your ₹4,999 utility refund is ready. Tap to receive money into your bank account: upi://pay?pa=refund.desk88@okaxis&pn=BillRefundDept&am=4999&cu=INR&tn=CashbackRefund',
      gujarati:
        'તમારું ₹4,999 રિફંડ મંજૂર થયું છે! પૈસા ખાતામાં મેળવવા માટે અહીં ક્લિક કરીને UPI PIN નાખો: upi://pay?pa=refund.desk88@okaxis&pn=BillRefundDept&am=4999&cu=INR&tn=CashbackRefund',
    },
  },
  {
    id: 'fake_sbi_kyc',
    badge: 'RED • Fake Bank Link',
    titles: {
      hinglish: 'Fake SBI YONO KYC Shortlink SMS',
      'en-IN': 'Fake Bank KYC Lookalike Link',
      gujarati: 'નકલી SBI KYC લિંક મેસેજ',
    },
    samples: {
      hinglish:
        'Dear SBI YONO user, aapka PAN KYC aaj expire ho raha hai warna account block hoga. Verify now: http://sbi-kyc-verify-now.xyz/pan-update ya bit.ly/sbi-kyc-24h',
      'en-IN':
        'Dear SBI YONO customer, your account will be blocked today due to expired PAN KYC. Update immediately at http://sbi-kyc-verify-now.xyz/pan-update or bit.ly/sbi-kyc-24h',
      gujarati:
        'પ્રિય SBI YONO ગ્રાહક, તમારું PAN KYC આજે બંધ થઈ રહ્યું છે. ખાતું બચાવવા તરત અપડેટ કરો: http://sbi-kyc-verify-now.xyz/pan-update અથવા bit.ly/sbi-kyc-24h',
    },
  },
];

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  'cutt.ly',
  't.co',
  'rb.gy',
  'is.gd',
  'shorturl.at',
  'ow.ly',
  'rebrand.ly',
  'tiny.cc',
]);

const OFFICIAL_VERIFIED_DOMAINS = [
  'sbi.co.in',
  'onlinesbi.sbi',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'bankofbaroda.in',
  'pnbindia.in',
  'npci.org.in',
  'uidai.gov.in',
  'cybercrime.gov.in',
  'rbi.org.in',
  'incometax.gov.in',
  'epfindia.gov.in',
];

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.site', '.click', '.info', '.buzz', '.live', '.icu', '.work'];

const BRAND_LURES = [
  'sbi',
  'yono',
  'hdfc',
  'icici',
  'axis',
  'pnb',
  'bob',
  'kyc',
  'mseb',
  'bescom',
  'tpddl',
  'ebill',
  'bijli',
  'paytm',
  'phonepe',
  'gpay',
  'uidai',
  'aadhaar',
  'epfo',
  'rbi',
  'refund',
];

function extractUrlsAndUpi(raw: string): string[] {
  const matches = new Set<string>();
  const fullPattern = /(?:upi:\/\/pay\?[^\s"'<>]+|https?:\/\/[^\s"'<>]+)/gi;
  for (const m of raw.matchAll(fullPattern)) {
    matches.add(m[0].replace(/[),.;!?]+$/, ''));
  }

  const bareShortPattern = /\b(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|is\.gd|shorturl\.at)\/[^\s"'<>]+/gi;
  for (const m of raw.matchAll(bareShortPattern)) {
    matches.add(m[0].replace(/[),.;!?]+$/, ''));
  }

  const bareApkPattern = /\b[a-z0-9.-]+\.[a-z]{2,}\/[^\s"'<>]*\.apk\b/gi;
  for (const m of raw.matchAll(bareApkPattern)) {
    matches.add(m[0].replace(/[),.;!?]+$/, ''));
  }

  return Array.from(matches);
}

function parseUpiDeepLink(uri: string): UpiDeepLinkDetails | undefined {
  try {
    const queryIdx = uri.indexOf('?');
    if (queryIdx === -1) {
      return { isDebitIntent: true };
    }
    const params = new URLSearchParams(uri.slice(queryIdx + 1));
    return {
      pa: params.get('pa') ?? undefined,
      pn: params.get('pn') ?? undefined,
      am: params.get('am') ?? undefined,
      tn: params.get('tn') ?? undefined,
      isDebitIntent: true,
    };
  } catch {
    return { isDebitIntent: true };
  }
}

function isOfficialHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return OFFICIAL_VERIFIED_DOMAINS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  );
}

function formatGuardianPrompt(
  tier: VerdictTier,
  language: LanguageCode,
  guardianName: string,
  guardianRelation: string,
): string | undefined {
  if (tier === 'green') return undefined;
  const cleanName = guardianName.trim() || 'Rohan';
  const rel = guardianRelation.trim() || 'Son';
  if (language === 'en-IN') {
    return `Should I send a WhatsApp safety alert to your ${rel} ${cleanName} right now? Please say Yes or No.`;
  }
  if (language === 'gujarati') {
    return `શું હું તમારા ${cleanName} (${rel}) ને અત્યારે WhatsApp એલર્ટ મોકલું? હા કે ના બોલો.`;
  }
  return `Kya main aapke ${rel.toLowerCase() === 'son' ? `bete ${cleanName}` : cleanName} ko abhi WhatsApp alert bhej doon? Haan ya Nahi bolein.`;
}

export function analyzeSmsOrLink(
  rawInput: string,
  language: LanguageCode = 'hinglish',
  guardianName = 'Rohan',
  guardianRelation = 'Son',
): SmsLinkAnalysisResult {
  const trimmed = rawInput.trim();
  const detectedUrls = extractUrlsAndUpi(trimmed);
  const findings: SmsLinkFinding[] = [];
  let riskScore = 0;
  let upiDetails: UpiDeepLinkDetails | undefined;

  let hasApk = false;
  let hasUpiPay = false;
  let hasLookalike = false;
  let hasShortener = false;
  let hasHttp = false;
  let hasVerifiedOfficial = false;

  for (const rawUrl of detectedUrls) {
    const lower = rawUrl.toLowerCase();

    if (lower.startsWith('upi://pay')) {
      hasUpiPay = true;
      upiDetails = parseUpiDeepLink(rawUrl);
      riskScore += 60;
      const amtText = upiDetails?.am ? `₹${upiDetails.am}` : 'money';
      const payeeText = upiDetails?.pa || 'an unknown UPI ID';
      findings.push({
        id: 'upi_debit_intent',
        severity: 'critical',
        label: 'upi://pay Debit Request (Not a Refund!)',
        detail: `This link will DEDUCT ${amtText} from your account and pay ${payeeText}. You never open a upi://pay link or enter a UPI PIN to receive refunds.`,
      });
      continue;
    }

    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    let hostname = '';
    let pathname = '';
    try {
      const parsed = new URL(normalizedUrl);
      hostname = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
    } catch {
      hostname = lower.split('/')[0] ?? '';
      pathname = lower;
    }

    if (pathname.endsWith('.apk') || lower.includes('.apk')) {
      hasApk = true;
      riskScore += 62;
      findings.push({
        id: 'apk_payload',
        severity: 'critical',
        label: 'Dangerous .APK Malware File',
        detail: `Link points to an Android installer (${rawUrl}). Official banks and electricity boards NEVER ask you to install .apk files from SMS or WhatsApp.`,
      });
    }

    if (lower.startsWith('http://')) {
      hasHttp = true;
      riskScore += 20;
      findings.push({
        id: 'non_https',
        severity: 'warning',
        label: 'Insecure Non-HTTPS Connection',
        detail: `Uses unencrypted http:// instead of secure https:// (${hostname || rawUrl}).`,
      });
    }

    if (URL_SHORTENERS.has(hostname)) {
      hasShortener = true;
      riskScore += 28;
      findings.push({
        id: 'url_shortener',
        severity: 'warning',
        label: 'Hidden Shortened URL',
        detail: `Uses shortener (${hostname}) to disguise the real destination website.`,
      });
    }

    const official = isOfficialHost(hostname);
    if (official && !hasApk) {
      hasVerifiedOfficial = true;
      findings.push({
        id: `official_${hostname}`,
        severity: 'safe',
        label: 'Verified Official Domain',
        detail: `Domain ${hostname} matches a known official Indian banking or government domain.`,
      });
    } else if (!official && hostname) {
      const mentionsBrand = BRAND_LURES.some(
        (brand) => hostname.includes(brand) || pathname.includes(brand),
      );
      const badTld = SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld));
      const isRawIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);

      if (mentionsBrand || badTld || isRawIp) {
        hasLookalike = true;
        riskScore += 48;
        findings.push({
          id: `lookalike_${hostname}`,
          severity: 'critical',
          label: isRawIp
            ? 'Suspicious Raw IP Link'
            : 'Fake Lookalike Bank / Utility Domain',
          detail: `"${hostname}" pretends to be an official service using an untrusted domain instead of an official .co.in / .gov.in / .sbi address.`,
        });
      }
    }
  }

  // Also run text scam classifier on the full SMS/message body
  const textVerdict = classifyTranscript(trimmed, {
    language,
    confidence: 0.95,
    guardianName,
    guardianRelation,
  });

  if (textVerdict.status === 'verdict') {
    if (textVerdict.tier === 'red') riskScore += 35;
    else if (textVerdict.tier === 'amber') riskScore += 18;
  }

  riskScore = Math.min(99, Math.max(0, riskScore));

  let tier: VerdictTier = 'amber';
  if (hasApk || hasUpiPay || hasLookalike || riskScore >= 55 || textVerdict.tier === 'red') {
    tier = 'red';
  } else if (hasVerifiedOfficial && !hasHttp && !hasShortener && textVerdict.tier !== 'amber') {
    tier = 'green';
    riskScore = Math.min(riskScore, 10);
  } else if (detectedUrls.length === 0 && textVerdict.tier === 'green') {
    tier = 'green';
  } else if (findings.length === 0 && textVerdict.status === 'verdict' && textVerdict.tier) {
    tier = textVerdict.tier;
  }

  const { normalized } = normalizeHinglishTranscript(trimmed);
  const manipProfile = computeManipulationProfile(
    normalized,
    textVerdict.category ?? 'kyc_otp_scam',
    tier,
  );
  const triggers: ManipulationTrigger[] = [...manipProfile.manipulationTriggers];
  if (hasApk && !triggers.some((t) => t.id === 'remote_access_trap')) {
    triggers.unshift({
      id: 'remote_access_trap',
      label: 'Malicious APK / Remote Trap',
      severity: 'high',
      score: 95,
    });
  }
  if (hasUpiPay && !triggers.some((t) => t.id === 'credential_harvest')) {
    triggers.unshift({
      id: 'credential_harvest',
      label: 'UPI Debit Trap',
      severity: 'high',
      score: 95,
    });
  }

  let categoryTag = 'Suspicious SMS / Link Check';
  let title = 'SAVDHAAN — Pehle Verify Karein';
  let explanation = textVerdict.explanation;
  let spokenSummary = textVerdict.spokenSummary;
  let dosAndDonts: DoDontItem[] = textVerdict.dosAndDonts;

  if (hasApk) {
    if (language === 'en-IN') {
      categoryTag = 'Malicious .APK Malware Link';
      title = 'KHATRA — Dangerous .APK App Link';
      explanation =
        'This message contains a harmful .apk Android installer link. Installing apps outside the Play Store gives scammers full control of your SMS OTPs and banking apps.';
      spokenSummary =
        'Danger! This SMS has a harmful APK app link. Do not tap or install it. Genuine electricity boards and banks never send APK files on SMS or WhatsApp.';
      dosAndDonts = [
        { type: 'dont', text: 'Do NOT tap the .apk link or allow "Install Unknown Apps".' },
        { type: 'dont', text: 'Do NOT call the mobile number written inside the SMS.' },
        { type: 'do', text: 'Delete the SMS immediately and verify bills only via official apps.' },
      ];
    } else if (language === 'gujarati') {
      categoryTag = 'જોખમી .APK વાયરસ લિંક';
      title = 'ખતરો — નકલી .APK એપ લિંક';
      explanation =
        'આ મેસેજમાં ખતરનાક .apk ફાઇલ લિંક છે. આ એપ ઇન્સ્ટોલ કરવાથી ઠગ તમારા ફોનના OTP અને બેંક એપ જોઈ શકે છે.';
      spokenSummary =
        'ખતરો! આ મેસેજમાં જોખમી APK એપ લિંક છે. તેના પર બિલકુલ ક્લિક ના કરો અને એપ ઇન્સ્ટોલ ના કરો.';
      dosAndDonts = [
        { type: 'dont', text: '.apk લિંક પર ક્લિક કે ઇન્સ્ટોલ ના કરો.' },
        { type: 'dont', text: 'મેસેજમાં આપેલા અજાણ્યા મોબાઈલ નંબર પર કોલ ના કરો.' },
        { type: 'do', text: 'આ મેસેજ તરત ડિલીટ કરો.' },
      ];
    } else {
      categoryTag = 'Malicious .APK Malware Link';
      title = 'KHATRA — Khatarnaak .APK Link';
      explanation =
        'Is SMS mein ek khatarnaak .apk file download link hai. Isse install karne par thug aapke phone ke OTP aur bank app par kabza kar lete hain.';
      spokenSummary =
        'Khatra! Is message mein khatarnaak APK app link hai. Is par bilkul click na karein aur koi app install na karein. Asli bijli vibhag ya bank kabhi APK file nahi bhejta.';
      dosAndDonts = [
        { type: 'dont', text: 'Is .apk link par tap ya install bilkul na karein.' },
        { type: 'dont', text: 'SMS mein diye anjaan number par wapas call na karein.' },
        { type: 'do', text: 'Is SMS ko turant delete karein aur apni official app se bill check karein.' },
      ];
    }
  } else if (hasUpiPay) {
    const amt = upiDetails?.am ? `₹${upiDetails.am}` : 'paise';
    const payee = upiDetails?.pa || 'unknown ID';
    if (language === 'en-IN') {
      categoryTag = 'UPI Debit Link Disguised as Refund';
      title = 'KHATRA — Fake Refund UPI Trap';
      explanation = `This link is a "upi://pay" payment request to ${payee} for ${amt}, NOT a refund. Entering your UPI PIN here will immediately deduct ${amt} from your bank account.`;
      spokenSummary = `Danger! This is not a refund link. It is a payment link that will deduct ${amt} from your account to ${payee}. Never enter your UPI PIN to receive money.`;
      dosAndDonts = [
        { type: 'dont', text: `Do NOT open this link or enter your UPI PIN for ${amt}.` },
        { type: 'dont', text: 'Never believe callers claiming you must enter PIN to receive cashback.' },
        { type: 'do', text: 'Delete this message and block the sender immediately.' },
      ];
    } else if (language === 'gujarati') {
      categoryTag = 'રિફંડના નામે UPI પૈસા કાપવાની લિંક';
      title = 'ખતરો — નકલી રિફંડ UPI જાળ';
      explanation = `આ "upi://pay" લિંક ${payee} ને ${amt} મોકલવા માટે છે, રિફંડ મેળવવા માટે નહીં. UPI PIN નાખતા જ તમારા ખાતામાંથી ${amt} કપાઈ જશે.`;
      spokenSummary = `ખતરો! આ રિફંડ લિંક નથી. આ લિંકથી તમારા ખાતામાંથી ${amt} કપાઈને ${payee} ને જશે. પૈસા લેવા ક્યારેય UPI PIN નાખવાનો હોતો નથી.`;
      dosAndDonts = [
        { type: 'dont', text: `${amt} માટે આ લિંક ખોલો નહીં અને UPI PIN ના નાખો.` },
        { type: 'dont', text: 'કેશબેક કે રિફંડ માટે PIN માંગનાર પર વિશ્વાસ ના કરો.' },
        { type: 'do', text: 'મેસેજ ડિલીટ કરો અને મોકલનારને બ્લોક કરો.' },
      ];
    } else {
      categoryTag = 'UPI Debit Link Disguised as Refund';
      title = 'KHATRA — Nakli Refund UPI Trap';
      explanation = `Yeh "upi://pay" link ${payee} ko ${amt} bhejne ki payment request hai, refund nahi! Is par UPI PIN daalte hi aapke khate se ${amt} kat jayenge.`;
      spokenSummary = `Khatra! Yeh refund link nahi hai. Is link par click karke PIN daalne se aapke khate se ${amt} kat kar ${payee} ke paas chale jayenge. Paise lene ke liye kabhi PIN nahi daalte.`;
      dosAndDonts = [
        { type: 'dont', text: `Is link ko khol kar ${amt} ke liye UPI PIN bilkul na daalein.` },
        { type: 'dont', text: 'Cashback ya refund ke naam par aaye kisi collect link ko accept na karein.' },
        { type: 'do', text: 'Message delete karein aur bhejne wale number ko block karein.' },
      ];
    }
  } else if (hasLookalike || hasShortener || hasHttp) {
    if (language === 'en-IN') {
      categoryTag = 'Phishing / Lookalike Bank or Utility Link';
      title = tier === 'red' ? 'KHATRA — Fake Phishing Link' : 'SAVDHAAN — Suspicious Link';
      explanation =
        'This SMS uses an unofficial lookalike or shortened web address instead of a verified bank or government domain. Entering details here can steal your login and card credentials.';
      spokenSummary =
        'Be careful! This link is not an official bank or government website. Do not tap it or enter your PAN, Aadhaar, or OTP.';
      dosAndDonts = [
        { type: 'dont', text: 'Do NOT click shortened (bit.ly) or .xyz / .top / http:// links for banking.' },
        { type: 'dont', text: 'Do NOT enter KYC, PAN, Aadhaar, or OTP on SMS web links.' },
        { type: 'do', text: 'Always type your bank website yourself or visit the nearest branch.' },
      ];
    } else if (language === 'gujarati') {
      categoryTag = 'નકલી ફિશિંગ બેંક / KYC લિંક';
      title = tier === 'red' ? 'ખતરો — નકલી ફિશિંગ લિંક' : 'સાવધાન — શંકાસ્પદ લિંક';
      explanation =
        'આ મેસેજમાં અસલી બેંક કે સરકારી વેબસાઇટને બદલે નકલી અથવા ટૂંકી લિંક વપરાઈ છે. અહીં વિગતો નાખવાથી ખાતું ખાલી થઈ શકે છે.';
      spokenSummary =
        'સાવધાન! આ કોઈ અસલી બેંક કે સરકારી વેબસાઇટ નથી. આ લિંક ના ખોલો અને PAN, આધાર કે OTP ના નાખો.';
      dosAndDonts = [
        { type: 'dont', text: 'ટૂંકી (bit.ly) કે .xyz / .top લિંક પર બેંક KYC ના કરો.' },
        { type: 'dont', text: 'SMS લિંક પર OTP કે કાર્ડ નંબર ના નાખો.' },
        { type: 'do', text: 'સીધા બેંકની ઓફિશિયલ એપ અથવા શાખામાં જઈને તપાસ કરો.' },
      ];
    } else {
      categoryTag = 'Phishing / Lookalike Bank or Utility Link';
      title = tier === 'red' ? 'KHATRA — Nakli Phishing Link' : 'SAVDHAAN — Shaq Wala Link';
      explanation =
        'Is SMS mein asli bank ya sarkari website ki jagah nakli lookalike ya short link diya gaya hai. Is par KYC ya OTP bharne se aapka khata khali ho sakta hai.';
      spokenSummary =
        'Savdhaan! Yeh link asli bank ya sarkari website ka nahi hai. Is par click na karein aur apna PAN, Aadhaar ya OTP bilkul na daalein.';
      dosAndDonts = [
        { type: 'dont', text: 'SMS mein aaye short (bit.ly) ya .xyz / .top / http:// link par click na karein.' },
        { type: 'dont', text: 'Kisi link par apna PAN, KYC, ATM PIN ya OTP na bharein.' },
        { type: 'do', text: 'Asli bank kaam ke liye bank ki official app kholein ya branch jayein.' },
      ];
    }
  } else if (tier === 'green' && hasVerifiedOfficial) {
    if (language === 'en-IN') {
      categoryTag = 'Verified Official Link';
      title = 'SURAKSHIT — Verified Official Domain';
      explanation =
        'The web address matches an official Indian bank or government domain over secure HTTPS, with no scam indicators found.';
      spokenSummary =
        'This looks safe. The web address matches an official verified domain. Still, never share your OTP or UPI PIN with anyone on a call.';
    } else if (language === 'gujarati') {
      categoryTag = 'ચકાસાયેલ ઓફિશિયલ લિંક';
      title = 'સુરક્ષિત — અસલી ઓફિશિયલ ડોમેન';
      explanation =
        'આ વેબસાઇટ ભારતીય બેંક કે સરકારના અસલી સુરક્ષિત ડોમેન સાથે મેળ ખાય છે.';
      spokenSummary =
        'આ લિંક સુરક્ષિત લાગે છે અને અસલી ઓફિશિયલ ડોમેન છે. તેમ છતાં ફોન પર કોઈને OTP ના આપો.';
    } else {
      categoryTag = 'Verified Official Link';
      title = 'SURAKSHIT — Asli Official Website';
      explanation =
        'Yeh web address asli Indian bank ya sarkari official domain se match karta hai aur ismein koi khatarnaak sanket nahi mila.';
      spokenSummary =
        'Yeh link surakshit lag raha hai aur asli official website hai. Phir bhi phone par kisi ko OTP ya UPI PIN na batayein.';
    }
  }

  const finalUrgency = Math.max(
    tier === 'red' ? Math.max(82, riskScore) : tier === 'amber' ? Math.max(48, riskScore) : 10,
    manipProfile.urgencyScore,
  );

  const verdict: AnalysisResult = {
    status: 'verdict',
    tier,
    category: hasApk
      ? 'screen_share_apk_scam'
      : hasUpiPay
        ? 'upi_qr_trap'
        : hasLookalike
          ? 'kyc_otp_scam'
          : textVerdict.category ?? 'ambiguous_caution',
    categoryTag,
    title,
    explanation,
    spokenSummary,
    dosAndDonts:
      dosAndDonts.length > 0
        ? dosAndDonts
        : [
            { type: 'dont', text: 'Do NOT click unverified SMS links or share OTPs.' },
            { type: 'do', text: 'Verify with your trusted family member before acting.' },
          ],
    followUpPrompt: formatGuardianPrompt(tier, language, guardianName, guardianRelation),
    helplineNote:
      tier === 'red'
        ? language === 'en-IN'
          ? 'If you already tapped or lost money, call National Cyber Crime Helpline 1930 immediately.'
          : language === 'gujarati'
            ? 'જો તમે લિંક ખોલી હોય કે પૈસા કપાયા હોય તો તરત 1930 પર કોલ કરો.'
            : 'Agar aapne link khol kar details daali hon toh turant 1930 Helpline par call karein.'
        : undefined,
    matchedSignals:
      findings.length > 0
        ? findings.map((f) => f.label).slice(0, 5)
        : textVerdict.matchedSignals,
    confidenceScore: tier === 'red' ? 0.97 : tier === 'green' ? 0.9 : 0.76,
    urgencyScore: finalUrgency,
    manipulationTriggers: triggers,
    sourceType: 'sms_link',
    normalizedTranscript: normalized,
    rawTranscript: trimmed,
    engineUsed: 'local',
    timestamp: new Date().toISOString(),
  };

  return {
    tier,
    riskScore: Math.max(riskScore, finalUrgency),
    detectedUrls,
    upiDetails,
    findings,
    verdict,
  };
}
