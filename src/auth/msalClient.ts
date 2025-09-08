import { Configuration, LogLevel } from '@azure/msal-browser';

export const makeMsalConfig = (): Configuration => {
  const clientId = import.meta.env.VITE_AZURE_AD_CLIENT_ID as string;
  const authority =
    (import.meta.env.VITE_AZURE_AD_AUTHORITY ||
      `https://login.microsoftonline.com/${import.meta.env.VITE_AZURE_AD_TENANT_ID}`) as string;
  const redirectUri = import.meta.env.VITE_AZURE_AD_REDIRECT_URI as string;
  const postLogoutRedirectUri = import.meta.env.VITE_AZURE_AD_POST_LOGOUT_REDIRECT_URI as string;

  return {
    auth: {
      clientId,
      authority,
      redirectUri,
      postLogoutRedirectUri,
      navigateToLoginRequestUrl: false // prevent loops to the original URL
    },
    cache: { cacheLocation: 'localStorage', storeAuthStateInCookie: false },
    system: {
      loggerOptions: {
        loggerCallback: (_level, message) => {
          // non-PII logging
          if (message?.includes('error') || message?.includes('Error')) console.warn('[MSAL]', message);
        },
        logLevel: LogLevel.Info,
        piiLoggingEnabled: false
      }
    }
  };
};

export const defaultScopes =
  (import.meta.env.VITE_AZURE_AD_SCOPES as string)?.split(',').map((s) => s.trim()).filter(Boolean) || [];
