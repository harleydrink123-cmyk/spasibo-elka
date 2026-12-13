import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  CalendarDays,
  Lock,
  Maximize2,
  Minimize2,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import { SEEN_FINALE_KEY } from '../config';
import { useApp } from '../context/AppContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  eventYear,
  formatDateTime,
  formatNumber,
  plural,
} from '../lib/format';
import type { DailyPrompt } from '../data/prompts';
import type { Employee, Thanks } from '../types';
import { Avatar } from '../components/Avatar';
import { Countdown } from '../components/Countdown';
import { DailyIdea } from '../components/DailyIdea';
import { EmployeeCard } from '../components/EmployeeCard';
import { EmptyState } from '../components/EmptyState';
import { GiveThanksModal } from '../components/GiveThanksModal';
import { GratitudeTree } from '../components/GratitudeTree';
import { PageLoader } from '../components/PageLoader';
import { Podium } from '../components/Podium';
import { ProgressGarland } from '../components/ProgressGarland';
import { SnowGlobe } from '../components/SnowGlobe';
import { ThanksCard } from '../components/ThanksCard';
import { ThanksModal } from '../components/ThanksModal';

const CONFETTI_COLORS = ['#f5c56b', '#ffe6a8', '#d75b68', '#bfe6ff', '#9be3c0'];

export function HomePage() {
  const { state } = useApp();
  const reduced = useReducedMotion();
  const [giveOpen, setGiveOpen] = useState(false);
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const [idea, setIdea] = useState<string | null>(null);
  const [selectedThanks, setSelectedThanks] = useState<Thanks | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const finale = state?.phase === 'finale';

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (!finale || !state?.me.id || reduced) return;
    const key = `${SEEN_FINALE_KEY}-${state.me.id}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // ignore
    }
    const timers = [
      window.setTimeout(() => {
        confetti({
          particleCount: 130,
          spread: 100,
          origin: { y: 0.35 },
          colors: CONFETTI_COLORS,
          disableForReducedMotion: true,
        });
      }, 350),
      window.setTimeout(() => {
        confetti({
          particleCount: 65,
          angle: 60,
          spread: 70,
          origin: { x: 0, y: 0.7 },
          colors: CONFETTI_COLORS,
          disableForReducedMotion: true,
        });
      }, 900),
      window.setTimeout(() => {
        confetti({
          particleCount: 65,
          angle: 120,
          spread: 70,
          origin: { x: 1, y: 0.7 },
          colors: CONFETTI_COLORS,
          disableForReducedMotion: true,
        });
      }, 1100),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [finale, reduced, state?.me.id]);

  if (!state) return <PageLoader />;

  const { settings, myStats, phase } = state;
  const active = phase === 'active';
  const year = eventYear(settings.eventEnd);
  const progress = Math.min(state.totalThanks / Math.max(state.goal, 1), 1);
  const recent = state.recentThanks.slice(0, 3);
  const people = state.employees.slice(0, 8);
  const top = state.top;

  const phaseNote =
    phase === 'upcoming'
      ? `Игра начнётся ${formatDateTime(settings.eventStart)}. Уже можно познакомиться с коллегами и заглянуть на стену.`
      : phase === 'finished'
        ? `Приём спасибо завершён. Финал — ${formatDateTime(settings.finaleAt)}.`
        : null;

  const primaryLabel = active
    ? myStats.remaining > 0
      ? 'Сказать спасибо'
      : 'Снежинки закончились'
    : phase === 'upcoming'
      ? 'Игра ещё не началась'
      : phase === 'finished'
        ? 'Приём спасибо завершён'
        : 'Ёлка зажжена';

  const openGive = (
    recipient: Employee | string | null = null,
    ideaText: string | null = null,
  ) => {
    setRecipientId(typeof recipient === 'string' ? recipient : (recipient?.id ?? null));
    setIdea(ideaText);
    setGiveOpen(true);
  };

  const closeGive = () => {
    setGiveOpen(false);
    setRecipientId(null);
    setIdea(null);
  };

  const handleIdea = (prompt: DailyPrompt) => {
    openGive(null, prompt.text);
  };

  const scrollToPodium = () => {
    document.getElementById('podium')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    const request = document.documentElement.requestFullscreen;
    if (request) {
      void request.call(document.documentElement).catch(() => undefined);
    }
  };

  return (
    <div className="page home">
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            {finale ? (
              <>
                <div className="hero__badge-row">
                  <span className="eyebrow">
                    <span className="eyebrow__dot" />
                    Финал · Ёлка зажжена
                  </span>
                  <span className="chip chip--gold">
                    <Star size={12} aria-hidden="true" />
                    {year}
                  </span>
                </div>
                <h1 className="hero__title">
                  Ёлка <span>зажжена</span>
                </h1>
                <p className="hero__lead">
                  Спасибо каждому, кто был рядом в этом году. Мы сказали друг
                  другу {formatNumber(state.totalThanks)}{' '}
                  {plural(state.totalThanks, 'тёплое слово', 'тёплых слова', 'тёплых слов')}{' '}
                  — и это только начало.
                </p>
                <div className="hero__actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={scrollToPodium}
                  >
                    <Trophy size={17} aria-hidden="true" />
                    Смотреть подиум
                  </button>
                  <Link to="/rating" className="btn btn--ghost">
                    Полный рейтинг
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  {document.fullscreenEnabled && (
                    <button
                      type="button"
                      className="btn btn--quiet btn--small"
                      onClick={toggleFullscreen}
                    >
                      {fullscreen ? (
                        <Minimize2 size={15} aria-hidden="true" />
                      ) : (
                        <Maximize2 size={15} aria-hidden="true" />
                      )}
                      {fullscreen ? 'Свернуть' : 'На весь экран'}
                    </button>
                  )}
                </div>
                <div className="hero__meta">
                  <span className="chip">
                    <Sparkles size={13} aria-hidden="true" />
                    {state.totalThanks}{' '}
                    {plural(state.totalThanks, 'слово', 'слова', 'слов')} на ёлке
                  </span>
                  <span className="chip">
                    <Users size={13} aria-hidden="true" />
                    {state.totalEmployees}{' '}
                    {plural(state.totalEmployees, 'коллега', 'коллеги', 'коллег')}
                  </span>
                  <span className="chip chip--gold">
                    <Star size={13} aria-hidden="true" />
                    С Новым годом!
                  </span>
                </div>
                <div className="finale-message">
                  <Snowflake size={26} aria-hidden="true" />
                  <div className="finale-message__copy">
                    <span className="finale-message__label">Ваш результат</span>
                    <span className="finale-message__value">
                      {myStats.receivedCount}{' '}
                      {plural(myStats.receivedCount, 'спасибо', 'спасибо', 'спасибо')}
                    </span>
                    <span className="finale-message__text">
                      Спасибо, что были частью этого года.
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="hero__badge-row">
                  <span className="eyebrow">
                    <span className="eyebrow__dot" />
                    Новый год · {year}
                  </span>
                  {phase === 'upcoming' && (
                    <span className="chip">Скоро начало</span>
                  )}
                  {phase === 'finished' && (
                    <span className="chip">Приём спасибо завершён</span>
                  )}
                </div>
                <h1 className="hero__title">
                  Ёлка <span>тёплых</span> слов
                </h1>
                <p className="hero__lead">
                  Скажи спасибо коллегам за помощь, поддержку и хорошее
                  настроение. Каждое слово станет огоньком на общей ёлке — а в
                  финале мы увидим, кто согревал команду больше всех.
                </p>
                <div className="hero__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--large"
                    onClick={() => openGive()}
                    disabled={!active || myStats.remaining <= 0}
                  >
                    <Snowflake size={18} aria-hidden="true" />
                    {primaryLabel}
                  </button>
                  <Link to="/wall" className="btn btn--ghost">
                    Смотреть стену
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
                <div className="hero__meta">
                  <span className="chip chip--gold">
                    <Snowflake size={13} aria-hidden="true" />
                    У вас {myStats.remaining}{' '}
                    {plural(myStats.remaining, 'снежинка', 'снежинки', 'снежинок')}
                  </span>
                  <span className="chip">
                    <Sparkles size={13} aria-hidden="true" />
                    {state.totalThanks}{' '}
                    {plural(state.totalThanks, 'слово', 'слова', 'слов')} на ёлке
                  </span>
                  <span className="chip">
                    <Users size={13} aria-hidden="true" />
                    {state.totalEmployees}{' '}
                    {plural(state.totalEmployees, 'коллега', 'коллеги', 'коллег')}
                  </span>
                </div>
                <Countdown
                  target={settings.finaleAt}
                  label="До зажжения ёлки"
                  finishedLabel="Финал совсем скоро"
                />
                {phaseNote && (
                  <div className="note">
                    <CalendarDays size={14} aria-hidden="true" />
                    <span>{phaseNote}</span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="hero__tree-wrap">
            <span className="hero__moon" aria-hidden="true" />
            <GratitudeTree
              thanks={state.treeThanks}
              progress={progress}
              finale={finale}
              onSelect={setSelectedThanks}
            />
            <span className="hero__tree-caption">
              <Snowflake size={13} aria-hidden="true" />
              {finale
                ? 'Ёлка зажжена!'
                : `Уже ${state.totalThanks} ${plural(
                    state.totalThanks,
                    'тёплое слово',
                    'тёплых слова',
                    'тёплых слов',
                  )}`}
            </span>
          </div>
        </div>
        <div className="hero__snowdrift" aria-hidden="true" />
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="overview-grid">
            <div className="overview-main">
              <ProgressGarland
                value={state.totalThanks}
                max={state.goal}
                activeEmployees={state.activeEmployees}
                finale={finale}
              />
              <div className="overview-stats">
                <div className="stat-card">
                  <span className="stat-card__icon">
                    <Sparkles size={15} aria-hidden="true" />
                  </span>
                  <span className="stat-card__value">{state.totalThanks}</span>
                  <span className="stat-card__label">тёплых слов сказано</span>
                </div>
                <div className="stat-card">
                  <span className="stat-card__icon">
                    <Users size={15} aria-hidden="true" />
                  </span>
                  <span className="stat-card__value">{state.activeEmployees}</span>
                  <span className="stat-card__label">коллег уже сказали спасибо</span>
                </div>
                <div className="stat-card">
                  <span className="stat-card__icon">
                    <Snowflake size={15} aria-hidden="true" />
                  </span>
                  <span className="stat-card__value">{myStats.remaining}</span>
                  <span className="stat-card__label">снежинок у вас</span>
                </div>
              </div>
            </div>

            <div className="secret-card">
              <div className="secret-card__head">
                <span className="secret-card__title">
                  {finale ? (
                    <Star size={15} aria-hidden="true" />
                  ) : (
                    <Trophy size={15} aria-hidden="true" />
                  )}
                  {finale ? 'Подиум года' : 'Секретный подиум'}
                </span>
                <span className="secret-card__lock">
                  {finale ? (
                    <>
                      <Star size={10} aria-hidden="true" />
                      итоги
                    </>
                  ) : (
                    <>
                      <Lock size={10} aria-hidden="true" />
                      до финала
                    </>
                  )}
                </span>
              </div>

              <div className="secret-card__podium">
                {[2, 1, 3].map((place) => {
                  const winner = top?.find((entry) => entry.rank === place);
                  return (
                    <div
                      key={place}
                      className={`secret-card__place secret-card__place--${place}`}
                    >
                      {finale && winner ? (
                        <span className="secret-card__silhouette secret-card__silhouette--photo">
                          <Avatar
                            name={winner.fullName}
                            photoUrl={winner.photoUrl}
                            size="md"
                            decorative
                          />
                        </span>
                      ) : (
                        <span className="secret-card__silhouette">?</span>
                      )}
                      <span className="secret-card__step" />
                    </div>
                  );
                })}
              </div>

              <p className="secret-card__text">
                {finale
                  ? 'Ёлка зажжена. Спасибо каждому, кто был рядом в этом году.'
                  : 'Имена и места откроются в финале. Пока — интрига и тёплые слова.'}
              </p>

              {!finale && (
                <div className="secret-card__countdown">
                  <Countdown
                    target={settings.finaleAt}
                    label="До финала"
                    compact
                    finishedLabel="Совсем скоро"
                  />
                </div>
              )}

              <div className="secret-card__footer">
                {finale ? (
                  <button
                    type="button"
                    className="btn btn--small btn--ghost"
                    onClick={scrollToPodium}
                  >
                    Смотреть подиум
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                ) : (
                  <Link to="/rating" className="btn btn--small btn--ghost">
                    Что там будет?
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {finale && (
        <section className="section section--tight" id="podium">
          <div className="container">
            <div className="section-head">
              <div className="section-head__copy">
                <span className="eyebrow">Финал</span>
                <h2>Подиум года</h2>
                <p className="lead">
                  Те, кому команда говорила спасибо чаще всего. Спасибо за всё,
                  что вы делали в этом году.
                </p>
              </div>
              <Link to="/rating" className="section-head__link">
                Полный рейтинг
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <Podium top={top} finale={finale} />
            <p
              className="script"
              style={{
                textAlign: 'center',
                fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
                marginTop: 22,
              }}
            >
              С Новым годом!
            </p>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head__copy">
              <span className="eyebrow">Лента</span>
              <h2>Последние тёплые слова</h2>
            </div>
            <Link to="/wall" className="section-head__link">
              Вся стена
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <EmptyState
              title="Пока здесь тихо"
              text="Ёлка ждёт первого тёплого слова. Скажите спасибо коллеге — и зажгите первый огонёк."
              action={
                active && myStats.remaining > 0 ? (
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => openGive()}
                  >
                    <Snowflake size={16} aria-hidden="true" />
                    Сказать первым
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="thanks-grid">
              {recent.map((item, index) => (
                <ThanksCard
                  key={item.id}
                  thanks={item}
                  index={index}
                  viewerId={state.me.id}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="section-head">
            <div className="section-head__copy">
              <span className="eyebrow">Команда</span>
              <h2>Коллеги</h2>
            </div>
            <Link to="/people" className="section-head__link">
              Все коллеги
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="people-grid people-grid--home">
            {people.map((employee) => (
              <EmployeeCard
                key={employee.id}
                employee={employee}
                currentEmployeeId={state.me.id}
                maxPerRecipient={settings.maxThanksPerRecipient}
                remaining={myStats.remaining}
                givenToCount={myStats.givenTo[employee.id] ?? 0}
                showCount={finale}
                canGive={active}
                compact
                onThanks={(person) => openGive(person)}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head__copy">
              <span className="eyebrow">Настроение</span>
              <h2>Немного новогоднего волшебства</h2>
            </div>
          </div>
          <div className="duo-grid">
            <DailyIdea
              onUse={handleIdea}
              disabled={!active || myStats.remaining <= 0}
            />
            <SnowGlobe />
          </div>
        </div>
      </section>

      <GiveThanksModal
        open={giveOpen}
        onClose={closeGive}
        recipientId={recipientId}
        idea={idea}
      />
      <ThanksModal
        thanks={selectedThanks}
        onClose={() => setSelectedThanks(null)}
        onGiveThanks={(toId) => {
          setSelectedThanks(null);
          openGive(toId);
        }}
      />
    </div>
  );
}
