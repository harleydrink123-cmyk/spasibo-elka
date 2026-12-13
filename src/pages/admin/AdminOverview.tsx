import { useState } from 'react';
import {
  Download,
  EyeOff,
  MessageSquareHeart,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CATEGORY_MAP } from '../../data/categories';
import {
  downloadCsv,
  formatDateTime,
  formatRelative,
  plural,
} from '../../lib/format';
import type { AdminData } from '../../types';
import { Avatar } from '../../components/Avatar';
import { ConfirmDialog } from '../../components/ConfirmDialog';

interface AdminOverviewProps {
  data: AdminData;
  reload: () => Promise<void>;
  onGoToSettings: () => void;
}

export function AdminOverview({
  data,
  reload,
  onGoToSettings,
}: AdminOverviewProps) {
  const { api, showToast } = useApp();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const visible = data.thanks.filter((item) => !item.isHidden);
  const hidden = data.thanks.length - visible.length;
  const authors = new Set(visible.map((item) => item.fromId)).size;
  const activeEmployees = data.employees.filter((item) => item.isActive).length;
  const participation =
    activeEmployees > 0 ? Math.round((authors / activeEmployees) * 100) : 0;

  const top = data.employees
    .filter((employee) => employee.isActive && employee.receivedCount > 0)
    .slice()
    .sort(
      (a, b) =>
        b.receivedCount - a.receivedCount ||
        a.fullName.localeCompare(b.fullName, 'ru'),
    )
    .slice(0, 3);

  const recent = data.thanks.slice(0, 6);
  const finale = data.settings.finaleMode;

  const toggleFinale = async () => {
    setSaving(true);
    try {
      await api.admin.updateSettings({
        ...data.settings,
        finaleMode: !finale,
      });
      await reload();
      showToast(
        finale
          ? 'Игра снова активна. Рейтинг снова скрыт.'
          : 'Ёлка зажжена! Рейтинг и подиум открыты.',
        'success',
      );
      setConfirmOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось изменить режим.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const exportThanks = () => {
    downloadCsv(`spasibo-${new Date().toISOString().slice(0, 10)}.csv`, [
      [
        'Дата',
        'От кого',
        'Кому',
        'Текст',
        'Категория',
        'Анонимно',
        'Скрыто',
      ],
      ...data.thanks.map((item) => [
        formatDateTime(item.createdAt),
        item.fromName,
        item.toName,
        item.message,
        CATEGORY_MAP[item.category]?.label ?? item.category,
        item.isAnonymous ? 'да' : 'нет',
        item.isHidden ? 'да' : 'нет',
      ]),
    ]);
  };

  return (
    <div className="admin-section">
      <div className="finale-banner">
        <div className="finale-banner__copy">
          <span className="finale-banner__title">
            <Star size={15} aria-hidden="true" />{' '}
            {finale ? 'Ёлка зажжена' : 'Ёлка пока не зажжена'}
          </span>
          <span className="finale-banner__text">
            {finale
              ? 'Приём спасибо остановлен, рейтинг и подиум открыты всем. Тайные отправители раскрываются отдельной настройкой.'
              : 'Когда будете готовы подвести итоги — зажгите ёлку. Приём спасибо остановится, а рейтинг откроется всем.'}
          </span>
        </div>
        <div className="finale-banner__actions">
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={onGoToSettings}
          >
            Настройки
          </button>
          <button
            type="button"
            className={finale ? 'btn btn--small btn--quiet' : 'btn btn--small btn--primary'}
            onClick={() => setConfirmOpen(true)}
          >
            {finale ? 'Вернуть в игру' : 'Зажечь ёлку'}
          </button>
        </div>
      </div>

      <div className="admin-cards">
        <div className="admin-stat">
          <span className="admin-stat__icon">
            <Users size={15} aria-hidden="true" />
          </span>
          <span className="admin-stat__value">{data.employees.length}</span>
          <span className="admin-stat__label">
            сотрудников · {activeEmployees} активных
          </span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon">
            <MessageSquareHeart size={15} aria-hidden="true" />
          </span>
          <span className="admin-stat__value">{data.thanks.length}</span>
          <span className="admin-stat__label">
            спасибо · {visible.length} видимых
          </span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon">
            <Sparkles size={15} aria-hidden="true" />
          </span>
          <span className="admin-stat__value">{authors}</span>
          <span className="admin-stat__label">
            авторов · {participation}% команды
          </span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon">
            <EyeOff size={15} aria-hidden="true" />
          </span>
          <span className="admin-stat__value">{hidden}</span>
          <span className="admin-stat__label">скрыто модератором</span>
        </div>
      </div>

      <div className="admin-grid">
        <div className="admin-card">
          <div className="admin-card__head">
            <span className="admin-card__title">
              <Trophy size={15} aria-hidden="true" />
              Топ-3 сейчас
            </span>
            <span className="admin-badge admin-badge--active">
              {finale ? 'виден всем' : 'только админ'}
            </span>
          </div>
          <div className="admin-card__body">
            {top.length === 0 ? (
              <p className="admin-empty" style={{ padding: '20px 0' }}>
                Пока нет ни одного спасибо.
              </p>
            ) : (
              <div className="admin-top-three">
                {top.map((employee, index) => (
                  <div className="admin-top-three__row" key={employee.id}>
                    <span className="admin-top-three__place">{index + 1}</span>
                    <Avatar
                      name={employee.fullName}
                      photoUrl={employee.photoUrl}
                      size="sm"
                      decorative
                    />
                    <span className="admin-top-three__copy">
                      <span className="admin-top-three__name">
                        {employee.fullName}
                      </span>
                      <span className="admin-top-three__count">
                        {employee.receivedCount}{' '}
                        {plural(employee.receivedCount, 'спасибо', 'спасибо', 'спасибо')}{' '}
                        · {employee.uniqueSenders}{' '}
                        {plural(employee.uniqueSenders, 'коллега', 'коллеги', 'коллег')}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card__head">
            <span className="admin-card__title">
              <MessageSquareHeart size={15} aria-hidden="true" />
              Последние события
            </span>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={exportThanks}
              title="Скачать все благодарности в CSV"
              aria-label="Скачать все благодарности в CSV"
            >
              <Download size={15} />
            </button>
          </div>
          <div className="admin-card__body">
            {recent.length === 0 ? (
              <p className="admin-empty" style={{ padding: '20px 0' }}>
                Пока нет событий.
              </p>
            ) : (
              <div className="admin-activity">
                {recent.map((item) => (
                  <div className="admin-activity__item" key={item.id}>
                    <span className="admin-activity__dot" aria-hidden="true" />
                    <span>
                      <span className="admin-activity__text">
                        <strong>{item.fromName}</strong> → <strong>{item.toName}</strong>
                        {' · '}
                        {CATEGORY_MAP[item.category]?.label ?? item.category}
                      </span>
                      <br />
                      <span className="admin-activity__text">
                        {item.message.length > 90
                          ? `${item.message.slice(0, 90)}…`
                          : item.message}
                      </span>
                      <br />
                      <span className="admin-activity__time" title={formatDateTime(item.createdAt)}>
                        {formatRelative(item.createdAt)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={finale ? 'Вернуть игру в активный режим?' : 'Зажечь ёлку?'}
        text={
          finale
            ? 'Игра снова начнёт принимать спасибо, а рейтинг и подиум скроются от коллег.'
            : 'После этого приём спасибо остановится, а рейтинг, подиум и топ-3 откроются всем участникам. Это можно отменить.'
        }
        confirmLabel={finale ? 'Вернуть в игру' : 'Зажечь ёлку'}
        loading={saving}
        onConfirm={() => void toggleFinale()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
