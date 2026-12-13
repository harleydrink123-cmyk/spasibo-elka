import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Heart,
  Search,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Star,
  TreePine,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react';
import { IS_DEMO } from '../config';
import { useApp } from '../context/AppContext';
import {
  eventYear,
  formatNumber,
  getErrorMessage,
  plural,
} from '../lib/format';
import type { PublicEmployee } from '../types';
import { Avatar } from '../components/Avatar';
import { Countdown } from '../components/Countdown';
import { GratitudeTree } from '../components/GratitudeTree';
import { LoadingScreen } from '../components/LoadingScreen';
import { Logo } from '../components/Logo';
import { Modal } from '../components/Modal';

export function WelcomePage() {
  const {
    bootstrap,
    initializing,
    loading,
    error,
    login,
    register,
    refreshBootstrap,
    showToast,
  } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<PublicEmployee | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerFullName, setRegisterFullName] = useState('');
  const [registerPosition, setRegisterPosition] = useState('');
  const [registerAbout, setRegisterAbout] = useState('');
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!bootstrap) return [];
    const normalized = query.trim().toLocaleLowerCase('ru');
    if (!normalized) return bootstrap.employees;
    return bootstrap.employees.filter((employee) =>
      `${employee.fullName} ${employee.position}`
        .toLocaleLowerCase('ru')
        .includes(normalized),
    );
  }, [bootstrap, query]);

  if (initializing) {
    return <LoadingScreen />;
  }

  if (!bootstrap && loading) {
    return <LoadingScreen text="Возвращаемся на ёлку…" />;
  }

  if (!bootstrap) {
    return (
      <div className="welcome">
        <div className="welcome__header container welcome__header-inner">
          <Logo />
          <Link to="/admin" className="welcome__admin-link">
            <ShieldCheck size={14} aria-hidden="true" />
            Админка
          </Link>
        </div>
        <div className="container welcome__error">
          <div className="empty-state__icon" aria-hidden="true">
            <Snowflake size={26} strokeWidth={1.6} />
          </div>
          <h1 className="welcome__title" style={{ fontSize: '1.5rem' }}>
            Ёлка пока не отвечает
          </h1>
          <p className="lead" style={{ maxWidth: 480 }}>
            {error || 'Не удалось загрузить данные игры. Попробуйте ещё раз.'}
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => void refreshBootstrap()}
          >
            Попробовать снова
          </button>
        </div>
        <div className="welcome__footer container">
          <div className="welcome__footer-inner">
            <span>Ёлка тёплых слов</span>
            <span>Сделано с теплом для команды</span>
          </div>
        </div>
      </div>
    );
  }

  const { settings, phase } = bootstrap;
  const year = eventYear(settings.eventEnd);
  const phaseLabel =
    phase === 'finale'
      ? 'Финал · Ёлка зажжена'
      : phase === 'upcoming'
        ? 'Скоро начало'
        : phase === 'finished'
          ? 'Приём спасибо завершён'
          : `Новый год · ${year}`;

  const confirmLogin = async () => {
    if (!selected) return;
    setLoggingIn(true);
    try {
      await login(selected);
      navigate('/');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoggingIn(false);
    }
  };

  const scrollToPicker = () => {
    document.getElementById('who')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const openRegister = () => {
    setRegisterFullName('');
    setRegisterPosition('');
    setRegisterAbout('');
    setRegisterError(null);
    setRegisterOpen(true);
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (registerFullName.trim().length < 2) {
      setRegisterError('Укажите имя и фамилию.');
      return;
    }
    setRegistering(true);
    setRegisterError(null);
    try {
      await register({
        fullName: registerFullName,
        position: registerPosition,
        about: registerAbout,
      });
      navigate('/');
    } catch (err) {
      setRegisterError(getErrorMessage(err));
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="welcome">
      <header className="welcome__header">
        <div className="container welcome__header-inner">
          <Link to="/" aria-label="Ёлка тёплых слов">
            <Logo />
          </Link>
          <Link to="/admin" className="welcome__admin-link">
            <ShieldCheck size={14} aria-hidden="true" />
            Админка
          </Link>
        </div>
      </header>

      <section className="container welcome__hero">
        <div className="welcome__copy">
          <div className="welcome__badges hero__badge-row">
            <span className="eyebrow">
              <span className="eyebrow__dot" />
              {phaseLabel}
            </span>
            {IS_DEMO && <span className="demo-badge">Демо-режим</span>}
          </div>

          <h1 className="welcome__title">
            Ёлка <span>тёплых</span> слов
          </h1>

          <p className="welcome__lead">
            Скажите спасибо коллегам за этот год. Каждое тёплое слово станет
            огоньком на общей ёлке. В финале она зажжётся — и мы увидим, кто
            согревал команду больше всех.
          </p>

          <div className="welcome__steps">
            <div className="welcome__step">
              <span className="welcome__step-icon">
                <UserRound size={15} aria-hidden="true" />
              </span>
              <span className="welcome__step-copy">
                <span className="welcome__step-title">Выберите себя</span>
                <span className="welcome__step-text">
                  Найдите своё имя в списке коллег и подтвердите вход.
                </span>
              </span>
            </div>
            <div className="welcome__step">
              <span className="welcome__step-icon">
                <Snowflake size={15} aria-hidden="true" />
              </span>
              <span className="welcome__step-copy">
                <span className="welcome__step-title">Скажите спасибо</span>
                <span className="welcome__step-text">
                  {settings.maxThanksPerUser} снежинок на игру, не больше{' '}
                  {settings.maxThanksPerRecipient} одному коллеге.
                </span>
              </span>
            </div>
            <div className="welcome__step">
              <span className="welcome__step-icon">
                <Star size={15} aria-hidden="true" />
              </span>
              <span className="welcome__step-copy">
                <span className="welcome__step-title">Зажгите ёлку</span>
                <span className="welcome__step-text">
                  Общая цель — {settings.goal} огоньков. В финале — подиум и итоги.
                </span>
              </span>
            </div>
          </div>

          <div className="hero__actions">
            <button
              type="button"
              className="btn btn--primary btn--large"
              onClick={scrollToPicker}
            >
              <UserRound size={18} aria-hidden="true" />
              Выбрать себя
              <ArrowDown size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="welcome__meta">
            <span className="chip chip--gold">
              <Sparkles size={13} aria-hidden="true" />
              Уже {formatNumber(bootstrap.totalThanks)}{' '}
              {plural(bootstrap.totalThanks, 'тёплое слово', 'тёплых слова', 'тёплых слов')}
            </span>
            <span className="chip">
              <Users size={13} aria-hidden="true" />
              {bootstrap.totalEmployees}{' '}
              {plural(bootstrap.totalEmployees, 'коллега', 'коллеги', 'коллег')}
            </span>
            {IS_DEMO && (
              <span className="chip">
                <TreePine size={13} aria-hidden="true" />
                Данные только в этом браузере
              </span>
            )}
          </div>

          <Countdown
            target={settings.finaleAt}
            label="До финала"
            compact
          />
        </div>

        <div className="welcome__tree" aria-hidden="true">
          <span className="hero__moon" />
          <GratitudeTree
            decorative
            progress={Math.min(
              bootstrap.totalThanks / Math.max(settings.goal, 1),
              1,
            )}
            finale={phase === 'finale'}
          />
        </div>
      </section>

      <section className="container welcome__picker-wrap" id="who">
        <div className="welcome__picker">
          <div className="welcome__picker-head">
            <div className="welcome__picker-copy">
              <h2 className="welcome__picker-title">Кто вы на этой ёлке?</h2>
              <p className="welcome__picker-subtitle">
                Найдите своё имя в списке и нажмите на карточку. Пожалуйста,
                выбирайте только себя — так рейтинг будет честным.
              </p>
            </div>
            <div className="welcome__search">
              <Search size={16} aria-hidden="true" />
              <input
                className="input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Найти своё имя…"
                aria-label="Найти своё имя"
              />
            </div>
          </div>

          <div className="welcome__register-row">
            <span className="hint">
              Впервые здесь? Создайте профиль — это займёт минуту. Фото можно
              добавить позже, а пока будет аватар с инициалами.
            </span>
            <button
              type="button"
              className="btn btn--small btn--ghost"
              onClick={openRegister}
              disabled={phase === 'finished' || phase === 'finale'}
            >
              <UserPlus size={14} aria-hidden="true" />
              {phase === 'finished' || phase === 'finale'
                ? 'Регистрация закрыта'
                : 'Зарегистрироваться'}
            </button>
          </div>

          <div className="picker-grid">
            {filtered.length === 0 ? (
              <div className="picker-empty">
                Никого не нашли. Попробуйте другое имя или зарегистрируйтесь.
              </div>
            ) : (
              filtered.map((employee) => (
                <button
                  type="button"
                  key={employee.id}
                  className="picker-card"
                  onClick={() => setSelected(employee)}
                >
                  <Avatar
                    name={employee.fullName}
                    photoUrl={employee.photoUrl}
                    size="sm"
                    decorative
                  />
                  <span className="picker-card__copy">
                    <span className="picker-card__name">{employee.fullName}</span>
                    <span className="picker-card__position">
                      {employee.position || 'Коллега'}
                    </span>
                  </span>
                  <ArrowRight
                    size={15}
                    className="picker-card__arrow"
                    aria-hidden="true"
                  />
                </button>
              ))
            )}
          </div>

          <div className="welcome__note">
            <Heart size={14} aria-hidden="true" />
            <span>
              Это дружеская игра для своей команды. Ссылку не стоит публиковать
              в открытых каналах, а фото и имена использовать только внутри.
            </span>
          </div>
        </div>
      </section>

      <footer className="welcome__footer">
        <div className="container welcome__footer-inner">
          <div className="site-footer__brand">
            <TreePine size={16} aria-hidden="true" />
            <span>Ёлка тёплых слов · {year}</span>
          </div>
          <div className="welcome__footer-links">
            {IS_DEMO && <span className="demo-badge">Демо</span>}
            <span>Сделано с теплом для команды</span>
            <Link to="/admin">Админка</Link>
          </div>
        </div>
      </footer>

      <Modal
        open={Boolean(selected)}
        onClose={() => {
          if (!loggingIn) setSelected(null);
        }}
        title="Это вы?"
        subtitle="Проверьте, пожалуйста, чтобы спасибо не улетели не тому человеку."
      >
        {selected && (
          <div className="welcome__confirm">
            <Avatar
              name={selected.fullName}
              photoUrl={selected.photoUrl}
              size="xl"
              ring
              decorative
            />
            <div className="welcome__confirm-copy">
              <strong>{selected.fullName}</strong>
              <span>{selected.position || 'Коллега'}</span>
            </div>
            <div className="welcome__confirm-actions">
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => setSelected(null)}
                disabled={loggingIn}
              >
                Выбрать другого
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => void confirmLogin()}
                disabled={loggingIn}
              >
                {loggingIn ? (
                  <span className="spinner" aria-hidden="true" />
                ) : (
                  <Snowflake size={16} aria-hidden="true" />
                )}
                Да, это я
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={registerOpen}
        onClose={() => {
          if (!registering) setRegisterOpen(false);
        }}
        title="Новый участник"
        subtitle="Создайте профиль — он сразу появится в списке коллег."
      >
        <form className="give-form" onSubmit={handleRegister}>
          <div className="field">
            <label className="field__label" htmlFor="register-name">
              Имя и фамилия
            </label>
            <input
              id="register-name"
              className="input"
              value={registerFullName}
              onChange={(event) => setRegisterFullName(event.target.value)}
              maxLength={120}
              placeholder="Например: Анна Морозова"
              required
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="register-position">
              Должность
            </label>
            <input
              id="register-position"
              className="input"
              value={registerPosition}
              onChange={(event) => setRegisterPosition(event.target.value)}
              maxLength={120}
              placeholder="Например: продуктовый дизайнер"
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="register-about">
              О себе
              <span className="field__counter">{registerAbout.length} / 300</span>
            </label>
            <textarea
              id="register-about"
              className="textarea"
              value={registerAbout}
              onChange={(event) => setRegisterAbout(event.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Короткая фраза, которая помогает узнать вас"
            />
          </div>

          <div className="note">
            <UserPlus size={14} aria-hidden="true" />
            <span>
              Используйте имя, по которому вас знают коллеги. Пожалуйста, не
              создавайте профили за других — для этого есть администратор.
            </span>
          </div>

          {registerError && (
            <div className="alert alert--error" role="alert">
              {registerError}
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => setRegisterOpen(false)}
              disabled={registering}
            >
              Отмена
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={registering}
            >
              {registering ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <UserPlus size={15} aria-hidden="true" />
              )}
              Создать профиль
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
