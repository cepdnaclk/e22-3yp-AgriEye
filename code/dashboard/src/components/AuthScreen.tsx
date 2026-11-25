import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Leaf, Lock, ShieldCheck, AlertTriangle } from 'lucide-react';
import { loginWithEmailPassword, registerFarmerAccount } from '../security/authService';
import type { SessionState } from '../types/greenhouse';

interface AuthScreenProps {
  onAuthenticated: (session: SessionState) => void;
  expiredReason?: string | null;
}

export function AuthScreen({ onAuthenticated, expiredReason }: AuthScreenProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [greenhouseName, setGreenhouseName] = useState('Poly-Tunnel House A');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(expiredReason ?? null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (tab === 'login') {
        const res = await loginWithEmailPassword(email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated(res.session);
      } else {
        const res = await registerFarmerAccount({
          name,
          email,
          password,
          greenhouseName,
          role: 'owner',
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated(res.session);
      }
    } finally {
      setBusy(false);
    }
  }

  async function quickSignIn(demoEmail: string, demoPassword: string) {
    setError(null);
    setEmail(demoEmail);
    setPassword(demoPassword);
    setBusy(true);
    try {
      const res = await loginWithEmailPassword(demoEmail, demoPassword);
      if (res.ok) {
        onAuthenticated(res.session);
      } else {
        setError(res.error);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <main className="auth-card" aria-label="Farmer Sign In">
        <div className="auth-brand">
          <div className="brand-mark">
            <Leaf size={22} />
          </div>
          <div>
            <h1>AgriEye Greenhouse</h1>
            <p>AI Irrigation &amp; Climate Control</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
            onClick={() => {
              setTab('login');
              setError(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            className={`auth-tab ${tab === 'register' ? 'active' : ''}`}
            onClick={() => {
              setTab('register');
              setError(null);
            }}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="alert-banner alert-error" role="alert">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {tab === 'register' && (
            <>
              <div className="field">
                <label htmlFor="auth-name">Farmer Name</label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Nimal Perera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="auth-gh">Greenhouse Name</label>
                <input
                  id="auth-gh"
                  type="text"
                  placeholder="e.g. Poly-Tunnel House A"
                  value={greenhouseName}
                  onChange={(e) => setGreenhouseName(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              placeholder="farmer@agrieye.lk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <div className="password-wrap">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                placeholder={tab === 'login' ? 'Enter your password' : 'Min 10 chars, upper, lower, number, symbol'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
            <Lock size={16} />
            {busy ? 'Verifying...' : tab === 'login' ? 'Sign In to Greenhouse' : 'Create Farmer Account'}
          </button>
        </form>

        <div className="demo-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
            <ShieldCheck size={15} color="#15803d" />
            <span>Protected by PBKDF2-SHA256 &amp; brute-force lockout</span>
          </div>
          <p style={{ margin: '6px 0 0' }}>Quick demo sign-in for testing:</p>
          <div className="demo-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={busy}
              onClick={() => quickSignIn('farmer@agrieye.lk', 'Greenhouse!2026')}
            >
              Demo Farmer (Owner)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={busy}
              onClick={() => quickSignIn('helper@agrieye.lk', 'HelperView!2026')}
            >
              Demo Helper (View-Only)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
