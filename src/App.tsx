import React, { lazy, Suspense, useLayoutEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { RestaurantsProvider, useRestaurants } from './hooks/useRestaurants';
import { useOnline } from './hooks/useOnline';
import { BottomNav, TopNav } from './components/Navbar';
import { Loading } from './components/Loading';
import { Toast } from './components/Toast';
import { Login } from './pages/Login';
import { Home } from './pages/Home';

const FoodMap = lazy(() => import('./pages/FoodMap').then((m) => ({ default: m.FoodMap })));
const Family = lazy(() => import('./pages/Family').then((m) => ({ default: m.Family })));
const RestaurantDetails = lazy(() => import('./pages/RestaurantDetails').then((m) => ({ default: m.RestaurantDetails })));
const AddRestaurant = lazy(() => import('./pages/RestaurantForm').then((m) => ({ default: m.AddRestaurant })));
const EditRestaurant = lazy(() => import('./pages/RestaurantForm').then((m) => ({ default: m.EditRestaurant })));

const LoadedPage: React.FC = () => {
  const { loading, error, retry } = useRestaurants();

  if (error === 'denied' || (error && loading)) {
    return (
      <div role="alert" className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">
          {error === 'denied' ? 'This account can’t open the food journal' : 'Couldn’t load your places'}
        </h1>
        <p className="mt-2 mb-5 text-muted">
          {error === 'denied'
            ? 'Log out and sign in with the family account.'
            : 'Your data is safe. Check your connection and try again.'}
        </p>
        <button type="button" onClick={retry} className="btn btn-primary">Retry</button>
      </div>
    );
  }

  return loading ? <Loading message="Loading your places…" /> : <Outlet />;
};

const ProtectedLayout: React.FC = () => {
  const { user, loading } = useAuth();
  const online = useOnline();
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
        {!online && (
          <p role="status" className="bg-ink px-4 py-2.5 text-center text-sm text-white">
            You’re offline. You can still browse, but not save.
          </p>
        )}
        <main className="flex flex-1 flex-col">
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/family" element={<Family />} />
              <Route element={<LoadedPage />}>
                <Route index element={<Home />} />
                <Route path="/map" element={<FoodMap />} />
                <Route path="/restaurant/:id" element={<RestaurantDetails />} />
                <Route path="/add-restaurant" element={<AddRestaurant />} />
                <Route path="/edit-restaurant/:id" element={<EditRestaurant />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <BottomNav />
      </div>
      <Toast />
    </RestaurantsProvider>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<ProtectedLayout />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
