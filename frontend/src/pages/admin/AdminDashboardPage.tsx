import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, ArrowLeftRight, DollarSign, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [revenue, setRevenue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [s, r] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/revenue?period=month'),
        ]);
        setStats(s.data.data);
        setRevenue(r.data.data);
      } catch {} finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner size="lg" />;

  const totalUsers = stats?.users?.reduce((s: number, u: any) => s + parseInt(u.count), 0) || 0;
  const totalTxns = stats?.transactions?.reduce((s: number, t: any) => s + parseInt(t.count), 0) || 0;
  const totalDisputes = stats?.disputes?.reduce((s: number, d: any) => s + parseInt(d.count), 0) || 0;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-8">Admin Dashboard</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Users', value: totalUsers, icon: Users, color: 'bg-blue-100 text-blue-600', link: '/admin/users' },
          { label: 'Transactions', value: totalTxns, icon: ArrowLeftRight, color: 'bg-green-100 text-green-600', link: '/admin/transactions' },
          { label: 'Revenue', value: `$${parseFloat(stats?.totalRevenue || '0').toLocaleString()}`, icon: DollarSign, color: 'bg-yellow-100 text-yellow-600', link: '#' },
          { label: 'Disputes', value: totalDisputes, icon: AlertTriangle, color: 'bg-red-100 text-red-600', link: '/admin/disputes' },
        ].map(({ label, value, icon: Icon, color, link }) => (
          <Link key={label} to={link} className="card hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-3xl font-bold mt-1">{value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}><Icon size={24} /></div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="card">
          <h3 className="font-semibold mb-4">Revenue Overview</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={revenue}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d) => new Date(d).toLocaleDateString()} />
              <YAxis />
              <Tooltip labelFormatter={(d) => new Date(d).toLocaleDateString()} />
              <Bar dataKey="fees" fill="#2563eb" name="Fees" />
              <Bar dataKey="volume" fill="#14b8a6" name="Volume" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">Quick Links</h3>
          <div className="space-y-2">
            {[
              { label: 'Manage Users', to: '/admin/users', desc: 'View, lock/unlock user accounts' },
              { label: 'All Transactions', to: '/admin/transactions', desc: 'Monitor all platform transactions' },
              { label: 'Disputes', to: '/admin/disputes', desc: 'Review and resolve disputes' },
            ].map(({ label, to, desc }) => (
              <Link key={to} to={to} className="block p-4 hover:bg-gray-50 rounded-lg border transition-colors">
                <p className="font-medium">{label}</p>
                <p className="text-sm text-gray-500">{desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
