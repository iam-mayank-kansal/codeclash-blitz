'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/stores/authStore';
import { CyberButton } from '@/components/ui/CyberButton';
import { RankBadge } from '@/components/ui/NeonBadge';
import { Zap, LogOut, User } from 'lucide-react';

export function Navbar() {
  const { user, isAuthed, logout } = useAuthStore();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-cyber-border bg-cyber-bg/80 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <Zap
            size={22}
            className="text-cyber-blue group-hover:text-cyber-pink transition-colors duration-300"
          />
          <span className="font-orbitron font-bold text-xl tracking-widest">
            <span className="text-cyber-blue text-glow-blue">CODE</span>
            <span className="text-cyber-pink text-glow-pink">CLASH</span>
            <span className="text-gray-500 text-sm">.ai</span>
          </span>
        </Link>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-display tracking-wider">
          <Link href="/lobby" className="text-gray-400 hover:text-cyber-blue transition-colors uppercase">
            Play
          </Link>
          <Link href="/leaderboard" className="text-gray-400 hover:text-cyber-blue transition-colors uppercase">
            Leaderboard
          </Link>
        </div>

        {/* Auth */}
        <div className="flex items-center gap-4">
          {isAuthed && user ? (
            <>
              <div className="hidden md:flex items-center gap-2">
                <RankBadge rank={user.rank} />
                <span className="text-gray-400 text-sm font-mono">{user.elo} ELO</span>
              </div>
              <Link href={`/profile/${user.username}`}>
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-cyber-surface border border-cyber-blue/50 flex items-center justify-center">
                    <User size={14} className="text-cyber-blue" />
                  </div>
                  <span className="hidden md:block text-sm font-display">{user.username}</span>
                </motion.div>
              </Link>
              <button
                onClick={logout}
                className="text-gray-600 hover:text-cyber-pink transition-colors"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link href="/auth">
              <CyberButton size="sm" variant="blue">Sign In</CyberButton>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
