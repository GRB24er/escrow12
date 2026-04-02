import { Link } from 'react-router-dom';
import { Shield, Lock, Users, ArrowRight, CheckCircle, Globe, Banknote, Scale } from 'lucide-react';

const features = [
  { icon: Lock, title: 'Bank-Grade Security', desc: 'AES-256 encryption, JWT authentication, and comprehensive audit trails protect every transaction.' },
  { icon: Scale, title: 'Dispute Resolution', desc: 'Professional arbitration system with evidence submission and fair mediation processes.' },
  { icon: Globe, title: 'Multi-Currency Support', desc: 'Support for USD, EUR, GBP, CAD, and AUD with real-time fee calculations.' },
  { icon: Users, title: 'KYC Verification', desc: 'Built-in identity verification to ensure all parties are legitimate and trustworthy.' },
  { icon: Banknote, title: 'Milestone Payments', desc: 'Break large transactions into milestones for phased delivery and payment.' },
  { icon: CheckCircle, title: 'Inspection Periods', desc: 'Configurable inspection windows let buyers verify goods before releasing funds.' },
];

const types = ['General Commerce', 'Real Estate', 'Vehicles', 'Domain Names', 'Freelance Services', 'Merchandise', 'Professional Services', 'Milestone Projects'];

const steps = [
  { num: '1', title: 'Create Transaction', desc: 'Set up your escrow with transaction details, amount, and terms.' },
  { num: '2', title: 'Secure Funding', desc: 'Buyer deposits funds into the secure escrow account via Stripe.' },
  { num: '3', title: 'Deliver & Inspect', desc: 'Seller delivers goods/services. Buyer inspects and approves.' },
  { num: '4', title: 'Release Funds', desc: 'Once approved, funds are released to the seller instantly.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="text-primary-600" size={32} />
            <span className="text-2xl font-bold text-primary-900">EscrowGuard</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-gray-600 hover:text-gray-900 font-medium">Sign In</Link>
            <Link to="/register" className="btn-primary">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 text-white py-24">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-5xl lg:text-6xl font-bold mb-6">Secure Escrow for<br /><span className="text-accent-400">Every Transaction</span></h1>
          <p className="text-xl text-primary-200 max-w-2xl mx-auto mb-10">
            Enterprise-grade escrow platform protecting buyers and sellers with bank-level security, automated workflows, and professional dispute resolution.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/register" className="bg-accent-500 hover:bg-accent-600 text-white px-8 py-4 rounded-xl font-semibold text-lg flex items-center gap-2 transition-colors">
              Start Secure Transaction <ArrowRight size={20} />
            </Link>
            <Link to="/login" className="bg-white/10 hover:bg-white/20 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-colors">
              Sign In
            </Link>
          </div>
          <div className="mt-12 flex items-center justify-center gap-8 text-primary-300 text-sm">
            <span className="flex items-center gap-1"><CheckCircle size={16} /> No hidden fees</span>
            <span className="flex items-center gap-1"><CheckCircle size={16} /> 3.5% escrow fee</span>
            <span className="flex items-center gap-1"><CheckCircle size={16} /> Full audit trail</span>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-16">How It Works</h2>
          <div className="grid md:grid-cols-4 gap-8">
            {steps.map((s) => (
              <div key={s.num} className="text-center">
                <div className="w-16 h-16 bg-primary-100 text-primary-700 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl font-bold">{s.num}</div>
                <h3 className="text-lg font-semibold mb-2">{s.title}</h3>
                <p className="text-gray-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-16">Enterprise-Grade Features</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-primary-100 text-primary-600 rounded-xl flex items-center justify-center mb-4"><Icon size={24} /></div>
                <h3 className="text-lg font-semibold mb-2">{title}</h3>
                <p className="text-gray-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transaction types */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-12">Supported Transaction Types</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {types.map((t) => (
              <span key={t} className="px-5 py-2.5 bg-primary-50 text-primary-700 rounded-full font-medium">{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-primary-900 text-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold mb-4">Ready to Transact Securely?</h2>
          <p className="text-primary-200 text-lg mb-8">Join thousands of businesses using EscrowGuard for safe, reliable transactions.</p>
          <Link to="/register" className="bg-accent-500 hover:bg-accent-600 text-white px-10 py-4 rounded-xl font-semibold text-lg inline-flex items-center gap-2 transition-colors">
            Create Free Account <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>&copy; {new Date().getFullYear()} EscrowGuard. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
