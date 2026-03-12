'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Trophy, Zap, RotateCcw, Home, Crown, Skull,
  Target, Clock, Shield, AlertTriangle, TrendingUp,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api }           from '@/lib/api';
import { useAuthStore }  from '@/lib/stores/authStore';
import { useMatchStore } from '@/lib/stores/matchStore';
import { CyberButton }   from '@/components/ui/CyberButton';
import { RankBadge }     from '@/components/ui/NeonBadge';
import { formatMs }      from '@/lib/utils';
import type { ClashScoreBreakdown } from '@/types';

interface MatchResult {
  id:                  string;
  winnerId:            string | null;
  player1Id:           string;
  player2Id:           string | null;
  player1ClashScore:   number;
  player2ClashScore:   number | null;
  player1TestsPassed:  number;
  player2TestsPassed:  number | null;
  player1TotalTests:   number;
  player2TotalTests:   number | null;
  difficulty:          string;
  problemTitle:        string | null;
  durationSecs:        number;
  startedAt:           string | null;
  endedAt:             string | null;
  player1:             { id: string; username: string; elo: number; rank: string; avatar?: string | null };
  player2:             { id: string; username: string; elo: number; rank: string; avatar?: string | null } | null;
}

interface PlayerResult {
  userId:    string;
  username:  string;
  elo:       number;
  rank:      string;
  avatar?:   string;
  score:     ClashScoreBreakdown;
  testsPassed: number;
  totalTests:  number;
  isWinner:  boolean;
}

export default function ResultsPage() {
  const params  = useParams();
  const router  = useRouter();
  const matchId = params?.matchId as string;

  const { user }           = useAuthStore();
  const { matchEndPayload, resetMatch } = useMatchStore();

  const [match,   setMatch]   = useState<MatchResult | null>(null);
  const [players, setPlayers] = useState<PlayerResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);

  const isWinner  = matchEndPayload?.winnerId === user?.id;
  const isDraw    = !matchEndPayload?.winnerId;

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get<{ match: MatchResult }>(`/api/match/${matchId}`);
        setMatch(data.match);

        // Fetch both players' profiles
        const results: PlayerResult[] = [];
        const p1scores = matchEndPayload?.scores.player1;
        const p2scores = matchEndPayload?.scores.player2;

        if (data.match.player1Id) {
          try {
            results.push({
              userId:      data.match.player1Id,
              username:    data.match.player1.username,
              elo:         data.match.player1.elo,
              rank:        data.match.player1.rank,
              avatar:      data.match.player1.avatar ?? undefined,
              score:       p1scores ?? { correctness: 0, efficiency: 0, speed: 0, penalty: 0, total: data.match.player1ClashScore || 0 },
              testsPassed: data.match.player1TestsPassed || 0,
              totalTests:  data.match.player1TotalTests  || 5,
              isWinner:    data.match.winnerId === data.match.player1Id,
            });
          } catch {}
        }
        if (data.match.player2Id) {
          results.push({
            userId:      data.match.player2Id,
            username:    data.match.player2?.username || 'Player 2',
            elo:         data.match.player2?.elo || 1000,
            rank:        data.match.player2?.rank || 'BRONZE',
            avatar:      data.match.player2?.avatar ?? undefined,
            score:       p2scores ?? { correctness: 0, efficiency: 0, speed: 0, penalty: 0, total: data.match.player2ClashScore || 0 },
            testsPassed: data.match.player2TestsPassed || 0,
            totalTests:  data.match.player2TotalTests  || 5,
            isWinner:    data.match.winnerId === data.match.player2Id,
          });
        }

        setPlayers(results);
      } catch {
        // Use in-memory payload if API fails
      } finally {
        setLoading(false);
        setTimeout(() => setRevealed(true), 300);
      }
    }
    load();
  }, [matchId, matchEndPayload]);

  // Fire confetti for winner
  useEffect(() => {
    if (!revealed || !isWinner) return;
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({ particleCount: 3, angle: 60,  spread: 55, origin: { x: 0 }, colors: ['#00d4ff', '#ff2d78', '#00ff88'] });
      confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#00d4ff', '#ff2d78', '#9b59ff'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, [revealed, isWinner]);

  const handlePlayAgain = () => {
    resetMatch();
    router.push('/lobby');
  };

  const matchDurationMs = match?.startedAt && match.endedAt
    ? new Date(match.endedAt).getTime() - new Date(match.startedAt).getTime()
    : null;

  return (
    <div className="min-h-screen bg-cyber-bg flex flex-col items-center justify-center px-6 py-16 relative overflow-hidden">
      {/* Epic background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyber-blue to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyber-pink to-transparent" />
        <div className="absolute top-1/4 left-0   w-64 h-64 rounded-full bg-cyber-blue/5 blur-[100px]" />
        <div className="absolute bottom-1/4 right-0 w-64 h-64 rounded-full bg-cyber-pink/5 blur-[100px]" />
      </div>

      <AnimatePresence>
        {revealed && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="relative z-10 w-full max-w-4xl"
          >
            {/* ── Victory Banner ──────────────────────────────────────────────── */}
            <div className="text-center mb-12">
              <motion.div
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
              >
                {isDraw ? (
                  <>
                    <div className="text-7xl mb-4">🤝</div>
                    <h1 className="font-orbitron font-black text-5xl text-white mb-2">DRAW</h1>
                    <p className="text-gray-400 font-display text-xl">Evenly matched warriors</p>
                  </>
                ) : isWinner ? (
                  <>
                    <motion.div
                      animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
                      transition={{ duration: 0.6, delay: 0.5 }}
                      className="text-7xl mb-4 inline-block"
                    >
                      🏆
                    </motion.div>
                    <h1 className="font-orbitron font-black text-6xl md:text-7xl text-cyber-yellow mb-2"
                      style={{ textShadow: '0 0 30px #ffe600, 0 0 60px #ffe600, 0 0 90px #ffe600' }}
                    >
                      VICTORY
                    </h1>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '100%' }}
                      transition={{ delay: 0.4, duration: 0.8 }}
                      className="h-px bg-gradient-to-r from-transparent via-cyber-yellow to-transparent mx-auto max-w-md mb-2"
                    />
                    <p className="text-cyber-green font-display text-xl tracking-widest uppercase">
                      Flawless Code. Total Domination.
                    </p>
                  </>
                ) : (
                  <>
                    <motion.div
                      animate={{ y: [0, -5, 5, 0] }}
                      transition={{ duration: 0.5, delay: 0.5 }}
                      className="text-7xl mb-4 inline-block"
                    >
                      💀
                    </motion.div>
                    <h1 className="font-orbitron font-black text-6xl md:text-7xl text-cyber-pink text-glow-pink mb-2">
                      DEFEAT
                    </h1>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '100%' }}
                      transition={{ delay: 0.4, duration: 0.8 }}
                      className="h-px bg-gradient-to-r from-transparent via-cyber-pink to-transparent mx-auto max-w-md mb-2"
                    />
                    <p className="text-gray-500 font-display text-xl tracking-wider">
                      Train harder. Come back stronger.
                    </p>
                  </>
                )}
              </motion.div>
            </div>

            {/* ── Player Score Cards ─────────────────────────────────────────── */}
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              {players.map((p, i) => (
                <PlayerScoreCard key={p.userId} player={p} index={i} />
              ))}
            </div>

            {/* ── Match Stats Row ────────────────────────────────────────────── */}
            {match && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="cyber-card p-5 mb-8"
              >
                <div className="hud-label mb-4 flex items-center gap-2">
                  <Shield size={12} />
                  Match Summary
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <StatItem
                    icon={<Target size={16} />}
                    label="Problem"
                    value={match.problemTitle || 'Unknown'}
                    color="#00d4ff"
                  />
                  <StatItem
                    icon={<Clock size={16} />}
                    label="Duration"
                    value={matchDurationMs ? formatMs(matchDurationMs) : `${match.durationSecs / 60}m`}
                    color="#9b59ff"
                  />
                  <StatItem
                    icon={<Zap size={16} />}
                    label="Difficulty"
                    value={match.difficulty}
                    color={match.difficulty === 'EASY' ? '#00ff88' : match.difficulty === 'MEDIUM' ? '#ffe600' : '#ff2d78'}
                  />
                  <StatItem
                    icon={<TrendingUp size={16} />}
                    label="Score Gap"
                    value={
                      match.player2ClashScore != null
                        ? `${Math.abs((match.player1ClashScore || 0) - match.player2ClashScore).toFixed(1)} pts`
                        : 'N/A'
                    }
                    color="#ffe600"
                  />
                </div>
              </motion.div>
            )}

            {/* ── Actions ───────────────────────────────────────────────────── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 }}
              className="flex flex-wrap justify-center gap-4"
            >
              <CyberButton variant="blue" size="lg" onClick={handlePlayAgain} className="font-orbitron">
                <RotateCcw size={18} />
                Play Again
              </CyberButton>
              <Link href="/leaderboard">
                <CyberButton variant="pink" size="lg">
                  <Trophy size={18} />
                  Leaderboard
                </CyberButton>
              </Link>
              <Link href="/">
                <CyberButton variant="ghost" size="lg">
                  <Home size={18} />
                  Home
                </CyberButton>
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function PlayerScoreCard({ player, index }: { player: PlayerResult; index: number }) {
  const color = index === 0 ? '#00d4ff' : '#ff2d78';

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 0.3 + index * 0.15, type: 'spring', stiffness: 150 }}
      className="cyber-card p-6 relative overflow-hidden"
      style={{ borderColor: `${color}40` }}
    >
      {/* Winner crown / loser skull */}
      {player.isWinner ? (
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute top-3 right-3 text-2xl"
        >
          👑
        </motion.div>
      ) : (
        <div className="absolute top-3 right-3 text-2xl opacity-40">💀</div>
      )}

      {/* Player identity */}
      <div className="flex items-center gap-3 mb-5">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center font-orbitron font-black text-xl border-2"
          style={{ borderColor: color, background: `${color}15`, color, boxShadow: player.isWinner ? `0 0 20px ${color}` : 'none' }}
        >
          {player.username[0]?.toUpperCase() ?? '?'}
        </div>
        <div>
          <div className="font-display font-bold text-white text-lg" style={{ color: player.isWinner ? color : undefined }}>
            {player.username}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-gray-500">{player.elo} ELO</span>
          </div>
        </div>
      </div>

      {/* Total score — big dramatic number */}
      <div className="text-center mb-5 py-4 border border-dashed"
        style={{ borderColor: `${color}30`, background: `${color}05` }}
      >
        <div className="hud-label mb-1">Clash Score</div>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5 + index * 0.15, type: 'spring', stiffness: 200 }}
          className="font-orbitron font-black text-5xl"
          style={{ color, textShadow: player.isWinner ? `0 0 20px ${color}` : 'none' }}
        >
          {player.score.total.toFixed(1)}
        </motion.div>
        <div className="text-gray-600 text-xs font-mono mt-1">/ 100 pts</div>

        {/* Score bar */}
        <div className="relative mt-3 h-2 bg-cyber-border rounded-full overflow-hidden mx-4">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${player.score.total}%` }}
            transition={{ delay: 0.6 + index * 0.15, duration: 1, ease: 'easeOut' }}
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }}
          />
        </div>
      </div>

      {/* Score breakdown */}
      <div className="space-y-2">
        <ScoreRow icon={<Target size={12} />}    label="Correctness" value={player.score.correctness} max={50} color={color} />
        <ScoreRow icon={<Zap size={12} />}        label="Efficiency"  value={player.score.efficiency}  max={20} color={color} />
        <ScoreRow icon={<Clock size={12} />}      label="Speed"       value={player.score.speed}        max={20} color={color} />
        <ScoreRow
          icon={<AlertTriangle size={12} />}
          label="Penalty"
          value={player.score.penalty}
          max={0}
          color="#ff2d78"
          isNegative
        />
      </div>

      {/* Test cases */}
      <div className="mt-4 pt-4 border-t border-cyber-border">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-gray-500">Tests passed</span>
          <span style={{ color }}>{player.testsPassed}/{player.totalTests}</span>
        </div>
        <div className="flex gap-1 mt-2">
          {Array.from({ length: player.totalTests }, (_, i) => (
            <div
              key={i}
              className="flex-1 h-2 rounded-sm transition-all duration-300"
              style={{
                background: i < player.testsPassed ? color : '#1e1e2e',
                boxShadow:  i < player.testsPassed ? `0 0 4px ${color}` : 'none',
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function ScoreRow({
  icon, label, value, max, color, isNegative = false,
}: {
  icon: React.ReactNode; label: string; value: number; max: number; color: string; isNegative?: boolean;
}) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-gray-600">{icon}</span>
      <span className="text-gray-500 w-20 font-display">{label}</span>
      <div className="flex-1 h-1.5 bg-cyber-border rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: isNegative ? 0 : `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ background: color }}
        />
      </div>
      <span className="font-mono w-12 text-right" style={{ color }}>
        {isNegative && value < 0 ? value : `+${value}`}
      </span>
    </div>
  );
}

function StatItem({ icon, label, value, color }: {
  icon: React.ReactNode; label: string; value: string; color: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-center gap-1 mb-1" style={{ color }}>
        {icon}
        <span className="hud-label">{label}</span>
      </div>
      <div className="font-display font-bold text-white">{value}</div>
    </div>
  );
}
