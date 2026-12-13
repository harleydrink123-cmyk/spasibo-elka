import type { CSSProperties } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { clamp, cn, plural } from '../lib/format';

interface ProgressGarlandProps {
  value: number;
  max: number;
  activeEmployees: number;
  finale?: boolean;
  className?: string;
}

const BULBS = 22;

export function ProgressGarland({
  value,
  max,
  activeEmployees,
  finale = false,
  className,
}: ProgressGarlandProps) {
  const safeMax = Math.max(max, 1);
  const percent = clamp((value / safeMax) * 100, 0, 100);
  const lit = Math.round((clamp(value, 0, safeMax) / safeMax) * BULBS);
  const goalReached = value >= safeMax;
  const complete = finale || goalReached;
  const remaining = Math.max(safeMax - value, 0);
  const employeeWord = plural(activeEmployees, 'коллеги', 'коллег', 'коллег');

  return (
    <div className={cn('progress-card', complete && 'is-complete', className)}>
      <div className="progress-card__top">
        <span className="progress-card__label">
          {complete ? (
            <Star size={15} aria-hidden="true" />
          ) : (
            <Sparkles size={15} aria-hidden="true" />
          )}
          {complete ? 'Ёлка горит' : 'До зажжения ёлки'}
        </span>
        <div className="progress-card__numbers">
          <span className="progress-card__value">{value}</span>
          <span className="progress-card__max">/ {max}</span>
        </div>
      </div>

      <div
        className="garland"
        role="progressbar"
        aria-label="Прогресс до зажжения ёлки"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.min(value, safeMax)}
      >
        <div className="garland__track">
          <div
            className="garland__fill"
            style={{ '--progress': `${percent}%` } as CSSProperties}
          />
        </div>
        <div className="garland__bulbs" aria-hidden="true">
          {Array.from({ length: BULBS }, (_, index) => (
            <span
              key={index}
              className={cn('garland__bulb', index < lit && 'is-lit')}
            />
          ))}
        </div>
      </div>

      <div className="progress-card__meta">
        <span>
          Уже <strong>{value}</strong>{' '}
          {plural(value, 'тёплое слово', 'тёплых слова', 'тёплых слов')} от{' '}
          {activeEmployees} {employeeWord}
        </span>
        {goalReached ? (
          <span className="progress-card__complete">
            <Star size={12} aria-hidden="true" />
            Цель достигнута
          </span>
        ) : finale ? (
          <span className="progress-card__complete">
            <Star size={12} aria-hidden="true" />
            Финал: ёлка зажжена
          </span>
        ) : (
          <span>
            Осталось <strong>{remaining}</strong> до цели
          </span>
        )}
      </div>
    </div>
  );
}
