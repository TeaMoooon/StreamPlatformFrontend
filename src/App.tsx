import { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
// routers
import { PrivateRoute, privateRouters, routers } from './routers/routers';
// components
import { NotFound } from './pages/NotFound/NotFound';
import { Loader } from './components/ui/loader/Loader';
import { CookieNotice } from './components/cookieNotice/CookieNotice';
// hooks
import { useAuthRestore } from './hooks/useAuthRestore';
// styles
import './index.css';

function App() {
  const { isLoading } = useAuthRestore();

  return (
    <>
      {isLoading ? (
        <Loader />
      ) : (
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<PrivateRoute />}>
              {privateRouters.map(({ path, Element }) => (
                <Route key={path} path={path} element={<Element />} />
              ))}
            </Route>
            {routers.map(({ path, Element, ...props }) => (
              <Route key={path} path={path} element={<Element {...props} />} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      )}
      <CookieNotice />
    </>
  );
}

const Loading = () => {
  return <Loader />;
};

export default App;
