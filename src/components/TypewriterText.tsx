import React, { useEffect, useState } from 'react';

interface TypewriterTextProps {
  text: string;
  speedMs?: number;
  startDelayMs?: number;
  reducedMotion?: boolean;
  replayKey?: number;
  onComplete?: () => void;
  className?: string;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  speedMs = 24,
  startDelayMs = 0,
  reducedMotion = false,
  replayKey = 0,
  onComplete,
  className = '',
}) => {
  const [displayedCount, setDisplayedCount] = useState(reducedMotion ? text.length : 0);

  useEffect(() => {
    if (reducedMotion) {
      setDisplayedCount(text.length);
      onComplete?.();
      return;
    }

    setDisplayedCount(0);
    let idx = 0;
    let intervalId: number | null = null;

    const timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        idx += 1;
        setDisplayedCount(idx);
        if (idx >= text.length) {
          if (intervalId !== null) clearInterval(intervalId);
          onComplete?.();
        }
      }, speedMs);
    }, startDelayMs);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId !== null) clearInterval(intervalId);
    };
  }, [text, speedMs, startDelayMs, reducedMotion, replayKey, onComplete]);

  const isDone = displayedCount >= text.length;

  return (
    <span className={className}>
      {text.slice(0, displayedCount)}
      {!isDone && !reducedMotion && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[0.12em] bg-[#f472b6]"
        />
      )}
    </span>
  );
};
