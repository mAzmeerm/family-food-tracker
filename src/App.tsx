import React, { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { RestaurantsProvider, useRestaurants } from './hooks/useRestaurants';
import { useOnline } from './hooks/useOnline';
import { BottomNav, TopNav } from './components/Navbar';
import { Loading } from './components/Loading';
import { Toast } from './components/Toast';
import { UpdateNotice } from './components/UpdateNotice';
import { Login } from './pages/Login';
import { Home } from './pages/Home';
import { t } from './utils/settings';

const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));
const RestaurantDetails = lazy(() => import('./pages/RestaurantDetails').then((m) => ({ default: m.RestaurantDetails })));
const PickPlace = lazy(() => import('./pages/RecordVisit').then((m) => ({ default: m.PickPlace })));
const RecordVisit = lazy(() => import('./pages/RecordVisit').then((m) => ({ default: m.RecordVisit })));
const AddRestaurant = lazy(() => import('./pages/RestaurantForm').then((m) => ({ default: m.AddRestaurant })));
const EditRestaurant = lazy(() => import('./pages/RestaurantForm').then((m) => ({ default: m.EditRestaurant })));

const LoadedPage: React.FC = () => {
  const { loading, error, retry } = useRestaurants();

  if (error === 'denied' || (error && loading)) {
    return (
      <div role="alert" className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">
          {error === 'denied' ? t('Akaun ini tak boleh buka Jejak Makan', 'This account can’t open Jejak Makan') : t('Tempat kau tak dapat dimuatkan', 'Your places couldn’t load')}
        </h1>
        <p className="mt-2 mb-5 text-muted">
          {error === 'denied'
            ? t('Log keluar dan masuk dengan akaun keluarga.', 'Log out and sign in with the family account.')
            : t('Data kau selamat. Semak internet dan cuba lagi.', 'Your data is safe. Check your connection and try again.')}
        </p>
        <button type="button" onClick={retry} className="btn btn-primary">{t('Cuba lagi', 'Try again')}</button>
      </div>
    );
  }

  return loading ? <Loading message={t('Memuatkan tempat…', 'Loading places…')} /> : <Outlet />;
};

/** Everything is already saved on this device, so this only needs to say what happens next. */
const SyncStatus: React.FC = () => {
  const { pending } = useRestaurants();
  const online = useOnline();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return setSlow(false);
    // A normal save is confirmed well before this.
    const timer = setTimeout(() => setSlow(true), 2000);
    return () => clearTimeout(timer);
  }, [pending]);

  if (online && !slow) return null;
  return (
    <p role="status" className="bg-ink px-4 py-2.5 text-center text-sm text-surface">
      {pending
        ? t('Disimpan pada telefon ini. Akan disegerakkan bila signal elok.', 'Saved on this phone. It will sync when the signal is back.')
        : t('Tiada internet. Kau masih boleh merekod, dan ia akan disegerakkan nanti.', 'No internet. You can still record, and it will sync later.')}
    </p>
  );
};

const TAB_PAGES = ['/', '/record', '/settings'];

const ProtectedLayout: React.FC = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigationType = useNavigationType();

  // New pages start at the top; Back returns to where you were.
  useLayoutEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [location.pathname]);

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  return (
    <RestaurantsProvider>
      <div className="flex min-h-dvh flex-col">
        <TopNav />
        <SyncStatus />
        <main className="flex flex-1 flex-col">
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/settings" element={<Settings />} />
              <Route path="/family" element={<Navigate to="/settings" replace />} />
              <Route element={<LoadedPage />}>
                <Route index element={<Home />} />
                <Route path="/map" element={<Navigate to="/?view=map" replace />} />
                <Route path="/record" element={<PickPlace />} />
                <Route path="/restaurant/:id" element={<RestaurantDetails />} />
                <Route path="/restaurant/:id/record" element={<RecordVisit />} />
                <Route path="/add-restaurant" element={<AddRestaurant />} />
                <Route path="/edit-restaurant/:id" element={<EditRestaurant />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        {TAB_PAGES.includes(location.pathname) && <BottomNav />}
      </div>
      <Toast />
    </RestaurantsProvider>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <UpdateNotice />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<ProtectedLayout />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
