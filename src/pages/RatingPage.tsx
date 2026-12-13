import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Crown,
  Lock,
  Medal,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  cn,
  formatNumber,
  plural,
} from '../lib/format';
import { Avatar } from '../components/Avatar';
import { Countdown } from '../components/Countdown';
import { GiveThanksModal } from '../components/GiveThanksModal';
import { PageLoader } from '../components/PageLoader';
import { Podium } from '../components/Podium';

export function RatingPage() {
  const { state } = useApp();
  const [giveOpen, setGiveOpen] = useState(false);

  if (!state) return <PageLoader />;

  const finale = state.phase === 'finale';
  const canGive = state.phase === 'active' && state.myStats.remaining > 0;
  const rating = state.rating ?? [];

  return (
    <div className="page">
      <section className="container rating-hero">
        <div className="rating-hero__copy">
          <span className="eyebrow">
            <span className="eyebrow__dot" />
            {finale ? 'Финал' : 'Рейтинг'}
          </span>
          <h1>{finale ? 'Итоги года' : 'Рейтинг пока закрыт'}</h1>
          <p className="lead">
            {finale
              ? 'Самые благодаримые коллеги года. Спасибо каждому, кто делал работу и атмосферу лучше.'
              : 'Топ-3 и полный рейтинг откроются, когда зажжётся ёлка. До финала — интрига и тёплые слова.'}
          </p>
        </div>
        <div className="rating-summary">
          <span className="chip chip--gold">
            <Sparkles size={13} aria-hidden="true" />
            {formatNumber(state.totalThanks)}{' '}
            {plural(state.totalThanks, 'слово', 'слова', 'слов')}
          </span>
          <span className="chip">
            <Users size={13} aria-hidden="true" />
            {state.totalEmployees}{' '}
            {plural(state.totalEmployees, 'коллега', 'коллеги', 'коллег')}
          </span>
        </div>
      </section>

      {!finale ? (
        <section className="container">
          <div className="rating-locked">
            <div className="rating-locked__icon" aria-hidden="true">
              <Lock size={30} strokeWidth={1.6} />
            </div>
            <h2 className="rating-locked__title">Пока это секрет</h2>
            <p className="rating-locked__text">
              Мы не показываем места до финала — так интереснее. Продолжайте
              говорить спасибо, читать стену и зажигать огоньки. В финале всё
              откроется.
            </p>
            <div className="rating-locked__podium">
              <Podium
                top={null}
                finale={false}
                lockNote="Подиум и полный рейтинг откроются в финале"
              />
            </div>
            <Countdown
              target={state.settings.finaleAt}
              label="До открытия рейтинга"
              finishedLabel="Финал совсем скоро"
            />
            <div className="rating-locked__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setGiveOpen(true)}
                disabled={!canGive}
              >
                <Snowflake size={16} aria-hidden="true" />
                {state.phase === 'active'
                  ? state.myStats.remaining > 0
                    ? 'Сказать спасибо'
                    : 'Снежинки закончились'
                  : 'Приём завершён'}
              </button>
              <Link to="/" className="btn btn--ghost">
                На главную
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="container">
            <div className="rating-podium">
              <Podium top={state.top} finale />
            </div>

            <div className="note" style={{ marginBottom: 16 }}>
              <Star size={14} aria-hidden="true" />
              <span>
                {state.myStats.rank
                  ? `Ваш результат: ${state.myStats.receivedCount} ${plural(
                      state.myStats.receivedCount,
                      'спасибо',
                      'спасибо',
                      'спасибо',
                    )} · ${state.myStats.rank} место.`
                  : 'Ваш результат появится здесь, когда команда скажет спасибо.'}{' '}
                Спасибо, что были частью этого года.
              </span>
            </div>

            <div className="rating-table" role="table" aria-label="Полный рейтинг">
              <div className="rating-table__head" role="row">
                <span role="columnheader">Место</span>
                <span role="columnheader">Коллега</span>
                <span role="columnheader">Спасибо</span>
                <span role="columnheader">Уникальных коллег</span>
              </div>
              {rating.length === 0 ? (
                <div className="admin-empty">
                  Пока нет данных для рейтинга.
                </div>
              ) : (
                rating.map((entry) => (
                  <div
                    key={entry.id}
                    className={cn(
                      'rating-row',
                      entry.rank <= 3 && `rating-row--${entry.rank}`,
                    )}
                    role="row"
                  >
                    <span className="rating-row__place" role="cell">
                      {entry.rank === 1 ? (
                        <Crown size={15} aria-hidden="true" />
                      ) : entry.rank <= 3 ? (
                        <Medal size={14} aria-hidden="true" />
                      ) : null}
                      {entry.rank}
                    </span>
                    <span className="rating-row__person" role="cell">
                      <Avatar
                        name={entry.fullName}
                        photoUrl={entry.photoUrl}
                        size="sm"
                        decorative
                      />
                      <span className="rating-row__copy">
                        <span className="rating-row__name">{entry.fullName}</span>
                        <span className="rating-row__position">
                          {entry.position || 'Коллега'}
                        </span>
                      </span>
                    </span>
                    <span className="rating-row__count" role="cell">
                      <Snowflake size={13} aria-hidden="true" />
                      {entry.receivedCount}
                    </span>
                    <span className="rating-row__unique" role="cell">
                      {entry.uniqueSenders}{' '}
                      {plural(entry.uniqueSenders, 'коллега', 'коллеги', 'коллег')}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                paddingTop: 22,
              }}
            >
              <Link to="/" className="btn btn--ghost">
                <Trophy size={16} aria-hidden="true" />
                Вернуться на ёлку
              </Link>
            </div>
          </section>
        </>
      )}

      <GiveThanksModal
        open={giveOpen}
        onClose={() => setGiveOpen(false)}
      />
    </div>
  );
}
