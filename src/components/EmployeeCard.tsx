import { Link } from 'react-router-dom';
import { CheckCircle2, Snowflake } from 'lucide-react';
import { cn } from '../lib/format';
import type { Employee } from '../types';
import { Avatar } from './Avatar';

interface EmployeeCardProps {
  employee: Employee;
  currentEmployeeId: string;
  maxPerRecipient: number;
  remaining: number;
  givenToCount: number;
  showCount: boolean;
  canGive?: boolean;
  compact?: boolean;
  onThanks: (employee: Employee) => void;
}

export function EmployeeCard({
  employee,
  currentEmployeeId,
  maxPerRecipient,
  remaining,
  givenToCount,
  showCount,
  canGive = true,
  compact = false,
  onThanks,
}: EmployeeCardProps) {
  const isSelf = employee.id === currentEmployeeId;
  const atLimit = givenToCount >= maxPerRecipient;
  const noSnowflakes = remaining <= 0;
  const closed = !canGive;
  const disabled = isSelf || atLimit || noSnowflakes || closed;

  let status = 'Ждёт спасибо';
  if (isSelf) status = 'Это вы';
  else if (closed) status = 'Приём спасибо завершён';
  else if (atLimit) status = `Вы сказали ${givenToCount}/${maxPerRecipient}`;
  else if (noSnowflakes) status = 'Снежинки закончились';
  else if (givenToCount > 0) status = `Сказано ${givenToCount}/${maxPerRecipient}`;

  const buttonLabel = atLimit
    ? 'Лимит'
    : givenToCount > 0
      ? 'Ещё спасибо'
      : 'Спасибо';

  return (
    <article
      className={cn(
        'employee-card',
        compact && 'employee-card--compact',
        isSelf && 'employee-card--self',
      )}
    >
      <Link
        to={`/profile/${employee.id}`}
        className="employee-card__main"
        aria-label={`Профиль: ${employee.fullName}`}
      >
        <Avatar
          name={employee.fullName}
          photoUrl={employee.photoUrl}
          size={compact ? 'sm' : 'md'}
          decorative
        />
        <div className="employee-card__copy">
          <h3 className="employee-card__name">{employee.fullName}</h3>
          <p className="employee-card__position">{employee.position || 'Коллега'}</p>
          {employee.about && (
            <p className="employee-card__about">{employee.about}</p>
          )}
        </div>
      </Link>

      <div className="employee-card__footer">
        {showCount ? (
          <span className="employee-card__count">
            <Snowflake size={13} aria-hidden="true" />
            {employee.receivedCount ?? 0}
          </span>
        ) : (
          <span
            className={cn(
              'employee-card__status',
              (givenToCount > 0 || isSelf) && 'employee-card__status--gold',
            )}
          >
            {givenToCount > 0 && !isSelf ? (
              <CheckCircle2 size={13} aria-hidden="true" />
            ) : null}
            {status}
          </span>
        )}

        {!isSelf && (
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={() => onThanks(employee)}
            disabled={disabled}
            title={
              closed
                ? 'Сейчас нельзя отправлять спасибо'
                : atLimit
                  ? `Этому коллеге уже сказано максимум спасибо (${maxPerRecipient})`
                  : noSnowflakes
                    ? 'У вас закончились снежинки'
                    : `Сказать спасибо ${employee.fullName}`
            }
          >
            <Snowflake size={13} aria-hidden="true" />
            {buttonLabel}
          </button>
        )}
      </div>
    </article>
  );
}
