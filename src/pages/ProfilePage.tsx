import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Lock,
  Pencil,
  Snowflake,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/categories';
import {
  formatDateTime,
  getErrorMessage,
  plural,
} from '../lib/format';
import type { ProfileData } from '../types';
import { Avatar } from '../components/Avatar';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyState } from '../components/EmptyState';
import { GiveThanksModal } from '../components/GiveThanksModal';
import { Modal } from '../components/Modal';
import { PageLoader } from '../components/PageLoader';
import { ThanksCard } from '../components/ThanksCard';

type Tab = 'received' | 'given';

export function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { state, api, updateProfile } = useApp();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('received');
  const [giveOpen, setGiveOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [position, setPosition] = useState('');
  const [about, setAbout] = useState('');
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const viewerId = state?.me.id ?? null;
  const totalThanks = state?.totalThanks ?? 0;

  const loadProfile = useCallback(
    async (silent = false) => {
      if (!id || !viewerId) return;
      if (!silent) {
        setLoading(true);
        setProfile(null);
      }
      setError(null);
      try {
        const next = await api.getProfile(id, viewerId);
        setProfile(next);
      } catch (err) {
        if (!silent) setError(getErrorMessage(err));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [api, id, viewerId],
  );

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!profile) return;
    void loadProfile(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalThanks]);

  if (!state) return <PageLoader />;

  if (loading && !profile) return <PageLoader text="Открываем профиль…" />;

  if (error || !profile) {
    return (
      <div className="page">
        <div className="container section">
          <EmptyState
            icon={<Snowflake size={26} strokeWidth={1.6} />}
            title="Профиль не нашёлся"
            text={error || 'Возможно, коллега больше не участвует в игре.'}
            action={
              <Link to="/people" className="btn btn--ghost">
                Ко всем коллегам
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const { employee, isSelf } = profile;
  const maxPerRecipient = state.settings.maxThanksPerRecipient;
  const givenToCount = state.myStats.givenTo[employee.id] ?? 0;
  const remaining = profile.remaining ?? state.myStats.remaining;
  const rank = profile.rank;
  const canGive =
    !isSelf &&
    employee.isActive &&
    state.phase === 'active' &&
    state.myStats.remaining > 0 &&
    givenToCount < maxPerRecipient;

  const giveLabel = !employee.isActive
    ? 'Профиль недоступен'
    : state.phase !== 'active'
      ? state.phase === 'finale'
        ? 'Ёлка зажжена'
        : state.phase === 'upcoming'
          ? 'Игра ещё не началась'
          : 'Приём завершён'
      : givenToCount >= maxPerRecipient
        ? `Лимит ${givenToCount}/${maxPerRecipient}`
        : state.myStats.remaining <= 0
          ? 'Снежинки закончились'
          : 'Сказать спасибо';

  const receivedCount = profile.receivedCount;
  const uniqueSenders = profile.uniqueSenders;
  const maxCategory = Math.max(
    1,
    ...CATEGORIES.map((item) => profile.categoryCounts[item.id] ?? 0),
  );
  const received = profile.receivedThanks;
  const given = profile.givenThanks;

  const openEdit = () => {
    setPosition(employee.position);
    setAbout(employee.about);
    setEditError(null);
    setEditOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setEditError(null);
    try {
      await updateProfile({ position, about });
      setEditOpen(false);
      await loadProfile(true);
    } catch (err) {
      setEditError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page profile-page">
      <div className="container">
        <div className="profile-hero">
          <div className="profile-hero__main">
            <Avatar
              name={employee.fullName}
              photoUrl={employee.photoUrl}
              size="xl"
              ring
              decorative
            />
            <div className="profile-hero__copy">
              <div className="profile-hero__badges">
                {isSelf && (
                  <span className="chip chip--gold">Это вы</span>
                )}
                {!employee.isActive && (
                  <span className="chip">Профиль недоступен</span>
                )}
                {rank !== null && rank <= 3 && (
                  <span className="chip chip--gold">
                    <Star size={12} aria-hidden="true" />
                    {rank} место
                  </span>
                )}
              </div>
              <h1 className="profile-hero__name">{employee.fullName}</h1>
              <span className="profile-hero__position">
                {employee.position || 'Коллега'}
              </span>
              {employee.about && (
                <p className="profile-hero__about">{employee.about}</p>
              )}
            </div>
          </div>

          <div className="profile-hero__actions">
            {isSelf ? (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={openEdit}
              >
                <Pencil size={15} aria-hidden="true" />
                Редактировать профиль
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setGiveOpen(true)}
                disabled={!canGive}
              >
                <Snowflake size={16} aria-hidden="true" />
                {giveLabel}
              </button>
            )}
            <Link to="/people" className="btn btn--quiet btn--small">
              Все коллеги
            </Link>
          </div>
        </div>

        {receivedCount !== null ? (
          <div className="profile-stats">
            <div className="profile-stat profile-stat--gold">
              <span className="profile-stat__value">{receivedCount}</span>
              <span className="profile-stat__label">получено спасибо</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat__value">{uniqueSenders ?? 0}</span>
              <span className="profile-stat__label">уникальных коллег</span>
            </div>
            <div className="profile-stat">
              <span className="profile-stat__value">{rank ?? '—'}</span>
              <span className="profile-stat__label">
                {rank === null ? 'место откроется в финале' : 'место в рейтинге'}
              </span>
            </div>
          </div>
        ) : (
          <div className="note" style={{ marginTop: 16 }}>
            <Lock size={14} aria-hidden="true" />
            <span>
              Цифры и место в рейтинге откроются в финале. Пока можно читать
              тёплые слова и говорить спасибо.
            </span>
          </div>
        )}

        <div className="profile-body">
          <div className="profile-main">
            {isSelf ? (
              <div className="tabs" role="tablist" aria-label="Мои спасибо">
                <button
                  type="button"
                  className={`tabs__button ${tab === 'received' ? 'is-active' : ''}`}
                  onClick={() => setTab('received')}
                  role="tab"
                  aria-selected={tab === 'received'}
                >
                  Полученные
                  <span className="tabs__count">{received.length}</span>
                </button>
                <button
                  type="button"
                  className={`tabs__button ${tab === 'given' ? 'is-active' : ''}`}
                  onClick={() => setTab('given')}
                  role="tab"
                  aria-selected={tab === 'given'}
                >
                  Отправленные
                  <span className="tabs__count">{given.length}</span>
                </button>
              </div>
            ) : (
              <h2 style={{ fontSize: '1.15rem' }}>Тёплые слова от коллег</h2>
            )}

            {tab === 'given' && isSelf ? (
              given.length === 0 ? (
                <div className="profile-empty">
                  <strong>Вы ещё не сказали спасибо</strong>
                  Самое время найти коллегу и отправить первое тёплое слово.
                  <div style={{ marginTop: 12 }}>
                    <Link to="/people" className="btn btn--small btn--primary">
                      К коллегам
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="profile-cards">
                  {given.map((item, index) => (
                    <ThanksCard
                      key={item.id}
                      thanks={item}
                      index={index}
                      variant="profile"
                      viewerId={state.me.id}
                    />
                  ))}
                </div>
              )
            ) : received.length === 0 ? (
              <div className="profile-empty">
                <strong>Пока тихо</strong>
                {isSelf
                  ? 'Коллеги ещё не сказали вам спасибо. Всё впереди — и это только начало.'
                  : 'Здесь пока нет тёплых слов. Вы можете сказать спасибо первым.'}
                {!isSelf && canGive && (
                  <div style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn btn--small btn--primary"
                      onClick={() => setGiveOpen(true)}
                    >
                      <Snowflake size={14} aria-hidden="true" />
                      Сказать спасибо
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="profile-cards">
                {received.map((item, index) => (
                  <ThanksCard
                    key={item.id}
                    thanks={item}
                    index={index}
                    variant="profile"
                    viewerId={state.me.id}
                  />
                ))}
              </div>
            )}
          </div>

          <aside className="profile-aside">
            {isSelf ? (
              <div className="profile-aside-card">
                <span className="profile-aside-card__title">Ваш мешочек</span>
                <div className="profile-snowflakes">
                  <Snowflake size={18} aria-hidden="true" />
                  <span>
                    Осталось {remaining}{' '}
                    {plural(remaining, 'снежинка', 'снежинки', 'снежинок')}
                  </span>
                </div>
                <p className="profile-aside-card__text">
                  Вы сказали спасибо {given.length} раз. Каждое слово — это
                  огонёк на общей ёлке.
                </p>
                <Link to="/people" className="btn btn--small btn--primary">
                  <Snowflake size={14} aria-hidden="true" />
                  Сказать спасибо
                </Link>
              </div>
            ) : (
              <div className="profile-aside-card">
                <span className="profile-aside-card__title">Тёплое слово</span>
                <p className="profile-aside-card__text">
                  Скажите спасибо — это приятно в любой день. Можно открыто или
                  тайно.
                </p>
                <button
                  type="button"
                  className="btn btn--small btn--primary"
                  onClick={() => setGiveOpen(true)}
                  disabled={!canGive}
                >
                  <Snowflake size={14} aria-hidden="true" />
                  {giveLabel}
                </button>
                <span className="hint">
                  {givenToCount}/{maxPerRecipient} спасибо этому коллеге
                </span>
              </div>
            )}

            {(isSelf || state.phase === 'finale') && (
              <div className="profile-aside-card">
                <span className="profile-aside-card__title">
                  За что говорят спасибо
                </span>
                {received.length === 0 ? (
                  <p className="profile-aside-card__text">
                    Пока нет данных. Первое спасибо всё изменит.
                  </p>
                ) : (
                  <div className="profile-categories">
                    {CATEGORIES.map((item) => {
                      const count = profile.categoryCounts[item.id] ?? 0;
                      return (
                        <div className="profile-category" key={item.id}>
                          <div className="profile-category__top">
                            <span className="flex items-center gap-8">
                              <CategoryIcon category={item.id} size={12} />
                              {item.label}
                            </span>
                            <span>{count}</span>
                          </div>
                          <div className="profile-category__bar">
                            <div
                              className="profile-category__fill"
                              style={
                                {
                                  '--width': `${(count / maxCategory) * 100}%`,
                                  '--cat': item.color,
                                } as CSSProperties
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="profile-aside-card">
              <span className="profile-aside-card__title">Правила игры</span>
              <p className="profile-aside-card__text">
                У каждого {state.settings.maxThanksPerUser} снежинок на игру.
                Одному коллеге — не больше {maxPerRecipient}. Себя благодарить
                нельзя, а слова не отменяются.
              </p>
              <span className="hint">
                Игра идёт до {formatDateTime(state.settings.eventEnd)}.
              </span>
              <Link to="/wall" className="btn btn--small btn--ghost">
                На стену спасибо
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <GiveThanksModal
        open={giveOpen}
        onClose={() => setGiveOpen(false)}
        recipientId={employee.id}
      />

      <Modal
        open={editOpen}
        onClose={() => {
          if (!saving) setEditOpen(false);
        }}
        title="Редактировать профиль"
        subtitle="Имя и фото меняет администратор. Здесь можно обновить должность и пару слов о себе."
      >
        <form className="profile-edit-form" onSubmit={handleSave}>
          <div className="field">
            <label className="field__label" htmlFor="profile-position">
              Должность
            </label>
            <input
              id="profile-position"
              className="input"
              value={position}
              onChange={(event) => setPosition(event.target.value)}
              maxLength={120}
              placeholder="Например: продуктовый дизайнер"
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="profile-about">
              О себе
              <span className="field__counter">{about.length} / 300</span>
            </label>
            <textarea
              id="profile-about"
              className="textarea"
              value={about}
              onChange={(event) => setAbout(event.target.value)}
              maxLength={300}
              rows={4}
              placeholder="Коротко о том, чем занимаетесь и что любите"
            />
          </div>
          {editError && (
            <div className="alert alert--error" role="alert">
              {editError}
            </div>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => setEditOpen(false)}
              disabled={saving}
            >
              Отмена
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving && <span className="spinner" aria-hidden="true" />}
              Сохранить
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
