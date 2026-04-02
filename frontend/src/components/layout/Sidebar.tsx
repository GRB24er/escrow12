import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, AlertTriangle, Settings, Shield, X } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

const links = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/transactions', icon: ArrowLeftRight, label: 'Transactions' },
  { to: '/disputes', icon: AlertTriangle, label: 'Disputes' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const adminLinks = [
  { to: '/admin', icon: Shield, label: 'Admin Panel' },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuthStore();
  const allLinks = user?.role === 'admin' ? [...links, ...adminLinks] : links;

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-primary-900 text-white transform transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between p-6 border-b border-primary-800">
          <div className="flex items-center gap-2">
            <Shield className="text-accent-400" size={28} />
            <span className="text-xl font-bold">EscrowGuard</span>
          </div>
          <button onClick={onClose} className="lg:hidden text-primary-300 hover:text-white"><X size={20} /></button>
        </div>
        <nav className="p-4 space-y-1">
          {allLinks.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-primary-800 text-white' : 'text-primary-200 hover:bg-primary-800 hover:text-white'}`}>
              <Icon size={20} />
              <span className="font-medium">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-primary-800">
          <div className="px-4 py-2 text-primary-300 text-sm">
            <p className="font-medium text-white">{user?.first_name} {user?.last_name}</p>
            <p className="capitalize">{user?.role}</p>
          </div>
        </div>
      </aside>
    </>
  );
}
