import { Star } from 'lucide-react';
import { useCountdown } from '../hooks/useCountdown';
import { cn } from '../lib/format';

interface CountdownProps {
  target: string | null | undefined;
  label?: string;
  compact?: boolean;
  finishedLabel?: string;
  className?: string;
}

export function Countdown({
  target,
  label = 'До зажжения ёлки',
  compact = false,
  finishedLabel = 'Ёлка зажжена!',
  className,
}: CountdownProps) {
  const countdown = useCountdown(target);
  if (!target) return null;

  if (countdown.isFinished) {
    return (
      <div className={cn('countdown countdown--finished', compact && 'countdown--compact', className)}>
        <span className="countdown__label">{label}</span>
        <span className="countdown__finished">
          <Star size={14} aria-hidden="true" />
          {finishedLabel}
        </span>
      </div>
    );
  }

  const days = String(countdown.days).padStart(2, '0');
  const hours = String(countdown.hours).padStart(2, '0');
  const minutes = String(countdown.minutes).padStart(2, '0');
  const seconds = String(countdown.seconds).padStart(2, '0');
  const ariaLabel = `${label}: ${countdown.days} дн. ${countdown.hours} ч. ${countdown.minutes} мин.`;

  return (
    <div
      className={cn('countdown', compact && 'countdown--compact', className)}
      role="timer"
      aria-live="off"
      aria-label={ariaLabel}
    >
      <span className="countdown__label">{label}</span>
      <div className="countdown__cells">
        <div className="countdown__cell">
          <span className="countdown__value">{days}</span>
          <span className="countdown__unit">дней</span>
        </div>
        <div className="countdown__cell">
          <span className="countdown__value">{hours}</span>
          <span className="countdown__unit">часов</span>
        </div>
        <div className="countdown__cell">
          <span className="countdown__value">{minutes}</span>
          <span className="countdown__unit">минут</span>
        </div>
        <div className="countdown__cell">
          <span className="countdown__value">{seconds}</span>
          <span className="countdown__unit">секунд</span>
        </div>
      </div>
    </div>
  );
}
