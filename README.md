# Satark (सतर्क) — *Aapki Awaaz, Aapki Suraksha*

> **Voice-first scam detection, live call interruption, SMS/UPI link forensics, and family guardian protection for Indian senior citizens and first-time smartphone users.**
> Built for the **Wispr × Scaler "Build for Bharat" Hackathon (Round 2)**.

---

## Why Satark?

Every week across India, retired parents and first-time UPI users lose life savings to high-pressure phone & WhatsApp scams:
1. **"Your electricity meter will disconnect tonight at 9:30 PM unless you pay ₹10 via this WhatsApp link"**
2. **"I am calling from CBI / Police — your FedEx parcel has drugs, stay on video call under Digital Arrest"**
3. **"Bank KYC expired — read your OTP right now or your account will be blocked"**
4. **"Open this `upi://pay` link or scan this QR code and enter your UPI PIN to receive a refund"**
5. **"Download this `.apk` / AnyDesk / QuickSupport app to get your refund"**

Older adults rarely read tiny security banners while a scammer is shouting artificial deadlines on the phone. **Satark** gives them a calm, zero-friction voice shield in Hinglish / Hindi, English (India), and Gujarati — plus instant one-word (**"Haan"**) escalation to their trusted family guardian.

---

## Flagship Capabilities (Zero-Key Out-of-the-Box)

1. **Interactive "Live Scam Call Simulator":**
   - Tap **"Simulate Incoming Scam Call"** to experience a realistic Indian phone call screen (`+91 98192-44102 • Electricity Dept Officer`) with a pure Web Audio API Indian ringtone (`400Hz + 450Hz` cadence, zero audio files) and spoken Hinglish scammer pressure lines.
   - Tap **Satark Shield ("Kya ye sach hai?")** mid-call to watch Satark mute the scammer, play an intercept chime, and explain why the call is a scam.
2. **Real-Time Web Audio Mic Visualizer & Multi-Turn Interrogation:**
   - Connects `navigator.mediaDevices.getUserMedia` + `AudioContext` `AnalyserNode` so the central `140px` microphone ring and 7-bar spectrum pulse dynamically with live voice amplitude (gracefully falling back to CSS animation when mic access is unavailable).
   - **Multi-Turn Voice Interrogation:** On ambiguous or panicked inputs, Satark asks targeted yes/no questions (*"Kya aapne us link par apna UPI PIN daala hai?"* → *"Kya caller ne AnyDesk ya QuickSupport app install karne ko kaha hai?"*) and escalates from **AMBER** to **CRITICAL RED** or resolves calmly to **GREEN**.
   - **Urgency & Manipulation Signal Meter:** Visualizes detected psychological triggers (`Artificial Deadline`, `Authority Impersonation`, `Credential/PIN Harvest`, `Remote Access Trap`, `Fear & Isolation`).
3. **Voice-Explained Suspicious SMS & UPI Link Inspector (`src/engine/linkSmsAnalyzer.ts`):**
   - Switch to **"Check Suspicious SMS / Link"** to inspect pasted or dictated SMS messages and URLs (plus 3 one-click Indian scam presets).
   - Detects dangerous `.apk` payloads, `upi://pay` debit requests disguised as refunds (reading out the exact payee VPA and ₹ amount), non-HTTPS links, URL shorteners (`bit.ly`, etc.), and lookalike bank/utility domains — and speaks the danger aloud in plain Hinglish/Hindi/Gujarati.
4. **Live Family Guardian Dashboard (`/family` + Express Persistence):**
   - Express (`server/store.ts` + `server/app.ts`) persists alerts, timestamped Hinglish check logs, and trusted contacts in a zero-DB JSON store (`/app/data/satark-store.json`).
   - Switch to **"Family Guardian View"** (`/family`) in the header to see live incoming alerts from parents, urgency breakdowns, psychological triggers, and click **"Mark Safe & Send Reassurance"** or manage trusted family contacts.

---

## Quick Start with Docker (Zero-Key, Port 3000)

No `.env` file and no API keys required:

```bash
git clone https://github.com/kapil31jangid/satark-voice-shield.git
cd satark-voice-shield
docker compose up --build
```

Open **`http://localhost:3000`** for the Senior Voice Shield or **`http://localhost:3000/family`** for the Family Guardian Dashboard.

To stop the container:

```bash
docker compose down
```

---

## Local Development & Testing

```bash
# 1. Install dependencies
npm install

# 2. Run unit & API persistence tests
npm test

# 3. Type-check & build both client (dist/) and server (dist-server/)
npm run build

# 4. Start the production server on http://localhost:3000
npm start
```

---

## Optional Environment Variables

Satark works 100% locally without any API keys. If **Cloud AI Deep Check** is toggled on without a key, Satark cleanly displays `"API key not set — running local Satark Guard Engine"`. See [`.env.example`](.env.example) for optional OpenAI-compatible variables (`OPENAI_API_KEY`, `VITE_LLM_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, `PORT`).
