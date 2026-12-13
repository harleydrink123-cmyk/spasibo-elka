import { useEffect, useState, type CSSProperties } from 'react';
import {
  RefreshCw,
  Search,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/categories';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  cn,
  formatNumber,
  getErrorMessage,
  plural,
} from '../lib/format';
import type { CategoryId, Thanks } from '../types';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyState } from '../components/EmptyState';
import { GiveThanksModal } from '../components/GiveThanksModal';
import { PageLoader } from '../components/PageLoader';
import { ThanksCard } from '../components/ThanksCard';

const PAGE_SIZE = 24;

export function WallPage() {
  const { state, api, showToast } = useApp();
  const [items, setItems] = useState<Thanks[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 350);
  const [reloadToken, setReloadToken] = useState(0);
  const [giveOpen, setGiveOpen] = useState(false);

  const employeeId = state?.me.id ?? null;

  useEffect(() => {
    if (!employeeId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setItems([]);
    api
      .getWall(employeeId, {
        limit: PAGE_SIZE,
        offset: 0,
        category,
        search: debouncedQuery,
      })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
        setHasMore(result.hasMore);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err));
        setTotal(0);
        setHasMore(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, category, debouncedQuery, employeeId, reloadToken]);

  if (!state) return <PageLoader />;

  const loadMore = async () => {
    if (!employeeId || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const result = await api.getWall(employeeId, {
        limit: PAGE_SIZE,
        offset: items.length,
        category,
        search: debouncedQuery,
      });
      setItems((current) => [...current, ...result.items]);
      setTotal(result.total);
      setHasMore(result.hasMore);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  const canGive =
    state.phase === 'active' && state.myStats.remaining > 0;
  const giveLabel =
    state.phase !== 'active'
      ? state.phase === 'finale'
        ? 'Ёлка зажжена'
        : 'Приём завершён'
      : state.myStats.remaining > 0
        ? 'Сказать спасибо'
        : 'Снежинки закончились';
  const revealBanner =
    state.phase === 'finale' && state.settings.revealAnonymous;

  return (
    <div className="page">
      <section className="container wall-hero">
        <div className="wall-hero__copy">
          <span className="eyebrow">
            <span className="eyebrow__dot" />
            Лента благодарностей
          </span>
          <h1>Стена тёплых слов</h1>
          <p className="lead">
            Каждое «спасибо» имеет имя. Здесь собраны слова, которые коллеги
            говорили друг другу в этом году. Читайте, вдохновляйтесь и добавляйте
            свои.
          </p>
          <div className="wall-hero__meta">
            <span className="chip chip--gold">
              <Sparkles size={13} aria-hidden="true" />
              {formatNumber(state.totalThanks)}{' '}
              {plural(state.totalThanks, 'слово', 'слова', 'слов')}
            </span>
            <span className="chip">
              <Snowflake size={13} aria-hidden="true" />
              {state.activeEmployees}{' '}
              {plural(state.activeEmployees, 'автор', 'автора', 'авторов')}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setGiveOpen(true)}
          disabled={!canGive}
        >
          <Snowflake size={16} aria-hidden="true" />
          {giveLabel}
        </button>
      </section>

      <section className="container">
        {revealBanner && (
          <div className="wall-reveal-banner">
            <Sparkles size={15} aria-hidden="true" />
            <span>
              Финал наступил — тайные отправители раскрыты. Теперь видно, кто
              стоял за каждым анонимным спасибо.
            </span>
          </div>
        )}

        <div className="wall-toolbar">
          <div className="wall-toolbar__row">
            <div className="wall-search">
              <Search size={16} aria-hidden="true" />
              <input
                className="input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Поиск по словам, именам и должностям…"
                aria-label="Поиск по стене"
              />
            </div>
            <span className="wall-count">
              {formatNumber(total)}{' '}
              {plural(total, 'слово', 'слова', 'слов')}
            </span>
            <button
              type="button"
              className="btn btn--icon btn--small btn--quiet"
              onClick={() => setReloadToken((token) => token + 1)}
              aria-label="Обновить стену"
              title="Обновить стену"
            >
              <RefreshCw size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="wall-categories">
            <button
              type="button"
              className={cn('chip chip--button', !category && 'chip--active')}
              onClick={() => setCategory(null)}
              aria-pressed={!category}
            >
              Все
            </button>
            {CATEGORIES.map((item) => (
              <button
                type="button"
                key={item.id}
                className={cn(
                  'chip chip--button wall-cat',
                  category === item.id && 'chip--active',
                )}
                style={{ '--cat': item.color } as CSSProperties}
                onClick={() => setCategory(item.id)}
                aria-pressed={category === item.id}
                title={item.description}
              >
                <CategoryIcon category={item.id} size={12} />
                {item.label}
                <span className="wall-count">
                  {state.categories[item.id] ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="alert alert--error" role="alert">
            <Snowflake size={16} aria-hidden="true" />
            <span>
              {error}{' '}
              <button
                type="button"
                className="section-head__link"
                onClick={() => setReloadToken((token) => token + 1)}
              >
                Попробовать снова
              </button>
            </span>
          </div>
        ) : loading ? (
          <div className="wall-skeletons" aria-label="Загружаем стену">
            <div className="skeleton wall-skeleton" />
            <div className="skeleton wall-skeleton" />
            <div className="skeleton wall-skeleton" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="Пока здесь тихо"
            text={
              query || category
                ? 'По этому запросу ничего не нашлось. Попробуйте изменить фильтр.'
                : 'Ёлка ждёт первого тёплого слова. Скажите спасибо коллеге — и здесь появится первая открытка.'
            }
            action={
              canGive ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setGiveOpen(true)}
                >
                  <Snowflake size={16} aria-hidden="true" />
                  Сказать спасибо
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="wall-grid">
              {items.map((item, index) => (
                <ThanksCard
                  key={item.id}
                  thanks={item}
                  index={index}
                  viewerId={state.me.id}
                />
              ))}
            </div>
            <div className="wall-more">
              {hasMore ? (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                >
                  {loadingMore ? (
                    <span className="spinner" aria-hidden="true" />
                  ) : (
                    <Snowflake size={16} aria-hidden="true" />
                  )}
                  Показать ещё
                </button>
              ) : (
                <span className="hint">
                  Это все {formatNumber(total)}{' '}
                  {plural(total, 'слово', 'слова', 'слов')}. Спасибо, что дочитали
                  до конца.
                </span>
              )}
            </div>
          </>
        )}
      </section>

      <GiveThanksModal
        open={giveOpen}
        onClose={() => setGiveOpen(false)}
        onSuccess={() => setReloadToken((token) => token + 1)}
      />
    </div>
  );
}
