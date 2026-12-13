import { Link } from 'react-router-dom';
import { TreePine } from 'lucide-react';
import { IS_DEMO } from '../config';
import { useApp } from '../context/AppContext';
import { eventYear } from '../lib/format';

export function Footer() {
  const { state } = useApp();
  const year = state ? eventYear(state.settings.eventEnd) : String(new Date().getFullYear());

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <TreePine size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Ёлка тёплых слов · {year}</span>
        </div>
        <div className="site-footer__links">
          {IS_DEMO && <span className="demo-badge">Демо</span>}
          <span>Сделано с теплом для команды</span>
          <Link to="/admin">Админка</Link>
        </div>
      </div>
    </footer>
  );
}
