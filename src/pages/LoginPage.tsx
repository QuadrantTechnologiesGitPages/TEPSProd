import { useEffect, useRef } from 'react';
import { useMsal } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import { defaultScopes } from '@auth/msalClient';

export default function LoginPage() {
  const { instance, accounts, inProgress } = useMsal();
  const once = useRef(false);

  useEffect(() => {
    // Already signed in – go home, App routes will push to /dashboard
    if (accounts.length > 0) {
      window.location.replace('/');
      return;
    }

    // Avoid duplicate attempts
    if (once.current) return;

    // Only start when MSAL is idle
    if (inProgress === InteractionStatus.None) {
      once.current = true;

      instance
        .loginRedirect({
          prompt: 'select_account',
          scopes: defaultScopes.length ? defaultScopes : ['User.Read']
        })
        .catch(async (e) => {
          console.warn('[MSAL] loginRedirect error – falling back to popup', e?.message || e);
          // Fallback: popup (lets us see precise errors in-browser)
          try {
            const res = await instance.loginPopup({
              prompt: 'select_account',
              scopes: defaultScopes.length ? defaultScopes : ['User.Read']
            });
            if (res?.account) {
              instance.setActiveAccount(res.account);
              window.location.replace('/');
            }
          } catch (popupErr) {
            console.error('[MSAL] loginPopup error', popupErr);
          }
        });
    }
  }, [accounts.length, inProgress, instance]);

  return <div>Redirecting to Microsoft login…</div>;
}
