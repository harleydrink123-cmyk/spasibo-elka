import { Outlet } from 'react-router-dom';
import { AppBackground } from './AppBackground';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileNav } from './MobileNav';

export function Layout() {
  return (
    <div className="app-shell">
      <AppBackground />
      <a className="skip-link" href="#main-content">
        К содержанию
      </a>
      <Header />
      <main id="main-content" className="app-main">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}
