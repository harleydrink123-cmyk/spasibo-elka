import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Snowflake } from 'lucide-react';
import { getRandomPrediction } from '../data/predictions';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { cn, mulberry32 } from '../lib/format';

interface SnowflakeDot {
  left: string;
  delay: string;
  duration: string;
  drift: string;
  size: string;
}

export function SnowGlobe() {
  const [prediction, setPrediction] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const reduced = useReducedMotion();
  const timerRef = useRef<number | null>(null);

  const dots = useMemo<SnowflakeDot[]>(() => {
    const random = mulberry32(777001);
    return Array.from({ length: 14 }, () => ({
      left: `${8 + random() * 84}%`,
      delay: `${(-random() * 4).toFixed(2)}s`,
      duration: `${(2.8 + random() * 2.6).toFixed(2)}s`,
      drift: `${(-18 + random() * 36).toFixed(0)}px`,
      size: `${(1.6 + random() * 2.2).toFixed(1)}px`,
    }));
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const shake = () => {
    if (shaking) return;
    setPrediction((previous) => getRandomPrediction(previous ?? undefined));
    setShaking(true);
    if (reduced) {
      setShaking(false);
      return;
    }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setShaking(false), 760);
  };

  return (
    <div className="snow-globe-card">
      <div className="snow-globe-card__head">
        <Snowflake size={15} aria-hidden="true" />
        Снежный шар
      </div>

      <button
        type="button"
        className={cn('snow-globe', shaking && 'is-shaking')}
        onClick={shake}
        aria-label="Потрясти снежный шар и получить новогоднее предсказание"
      >
        <span className="snow-globe__dome" aria-hidden="true">
          <span className="snow-globe__scene">
            <span className="snow-globe__tree">
              <span className="snow-globe__star" />
            </span>
          </span>
          {dots.map((dot, index) => (
            <span
              key={index}
              className="snow-globe__snow"
              style={
                {
                  left: dot.left,
                  animationDelay: dot.delay,
                  animationDuration: dot.duration,
                  '--drift': dot.drift,
                  width: dot.size,
                  height: dot.size,
                } as CSSProperties
              }
            />
          ))}
        </span>
        <span className="snow-globe__base" aria-hidden="true" />
        <span className="snow-globe__cta">Потрясите шар</span>
      </button>

      <div aria-live="polite">
        {prediction ? (
          <div className="snow-globe__note">
            <span className="snow-globe__note-label">Предсказание</span>
            <span className="snow-globe__note-text">{prediction}</span>
          </div>
        ) : (
          <p className="snow-globe__note-empty">
            Потрясите шар — ёлка подскажет, что вас ждёт в новом году.
          </p>
        )}
      </div>
    </div>
  );
}
