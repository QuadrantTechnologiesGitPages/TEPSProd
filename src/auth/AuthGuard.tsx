import { ReactNode } from 'react';
import { useMsal } from '@azure/msal-react';
import { useLocation, useNavigate } from 'react-router-dom';

export default function AuthGuard({ children }: { children: ReactNode }) {
  const { accounts } = useMsal();
  const navigate = useNavigate();
  const location = useLocation();

  // If not authenticated, go to /login and let LoginPage handle redirect.
  if (accounts.length === 0 && location.pathname !== '/login') {
    navigate('/login', { replace: true, state: { from: location.pathname } });
    return null;
  }

  return <>{children}</>;
}
