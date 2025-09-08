import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppShell from './AppShell';
import AuthGuard from '@auth/AuthGuard';
import LoginPage from '@pages/LoginPage';
import DashboardPage from '@features/dashboard/pages/DashboardPage';
import SearchPage from '@features/search/pages/SearchPage';
import CandidatesPage from '@features/candidates/pages/CandidatesPage';
import CandidateDetailPage from '@features/candidates/pages/CandidateDetailPage';
import CaseDetailPage from '@features/cases/pages/CaseDetailPage';
import CommsPage from '@features/comms/pages/CommsPage';
import AuditPage from '@features/audit/pages/AuditPage';
import NotFoundPage from '@pages/NotFoundPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <AuthGuard>
        <AppShell />
      </AuthGuard>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'candidates', element: <CandidatesPage /> },
      { path: 'candidate/:id', element: <CandidateDetailPage /> },
      { path: 'case/:id', element: <CaseDetailPage /> },
      { path: 'comms', element: <CommsPage /> },
      { path: 'audit', element: <AuditPage /> }
    ]
  },
  { path: '*', element: <NotFoundPage /> }
]);
