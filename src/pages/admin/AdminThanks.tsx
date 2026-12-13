import { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CATEGORY_MAP } from '../../data/categories';
import {
  cn,
  downloadCsv,
  formatDateTime,
  getErrorMessage,
} from '../../lib/format';
import type { AdminData, AdminThanks as AdminThanksItem } from '../../types';
import { CategoryBadge } from '../../components/CategoryBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Modal } from '../../components/Modal';
import { ThanksCard } from '../../components/ThanksCard';

type Filter = 'all' | 'visible' | 'hidden' | 'anonymous';

interface AdminThanksProps {
  data: AdminData;
  reload: () => Promise<void>;
}

export function AdminThanks({ data, reload }: AdminThanksProps) {
  const { api, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<AdminThanksItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminThanksItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase('ru');
    return data.thanks.filter((item) => {
      if (filter === 'visible' && item.isHidden) return false;
      if (filter === 'hidden' && !item.isHidden) return false;
      if (filter === 'anonymous' && !item.isAnonymous) return false;
      if (!normalized) return true;
      return `${item.fromName} ${item.toName} ${item.message}`
        .toLocaleLowerCase('ru')
        .includes(normalized);
    });
  }, [data.thanks, filter, search]);

  const toggleHidden = async (item: AdminThanksItem) => {
    setTogglingId(item.id);
    try {
      await api.admin.setThanksHidden(item.id, !item.isHidden);
      await reload();
      showToast(
        item.isHidden ? 'Благодарность снова видна всем.' : 'Благодарность скрыта.',
        'success',
      );
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.admin.deleteThanks(deleteTarget.id);
      await reload();
      showToast('Благодарность удалена.', 'success');
      setDeleteTarget(null);
      setSelected(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const exportThanks = () => {
    downloadCsv(
      `spasibo-blagodarnosti-${new Date().toISOString().slice(0, 10)}.csv`,
      [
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
      ],
    );
  };

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <div className="admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            className="input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Поиск по словам и именам…"
            aria-label="Поиск благодарностей"
          />
        </div>
        <div className="admin-toolbar__actions">
          {(
            [
              ['all', 'Все'],
              ['visible', 'Видимые'],
              ['hidden', 'Скрытые'],
              ['anonymous', 'Анонимные'],
            ] as Array<[Filter, string]>
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={cn('chip chip--button', filter === value && 'chip--active')}
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="btn btn--small btn--quiet"
            onClick={exportThanks}
          >
            <Download size={14} aria-hidden="true" />
            CSV
          </button>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__head">
          <span className="admin-card__title">
            Благодарности · {filtered.length}
          </span>
          <span className="hint">
            {data.thanks.filter((item) => item.isHidden).length} скрыто ·{' '}
            {data.thanks.filter((item) => item.isAnonymous).length} анонимных
          </span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>От кого</th>
                <th>Кому</th>
                <th>Слова</th>
                <th>Флаги</th>
                <th aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="admin-empty">
                      Ничего не нашлось. Попробуйте другой фильтр.
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="hint">{formatDateTime(item.createdAt)}</span>
                    </td>
                    <td>{item.fromName}</td>
                    <td>{item.toName}</td>
                    <td>
                      <div className="admin-thanks-message">
                        <button
                          type="button"
                          className="admin-link-button admin-thanks-message__text"
                          onClick={() => setSelected(item)}
                        >
                          {item.message}
                        </button>
                        <div className="admin-thanks-message__meta">
                          <CategoryBadge category={item.category} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-8">
                        {item.isAnonymous && (
                          <span className="admin-badge admin-badge--anon">
                            анонимно
                          </span>
                        )}
                        {item.isHidden && (
                          <span className="admin-badge admin-badge--hidden">
                            скрыто
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => void toggleHidden(item)}
                          disabled={togglingId === item.id}
                          title={item.isHidden ? 'Показать всем' : 'Скрыть'}
                          aria-label={
                            item.isHidden ? 'Показать благодарность' : 'Скрыть благодарность'
                          }
                        >
                          {togglingId === item.id ? (
                            <span className="spinner" aria-hidden="true" />
                          ) : item.isHidden ? (
                            <Eye size={14} />
                          ) : (
                            <EyeOff size={14} />
                          )}
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn admin-icon-btn--danger"
                          onClick={() => setDeleteTarget(item)}
                          title="Удалить"
                          aria-label="Удалить благодарность"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Благодарность"
        subtitle="Служебный просмотр: отправитель виден всегда, даже если для коллег он анонимный."
        wide
      >
        {selected && (
          <>
            <div className="flex flex-wrap gap-8" style={{ marginBottom: 14 }}>
              <CategoryBadge category={selected.category} />
              {selected.isAnonymous && (
                <span className="admin-badge admin-badge--anon">анонимно для коллег</span>
              )}
              {selected.isHidden && (
                <span className="admin-badge admin-badge--hidden">скрыто</span>
              )}
            </div>
            <ThanksCard thanks={selected} variant="modal" />
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить благодарность?"
        text="Запись исчезнет из профиля, стены и рейтинга. Это действие необратимо. Если нужно просто убрать её с глаз — лучше скрыть."
        confirmLabel="Удалить"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
