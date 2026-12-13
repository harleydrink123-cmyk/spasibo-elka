import { useEffect } from 'react';
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AppBackground } from './components/AppBackground';
import { Layout } from './components/Layout';
import { LoadingScreen } from './components/LoadingScreen';
import { ToastViewport } from './components/ToastViewport';
import { AppProvider, useApp } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PeoplePage } from './pages/PeoplePage';
import { ProfilePage } from './pages/ProfilePage';
import { RatingPage } from './pages/RatingPage';
import { WallPage } from './pages/WallPage';
import { WelcomePage } from './pages/WelcomePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function EmployeeGate() {
  const { state, initializing } = useApp();

  if (initializing) {
    return (
      <div className="app-shell">
        <AppBackground />
        <LoadingScreen />
      </div>
    );
  }

  if (!state) {
    return (
      <div className="app-shell">
        <AppBackground />
        <WelcomePage />
      </div>
    );
  }

  return <Layout />;
}

function MeRedirect() {
  const { state } = useApp();
  if (!state) return <Navigate to="/" replace />;
  return <Navigate to={`/profile/${state.me.id}`} replace />;
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/admin" element={<AdminPage />} />
          <Route element={<EmployeeGate />}>
            <Route index element={<HomePage />} />
            <Route path="people" element={<PeoplePage />} />
            <Route path="wall" element={<WallPage />} />
            <Route path="rating" element={<RatingPage />} />
            <Route path="profile/:id" element={<ProfilePage />} />
            <Route path="me" element={<MeRedirect />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
        <ToastViewport />
      </HashRouter>
    </AppProvider>
  );
}
