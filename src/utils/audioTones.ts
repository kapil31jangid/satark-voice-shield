let ringtoneInterval: ReturnType<typeof setInterval> | null = null;
let activeAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!activeAudioCtx || activeAudioCtx.state === 'closed') {
      activeAudioCtx = new Ctx();
    }
    if (activeAudioCtx.state === 'suspended') {
      void activeAudioCtx.resume();
    }
    return activeAudioCtx;
  } catch {
    return null;
  }
}

function playRingBurst(ctx: AudioContext, startTime: number, durationSec: number): void {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();

  // Classic Indian landline/mobile ringback cadence: 400Hz + 450Hz dual tone
  osc1.type = 'sine';
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(400, startTime);
  osc2.frequency.setValueAtTime(450, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.08, startTime + 0.03);
  gain.gain.setValueAtTime(0.08, startTime + durationSec - 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + durationSec + 0.02);
  osc2.stop(startTime + durationSec + 0.02);
}

export function startIndianRingtone(muted = false): void {
  stopIndianRingtone();
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const triggerCycle = () => {
    const now = ctx.currentTime + 0.02;
    playRingBurst(ctx, now, 0.38);
    playRingBurst(ctx, now + 0.56, 0.38);
  };

  triggerCycle();
  ringtoneInterval = setInterval(triggerCycle, 2400);
}

export function stopIndianRingtone(): void {
  if (ringtoneInterval) {
    clearInterval(ringtoneInterval);
    ringtoneInterval = null;
  }
}

export function playShieldInterceptChime(muted = false): void {
  stopIndianRingtone();
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + idx * 0.09;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  });
}
