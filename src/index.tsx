import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { setupStore } from './store/store';
import { Provider } from 'react-redux';
import reportWebVitals from './reportWebVitals';
import { Providers } from './Providers';
import { ThemeProvider } from '@mui/material/styles';
import theme from './theme';
import './index.css';
import ErrorBoundary from './ErrorBoundary';

const store = setupStore();

const loadRootApp = () => {
  if (process.env.REACT_APP_BUILD_TARGET === 'staff') {
    return import('./StaffApp');
  }
  return import('./App');
};

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

void loadRootApp().then(({ default: AppRoot }) => {
  root.render(
    <Provider store={store}>
      <BrowserRouter>
        <ErrorBoundary>
          <React.StrictMode>
            <ThemeProvider theme={theme}>
              <Providers>
                <AppRoot />
              </Providers>
            </ThemeProvider>
          </React.StrictMode>
        </ErrorBoundary>
      </BrowserRouter>
    </Provider>
  );
});

reportWebVitals();
