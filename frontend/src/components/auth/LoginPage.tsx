'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from './AuthProvider';
import logoIcon from '../../assets/logo-icon.png';

interface LoginPageProps {
  onLoginSuccess: () => void;
  onBack: () => void;
}

export default function LoginPage({ onLoginSuccess, onBack }: LoginPageProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      onLoginSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF8F5] via-[#F5D7DE]/30 to-[#FFF8F5] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full overflow-hidden mx-auto mb-4 shadow-lg ring-1 ring-[#C9A66B]/40">
            <img src={logoIcon} alt="PB Enterprise" className="w-full h-full object-cover" />
          </div>
          <h1 className="font-display text-2xl text-[#3D312C]">Dashboard Login</h1>
          <p className="font-body text-sm text-[#3D312C]/60 mt-2">
            Enterprise Management System
          </p>
        </div>

        {/* Login Card */}
        <div className="luxury-card bg-white p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                data-testid="login-email"
                className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body text-sm"
                placeholder="your@email.com"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label className="block font-body text-xs uppercase tracking-wider text-[#3D312C]/70 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                data-testid="login-password"
                className="w-full px-4 py-3 rounded-xl border border-[#E8DCCF] bg-white focus:border-[#C9A66B] focus:ring-2 focus:ring-[#C9A66B]/20 outline-none transition-all duration-300 font-body text-sm"
                placeholder="••••••••"
                required
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-red-200 bg-red-50 p-3"
                data-testid="login-error"
                role="alert"
              >
                <p className="text-red-700 text-xs font-body font-medium mb-1">
                  {error}
                </p>
                {(error.toLowerCase().includes('too many') || error.toLowerCase().includes('rate')) && (
                  <p className="text-red-600/80 text-[11px] font-body">
                    Please wait 15 minutes before trying again, or ask your developer to restart the backend to clear the lockout.
                  </p>
                )}
                {error.toLowerCase().includes('invalid') && (
                  <p className="text-red-600/80 text-[11px] font-body">
                    Double-check the email spelling and password case. Passwords are case-sensitive.
                  </p>
                )}
              </motion.div>
            )}

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={isLoading}
              data-testid="login-submit-btn"
              className="w-full py-4 premium-luxury-btn disabled:opacity-50 disabled:cursor-not-allowed"
              whileHover={{ scale: isLoading ? 1 : 1.02 }}
              whileTap={{ scale: isLoading ? 1 : 0.98 }}
            >
              <span className="relative z-10 font-cta text-xs tracking-widest uppercase text-white flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Signing In...
                  </>
                ) : (
                  'Sign In to Dashboard'
                )}
              </span>
            </motion.button>
          </form>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6">
          <a
            href="/"
            onClick={(e) => { e.preventDefault(); onBack(); }}
            className="font-body text-xs text-[#3D312C]/50 hover:text-[#C9A66B] transition-colors"
          >
            ← Back to Website
          </a>
        </div>
      </motion.div>
    </div>
  );
}
