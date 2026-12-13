import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { IS_DEMO } from '../config';
import { useApp } from '../context/AppContext';
import { getErrorMessage } from '../lib/format';
import type { AdminData, AdminSession } from '../types';
import { Logo } from '../components/Logo';
import { PageLoader } from '../components/PageLoader';
import { AdminEmployees } from './admin/AdminEmployees';
import { AdminOverview } from './admin/AdminOverview';
import { AdminSettings } from './admin/AdminSettings';
import { AdminThanks } from './admin/AdminThanks';

type AdminTab = 'overview' | 'employees' | 'thanks' | 'settings';

const TAB_META: Record<AdminTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Обзор',
    subtitle: 'Как идёт игра и что происходит на ёлке.',
  },
  employees: {
    title: 'Сотрудники',
    subtitle: 'Профили, фото и участие в игре.',
  },
  thanks: {
    title: 'Благодарности',
    subtitle: 'Все слова команды и модерация.',
  },
  settings: {
    title: 'Настройки',
    subtitle: 'Даты, лимиты и финальный режим.',
  },
};

export function AdminPage() {
  const { api, refresh } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [checking, setChecking] = useState(true);
  const [session, setSession] = useState<AdminSession | null>(null);
  const [access, setAccess] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const next = await api.admin.getData();
      setData(next);
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const current = await api.admin.getSession();
        if (cancelled) return;
        setSession(current);
        if (current) {
          const ok = await api.admin.checkAccess();
          if (cancelled) return;
          setAccess(ok);
          if (ok) await loadData();
        }
      } catch (err) {
        if (!cancelled) setLoginError(getErrorMessage(err));
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, [api, loadData]);

  const handleLogin = async (email: string, password: string) => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      await api.admin.signIn(email, password);
      const current = await api.admin.getSession();
      setSession(current);
      const ok = await api.admin.checkAccess();
      setAccess(ok);
      if (!ok) {
        setLoginError(
          'Этот email не добавлен в администраторы. Добавьте его в таблицу admins в Supabase.',
        );
        await api.admin.signOut();
        setSession(null);
        return;
      }
      await loadData();
    } catch (err) {
      setLoginError(getErrorMessage(err));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await api.admin.signOut();
    } finally {
      setSession(null);
      setAccess(false);
      setData(null);
      setLoginError(null);
    }
  };

  const reload = useCallback(async () => {
    await loadData();
    await refresh(true);
  }, [loadData, refresh]);

  if (checking) {
    return (
      <div className="admin-shell">
        <div className="admin-login">
          <div
            className="admin-login__card"
            style={{ display: 'grid', justifyItems: 'center', gap: 16, textAlign: 'center' }}
          >
            <span className="spinner spinner--large" aria-hidden="true" />
            <p className="admin-login__subtitle" style={{ margin: 0 }}>
              Проверяем доступ…
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <AdminLogin
        loading={loginLoading}
        error={loginError}
        onLogin={handleLogin}
      />
    );
  }

  if (!access) {
    return (
      <div className="admin-shell">
        <div className="admin-login">
          <div className="admin-login__card">
            <div className="admin-login__brand">
              <Logo />
            </div>
            <div className="admin-unauthorized">
              <div className="admin-unauthorized__icon" aria-hidden="true">
                <ShieldAlert size={28} />
              </div>
              <h1 className="admin-login__title">Нет доступа</h1>
              <p className="admin-login__subtitle">
                Вы вошли как <strong>{session.email}</strong>, но этого email нет
                в списке администраторов. Добавьте его в таблицу admins в
                Supabase — и обновите страницу.
              </p>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleSignOut()}
              >
                <LogOut size={15} aria-hidden="true" />
                Сменить аккаунт
              </button>
              <Link to="/" className="admin-login__back">
                <ArrowLeft size={14} aria-hidden="true" />
                Вернуться на ёлку
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const meta = TAB_META[activeTab];

  return (
    <div className="admin-shell">
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <Link to="/" className="admin-sidebar__brand" aria-label="На ёлку">
            <Logo />
          </Link>

          <nav className="admin-nav" aria-label="Разделы админки">
            {(
              [
                ['overview', 'Обзор', LayoutDashboard, null],
                [
                  'employees',
                  'Сотрудники',
                  Users,
                  data?.employees.length ?? null,
                ],
                [
                  'thanks',
                  'Благодарности',
                  MessageSquareHeart,
                  data?.thanks.length ?? null,
                ],
                ['settings', 'Настройки', SettingsIcon, null],
              ] as Array<[AdminTab, string, typeof LayoutDashboard, number | null]>
            ).map(([id, label, Icon, badge]) => (
              <button
                key={id}
                type="button"
                className={`admin-nav__item ${activeTab === id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(id)}
              >
                <Icon size={16} aria-hidden="true" />
                {label}
                {badge !== null && <span className="admin-nav__badge">{badge}</span>}
              </button>
            ))}
          </nav>

          <div className="admin-sidebar__spacer" />

          <div className="admin-sidebar__user">
            <span className="admin-sidebar__user-label">Вы вошли как</span>
            <span className="admin-sidebar__user-email">{session.email}</span>
          </div>

          <div className="admin-sidebar__actions">
            <Link to="/" className="admin-sidebar__action">
              <ArrowLeft size={14} aria-hidden="true" />
              На сайт
            </Link>
            <button
              type="button"
              className="admin-sidebar__action"
              onClick={() => void handleSignOut()}
            >
              <LogOut size={14} aria-hidden="true" />
              Выйти
            </button>
          </div>
        </aside>

        <main className="admin-main">
          <div className="admin-topbar">
            <div className="admin-topbar__copy">
              <span className="eyebrow">
                <span className="eyebrow__dot" />
                Админка
              </span>
              <h1 className="admin-topbar__title">{meta.title}</h1>
              <p className="admin-topbar__subtitle">{meta.subtitle}</p>
            </div>
            <div className="admin-topbar__actions">
              <button
                type="button"
                className="btn btn--small btn--quiet"
                onClick={() => void reload()}
                disabled={loading}
              >
                {loading ? (
                  <span className="spinner" aria-hidden="true" />
                ) : (
                  <RefreshCw size={14} aria-hidden="true" />
                )}
                Обновить
              </button>
            </div>
          </div>

          {IS_DEMO && (
            <div className="admin-demo-note">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>
                Демо-режим: данные хранятся только в этом браузере. В настоящей
                игре они будут в Supabase и увидят все коллеги.
              </span>
            </div>
          )}

          {loadError && (
            <div className="alert alert--error" role="alert" style={{ marginBottom: 16 }}>
              <ShieldAlert size={16} aria-hidden="true" />
              <span>
                {loadError}{' '}
                <button
                  type="button"
                  className="section-head__link"
                  onClick={() => void reload()}
                >
                  Попробовать снова
                </button>
              </span>
            </div>
          )}

          {loading && !data ? (
            <PageLoader text="Загружаем данные админки…" />
          ) : data ? (
            <>
              {activeTab === 'overview' && (
                <AdminOverview
                  data={data}
                  reload={reload}
                  onGoToSettings={() => setActiveTab('settings')}
                />
              )}
              {activeTab === 'employees' && (
                <AdminEmployees data={data} reload={reload} />
              )}
              {activeTab === 'thanks' && (
                <AdminThanks data={data} reload={reload} />
              )}
              {activeTab === 'settings' && (
                <AdminSettings data={data} reload={reload} />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

interface AdminLoginProps {
  loading: boolean;
  error: string | null;
  onLogin: (email: string, password: string) => Promise<void>;
}

function AdminLogin({ loading, error, onLogin }: AdminLoginProps) {
  const [email, setEmail] = useState(IS_DEMO ? 'admin@demo.local' : '');
  const [password, setPassword] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onLogin(email, password);
  };

  return (
    <div className="admin-shell">
      <div className="admin-login">
        <div className="admin-login__card">
          <div className="admin-login__brand">
            <Logo />
          </div>
          <h1 className="admin-login__title">Вход в админку</h1>
          <p className="admin-login__subtitle">
            Здесь можно добавлять сотрудников, загружать фото, модерировать
            спасибо и зажечь ёлку.
          </p>

          <form className="admin-login__form" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field__label" htmlFor="admin-email">
                Email
              </label>
              <input
                id="admin-email"
                className="input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@example.com"
                autoComplete="username"
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="admin-password">
                Пароль
              </label>
              <input
                id="admin-password"
                className="input"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div className="alert alert--error" role="alert">
                <ShieldAlert size={16} aria-hidden="true" />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn--primary btn--block"
              disabled={loading}
            >
              {loading ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <ShieldCheck size={16} aria-hidden="true" />
              )}
              Войти
            </button>
          </form>

          {IS_DEMO && (
            <div className="admin-login__note">
              Демо-режим. Пароль: <strong>admin</strong>, email — любой.
            </div>
          )}

          <Link to="/" className="admin-login__back">
            <ArrowLeft size={14} aria-hidden="true" />
            Вернуться на ёлку
          </Link>
        </div>
      </div>
    </div>
  );
}
