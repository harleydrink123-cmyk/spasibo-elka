import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  MessageSquareHeart,
  RefreshCw,
  Snowflake,
  Star,
  TreePine,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn, plural } from '../lib/format';
import { Avatar } from './Avatar';
import { Logo } from './Logo';

const NAV_ITEMS = [
  { to: '/', label: 'Ёлка', icon: TreePine, end: true },
  { to: '/people', label: 'Коллеги', icon: Users, end: false },
  { to: '/wall', label: 'Стена спасибо', icon: MessageSquareHeart, end: false },
  { to: '/rating', label: 'Рейтинг', icon: Trophy, end: false },
];

export function Header() {
  const { state, logout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  if (!state) return null;

  const remaining = state.myStats.remaining;
  const handleSwitchProfile = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand-link" aria-label="На главную">
          <Logo />
        </Link>

        <nav className="site-nav" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn('site-nav__link', isActive && 'is-active')
                }
              >
                <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="header-actions">
          {state.phase === 'finale' && (
            <span className="chip chip--gold header-finale">
              <Star size={12} aria-hidden="true" />
              Финал
            </span>
          )}
          <span
            className={cn('snowbank', remaining === 0 && 'snowbank--empty')}
            title={`Осталось снежинок: ${remaining}. Одна снежинка — одно спасибо.`}
          >
            <Snowflake size={15} aria-hidden="true" />
            <strong>{remaining}</strong>
            <span className="snowbank__label">
              {plural(remaining, 'снежинка', 'снежинки', 'снежинок')}
            </span>
          </span>

          <div className="profile-menu" ref={menuRef}>
            <button
              type="button"
              className="profile-menu__trigger"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls="profile-menu-dropdown"
              aria-label={`Меню профиля: ${state.me.fullName}`}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Avatar
                name={state.me.fullName}
                photoUrl={state.me.photoUrl}
                size="sm"
                decorative
              />
              <span className="profile-menu__name">{state.me.fullName}</span>
            </button>

            {menuOpen && (
              <div
                className="profile-menu__dropdown"
                id="profile-menu-dropdown"
                role="menu"
              >
                <div className="profile-menu__head">
                  <strong>{state.me.fullName}</strong>
                  <span>{state.me.position || 'Участник команды'}</span>
                </div>
                <Link
                  to={`/profile/${state.me.id}`}
                  className="profile-menu__item"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                >
                  <UserRound size={16} aria-hidden="true" />
                  Мой профиль
                </Link>
                <button
                  type="button"
                  className="profile-menu__item"
                  role="menuitem"
                  onClick={handleSwitchProfile}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  Сменить профиль
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
