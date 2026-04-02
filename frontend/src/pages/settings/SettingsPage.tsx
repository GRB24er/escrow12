import { useState, useEffect, FormEvent } from 'react';
import { User, Lock, Shield, Bell } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import StatusBadge from '../../components/common/StatusBadge';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, loadUser } = useAuthStore();
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState({ firstName: '', lastName: '', phone: '', company: '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [kycData, setKycData] = useState({
    documentType: 'passport', documentNumber: '', dateOfBirth: '',
    address: { street: '', city: '', state: '', postalCode: '', country: 'US' },
  });
  const [kycStatus, setKycStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) setProfile({ firstName: user.first_name, lastName: user.last_name, phone: user.phone || '', company: user.company || '' });
    api.get('/kyc/status').then(r => setKycStatus(r.data.data)).catch(() => {});
  }, [user]);

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'password', label: 'Password', icon: Lock },
    { id: 'kyc', label: 'KYC Verification', icon: Shield },
  ];

  async function updateProfile(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/users/me', profile);
      await loadUser();
      toast.success('Profile updated');
    } catch {} finally { setLoading(false); }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/users/me/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password changed');
    } catch {} finally { setLoading(false); }
  }

  async function submitKyc(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/kyc/submit', kycData);
      const r = await api.get('/kyc/status');
      setKycStatus(r.data.data);
      toast.success('KYC submitted for review');
    } catch {} finally { setLoading(false); }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <div className="flex gap-6">
        {/* Tab nav */}
        <div className="hidden sm:block w-48 shrink-0">
          <nav className="space-y-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)}
                className={`w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  tab === id ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                }`}>
                <Icon size={18} /> {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 max-w-2xl">
          {tab === 'profile' && (
            <form onSubmit={updateProfile} className="card space-y-4">
              <h2 className="text-lg font-semibold">Profile Information</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                  <input className="input" value={profile.firstName} onChange={e => setProfile({...profile, firstName: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                  <input className="input" value={profile.lastName} onChange={e => setProfile({...profile, lastName: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input className="input bg-gray-50" value={user?.email || ''} disabled />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input className="input" value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                <input className="input" value={profile.company} onChange={e => setProfile({...profile, company: e.target.value})} />
              </div>
              <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving...' : 'Save Changes'}</button>
            </form>
          )}

          {tab === 'password' && (
            <form onSubmit={changePassword} className="card space-y-4">
              <h2 className="text-lg font-semibold">Change Password</h2>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                <input type="password" className="input" value={passwords.currentPassword} onChange={e => setPasswords({...passwords, currentPassword: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                <input type="password" className="input" value={passwords.newPassword} onChange={e => setPasswords({...passwords, newPassword: e.target.value})} required />
                <p className="text-xs text-gray-500 mt-1">Must contain 8+ chars, uppercase, lowercase, number, and special character</p>
              </div>
              <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Changing...' : 'Change Password'}</button>
            </form>
          )}

          {tab === 'kyc' && (
            <div className="card space-y-4">
              <h2 className="text-lg font-semibold">KYC Verification</h2>
              {kycStatus && kycStatus.status !== 'not_started' && (
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm">Status:</span> <StatusBadge status={kycStatus.status} />
                  {kycStatus.rejection_reason && <p className="text-sm text-red-600 mt-1">Reason: {kycStatus.rejection_reason}</p>}
                </div>
              )}
              {(!kycStatus || kycStatus.status === 'not_started' || kycStatus.status === 'rejected') && (
                <form onSubmit={submitKyc} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Document Type</label>
                    <select className="input" value={kycData.documentType} onChange={e => setKycData({...kycData, documentType: e.target.value})}>
                      <option value="passport">Passport</option>
                      <option value="drivers_license">Driver's License</option>
                      <option value="national_id">National ID</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Document Number</label>
                    <input className="input" value={kycData.documentNumber} onChange={e => setKycData({...kycData, documentNumber: e.target.value})} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                    <input type="date" className="input" value={kycData.dateOfBirth} onChange={e => setKycData({...kycData, dateOfBirth: e.target.value})} required />
                  </div>
                  <h3 className="font-medium text-sm">Address</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2"><input className="input" placeholder="Street" value={kycData.address.street} onChange={e => setKycData({...kycData, address: {...kycData.address, street: e.target.value}})} required /></div>
                    <div><input className="input" placeholder="City" value={kycData.address.city} onChange={e => setKycData({...kycData, address: {...kycData.address, city: e.target.value}})} required /></div>
                    <div><input className="input" placeholder="State" value={kycData.address.state} onChange={e => setKycData({...kycData, address: {...kycData.address, state: e.target.value}})} required /></div>
                    <div><input className="input" placeholder="Postal Code" value={kycData.address.postalCode} onChange={e => setKycData({...kycData, address: {...kycData.address, postalCode: e.target.value}})} required /></div>
                    <div><input className="input" placeholder="Country (2-letter)" maxLength={2} value={kycData.address.country} onChange={e => setKycData({...kycData, address: {...kycData.address, country: e.target.value.toUpperCase()}})} required /></div>
                  </div>
                  <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Submitting...' : 'Submit KYC'}</button>
                </form>
              )}
              {kycStatus?.status === 'verified' && (
                <div className="bg-green-50 text-green-800 p-4 rounded-lg">Your identity has been verified. KYC valid until {new Date(kycStatus.expires_at).toLocaleDateString()}.</div>
              )}
              {kycStatus?.status === 'pending' && (
                <div className="bg-yellow-50 text-yellow-800 p-4 rounded-lg">Your KYC submission is under review. This typically takes 1-2 business days.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
