import { useMemo } from 'react';
import { CalendarDays, Snowflake } from 'lucide-react';
import { getDailyPrompt, type DailyPrompt } from '../data/prompts';

interface DailyIdeaProps {
  onUse: (prompt: DailyPrompt) => void;
  disabled?: boolean;
}

export function DailyIdea({ onUse, disabled = false }: DailyIdeaProps) {
  const prompt = useMemo(() => getDailyPrompt(new Date()), []);

  return (
    <div className="idea-card">
      <div className="idea-card__head">
        <CalendarDays size={15} aria-hidden="true" />
        Идея дня
      </div>
      <h3 className="idea-card__title">{prompt.title}</h3>
      <p className="idea-card__text">{prompt.text}</p>
      <button
        type="button"
        className="btn btn--ghost btn--small idea-card__action"
        onClick={() => onUse(prompt)}
        disabled={disabled}
      >
        <Snowflake size={14} aria-hidden="true" />
        {disabled ? 'Игра завершена' : 'Сказать спасибо'}
      </button>
    </div>
  );
}
