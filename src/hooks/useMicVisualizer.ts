import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_BARS = [0.25, 0.4, 0.55, 0.7, 0.55, 0.4, 0.25];

export function useMicVisualizer() {
  const [level, setLevel] = useState(0);
  const [bars, setBars] = useState<number[]>(DEFAULT_BARS);
  const [isLiveAudio, setIsLiveAudio] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopVisualizer = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
    setIsLiveAudio(false);
    setLevel(0);
    setBars(DEFAULT_BARS);
  }, []);

  const startVisualizer = useCallback(async () => {
    stopVisualizer();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      const audioCtx = new Ctx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      setIsLiveAudio(true);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i += 1) {
          sum += dataArray[i];
        }
        const avg = sum / (dataArray.length * 255);
        const normalizedLevel = Math.min(1, avg * 2.4);

        const nextBars = Array.from({ length: 7 }, (_, idx) => {
          const binIndex = Math.min(dataArray.length - 1, 2 + idx * 4);
          const val = dataArray[binIndex] / 255;
          return Math.max(0.18, Math.min(1, val * 1.45));
        });

        setLevel(normalizedLevel);
        setBars(nextBars);
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
      return true;
    } catch {
      // Graceful fallback to CSS animation when mic access is unavailable/denied
      setIsLiveAudio(false);
      return false;
    }
  }, [stopVisualizer]);

  useEffect(() => {
    return () => {
      stopVisualizer();
    };
  }, [stopVisualizer]);

  return {
    level,
    bars,
    isLiveAudio,
    startVisualizer,
    stopVisualizer,
  };
}
