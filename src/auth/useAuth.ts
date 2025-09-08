import { useMsal } from '@azure/msal-react';
import { InteractionRequiredAuthError } from '@azure/msal-browser';
import { defaultScopes } from './msalClient';

export function useAuth() {
  const { instance, accounts } = useMsal();
  const account = accounts[0];

  async function acquireToken(): Promise<string | null> {
    if (!account) return null;
    try {
      const res = await instance.acquireTokenSilent({ account, scopes: defaultScopes });
      return res.accessToken;
    } catch (e) {
      if (e instanceof InteractionRequiredAuthError) {
        const res = await instance.acquireTokenRedirect({ account, scopes: defaultScopes });
        return (res as any)?.accessToken ?? null;
      }
      return null;
    }
  }

  return { account, acquireToken };
}
