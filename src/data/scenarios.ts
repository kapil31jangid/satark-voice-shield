import type { LanguageCode, VerdictTier } from '../types/satark.js';

export interface DemoScenario {
  id: string;
  tierHint: VerdictTier;
  badge: string;
  titles: Record<LanguageCode, string>;
  transcripts: Record<LanguageCode, string>;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'bijli_scam',
    tierHint: 'red',
    badge: 'RED • Utility Scam',
    titles: {
      hinglish: 'Bijli Bill Raat 9 Baje Katega',
      'en-IN': '9 PM Electricity Disconnection',
      gujarati: 'રાત્રે ૯ વાગ્યે વીજળી કપાત ધમકી',
    },
    transcripts: {
      hinglish:
        'Caller bol raha hai aapka bijli bill update nahi hua hai, aaj raat 9 baje meter kat jayega, WhatsApp link par 10 rupaye bharo.',
      'en-IN':
        'Caller says my electricity bill is not updated and our meter will disconnect tonight at 9 PM unless I pay 10 rupees on a link.',
      gujarati:
        'કોલર કહે છે કે તમારું વીજળી બિલ અપડેટ નથી થયું, આજે રાત્રે 9 વાગ્યે મીટર કપાઈ જશે, લિંક પર 10 રૂપિયા ભરો.',
    },
  },
  {
    id: 'digital_arrest',
    tierHint: 'red',
    badge: 'RED • Digital Arrest',
    titles: {
      hinglish: 'Fake CBI / Drugs Parcel Video Call',
      'en-IN': 'Fake Police / FedEx Parcel Arrest',
      gujarati: 'નકલી પોલીસ / પાર્સલ ડિજિટલ અરેસ્ટ',
    },
    transcripts: {
      hinglish:
        'Mujhe CBI officer ka video call aaya hai, bol rahe hain mere FedEx parcel mein drugs mile hain aur main digital arrest mein hoon, paisa transfer karo.',
      'en-IN':
        'Someone claiming to be CBI police says my FedEx parcel has drugs and put me under digital arrest on a video call asking to transfer money.',
      gujarati:
        'મને CBI પોલીસનો વીડિયો કોલ આવ્યો છે, કહે છે મારા FedEx પાર્સલમાં ડ્રગ્સ છે અને મને ડિજિટલ અરેસ્ટ કર્યો છે, પૈસા ટ્રાન્સફર કરો.',
    },
  },
  {
    id: 'upi_qr_trap',
    tierHint: 'red',
    badge: 'RED • UPI QR Trap',
    titles: {
      hinglish: 'QR Scan Karke Paise Receive Karein',
      'en-IN': 'Scan QR & Enter UPI PIN for Refund',
      gujarati: 'QR સ્કેન કરીને પૈસા મેળવો જાળ',
    },
    transcripts: {
      hinglish:
        'Ek vyakti bol raha hai usne galti se paise bhej diye hain, wapas receive karne ke liye yeh QR code scan karke UPI PIN daalo.',
      'en-IN':
        'Caller says he sent money by mistake and tells me to scan a QR code and enter my UPI PIN to receive the money back.',
      gujarati:
        'એક વ્યક્તિ કહે છે કે ભૂલથી પૈસા મોકલી દીધા છે, પૈસા પાછા મેળવવા માટે આ QR કોડ સ્કેન કરીને UPI PIN નાખો.',
    },
  },
  {
    id: 'safe_pension',
    tierHint: 'green',
    badge: 'GREEN • Safe Query',
    titles: {
      hinglish: 'Pension Passbook Kaise Check Karein?',
      'en-IN': 'How to Check Pension & Official Care?',
      gujarati: 'પેન્શન પાસબુક કેવી રીતે ચેક કરવી?',
    },
    transcripts: {
      hinglish:
        'Mujhe apni pension passbook mein entry check karni hai aur bank ka official customer care number kaise milega?',
      'en-IN':
        'How do I safely check my monthly pension passbook entry and find my official bank customer care helpline number?',
      gujarati:
        'મારે મારી પેન્શન પાસબુકમાં એન્ટ્રી ચેક કરવી છે અને બેંકનો સાચો કસ્ટમર કેર નંબર કેવી રીતે મળે?',
    },
  },
];

export const EDGE_CASE_SCENARIOS = {
  noisyRoom: {
    transcript: 'uh... hello... shor...',
    confidence: 0.25,
    labels: {
      hinglish: 'Test Noisy Room',
      'en-IN': 'Simulate Noisy Background',
      gujarati: 'શોરબકોર ટેસ્ટ કરો',
    },
  },
  panickedPartial: {
    transcripts: {
      hinglish: 'Beta jaldbazi mein mujhse ek anjaan link dab gaya hai, mujhe bahut dar lag raha hai!',
      'en-IN': 'I panicked and clicked an unknown link in a hurry, I am really scared what do I do?',
      gujarati: 'બેટા ઉતાવળમાં મારાથી એક અજાણી લિંક દબાઈ ગઈ છે, મને બહુ ડર લાગે છે!',
    },
    labels: {
      hinglish: 'Simulate Panicked Partial Input',
      'en-IN': 'Simulate Panicked Partial Input',
      gujarati: 'ગભરાયેલ અધૂરો ઇનપુટ ટેસ્ટ',
    },
  },
  silenceTap: {
    labels: {
      hinglish: 'Simulate Silence (6s Handler)',
      'en-IN': 'Simulate Silence (6s Handler)',
      gujarati: 'મૌન / ભૂલથી ટૅપ ટેસ્ટ',
    },
  },
};
