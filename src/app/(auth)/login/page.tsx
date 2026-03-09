'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const users = [
  { name: 'Hashmat Ali', email: 'hashmat@spacechips.com', role: 'Admin', initials: 'HA', color: '#4c6ef5' },
  { name: 'Fazan Siddiq', email: 'fazan@spacechips.com', role: 'Member', initials: 'FS', color: '#10b981' },
  { name: 'Tahir Ejaz', email: 'tahir@spacechips.com', role: 'Member', initials: 'TE', color: '#f59e0b' },
  { name: 'Ammir Ejaz', email: 'ammir@spacechips.com', role: 'Member', initials: 'AE', color: '#8b5cf6' },
];

export default function LoginPage() {
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUser === null) return;

    setLoading(true);
    setError('');

    const result = await login(users[selectedUser].email, password);
    if (result.success) {
      router.push('/projects');
    } else {
      setError(result.error || 'Login failed');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel - decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden" style={{
        background: 'linear-gradient(135deg, #1e3a8a 0%, #4c6ef5 40%, #7c3aed 70%, #f43f5e 100%)'
      }}>
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(255,255,255,0.08) 0%, transparent 40%),
            radial-gradient(circle at 50% 80%, rgba(255,255,255,0.06) 0%, transparent 50%)`,
        }} />
        <div className="relative z-10 flex flex-col justify-center px-16 text-white">
          <div className="mb-8">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mb-8">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5"/>
                <path d="M2 12l10 5 10-5"/>
              </svg>
            </div>
            <h1 className="text-5xl font-bold mb-4" style={{ fontFamily: 'var(--font-display)' }}>
              Spacechips
            </h1>
            <p className="text-xl text-white/80 leading-relaxed max-w-md">
              Where projects come alive. Manage tasks, collaborate in real-time, and ship faster — together.
            </p>
          </div>

          <div className="flex gap-3 mt-8">
            {['Projects', 'Departments', 'Tasks', 'Chat Rooms'].map((feature) => (
              <span key={feature} className="px-4 py-2 rounded-full bg-white/10 backdrop-blur text-sm text-white/90 border border-white/10">
                {feature}
              </span>
            ))}
          </div>
        </div>

        {/* Decorative shapes */}
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full border border-white/10" />
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full border border-white/10" />
        <div className="absolute bottom-20 right-20 w-32 h-32 rounded-full bg-white/5" />
      </div>

      {/* Right panel - login form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-surface-50">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden mb-10 text-center">
            <h1 className="text-3xl font-bold gradient-text" style={{ fontFamily: 'var(--font-display)' }}>
              Spacechips
            </h1>
            <p className="text-surface-400 mt-2">Sign in to your workspace</p>
          </div>

          <div className="hidden lg:block mb-10">
            <h2 className="text-2xl font-bold text-surface-900" style={{ fontFamily: 'var(--font-display)' }}>
              Welcome back
            </h2>
            <p className="text-surface-400 mt-1">Select your account to continue</p>
          </div>

          <form onSubmit={handleLogin}>
            {/* User cards */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {users.map((user, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { setSelectedUser(i); setError(''); }}
                  className={`group relative p-4 rounded-2xl border-2 text-left transition-all duration-200 hover:scale-[1.02] ${
                    selectedUser === i
                      ? 'border-brand-500 bg-white shadow-lg shadow-brand-500/10'
                      : 'border-surface-200 bg-white hover:border-surface-300 hover:shadow-md'
                  }`}
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-sm font-bold mb-3 transition-transform group-hover:scale-110"
                    style={{ background: user.color }}
                  >
                    {user.initials}
                  </div>
                  <div className="font-semibold text-sm text-surface-800 truncate">{user.name}</div>
                  <div className="text-xs text-surface-400 mt-0.5">{user.role}</div>
                  {selectedUser === i && (
                    <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center animate-scale-in">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Password */}
            {selectedUser !== null && (
              <div className="animate-slide-down">
                <label className="block text-sm font-medium text-surface-600 mb-2">
                  Password for {users[selectedUser].name}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 rounded-xl border-2 border-surface-200 bg-white text-surface-800 placeholder-surface-400 focus:border-brand-500 focus:ring-0 outline-none transition-colors text-sm"
                  autoFocus
                />
              </div>
            )}

            {error && (
              <div className="mt-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm animate-slide-down">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={selectedUser === null || !password || loading}
              className="w-full mt-6 py-3.5 rounded-xl font-semibold text-sm text-white transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-brand-500/25 active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)',
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
