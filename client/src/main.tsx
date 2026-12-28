import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import '@fontsource-variable/public-sans';
import './styles.css';
import { Shell, useUser } from './shell.tsx';
import { NoAccess, NotAvailable } from './ui.tsx';
import { can, type Permission } from '../../shared/domain.ts';
import { Dashboard } from './pages/dashboard.tsx';
import { PatientDetail, PatientForm, PatientList } from './pages/patients.tsx';
import { Approvals, ReferralDetail, ReferralForm, ReferralList } from './pages/referrals.tsx';
import { BookPage, SchedulePage } from './pages/schedule.tsx';
import { InsuranceList } from './pages/insurance.tsx';
import { ReportsPage } from './pages/reports.tsx';
import { AuditPage, UsersPage } from './pages/admin.tsx';

const Guard = ({ need, children }: { need: Permission | Permission[]; children: ReactNode }) => {
  const { user } = useUser();
  return [need].flat().some((p) => can(user.role, p)) ? <>{children}</> : <NoAccess />;
};
const page = (path: string, need: Permission | Permission[], element: ReactNode) => ({ path, element: <Guard need={need}>{element}</Guard> });

const router = createBrowserRouter([{
  element: <Shell><Outlet /></Shell>,
  children: [
    { path: '/', element: <Dashboard /> },
    page('/patients', 'patient.view', <PatientList />), page('/patients/new', 'patient.edit', <PatientForm />),
    page('/patients/:mrn', 'patient.view', <PatientDetail />), page('/patients/:mrn/edit', 'patient.edit', <PatientForm />),
    page('/referrals', 'referral.view', <ReferralList />), page('/referrals/new', 'referral.edit', <ReferralForm />),
    page('/referrals/:ref', 'referral.view', <ReferralDetail />), page('/referrals/:ref/edit', 'referral.edit', <ReferralForm />),
    page('/approvals', 'referral.decide', <Approvals />),
    page('/schedule', 'schedule.view', <SchedulePage />), page('/schedule/book', 'schedule.edit', <BookPage />),
    page('/insurance', 'insurance.view', <InsuranceList />),
    page('/reports', ['report.referrals', 'report.appointments', 'report.insurance'], <ReportsPage />),
    page('/users', 'user.manage', <UsersPage />), page('/audit', 'audit.view', <AuditPage />),
    { path: '*', element: <NotAvailable /> },
  ],
}]);
createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>);
