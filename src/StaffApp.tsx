import { Suspense, lazy } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAppSelector } from './hooks/redux';
import { NotFound } from './pages/NotFound/NotFound';
import { Loader } from './components/ui/loader/Loader';
import { useAuthRestore } from './hooks/useAuthRestore';
import './index.css';

const StaffPage = lazy(() =>
  import('./pages/staffPage/StaffPage').then(({ StaffPage }) => ({
    default: StaffPage,
  }))
);

const StaffPrivateRoute = () => {
  const { isAuth } = useAppSelector((state) => state.user);

  if (!isAuth) {
    window.location.replace('/');
    return null;
  }

  return <Outlet />;
};

function StaffApp() {
  const { isLoading } = useAuthRestore();

  return isLoading ? (
    <Loader />
  ) : (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route element={<StaffPrivateRoute />}>
          <Route path="/staff" element={<StaffPage />} />
          <Route path="/staff/:section" element={<StaffPage />} />
        </Route>
        <Route path="/" element={<Navigate to="/staff" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default StaffApp;
