'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Zap, TrendingUp, Search } from 'lucide-react';
import { api }      from '@/lib/api';
import { Navbar }   from '@/components/shared/Navbar';
import { RankBadge } from '@/components/ui/NeonBadge';
import { RANK_CONFIG, winRate } from '@/lib/utils';
import type { RankedUser } from '@/types';

export default function LeaderboardPage() {
  const [rankings, setRankings] = useState<RankedUser[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');

  useEffect(() => {
    api.get<{ rankings: RankedUser[] }>('/api/ranking/global')
      .then(({ data }) => setRankings(data.rankings))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = rankings.filter((r) =>
    r.username.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen pt-24 pb-16 px-6">
      <Navbar />

      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Trophy size={40} className="text-cyber-yellow mx-auto mb-4 animate-float" />
          <h1 className="font-orbitron font-bold text-4xl text-white mb-2">
            Global <span className="text-cyber-yellow" style={{ textShadow: '0 0 20px #ffe600' }}>Rankings</span>
          </h1>
          <p className="text-gray-500 font-display">Top coders competing for arena dominance</p>
        </motion.div>

        {/* Search */}
        <div className="relative mb-6">
          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search players..."
            className="cyber-input pl-10"
          />
        </div>

        {/* Table */}
        <div className="cyber-card overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-cyber-border bg-cyber-bg/60 text-xs hud-label">
            <div className="col-span-1">#</div>
            <div className="col-span-4">Player</div>
            <div className="col-span-2">Rank</div>
            <div className="col-span-2 text-right">ELO</div>
            <div className="col-span-1 text-right">W</div>
            <div className="col-span-1 text-right">L</div>
            <div className="col-span-1 text-right">WR%</div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-600 font-mono text-sm animate-pulse">
              Loading rankings...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-gray-600 font-mono text-sm">
              No players found
            </div>
          ) : (
            filtered.slice(0, 50).map((r) => (
              <RankRow key={r.id} player={r} position={r.position} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function RankRow({ player, position }: { player: RankedUser; position: number }) {
  const cfg = RANK_CONFIG[player.rank];
  const wr  = winRate(player.wins, player.wins + player.losses);

  const posColor =
    position === 1 ? '#ffe600' :
    position === 2 ? '#c0c0c0' :
    position === 3 ? '#cd7f32' :
    undefined;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: position * 0.03 }}
      whileHover={{ backgroundColor: 'rgba(0, 212, 255, 0.03)' }}
      className="grid grid-cols-12 gap-4 px-6 py-3.5 border-b border-cyber-border/40 items-center text-sm transition-colors"
    >
      {/* Position */}
      <div className="col-span-1">
        <span
          className="font-orbitron font-black text-sm"
          style={{ color: posColor || '#4a4a6a' }}
        >
          {position <= 3 ? ['🥇', '🥈', '🥉'][position - 1] : `#${position}`}
        </span>
      </div>

      {/* Player */}
      <div className="col-span-4 flex items-center gap-2">
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border flex-shrink-0"
          style={{ borderColor: cfg.border, background: cfg.bg, color: cfg.color }}
        >
          {player.username[0]?.toUpperCase()}
        </div>
        <span className="font-display font-semibold text-white truncate">
          {player.username}
        </span>
        {player.winStreak >= 3 && (
          <span className="text-cyber-red text-xs" title="Win streak">🔥</span>
        )}
      </div>

      {/* Rank */}
      <div className="col-span-2">
        <RankBadge rank={player.rank} showIcon={false} />
      </div>

      {/* ELO */}
      <div className="col-span-2 text-right font-mono font-bold"
        style={{ color: cfg.color }}
      >
        {player.elo}
      </div>

      {/* W */}
      <div className="col-span-1 text-right font-mono text-cyber-green text-xs">
        {player.wins}
      </div>

      {/* L */}
      <div className="col-span-1 text-right font-mono text-cyber-red text-xs">
        {player.losses}
      </div>

      {/* WR% */}
      <div className="col-span-1 text-right font-mono text-xs"
        style={{ color: wr >= 60 ? '#00ff88' : wr >= 50 ? '#ffe600' : '#ff2d78' }}
      >
        {wr}%
      </div>
    </motion.div>
  );
}
