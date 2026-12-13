import type { CSSProperties } from 'react';
import { EyeOff, Snowflake, Sparkles } from 'lucide-react';
import { cn, formatDateTime, formatRelative } from '../lib/format';
import type { Thanks } from '../types';
import { Avatar } from './Avatar';
import { CategoryBadge } from './CategoryBadge';

interface ThanksCardProps {
  thanks: Thanks;
  index?: number;
  variant?: 'default' | 'compact' | 'modal' | 'profile';
  viewerId?: string | null;
  className?: string;
}

export function ThanksCard({
  thanks,
  index = 0,
  variant = 'default',
  viewerId = null,
  className,
}: ThanksCardProps) {
  const tilt = ((index % 3) - 1) * 0.55;
  const senderLabel = thanks.fromName
    ? viewerId && thanks.fromId === viewerId
      ? 'Вы'
      : thanks.fromName
    : 'Тайный коллега';
  const isMine = Boolean(viewerId && thanks.fromId === viewerId);

  return (
    <article
      className={cn(
        'thanks-card',
        variant === 'compact' && 'thanks-card--compact',
        variant === 'modal' && 'thanks-card--modal',
        variant === 'profile' && 'thanks-card--profile',
        thanks.isHidden && 'thanks-card--hidden',
        className,
      )}
      style={{ '--tilt': `${tilt}deg` } as CSSProperties}
    >
      <div className="thanks-card__stamp" aria-hidden="true">
        <Snowflake size={17} strokeWidth={1.7} />
        <span>спасибо</span>
      </div>

      <div className="thanks-card__top">
        <CategoryBadge category={thanks.category} tone="light" />
        <span className="thanks-card__date" title={formatDateTime(thanks.createdAt)}>
          {formatRelative(thanks.createdAt)}
        </span>
      </div>

      {thanks.isRevealed && (
        <span className="thanks-card__reveal">
          <Sparkles size={11} aria-hidden="true" />
          Тайна раскрыта
        </span>
      )}

      <blockquote className="thanks-card__message">{thanks.message}</blockquote>

      {thanks.isHidden && (
        <span className="thanks-card__hidden-badge">
          <EyeOff size={11} aria-hidden="true" />
          Скрыто модератором
        </span>
      )}

      <footer className="thanks-card__footer">
        <div className="thanks-card__people">
          <Avatar
            name={thanks.toName}
            size="xs"
            decorative
          />
          <div className="thanks-card__people-copy">
            <span className="thanks-card__label">Кому</span>
            <span className="thanks-card__person">{thanks.toName}</span>
          </div>
        </div>
        <div className="thanks-card__from">
          {thanks.fromName ? (
            isMine ? (
              <strong>Вы</strong>
            ) : (
              <>
                <span>От:</span>
                <strong>{senderLabel}</strong>
              </>
            )
          ) : (
            <>
              <EyeOff size={11} aria-hidden="true" />
              <strong>{senderLabel}</strong>
            </>
          )}
        </div>
      </footer>
    </article>
  );
}
