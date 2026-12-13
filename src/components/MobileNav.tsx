import { NavLink } from 'react-router-dom';
import {
  MessageSquareHeart,
  TreePine,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/format';

export function MobileNav() {
  const { state } = useApp();
  if (!state) return null;

  const items = [
    { to: '/', label: 'Ёлка', icon: TreePine, end: true },
    { to: '/people', label: 'Коллеги', icon: Users, end: false },
    { to: '/wall', label: 'Стена', icon: MessageSquareHeart, end: false },
    { to: '/rating', label: 'Рейтинг', icon: Trophy, end: false },
    {
      to: `/profile/${state.me.id}`,
      label: 'Я',
      icon: UserRound,
      end: true,
    },
  ];

  return (
    <nav className="mobile-nav" aria-label="Мобильная навигация">
      <div className="mobile-nav__inner">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn('mobile-nav__link', isActive && 'is-active')
              }
            >
              <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
