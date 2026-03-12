'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Zap, Hash, Crown, Users, Clock, ChevronRight, Check, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';
import { useMatchStore } from '@/lib/stores/matchStore';
import { useSocket } from '@/hooks/useSocket';
import { useCountdown } from '@/hooks/useTimer';
import { CyberButton } from '@/components/ui/CyberButton';
import { CyberCard } from '@/components/ui/CyberCard';
import { RankBadge, DifficultyBadge } from '@/components/ui/NeonBadge';
import { Navbar } from '@/components/shared/Navbar';
import { DSA_TOPICS, formatTime, RANK_CONFIG } from '@/lib/utils';
import type { Difficulty, RoomPlayer } from '@/types';

const DURATIONS = [
    { label: '1 min', secs: 60 },
    { label: '5 min', secs: 300 },
    { label: '10 min', secs: 600 },
    { label: '20 min', secs: 1200 },
    { label: '30 min', secs: 1800 },
];

const TOTAL_PROBLEM_OPTIONS = [1, 2, 3, 5];

export default function LobbyPage() {
    const { user, isAuthed, hasHydrated } = useAuthStore();
    const { roomState } = useMatchStore();
    const router = useRouter();
    const { joinRoom, toggleReady } = useSocket(roomState?.roomCode);

    const [tab, setTab] = useState<'host' | 'join'>('host');
    const [loading, setLoading] = useState(false);
    const [joinCode, setJoinCode] = useState('');
    const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
    const [topics, setTopics] = useState<string[]>(['Arrays']);
    const [duration, setDuration] = useState(1200);
    const [totalProblems, setTotalProblems] = useState(1);
    const [executionProvider, setExecutionProvider] = useState<'PISTON' | 'JUDGE0'>('JUDGE0');
    const [inRoom, setInRoom] = useState(false);
    const [countdown, setCountdown] = useState(false);

    const { seconds: countSeconds, start: startCount } = useCountdown(3);

    useEffect(() => {
        if (!hasHydrated) return;
        if (!isAuthed) router.push('/auth');
    }, [hasHydrated, isAuthed, router]);

    // Watch for countdown trigger from socket
    useEffect(() => {
        if (roomState?.player1?.ready && roomState?.player2?.ready && !countdown) {
            setCountdown(true);
            startCount();
        }
    }, [roomState, countdown, startCount]);

    useEffect(() => {
        if (!inRoom || !roomState) return;
        if (roomState.status === 'ACTIVE') {
            router.push(`/arena/${roomState.roomCode}`);
        }
    }, [inRoom, roomState, router]);

    const handleHost = async () => {
        if (topics.length === 0) { toast.error('Select at least one topic'); return; }
        setLoading(true);
        try {
            const { data } = await api.post<{ roomCode: string }>('/api/match/create', {
                difficulty,
                topics,
                durationSecs: duration,
                totalProblems,
                executionProvider,
            });
            setInRoom(true);
            joinRoom(data.roomCode, 'player');
            toast.success(`Room ${data.roomCode} created!`);
        } catch {
            toast.error('Failed to create room');
        } finally {
            setLoading(false);
        }
    };

    const handleJoin = async () => {
        if (joinCode.length < 6) { toast.error('Enter a valid 6-character room code'); return; }
        setLoading(true);
        try {
            await api.post('/api/match/join', { roomCode: joinCode.toUpperCase() });
            setInRoom(true);
            joinRoom(joinCode.toUpperCase(), 'player');
        } catch (err: unknown) {
            toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Room not found');
        } finally {
            setLoading(false);
        }
    };

    const toggleTopic = (t: string) => {
        setTopics((arr) =>
            arr.includes(t) ? arr.filter((x) => x !== t) : arr.length < 4 ? [...arr, t] : arr,
        );
    };

    const meReady = !!roomState && (
        (user?.id === roomState.player1.userId && roomState.player1.ready) ||
        (user?.id === roomState.player2?.userId && roomState.player2?.ready)
    );

    // ── In-Room View ────────────────────────────────────────────────────────────
    if (inRoom && roomState) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center px-6 relative">
                <Navbar />
                {/* Countdown overlay */}
                <AnimatePresence>
                    {countdown && countSeconds > 0 && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 flex items-center justify-center bg-cyber-bg/90 backdrop-blur-sm"
                        >
                            <div className="text-center">
                                <div className="font-orbitron font-black text-9xl text-cyber-blue text-glow-blue animate-bounce">
                                    {countSeconds}
                                </div>
                                <div className="text-cyber-blue font-display text-2xl tracking-widest mt-4 animate-pulse">
                                    BATTLE COMMENCING
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-3xl mt-20"
                >
                    <div className="text-center mb-8">
                        <span className="text-gray-500 font-mono text-sm">Room Code</span>
                        <div className="font-orbitron text-4xl font-black text-cyber-blue text-glow-blue tracking-[0.3em] mt-1">
                            {roomState.roomCode}
                        </div>
                        <p className="text-gray-600 text-xs font-mono mt-1">Share this code with your opponent</p>
                    </div>

                    {/* Room config badges */}
                    <div className="flex flex-wrap justify-center gap-3 mb-8">
                        <DifficultyBadge difficulty={roomState.difficulty} />
                        <span className="rank-badge text-gray-400 border border-cyber-border">
                            <Clock size={10} />
                            {formatTime(roomState.durationSecs)}
                        </span>
                        <span className="rank-badge text-gray-400 border border-cyber-border">
                            {roomState.totalProblems ?? 1} Problem{(roomState.totalProblems ?? 1) > 1 ? 's' : ''}
                        </span>
                        <span className="rank-badge text-gray-400 border border-cyber-border">
                            Judge: {(roomState.executionProvider || 'PISTON')}
                        </span>
                        {roomState.topics.map((t) => (
                            <span key={t} className="rank-badge text-cyber-blue border border-cyber-blue/30">
                                {t}
                            </span>
                        ))}
                    </div>

                    {/* Players grid */}
                    <div className="grid grid-cols-2 gap-4 mb-8">
                        <PlayerSlot player={roomState.player1} playerNum={1} isMe={user?.id === roomState.player1.userId} />
                        {roomState.player2
                            ? <PlayerSlot player={roomState.player2} playerNum={2} isMe={user?.id === roomState.player2.userId} />
                            : <WaitingSlot />
                        }
                    </div>

                    {/* Ready button */}
                    <div className="flex justify-center">
                        <CyberButton
                            variant={
                                (user?.id === roomState.player1.userId && roomState.player1.ready) ||
                                    (user?.id === roomState.player2?.userId && roomState.player2?.ready)
                                    ? 'green'
                                    : 'blue'
                            }
                            size="lg"
                            onClick={() => toggleReady(roomState.roomCode)}
                            disabled={meReady || countdown}
                            className="font-orbitron"
                        >
                            <Check size={18} />
                            {(user?.id === roomState.player1.userId && roomState.player1.ready) ||
                                (user?.id === roomState.player2?.userId && roomState.player2?.ready)
                                ? 'Ready ✓'
                                : 'Ready Up'
                            }
                        </CyberButton>
                    </div>
                    <p className="text-center text-gray-600 text-xs font-mono mt-3">
                        Both players must be ready to start the countdown
                    </p>
                </motion.div>
            </div>
        );
    }

    // ── Lobby Config View ────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen pt-24 pb-16 px-6">
            <Navbar />

            <div className="max-w-2xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <h1 className="font-orbitron font-bold text-4xl text-white mb-2">
                        <span className="text-cyber-blue text-glow-blue">Battle</span> Lobby
                    </h1>
                    <p className="text-gray-500 font-display">Host a room or join with a code</p>
                </motion.div>

                {/* Tab selector */}
                <div className="flex border border-cyber-border mb-8 clip-corner">
                    <button
                        onClick={() => setTab('host')}
                        className={`flex-1 py-4 flex items-center justify-center gap-2 font-display font-semibold uppercase tracking-wider text-sm transition-all ${tab === 'host' ? 'bg-cyber-blue text-cyber-bg' : 'text-gray-500 hover:text-gray-300'
                            }`}
                    >
                        <Crown size={16} />
                        Host Match
                    </button>
                    <button
                        onClick={() => setTab('join')}
                        className={`flex-1 py-4 flex items-center justify-center gap-2 font-display font-semibold uppercase tracking-wider text-sm transition-all ${tab === 'join' ? 'bg-cyber-pink text-white' : 'text-gray-500 hover:text-gray-300'
                            }`}
                    >
                        <Hash size={16} />
                        Join Room
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    {tab === 'host' ? (
                        <motion.div
                            key="host"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0 }}
                            className="space-y-6"
                        >
                            {/* Difficulty */}
                            <CyberCard className="p-6">
                                <label className="hud-label mb-4 flex items-center gap-2">
                                    <Shield size={12} />
                                    Difficulty
                                </label>
                                <div className="flex gap-3">
                                    {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((d) => (
                                        <button
                                            key={d}
                                            onClick={() => setDifficulty(d)}
                                            className={`flex-1 py-3 font-display font-semibold uppercase text-sm clip-corner border transition-all duration-200 ${difficulty === d
                                                    ? d === 'EASY' ? 'bg-cyber-green/20 border-cyber-green text-cyber-green'
                                                        : d === 'MEDIUM' ? 'bg-yellow-500/20  border-yellow-400   text-yellow-400'
                                                            : 'bg-cyber-pink/20  border-cyber-pink  text-cyber-pink'
                                                    : 'border-cyber-border text-gray-600 hover:text-gray-300'
                                                }`}
                                        >
                                            {d}
                                        </button>
                                    ))}
                                </div>
                            </CyberCard>

                            {/* Topics */}
                            <CyberCard className="p-6">
                                <label className="hud-label mb-4 flex items-center gap-2">
                                    <Zap size={12} />
                                    DSA Topics (max 4)
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {DSA_TOPICS.map((t) => (
                                        <button
                                            key={t}
                                            onClick={() => toggleTopic(t)}
                                            className={`px-3 py-1.5 text-xs font-mono clip-corner border transition-all duration-150 ${topics.includes(t)
                                                    ? 'bg-cyber-blue/20 border-cyber-blue text-cyber-blue'
                                                    : 'border-cyber-border text-gray-600 hover:border-gray-500 hover:text-gray-300'
                                                }`}
                                        >
                                            {t}
                                        </button>
                                    ))}
                                </div>
                            </CyberCard>

                            {/* Duration */}
                            <CyberCard className="p-6">
                                <label className="hud-label mb-4 flex items-center gap-2">
                                    <Clock size={12} />
                                    Match Duration
                                </label>
                                <div className="flex gap-3">
                                    {DURATIONS.map((d) => (
                                        <button
                                            key={d.secs}
                                            onClick={() => setDuration(d.secs)}
                                            className={`flex-1 py-3 font-display font-semibold text-sm clip-corner border transition-all duration-200 ${duration === d.secs
                                                    ? 'bg-cyber-purple/20 border-cyber-purple text-cyber-purple'
                                                    : 'border-cyber-border text-gray-600 hover:text-gray-300'
                                                }`}
                                        >
                                            {d.label}
                                        </button>
                                    ))}
                                </div>
                            </CyberCard>

                            {/* Total Problems */}
                            <CyberCard className="p-6">
                                <label className="hud-label mb-4">Total Problems</label>
                                <div className="flex gap-3">
                                    {TOTAL_PROBLEM_OPTIONS.map((count) => (
                                        <button
                                            key={count}
                                            onClick={() => setTotalProblems(count)}
                                            className={`flex-1 py-3 font-display font-semibold text-sm clip-corner border transition-all duration-200 ${totalProblems === count
                                                    ? 'bg-cyber-blue/20 border-cyber-blue text-cyber-blue'
                                                    : 'border-cyber-border text-gray-600 hover:text-gray-300'
                                                }`}
                                        >
                                            {count}
                                        </button>
                                    ))}
                                </div>
                            </CyberCard>

                            {/* Judge Provider */}
                            <CyberCard className="p-6">
                                <label className="hud-label mb-4">Judge Engine</label>
                                <div className="flex gap-3">
                                    {(['PISTON', 'JUDGE0'] as const).map((provider) => (
                                        <button
                                            key={provider}
                                            onClick={() => setExecutionProvider(provider)}
                                            className={`flex-1 py-3 font-display font-semibold text-sm clip-corner border transition-all duration-200 ${executionProvider === provider
                                                    ? 'bg-cyber-purple/20 border-cyber-purple text-cyber-purple'
                                                    : 'border-cyber-border text-gray-600 hover:text-gray-300'
                                                }`}
                                        >
                                            {provider}
                                        </button>
                                    ))}
                                </div>
                            </CyberCard>

                            {user && (
                                <div className="flex items-center gap-3 p-3 cyber-card text-sm font-display">
                                    <RankBadge rank={user.rank} />
                                    <span className="text-gray-400">{user.username}</span>
                                    <span className="text-gray-600 ml-auto font-mono">{user.elo} ELO</span>
                                </div>
                            )}

                            <CyberButton
                                variant="blue"
                                size="lg"
                                loading={loading}
                                onClick={handleHost}
                                className="w-full justify-center font-orbitron"
                            >
                                <Crown size={18} />
                                Create Room
                                <ChevronRight size={16} />
                            </CyberButton>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="join"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0 }}
                            className="space-y-6"
                        >
                            <CyberCard className="p-8 text-center">
                                <Users size={48} className="text-cyber-pink mx-auto mb-6 animate-float" />
                                <h2 className="font-orbitron font-bold text-2xl text-white mb-2">
                                    Join a Room
                                </h2>
                                <p className="text-gray-500 font-display mb-8">
                                    Enter the 6-character room code from your opponent
                                </p>

                                <input
                                    type="text"
                                    value={joinCode}
                                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                                    placeholder="ABC123"
                                    maxLength={6}
                                    className="cyber-input text-center text-2xl font-orbitron tracking-[0.5em] mb-6 placeholder:tracking-[0.3em]"
                                />

                                <CyberButton
                                    variant="pink"
                                    size="lg"
                                    loading={loading}
                                    onClick={handleJoin}
                                    disabled={joinCode.length < 6}
                                    className="w-full justify-center font-orbitron"
                                >
                                    <Hash size={18} />
                                    Join Room
                                </CyberButton>
                            </CyberCard>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function PlayerSlot({ player, playerNum, isMe }: { player: RoomPlayer; playerNum: 1 | 2; isMe: boolean }) {
    const color = playerNum === 1 ? 'cyber-blue' : 'cyber-pink';
    const borderColor = playerNum === 1 ? '#00d4ff' : '#ff2d78';

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="cyber-card p-5 text-center"
            style={{ borderColor: `${borderColor}40` }}
        >
            <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl font-orbitron font-black border-2"
                style={{ borderColor, background: `${borderColor}15`, color: borderColor, boxShadow: `0 0 20px ${borderColor}30` }}
            >
                {player.username[0].toUpperCase()}
            </div>
            <div className={`font-display font-bold text-${color} text-lg mb-1`}>{player.username}</div>
            {isMe && <div className="text-xs text-gray-600 font-mono mb-2">(You)</div>}
            <div
                className={`flex items-center justify-center gap-1.5 text-xs font-semibold uppercase transition-all ${player.ready ? 'text-cyber-green' : 'text-gray-600'
                    }`}
            >
                <span className={`w-2 h-2 rounded-full ${player.ready ? 'bg-cyber-green animate-pulse' : 'bg-gray-700'}`} />
                {player.ready ? 'Ready' : 'Not Ready'}
            </div>
        </motion.div>
    );
}

function WaitingSlot() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="cyber-card p-5 text-center border-dashed"
        >
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-cyber-border flex items-center justify-center mx-auto mb-3">
                <Users size={24} className="text-gray-700 animate-pulse" />
            </div>
            <div className="font-display text-gray-600 text-lg mb-1">Waiting...</div>
            <div className="text-xs text-gray-700 font-mono">Opponent joining</div>
        </motion.div>
    );
}
