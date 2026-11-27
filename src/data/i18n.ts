import type { LanguageCode } from '../types/satark.js';

export interface UiStrings {
  tagline: string;
  guardianLabel: string;
  editGuardian: string;
  voiceOn: string;
  voiceMuted: string;
  cloudAiLabel: string;
  noKeyBadge: string;
  cloudReadyBadge: string;
  idleTitle: string;
  idleSubtitle: string;
  listeningTitle: string;
  listeningSubtitle: string;
  analyzingTitle: string;
  speakingTitle: string;
  followupTitle: string;
  clarificationTitle: string;
  doneSpeakingBtn: string;
  stopListeningBtn: string;
  silenceReassurance: string;
  inputPlaceholder: string;
  inputSubmitBtn: string;
  micUnsupportedHint: string;
  replayVoiceBtn: string;
  newCheckBtn: string;
  sendAlertYesBtn: string;
  sendAlertNoBtn: string;
  clarifyYesBtn: string;
  clarifyNoBtn: string;
  alertSentSpoken: (guardianName: string) => string;
  alertDeclinedSpoken: string;
  demoSectionTitle: string;
  demoSectionSubtitle: string;
  edgeSectionTitle: string;
  recentChecksTitle: string;
}

export const UI_STRINGS: Record<LanguageCode, UiStrings> = {
  hinglish: {
    tagline: 'Aapki Awaaz, Aapki Suraksha',
    guardianLabel: 'Trusted Family Guardian',
    editGuardian: 'Edit',
    voiceOn: 'Awaaz On',
    voiceMuted: 'Awaaz Muted',
    cloudAiLabel: 'Cloud AI Deep Check',
    noKeyBadge: 'API key not set — running local Satark Guard Engine',
    cloudReadyBadge: 'Cloud AI + Local Guard Active',
    idleTitle: 'Tap karke bolein — Caller kya keh raha hai?',
    idleSubtitle:
      'Ghabrayein nahi. Mic dabakar aaram se batayein ki phone ya message par kya kaha gaya.',
    listeningTitle: 'Main sun raha hoon... aaram se bolein',
    listeningSubtitle: 'Bolne ke baad 2.5 second rukne par jaanch apne aap shuru hogi.',
    analyzingTitle: 'Jaanch ho rahi hai...',
    speakingTitle: 'Satark Salah Suniye...',
    followupTitle: 'Jawaab dein: Haan ya Nahi bolein',
    clarificationTitle: 'Kripya Haan ya Nahi bolein',
    doneSpeakingBtn: 'Bas, Jaanch Karein',
    stopListeningBtn: 'Roko',
    silenceReassurance: 'Main sun raha hoon, aap apni baat bol sakte hain',
    inputPlaceholder: 'Yahan likhein ya Wispr Flow se bolein (Type or dictate via Wispr Flow)...',
    inputSubmitBtn: 'Jaanch Karein',
    micUnsupportedHint:
      'Mic unavailable hone par neeche Type karein ya Demo Scenarios try karein.',
    replayVoiceBtn: 'Dobara Suniye',
    newCheckBtn: 'Naya Sawaal Poochein',
    sendAlertYesBtn: 'Haan — Alert Bhejein',
    sendAlertNoBtn: 'Nahi — Abhi Nahi',
    clarifyYesBtn: 'Haan — Details Daali Hain',
    clarifyNoBtn: 'Nahi — Kuch Nahi Daala',
    alertSentSpoken: (name) =>
      `Alert bhej diya gaya hai. Ab aap phone kaat sakte hain, sab surakshit hai. ${name} ko khabar mil gayi hai.`,
    alertDeclinedSpoken: 'Theek hai, alert nahi bheja gaya. Savdhaan rahein.',
    demoSectionTitle: '1-Tap Voice Demo Scenarios',
    demoSectionSubtitle:
      'Bina mic ke bhi test karein — click karte hi awaaz aur AI suraksha pipeline chalti hai:',
    edgeSectionTitle: 'Edge-Case & Resilience Tests',
    recentChecksTitle: 'Pichli Jaanch (Recent Checks)',
  },
  'en-IN': {
    tagline: 'Aapki Awaaz, Aapki Suraksha',
    guardianLabel: 'Trusted Family Guardian',
    editGuardian: 'Edit',
    voiceOn: 'Voice On',
    voiceMuted: 'Voice Muted',
    cloudAiLabel: 'Cloud AI Deep Check',
    noKeyBadge: 'API key not set — running local Satark Guard Engine',
    cloudReadyBadge: 'Cloud AI + Local Guard Active',
    idleTitle: 'Tap & Speak — What is the caller saying?',
    idleSubtitle:
      'Stay calm. Tap the big mic button and tell me what the caller or SMS is asking you to do.',
    listeningTitle: 'Listening calmly... take your time',
    listeningSubtitle: 'I will wait 2.5 seconds after you pause before checking.',
    analyzingTitle: 'Checking for scam patterns...',
    speakingTitle: 'Listening to Satark Advice...',
    followupTitle: 'Speak "Yes" or "No" to reply',
    clarificationTitle: 'Please say "Yes" or "No"',
    doneSpeakingBtn: 'Check Now',
    stopListeningBtn: 'Cancel',
    silenceReassurance: 'I am listening, you can speak whenever you are ready',
    inputPlaceholder: 'Type or dictate via Wispr Flow...',
    inputSubmitBtn: 'Check Safety',
    micUnsupportedHint:
      'No mic needed — type above or tap any 1-Tap Voice Demo Scenario below.',
    replayVoiceBtn: 'Replay Voice',
    newCheckBtn: 'New Check',
    sendAlertYesBtn: 'Yes — Send Alert',
    sendAlertNoBtn: 'No — Not Now',
    clarifyYesBtn: 'Yes — I Entered Details',
    clarifyNoBtn: 'No — Nothing Entered',
    alertSentSpoken: (name) =>
      `Alert has been sent to ${name}. You can hang up the phone now, everything is safe.`,
    alertDeclinedSpoken: 'Okay, no alert was sent. Please stay careful.',
    demoSectionTitle: '1-Tap Simulated Voice Scenarios',
    demoSectionSubtitle:
      'Tap any card to feed a realistic caller scenario into the full voice & TTS pipeline:',
    edgeSectionTitle: 'Edge-Case & Resilience Tests',
    recentChecksTitle: 'Recent Checks',
  },
  gujarati: {
    tagline: 'આપકી આવાઝ, આપકી સુરક્ષા',
    guardianLabel: 'વિશ્વાસુ પરિવારજન',
    editGuardian: 'બદલો',
    voiceOn: 'અવાજ ચાલુ',
    voiceMuted: 'અવાજ બંધ',
    cloudAiLabel: 'Cloud AI Deep Check',
    noKeyBadge: 'API key not set — running local Satark Guard Engine',
    cloudReadyBadge: 'Cloud AI + Local Guard Active',
    idleTitle: 'ટૅપ કરીને બોલો — કોલર શું કહી રહ્યો છે?',
    idleSubtitle:
      'ગભરાશો નહીં. માઇક દબાવીને શાંતિથી જણાવો કે ફોન કે મેસેજમાં શું કહેવામાં આવ્યું છે.',
    listeningTitle: 'હું સાંભળી રહ્યો છું... શાંતિથી બોલો',
    listeningSubtitle: 'તમે બોલીને ૨.૫ સેકન્ડ રોકાશો એટલે તપાસ શરૂ થશે.',
    analyzingTitle: 'તપાસ થઈ રહી છે...',
    speakingTitle: 'સતર્ક સલાહ સાંભળો...',
    followupTitle: 'હા કે ના બોલો',
    clarificationTitle: 'કૃપા કરીને હા કે ના બોલો',
    doneSpeakingBtn: 'તપાસ કરો',
    stopListeningBtn: 'રોકો',
    silenceReassurance: 'હું સાંભળી રહ્યો છું, તમે તમારી વાત બોલી શકો છો',
    inputPlaceholder: 'અહીં લખો અથવા Wispr Flow થી બોલો (Type or dictate)...',
    inputSubmitBtn: 'તપાસ કરો',
    micUnsupportedHint:
      'માઇક વગર પણ ઉપર લખી શકો છો અથવા નીચેના ડેમો અજમાવો.',
    replayVoiceBtn: 'ફરી સાંભળો',
    newCheckBtn: 'નવી તપાસ',
    sendAlertYesBtn: 'હા — એલર્ટ મોકલો',
    sendAlertNoBtn: 'ના — હમણાં નહીં',
    clarifyYesBtn: 'હા — વિગત નાખી છે',
    clarifyNoBtn: 'ના — કંઈ નથી નાખ્યું',
    alertSentSpoken: (name) =>
      `${name} ને એલર્ટ મોકલી દેવાયો છે. હવે તમે ફોન કાપી શકો છો, બધું સુરક્ષિત છે.`,
    alertDeclinedSpoken: 'ઠીક છે, એલર્ટ મોકલ્યો નથી. સાવધાન રહેજો.',
    demoSectionTitle: '૧-ટૅપ વોઇસ ડેમો (1-Tap Voice Scenarios)',
    demoSectionSubtitle:
      'માઇક વગર પણ અજમાવો — ક્લિક કરતા જ સંપૂર્ણ વોઇસ અને સુરક્ષા તપાસ ચાલશે:',
    edgeSectionTitle: 'એજ-કેસ અને સ્થિરતા ટેસ્ટ (Resilience Tests)',
    recentChecksTitle: 'તાજેતરની તપાસ',
  },
};
