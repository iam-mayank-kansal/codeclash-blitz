'use client';

import { useState, useEffect, useRef } from 'react';

export function useCountdown(initialSeconds: number, autoStart = false) {
  const [seconds,   setSeconds]   = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRunning && seconds > 0) {
      intervalRef.current = setInterval(() => setSeconds((s) => s - 1), 1000);
    } else if (seconds <= 0) {
      setIsRunning(false);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, seconds]);

  const start = () => setIsRunning(true);
  const stop  = () => setIsRunning(false);
  const reset = (s = initialSeconds) => { setSeconds(s); setIsRunning(false); };

  return { seconds, isRunning, start, stop, reset, isDone: seconds <= 0 };
}

export function useMatchTimer(startedAt: number | null, durationSecs: number) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => {
      setElapsed(Math.min(Math.floor((Date.now() - startedAt) / 1000), durationSecs));
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt, durationSecs]);

  const remaining = durationSecs - elapsed;
  const pct       = (elapsed / durationSecs) * 100;
  const isExpired = remaining <= 0;
  const isCritical = remaining <= 60;

  return { elapsed, remaining, pct, isExpired, isCritical };
}
