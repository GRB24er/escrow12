import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/common/ProtectedRoute';
import LandingPage from './pages/auth/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import TransactionListPage from './pages/transactions/TransactionListPage';
import CreateTransactionPage from './pages/transactions/CreateTransactionPage';
import TransactionDetailPage from './pages/transactions/TransactionDetailPage';
import DisputeListPage from './pages/disputes/DisputeListPage';
import DisputeDetailPage from './pages/disputes/DisputeDetailPage';
import SettingsPage from './pages/settings/SettingsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import AdminDisputesPage from './pages/admin/AdminDisputesPage';

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected routes with layout */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionListPage />} />
        <Route path="/transactions/new" element={<CreateTransactionPage />} />
        <Route path="/transactions/:id" element={<TransactionDetailPage />} />
        <Route path="/disputes" element={<DisputeListPage />} />
        <Route path="/disputes/:id" element={<DisputeDetailPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* Admin routes */}
        <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboardPage /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute requiredRole="admin"><AdminUsersPage /></ProtectedRoute>} />
        <Route path="/admin/transactions" element={<ProtectedRoute requiredRole="admin"><AdminTransactionsPage /></ProtectedRoute>} />
        <Route path="/admin/disputes" element={<ProtectedRoute requiredRole="admin"><AdminDisputesPage /></ProtectedRoute>} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
