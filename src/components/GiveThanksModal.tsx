import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  CheckCircle2,
  EyeOff,
  Search,
  Send,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/categories';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { cn, getErrorMessage, plural } from '../lib/format';
import type { CategoryId, Employee, GiveThanksResult } from '../types';
import { Avatar } from './Avatar';
import { CategoryIcon } from './CategoryIcon';
import { Modal } from './Modal';

interface GiveThanksModalProps {
  open: boolean;
  onClose: () => void;
  recipientId?: string | null;
  idea?: string | null;
  onSuccess?: (result: GiveThanksResult) => void;
}

export function GiveThanksModal({
  open,
  onClose,
  recipientId,
  idea,
  onSuccess,
}: GiveThanksModalProps) {
  const { state, giveThanks } = useApp();
  const reduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<CategoryId>('help');
  const [anonymous, setAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<GiveThanksResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedId(recipientId ?? null);
    setQuery('');
    setMessage('');
    setCategory('help');
    setAnonymous(false);
    setSubmitting(false);
    setError(null);
    setSuccess(null);
  }, [open, recipientId]);

  const employees = useMemo<Employee[]>(() => {
    if (!state) return [];
    return state.employees.filter((employee) => employee.id !== state.me.id);
  }, [state]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ru');
    if (!normalized) return employees;
    return employees.filter((employee) =>
      `${employee.fullName} ${employee.position}`
        .toLocaleLowerCase('ru')
        .includes(normalized),
    );
  }, [employees, query]);

  if (!state) return null;

  const selected = employees.find((employee) => employee.id === selectedId) ?? null;
  const givenToSelected = selectedId
    ? state.myStats.givenTo[selectedId] ?? 0
    : 0;
  const pairLimitReached =
    selected !== null &&
    givenToSelected >= state.settings.maxThanksPerRecipient;
  const remaining = state.myStats.remaining;
  const phase = state.phase;
  const canGive = phase === 'active' && remaining > 0;
  const canSubmit =
    Boolean(selected) &&
    message.trim().length >= 3 &&
    canGive &&
    !pairLimitReached &&
    !submitting;

  const close = () => {
    if (!submitting) onClose();
  };

  const handleSelect = (employee: Employee) => {
    setSelectedId(employee.id);
    setError(null);
  };

  const triggerConfetti = () => {
    if (reduced) return;
    confetti({
      particleCount: 90,
      spread: 74,
      origin: { y: 0.68 },
      colors: ['#f5c56b', '#ffe6a8', '#d75b68', '#bfe6ff', '#9be3c0'],
      scalar: 0.95,
      disableForReducedMotion: true,
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) {
      setError('Выберите коллегу, которому хотите сказать спасибо.');
      return;
    }
    if (message.trim().length < 3) {
      setError('Напишите, за что вы благодарите.');
      return;
    }
    if (pairLimitReached) {
      setError(
        `Этому коллеге вы уже сказали максимум спасибо (${state.settings.maxThanksPerRecipient}). Выберите другого.`,
      );
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await giveThanks({
        toId: selected.id,
        message: message.trim(),
        category,
        isAnonymous: anonymous,
      });
      setSuccess(result);
      triggerConfetti();
      onSuccess?.(result);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const phaseMessage =
    phase === 'upcoming'
      ? 'Игра ещё не началась. Загляните чуть позже — ёлка уже ждёт.'
      : phase === 'finished'
        ? 'Приём спасибо завершён. Совсем скоро финал и итоги.'
        : phase === 'finale'
          ? 'Игра завершена: ёлка зажжена, итоги подведены.'
          : null;

  return (
    <Modal
      open={open}
      onClose={close}
      title={success ? 'Спасибо отправлено' : 'Сказать спасибо'}
      subtitle={
        success
          ? undefined
          : idea
            ? 'Идея дня уже подсказывает, кому сказать спасибо.'
            : 'Тёплые слова делают ёлку ярче.'
      }
    >
      {success ? (
        <div className="give-success">
          <div className="give-success__icon" aria-hidden="true">
            <Snowflake size={38} strokeWidth={1.5} />
          </div>
          <h3 className="give-success__title">Ещё один огонёк!</h3>
          <p className="give-success__text">
            Ваше спасибо улетело на ёлку. Получатель:{' '}
            <strong>{success.recipientName}</strong>. На ёлке стало на одно
            тёплое слово больше.
          </p>
          <div className="give-form__limits">
            <Snowflake size={15} aria-hidden="true" />
            Осталось снежинок: <strong>{state.myStats.remaining}</strong>
            {state.myStats.remaining > 0
              ? ' · можно сказать ещё'
              : ' · на сегодня всё'}
          </div>
          <div className="give-success__actions">
            <button type="button" className="btn btn--quiet" onClick={close}>
              Вернуться на ёлку
            </button>
            {state.myStats.remaining > 0 && state.phase === 'active' && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setSuccess(null);
                  setSelectedId(null);
                  setMessage('');
                  setCategory('help');
                  setAnonymous(false);
                  setError(null);
                }}
              >
                <Sparkles size={16} aria-hidden="true" />
                Сказать ещё
              </button>
            )}
          </div>
        </div>
      ) : (
        <form className="give-form" onSubmit={handleSubmit}>
          {phaseMessage && (
            <div className="alert alert--info" role="status">
              <AlertCircle size={16} aria-hidden="true" />
              {phaseMessage}
            </div>
          )}

          {remaining <= 0 && (
            <div className="alert alert--info" role="status">
              <Snowflake size={16} aria-hidden="true" />
              У вас закончились снежинки. Вы всё ещё можете читать стену и
              поддерживать коллег.
            </div>
          )}

          <div className="give-form__section">
            <div className="give-form__section-head">
              <span className="give-form__label">Кому сказать спасибо?</span>
              {!selected && (
                <span className="hint">
                  {employees.length}{' '}
                  {plural(employees.length, 'коллега', 'коллеги', 'коллег')}
                </span>
              )}
            </div>

            {selected ? (
              <div className="recipient-selected">
                <Avatar
                  name={selected.fullName}
                  photoUrl={selected.photoUrl}
                  size="md"
                  decorative
                />
                <div className="recipient-selected__copy">
                  <span className="recipient-selected__name">
                    {selected.fullName}
                  </span>
                  <span className="recipient-selected__position">
                    {selected.position || 'Коллега'}
                  </span>
                </div>
                <button
                  type="button"
                  className="recipient-selected__change"
                  onClick={() => {
                    setSelectedId(null);
                    setError(null);
                  }}
                >
                  Изменить
                </button>
              </div>
            ) : (
              <>
                <div className="recipient-search">
                  <Search size={16} aria-hidden="true" />
                  <input
                    className="input"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Найти коллегу…"
                    aria-label="Найти коллегу"
                  />
                </div>
                <div className="recipient-list">
                  {filtered.length === 0 ? (
                    <p className="hint" style={{ gridColumn: '1 / -1' }}>
                      Никого не нашли. Попробуйте другое имя.
                    </p>
                  ) : (
                    filtered.map((employee) => {
                      const count = state.myStats.givenTo[employee.id] ?? 0;
                      const limit =
                        count >= state.settings.maxThanksPerRecipient;
                      return (
                        <button
                          type="button"
                          key={employee.id}
                          className="recipient-option"
                          onClick={() => handleSelect(employee)}
                          disabled={limit}
                          title={
                            limit
                              ? `Вы уже сказали этому коллеге максимум спасибо (${state.settings.maxThanksPerRecipient})`
                              : `Выбрать ${employee.fullName}`
                          }
                        >
                          <Avatar
                            name={employee.fullName}
                            photoUrl={employee.photoUrl}
                            size="sm"
                            decorative
                          />
                          <span className="recipient-option__copy">
                            <span className="recipient-option__name">
                              {employee.fullName}
                            </span>
                            <span className="recipient-option__position">
                              {employee.position || 'Коллега'}
                            </span>
                          </span>
                          <span className="recipient-option__limit">
                            {count}/{state.settings.maxThanksPerRecipient}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>

          <div className="give-form__section">
            <label className="give-form__label" htmlFor="thanks-message">
              За что спасибо?
            </label>
            {idea && (
              <div className="note">
                <Sparkles size={14} aria-hidden="true" />
                <span>
                  <strong>Идея дня:</strong> {idea}
                </span>
              </div>
            )}
            <textarea
              id="thanks-message"
              className="textarea"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Например: спасибо за помощь с квартальным отчётом — ты спас меня в последний день!"
              maxLength={1000}
              rows={5}
              aria-invalid={Boolean(error && message.trim().length < 3)}
            />
            <div className="flex justify-between gap-8">
              <span className="hint">
                Лучше всего — конкретно и от души. Минимум 3 символа.
              </span>
              <span className="field__counter">{message.length} / 1000</span>
            </div>
          </div>

          <div className="give-form__section">
            <span className="give-form__label">За что именно?</span>
            <div className="category-picker" role="group" aria-label="Категория благодарности">
              {CATEGORIES.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={cn(
                    'category-option',
                    category === item.id && 'is-selected',
                  )}
                  style={{ '--cat': item.color } as CSSProperties}
                  onClick={() => setCategory(item.id)}
                  aria-pressed={category === item.id}
                  title={item.description}
                >
                  <CategoryIcon category={item.id} size={14} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {state.settings.allowAnonymous && (
            <label className="switch">
              <input
                className="switch__input"
                type="checkbox"
                checked={anonymous}
                onChange={(event) => setAnonymous(event.target.checked)}
              />
              <span className="switch__track" aria-hidden="true" />
              <span className="switch__copy">
                <span className="switch__title">
                  <EyeOff size={13} aria-hidden="true" style={{ marginRight: 5 }} />
                  Отправить тайно
                </span>
                <span className="switch__hint">
                  Получатель увидит слова, но не имя. Имена откроются в финале,
                  если администратор включит это.
                </span>
              </span>
            </label>
          )}

          <div className="give-form__limits">
            <Snowflake size={15} aria-hidden="true" />
            <span>
              У вас осталось <strong>{remaining}</strong>{' '}
              {plural(remaining, 'снежинка', 'снежинки', 'снежинок')}
            </span>
            <span>·</span>
            <span>
              Одному коллеге — не больше{' '}
              <strong>{state.settings.maxThanksPerRecipient}</strong>
            </span>
            {selected && (
              <>
                <span>·</span>
                <span>
                  {selected.fullName.split(' ')[0]}: <strong>{givenToSelected}</strong>/
                  {state.settings.maxThanksPerRecipient}
                </span>
              </>
            )}
          </div>

          {pairLimitReached && selected && (
            <div className="alert alert--info" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              Этому коллеге вы уже сказали максимум спасибо. Самое время выбрать
              другого — тёплых слов хватит на всех.
            </div>
          )}

          {error && (
            <div className="alert alert--error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              {error}
            </div>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn--quiet" onClick={close}>
              Отмена
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={!canSubmit}
            >
              {submitting ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <Send size={16} aria-hidden="true" />
              )}
              Отправить спасибо
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
