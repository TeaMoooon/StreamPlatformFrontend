import { lazy } from 'react';
import { Outlet } from 'react-router-dom';
import { useAppSelector } from '../hooks/redux';
import { GuestAuthGate } from '../pages/guestAuth/GuestAuthGate';

const MainPage = lazy(() =>
  import('../pages/mainPage/MainPage').then(({ MainPage }) => ({
    default: MainPage,
  }))
);

const UserPage = lazy(() =>
  import('../pages/userPage/UserPage').then(({ UserPage }) => ({
    default: UserPage,
  }))
);

const SettingsPage = lazy(() =>
  import('../pages/settingsPage/SettingsPage').then(({ SettingsPage }) => ({
    default: SettingsPage,
  }))
);

const DashboardPage = lazy(() =>
  import('../pages/dashboardPage/DashboardPage').then(({ DashboardPage }) => ({
    default: DashboardPage,
  }))
);

const ChannelManagePage = lazy(() =>
  import('../pages/dashboardPage/ChannelManagePage').then(({ ChannelManagePage }) => ({
    default: ChannelManagePage,
  }))
);

const SupportPage = lazy(() =>
  import('../pages/supportPage/SupportPage').then(({ SupportPage }) => ({
    default: SupportPage,
  }))
);

const staffRouters =
  process.env.REACT_APP_BUILD_TARGET === 'public'
    ? []
    : [
        {
          path: '/staff',
          Element: lazy(() =>
            import('../pages/staffPage/StaffPage').then(({ StaffPage }) => ({
              default: StaffPage,
            }))
          ),
        },
        {
          path: '/staff/:section',
          Element: lazy(() =>
            import('../pages/staffPage/StaffPage').then(({ StaffPage }) => ({
              default: StaffPage,
            }))
          ),
        },
      ];

export const PrivateRoute = () => {
  const { isAuth } = useAppSelector((state) => state.user);

  return isAuth ? <Outlet /> : <GuestAuthGate />;
};

export const routers = [
  { path: '/', Element: MainPage },
  { path: '/support', Element: SupportPage },
  { path: '/:nickname', Element: UserPage },
];

export const privateRouters = [
  { path: '/settings', Element: SettingsPage },
  { path: '/settings/:section', Element: SettingsPage },
  { path: '/dashboard', Element: DashboardPage },
  { path: '/dashboard/:section', Element: DashboardPage },
  ...staffRouters,
  { path: '/:nickname/manage', Element: ChannelManagePage },
  { path: '/:nickname/manage/:section', Element: ChannelManagePage },
];
