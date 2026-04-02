import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, AlertTriangle, DollarSign, Plus, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Transaction, DashboardStats } from '../../types';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [statsRes, txnRes] = await Promise.all([
          api.get('/users/me/dashboard'),
          api.get('/transactions?limit=5'),
        ]);
        setStats(statsRes.data.data);
        setRecentTxns(txnRes.data.data.data);
      } catch {} finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner size="lg" />;

  const activeTxns = stats?.transactions.filter((t) => !['completed', 'cancelled', 'refunded'].includes(t.status))
    .reduce((sum, t) => sum + parseInt(t.count), 0) || 0;
  const activeDisputes = stats?.disputes.filter((d) => !['closed', 'resolved_buyer', 'resolved_seller', 'resolved_split'].includes(d.status))
    .reduce((sum, d) => sum + parseInt(d.count), 0) || 0;

  const chartData = stats?.transactions.map((t) => ({
    name: t.status.replace(/_/g, ' '),
    count: parseInt(t.count),
  })) || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Welcome back, {user?.first_name}</p>
        </div>
        <Link to="/transactions/new" className="btn-primary flex items-center gap-2">
          <Plus size={18} /> New Transaction
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Transactions</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{activeTxns}</p>
            </div>
            <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
              <ArrowLeftRight className="text-primary-600" size={24} />
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Open Disputes</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{activeDisputes}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
              <AlertTriangle className="text-danger-500" size={24} />
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Volume</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">${parseFloat(stats?.totalVolume || '0').toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <DollarSign className="text-success-500" size={24} />
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Transactions</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {stats?.transactions.reduce((s, t) => s + parseInt(t.count), 0) || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-accent-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="text-accent-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Chart */}
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Transaction Status Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="count" stroke="#2563eb" fill="#dbeafe" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Recent transactions */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Recent Transactions</h3>
            <Link to="/transactions" className="text-sm text-primary-600 hover:text-primary-700">View all</Link>
          </div>
          <div className="space-y-3">
            {recentTxns.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No transactions yet</p>
            ) : recentTxns.map((txn) => (
              <Link key={txn.id} to={`/transactions/${txn.id}`}
                className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <div>
                  <p className="font-medium text-gray-900">{txn.title}</p>
                  <p className="text-sm text-gray-500">{txn.transaction_number}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">${parseFloat(txn.amount).toLocaleString()}</p>
                  <StatusBadge status={txn.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
