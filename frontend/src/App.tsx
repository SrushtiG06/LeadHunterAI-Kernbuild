import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { LeadsProvider } from './context/LeadsContext';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import LeadDetail from './pages/LeadDetail';
import Emails from './pages/Emails';
import CRM from './pages/CRM';
import Settings from './pages/Settings';
import Login from './pages/Login';

function Shell() {
  return <ProtectedRoute><LeadsProvider><AppLayout /></LeadsProvider></ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Dashboard />} />
        <Route path="leads" element={<Leads />} />
        <Route path="leads/:id" element={<LeadDetail />} />
        <Route path="emails" element={<Emails />} />
        <Route path="crm" element={<CRM />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
