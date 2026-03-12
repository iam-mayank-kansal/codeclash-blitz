'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Zap, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';
import { CyberButton } from '@/components/ui/CyberButton';
import type { User as UserType } from '@/types';

export default function AuthPage() {
  const [mode,     setMode]     = useState<'login' | 'register'>('login');
  const [loading,  setLoading]  = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form,     setForm]     = useState({ username: '', email: '', password: '' });

  const { setAuth } = useAuthStore();
  const router      = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload  = mode === 'login'
        ? { email: form.email, password: form.password }
        : form;

      const { data } = await api.post<{ user: UserType; token: string }>(endpoint, payload);
      setAuth(data.user, data.token);
      toast.success(`Welcome, ${data.user.username}! ⚡`);
      router.push('/lobby');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Something went wrong';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const field = (name: keyof typeof form, label: string, type: string, icon: React.ReactNode) => (
    <div>
      <label className="hud-label mb-2 block">{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600">{icon}</span>
        <input
          type={name === 'password' ? (showPass ? 'text' : 'password') : type}
          value={form[name]}
          onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))}
          required
          placeholder={label}
          className="cyber-input pl-10 pr-10"
        />
        {name === 'password' && (
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-300"
          >
            {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative">
      {/* Ambient */}
      <div className="absolute top-1/3 left-1/3 w-96 h-96 rounded-full bg-cyber-blue/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/3 w-80 h-80 rounded-full bg-cyber-pink/5 blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-2">
            <Zap size={20} className="text-cyber-blue" />
            <span className="font-orbitron font-bold text-2xl">
              <span className="text-cyber-blue text-glow-blue">CODE</span>
              <span className="text-cyber-pink text-glow-pink">CLASH</span>
            </span>
          </Link>
          <p className="text-gray-500 text-sm mt-2 font-display tracking-wider">
            {mode === 'login' ? 'Re-enter the arena' : 'Join the battle'}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex border border-cyber-border mb-6 clip-corner">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-3 text-sm font-display font-semibold uppercase tracking-wider transition-all duration-200 ${
                mode === m
                  ? 'bg-cyber-blue text-cyber-bg'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {m === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        {/* Form */}
        <AnimatePresence mode="wait">
          <motion.form
            key={mode}
            initial={{ opacity: 0, x: mode === 'register' ? 20 : -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onSubmit={handleSubmit}
            className="cyber-card p-6 space-y-5"
          >
            {mode === 'register' && field('username', 'Username', 'text', <User size={14} />)}
            {field('email', 'Email', 'email', <Mail size={14} />)}
            {field('password', 'Password', 'password', <Lock size={14} />)}

            {mode === 'register' && (
              <p className="text-xs text-gray-600 font-mono">
                Username: 3–20 chars, alphanumeric + underscore only.
              </p>
            )}

            <CyberButton
              type="submit"
              variant="blue"
              size="md"
              loading={loading}
              className="w-full justify-center mt-2"
            >
              {mode === 'login' ? 'Enter Arena' : 'Create Account'}
            </CyberButton>
          </motion.form>
        </AnimatePresence>

        <p className="text-center text-gray-600 text-xs font-mono mt-6">
          By continuing, you agree to fair play and no cheating. 🤝
        </p>
      </motion.div>
    </div>
  );
}
