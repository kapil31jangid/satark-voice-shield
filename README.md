# Satark (सतर्क) — *Aapki Awaaz, Aapki Suraksha*

> **Voice-first scam detection and everyday banking advisor for Indian senior citizens and first-time smartphone users.**
> Built for the **Wispr × Scaler "Build for Bharat" Hackathon (Round 2)**.

---

## Why Satark?

Every week across India, retired parents and first-time UPI users lose life savings to five fast-moving phone scams:
1. **"Your electricity meter will be cut tonight at 9 PM unless you pay ₹10 on this link"**
2. **"I am calling from CBI / Police — your FedEx parcel has drugs, stay on video call under Digital Arrest"**
3. **"Bank KYC expired — read your OTP right now or your account will be blocked"**
4. **"Scan this QR code and enter your UPI PIN to receive money I sent by mistake"**
5. **"Download AnyDesk / QuickSupport APK to get your refund"**

Older adults rarely read tiny security banners or navigate multi-screen banking apps while someone is shouting urgency on the phone. **Satark** meets them where they are: one giant microphone button, calm Hinglish / Hindi / English (India) / Gujarati voice guidance, and one-word (**"Haan"**) WhatsApp escalation to a trusted family guardian.

---

## Zero-Key Out-of-the-Box Architecture

Satark runs **100% out-of-the-box with zero `.env` files and zero API keys**:

- **Frontend (`React 19 + TypeScript + Vite + Tailwind CSS v4`):**
  - High-contrast, senior-friendly UI (`#FAF9F6` warm off-white background, `#0F172A` navy text, `18px–22px+` readable copy, `>= 56px` touch targets, `140px × 140px` central microphone button).
  - **Web Speech API (`SpeechRecognition` + `speechSynthesis`)** tuned for `hi-IN`, `en-IN`, and `gu-IN` with a **2.5-second pause buffer** (so elders never get cut off mid-breath), **6-second gentle silence handling**, and **calm `0.92x` spoken guidance**.
  - **Universal Demo & Accessibility Fallbacks:** 4 one-tap simulated voice scenarios, 3 edge-case resilience controls (*Test Noisy Room*, *Panicked Partial Input*, *Simulate Silence*), and a **"Type or dictate via Wispr Flow"** text bar.
- **Local Hinglish/Indian Scam Guard Engine (`src/engine/scamClassifier.ts`):**
  - Normalizes Devanagari, Gujarati, and common Indian STT phonetic mishearings (`"kay why see"` → `kyc`, `"o tee pee"` → `otp`, `"light bill"` → `bijli bill`, `"fed ex"` → `fedex`, `"any desk"` → `anydesk`).
  - Classifies into **RED (`KHATRA — Fraud Alert`)**, **AMBER (`SAVDHAAN — Pehle Verify Karein`)**, and **GREEN (`SURAKSHIT — Safe Routine Query`)**, plus a clarifying-question flow when someone panics after tapping an unknown link.
- **Production Express Server (`server/index.ts`):**
  - Serves the production Vite bundle on port `3000` alongside `/api/health`, `/api/analyze`, and `/api/guardian-alert`.
  - Supports an optional `OPENAI_API_KEY` / `VITE_LLM_API_KEY` when **Cloud AI Deep Check** is toggled on — and if no key is configured, responds cleanly with `"API key not set — running local Satark Guard Engine"` without ever blocking or crashing.

---

## Quick Start with Docker (Zero-Key, Recommended)

No `.env` file or API keys needed:

```bash
git clone <your-repo-url>
cd satark-voice-shield
docker compose up --build
```

Then open **`http://localhost:3000`** in Chrome / Edge (or any browser).

To stop the container:

```bash
docker compose down
```

---

## Local Development & Verification

```bash
# 1. Install dependencies
npm install

# 2. Run deterministic classifier unit tests
npm test

# 3. Type-check & build both client (dist/) and server (dist-server/)
npm run build

# 4. Start the production server on http://localhost:3000
npm start
```

For hot-reload frontend development alongside the API server, run `npm run dev:server` in one terminal (port `3000`) and `npm run dev` in another (port `5173`, proxying `/api` to `3000`).

---

## Optional Environment Variables

Satark works completely without these. If you want to enable optional Cloud AI refinement alongside the Local Guard floor, see [`.env.example`](.env.example):

| Variable | Default | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | *(empty)* | Optional OpenAI-compatible API key for **Cloud AI Deep Check** |
| `VITE_LLM_API_KEY` | *(empty)* | Optional fallback key name supported by `/api/analyze` and UI indicator |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Optional OpenAI-compatible endpoint URL |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model used when Cloud AI Deep Check is enabled with a key |
| `PORT` | `3000` | HTTP server port inside/outside Docker |

---

## Demo Scenarios to Try on `http://localhost:3000`

1. **Electricity Disconnection Scam (RED):** Tap *"Bijli Bill Raat 9 Baje Katega"* → hear the calm Hinglish warning → tap or say **"Haan"** to dispatch the WhatsApp Guardian Alert card to **Rohan (Son)**.
2. **Digital Arrest / Fake Police Parcel (RED):** Tap *"Fake CBI / Drugs Parcel Video Call"* → see instant `1930` Cyber Crime Helpline action & Do's/Don'ts.
3. **UPI QR Receive-Money Trap (RED):** Tap *"QR Scan Karke Paise Receive Karein"* → clear rule explaining UPI PIN only deducts money.
4. **Safe Routine Banking Query (GREEN):** Tap *"Pension Passbook Kaise Check Karein?"* → calm, reassuring everyday banking guidance with no false alarm.
5. **Resilience Edge Cases:**
   - **Test Noisy Room:** Triggers gentle retry prompt instead of a harsh error.
   - **Simulate Panicked Partial Input:** Asks a single clarifying question (*"Kya aapne us link par apna UPI PIN ya bank details daali hain?"*) and escalates based on Yes/No.
   - **Simulate Silence:** Plays the gentle `"Main sun raha hoon, aap apni baat bol sakte hain"` reassurance and resets cleanly to Idle.
   - **Cloud AI Deep Check (Zero-Key):** Toggle **Cloud AI Deep Check** in the header without any API key to see the friendly `"API key not set — running local Satark Guard Engine"` badge.
