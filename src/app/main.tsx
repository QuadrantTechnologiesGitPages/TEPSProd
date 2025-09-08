import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MsalProvider } from '@azure/msal-react';
import { PublicClientApplication } from '@azure/msal-browser';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from '@theme/index';
import { router } from './routes';
import { makeMsalConfig } from '@auth/msalClient';

const queryClient = new QueryClient();
const msalInstance = new PublicClientApplication(makeMsalConfig());

async function bootstrap() {
  // Start mocks in dev
  if (import.meta.env.DEV) {
    const { worker } = await import('@mocks/server');
    await worker.start({ onUnhandledRequest: 'bypass', serviceWorker: { url: '/mockServiceWorker.js' } });
  }

  // Initialize MSAL and handle any pending redirect
  await msalInstance.initialize();
  await msalInstance.handleRedirectPromise().catch((e) => {
    console.warn('[MSAL] handleRedirectPromise error', e);
  });

  // If no active account but accounts exist, pick the first (avoids null session)
  const accounts = msalInstance.getAllAccounts();
  if (accounts.length > 0 && !msalInstance.getActiveAccount()) {
    msalInstance.setActiveAccount(accounts[0]);
  }
}

bootstrap().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <MsalProvider instance={msalInstance}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <RouterProvider router={router} />
          </ThemeProvider>
        </QueryClientProvider>
      </MsalProvider>
    </React.StrictMode>
  );
});
