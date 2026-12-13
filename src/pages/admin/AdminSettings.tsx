import { useEffect, useState, type FormEvent } from 'react';
import { ArchiveRestore, RefreshCw, Save, Star } from 'lucide-react';
import { IS_DEMO } from '../../config';
import { useApp } from '../../context/AppContext';
import {
  formatDateTime,
  fromDateTimeLocal,
  getErrorMessage,
  toDateTimeLocal,
} from '../../lib/format';
import type { AdminData, Settings } from '../../types';
import { ConfirmDialog } from '../../components/ConfirmDialog';

interface AdminSettingsProps {
  data: AdminData;
  reload: () => Promise<void>;
}

interface FormState {
  eventTitle: string;
  eventTagline: string;
  eventStart: string;
  eventEnd: string;
  finaleAt: string;
  goal: number;
  maxThanksPerUser: number;
  maxThanksPerRecipient: number;
  allowAnonymous: boolean;
  revealAnonymous: boolean;
}

function toForm(settings: Settings): FormState {
  return {
    eventTitle: settings.eventTitle,
    eventTagline: settings.eventTagline,
    eventStart: toDateTimeLocal(settings.eventStart),
    eventEnd: toDateTimeLocal(settings.eventEnd),
    finaleAt: toDateTimeLocal(settings.finaleAt),
    goal: settings.goal,
    maxThanksPerUser: settings.maxThanksPerUser,
    maxThanksPerRecipient: settings.maxThanksPerRecipient,
    allowAnonymous: settings.allowAnonymous,
    revealAnonymous: settings.revealAnonymous,
  };
}

export function AdminSettings({ data, reload }: AdminSettingsProps) {
  const { api, showToast } = useApp();
  const [form, setForm] = useState<FormState>(() => toForm(data.settings));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finaleConfirm, setFinaleConfirm] = useState(false);
  const [finaleSaving, setFinaleSaving] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [resetSaving, setResetSaving] = useState(false);

  useEffect(() => {
    setForm(toForm(data.settings));
  }, [data.settings]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const validate = (): string | null => {
    if (form.eventTitle.trim().length < 2) {
      return 'Укажите название события.';
    }
    const start = new Date(form.eventStart).getTime();
    const end = new Date(form.eventEnd).getTime();
    const finale = new Date(form.finaleAt).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || Number.isNaN(finale)) {
      return 'Проверьте даты и время.';
    }
    if (start >= end) {
      return 'Дата окончания должна быть позже начала.';
    }
    if (form.goal < 1) return 'Цель должна быть больше нуля.';
    if (form.maxThanksPerUser < 1) {
      return 'Лимит спасибо на человека должен быть больше нуля.';
    }
    if (form.maxThanksPerRecipient < 1) {
      return 'Лимит на одного коллегу должен быть больше нуля.';
    }
    return null;
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validate();
    if (validation) {
      setError(validation);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const next: Settings = {
        ...data.settings,
        eventTitle: form.eventTitle.trim(),
        eventTagline: form.eventTagline.trim(),
        eventStart: fromDateTimeLocal(form.eventStart),
        eventEnd: fromDateTimeLocal(form.eventEnd),
        finaleAt: fromDateTimeLocal(form.finaleAt),
        goal: Math.round(form.goal),
        maxThanksPerUser: Math.round(form.maxThanksPerUser),
        maxThanksPerRecipient: Math.round(form.maxThanksPerRecipient),
        allowAnonymous: form.allowAnonymous,
        revealAnonymous: form.revealAnonymous,
      };
      const saved = await api.admin.updateSettings(next);
      setForm(toForm(saved));
      await reload();
      showToast('Настройки сохранены.', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleFinale = async () => {
    setFinaleSaving(true);
    try {
      await api.admin.updateSettings({
        ...data.settings,
        finaleMode: !data.settings.finaleMode,
      });
      await reload();
      showToast(
        data.settings.finaleMode
          ? 'Игра снова активна, рейтинг скрыт.'
          : 'Ёлка зажжена! Рейтинг открыт.',
        'success',
      );
      setFinaleConfirm(false);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setFinaleSaving(false);
    }
  };

  const resetDemo = async () => {
    setResetSaving(true);
    try {
      await api.admin.resetDemo();
      await reload();
      showToast('Демо-данные сброшены.', 'success');
      setResetConfirm(false);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setResetSaving(false);
    }
  };

  const finale = data.settings.finaleMode;

  return (
    <div className="admin-section">
      <form className="admin-form" onSubmit={handleSave}>
        <div className="admin-settings-grid">
          <div className="admin-card">
            <div className="admin-card__head">
              <span className="admin-card__title">Событие</span>
            </div>
            <div className="admin-card__body admin-form">
              <div className="field">
                <label className="field__label" htmlFor="settings-title">
                  Название
                </label>
                <input
                  id="settings-title"
                  className="input"
                  value={form.eventTitle}
                  onChange={(event) => update('eventTitle', event.target.value)}
                  maxLength={80}
                  required
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="settings-tagline">
                  Слоган
                </label>
                <input
                  id="settings-tagline"
                  className="input"
                  value={form.eventTagline}
                  onChange={(event) => update('eventTagline', event.target.value)}
                  maxLength={140}
                  placeholder="Скажи спасибо — зажги огонёк"
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="settings-start">
                  Начало игры
                </label>
                <input
                  id="settings-start"
                  className="input"
                  type="datetime-local"
                  value={form.eventStart}
                  onChange={(event) => update('eventStart', event.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="settings-end">
                  Окончание приёма спасибо
                </label>
                <input
                  id="settings-end"
                  className="input"
                  type="datetime-local"
                  value={form.eventEnd}
                  onChange={(event) => update('eventEnd', event.target.value)}
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="settings-finale">
                  Время финала
                </label>
                <input
                  id="settings-finale"
                  className="input"
                  type="datetime-local"
                  value={form.finaleAt}
                  onChange={(event) => update('finaleAt', event.target.value)}
                />
                <span className="hint">
                  По этому времени на главной идёт обратный отсчёт. Сам финал
                  включается вручную.
                </span>
              </div>
              <span className="hint">
                Все даты и время — в вашем часовом поясе.
              </span>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card__head">
              <span className="admin-card__title">Правила игры</span>
            </div>
            <div className="admin-card__body admin-form">
              <div className="field">
                <label className="field__label" htmlFor="settings-goal">
                  Общая цель, огоньков
                </label>
                <input
                  id="settings-goal"
                  className="input"
                  type="number"
                  min={1}
                  value={form.goal}
                  onChange={(event) => update('goal', Number(event.target.value))}
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="settings-max-user">
                  Спасибо на человека
                </label>
                <input
                  id="settings-max-user"
                  className="input"
                  type="number"
                  min={1}
                  value={form.maxThanksPerUser}
                  onChange={(event) =>
                    update('maxThanksPerUser', Number(event.target.value))
                  }
                />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="settings-max-recipient">
                  Максимум одному коллеге
                </label>
                <input
                  id="settings-max-recipient"
                  className="input"
                  type="number"
                  min={1}
                  value={form.maxThanksPerRecipient}
                  onChange={(event) =>
                    update('maxThanksPerRecipient', Number(event.target.value))
                  }
                />
              </div>
              <label className="switch">
                <input
                  className="switch__input"
                  type="checkbox"
                  checked={form.allowAnonymous}
                  onChange={(event) =>
                    update('allowAnonymous', event.target.checked)
                  }
                />
                <span className="switch__track" aria-hidden="true" />
                <span className="switch__copy">
                  <span className="switch__title">Разрешить тайные спасибо</span>
                  <span className="switch__hint">
                    Получатель увидит слова, но не имя отправителя.
                  </span>
                </span>
              </label>
              <label className="switch">
                <input
                  className="switch__input"
                  type="checkbox"
                  checked={form.revealAnonymous}
                  onChange={(event) =>
                    update('revealAnonymous', event.target.checked)
                  }
                />
                <span className="switch__track" aria-hidden="true" />
                <span className="switch__copy">
                  <span className="switch__title">
                    Раскрыть тайных отправителей в финале
                  </span>
                  <span className="switch__hint">
                    Работает только при включённом финальном режиме.
                  </span>
                </span>
              </label>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        )}

        <div className="admin-settings-actions">
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <Save size={15} aria-hidden="true" />
            )}
            Сохранить настройки
          </button>
        </div>
      </form>

      <div className="admin-card">
        <div className="admin-card__head">
          <span className="admin-card__title">
            <Star size={15} aria-hidden="true" />
            Финальный режим
          </span>
          <span
            className={
              finale
                ? 'admin-badge admin-badge--active'
                : 'admin-badge admin-badge--inactive'
            }
          >
            {finale ? 'ёлка зажжена' : 'игра идёт'}
          </span>
        </div>
        <div className="admin-card__body" style={{ display: 'grid', gap: 12 }}>
          <p className="admin-danger__text" style={{ fontSize: '0.8rem' }}>
            {finale
              ? 'Приём спасибо остановлен. Рейтинг, топ-3 и подиум открыты всем. Можно вернуть игру в активный режим — рейтинг снова скроется.'
              : `Приём спасибо идёт до ${formatDateTime(
                  data.settings.eventEnd,
                )}. Когда будете готовы подвести итоги, зажгите ёлку: приём остановится, а рейтинг откроется всем.`}
          </p>
          <div>
            <button
              type="button"
              className={finale ? 'btn btn--quiet' : 'btn btn--primary'}
              onClick={() => setFinaleConfirm(true)}
            >
              {finale ? (
                <RefreshCw size={15} aria-hidden="true" />
              ) : (
                <Star size={15} aria-hidden="true" />
              )}
              {finale ? 'Вернуть игру' : 'Зажечь ёлку'}
            </button>
          </div>
        </div>
      </div>

      {IS_DEMO && (
        <div className="admin-card admin-danger">
          <div className="admin-card__head">
            <span className="admin-card__title">
              <ArchiveRestore size={15} aria-hidden="true" />
              Демо-данные
            </span>
          </div>
          <div className="admin-card__body">
            <p className="admin-danger__text">
              Сбросить всех сотрудников, благодарности и настройки к исходному
              демо-состоянию. Это удобно, чтобы показать игру заново.
            </p>
            <div>
              <button
                type="button"
                className="btn btn--small btn--danger"
                onClick={() => setResetConfirm(true)}
              >
                Сбросить демо-данные
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={finaleConfirm}
        title={finale ? 'Вернуть игру в активный режим?' : 'Зажечь ёлку?'}
        text={
          finale
            ? 'Приём спасибо снова откроется, а рейтинг и подиум скроются от коллег.'
            : 'Приём спасибо остановится, рейтинг и подиум откроются всем участникам. Это можно отменить.'
        }
        confirmLabel={finale ? 'Вернуть в игру' : 'Зажечь ёлку'}
        loading={finaleSaving}
        onConfirm={() => void toggleFinale()}
        onCancel={() => setFinaleConfirm(false)}
      />

      <ConfirmDialog
        open={resetConfirm}
        title="Сбросить демо-данные?"
        text="Все изменения в демо-режиме будут потеряны. Сотрудники, спасибо и настройки вернутся к исходному состоянию."
        confirmLabel="Сбросить"
        danger
        loading={resetSaving}
        onConfirm={() => void resetDemo()}
        onCancel={() => setResetConfirm(false)}
      />
    </div>
  );
}
