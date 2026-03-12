'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '@/lib/socket';
import { useMatchStore } from '@/lib/stores/matchStore';
import { useAuthStore } from '@/lib/stores/authStore';
import type { RoomState, MatchEndPayload, AIComment } from '@/types';
import toast from 'react-hot-toast';

export function useSocket(roomCode?: string) {
  const { token } = useAuthStore();
  const { user }  = useAuthStore();
  const router    = useRouter();
  const {
    setRoomState, setReadyState, updateRoomPlayer2,
    setMatchStarted, setMatchEnd, setProgress,
    setJudging, setTestResults, triggerShake,
    addAIComment,
    setProblem,
  } = useMatchStore();

  useEffect(() => {
    if (!token) return;
    const socket = getSocket(token);

    const handleConnect = () => {
      if (roomCode) {
        socket.emit('room:join', { roomCode: roomCode.toUpperCase(), role: 'player' });
      }
    };
    socket.on('connect', handleConnect);

    // ── Room events ─────────────────────────────────────────────────────────
    socket.on('room:state', ({ room }: { room: RoomState }) => {
      setRoomState(room);
    });

    socket.on('room:player_joined', ({ player }: { player: RoomState['player2'] }) => {
      updateRoomPlayer2(player);
      toast.success(`${player?.username} joined the room!`);
    });

    socket.on('room:ready_state', ({ player1Ready, player2Ready }: { player1Ready: boolean; player2Ready: boolean }) => {
      setReadyState(player1Ready, player2Ready);
    });

    socket.on('room:countdown_start', ({ seconds }: { seconds: number }) => {
      toast('Both players ready!', { icon: '⚡', duration: seconds * 1000 });
    });

    // ── Match events ──────────────────────────────────────────────────────────
    socket.on('match:start', ({ startedAt, durationSecs, problem }: { startedAt: number; durationSecs: number; problem: unknown }) => {
      setMatchStarted(startedAt);
      if (roomCode) {
        router.push(`/arena/${roomCode}`);
      }
      void problem; void durationSecs;
    });

    socket.on('match:next_problem', ({ current, total }: { current: number; total: number }) => {
      setProblem(null);
      toast(`Problem ${current}/${total}`, { icon: '📘' });
    });

    socket.on('match:judging_start', () => {
      setJudging(true);
      setTestResults([]);
    });

    socket.on('match:submission_result', ({ results, passed, total }: { results: Parameters<typeof setTestResults>[0]; passed: number; total: number }) => {
      setJudging(false);
      setTestResults(results);
      if (passed < total) {
        triggerShake();
        toast.error(`${passed}/${total} tests passed`, { icon: '💥' });
      } else {
        toast.success('All tests passed! You win!', { icon: '🏆' });
      }
    });

    socket.on('match:progress_update', (progress: Parameters<typeof setProgress>[0]) => {
      if (user) setProgress(progress, user.id);
    });

    socket.on('match:end', (payload: MatchEndPayload) => {
      setMatchEnd(payload);
      router.push(`/results/${payload.matchId}`);
    });

    socket.on('match:ai_comment', (comment: AIComment) => {
      addAIComment(comment);
    });

    socket.on('error', ({ message }: { message: string }) => {
      toast.error(message);
    });

    return () => {
      socket.off('room:state');
      socket.off('connect', handleConnect);
      socket.off('room:player_joined');
      socket.off('room:ready_state');
      socket.off('room:countdown_start');
      socket.off('match:start');
      socket.off('match:next_problem');
      socket.off('match:judging_start');
      socket.off('match:submission_result');
      socket.off('match:progress_update');
      socket.off('match:end');
      socket.off('match:ai_comment');
      socket.off('error');
    };
  }, [token, roomCode, user, router, setRoomState, updateRoomPlayer2, setReadyState,
      setMatchStarted, setMatchEnd, setProgress, setJudging, setTestResults,
      triggerShake, addAIComment, setProblem]);

  const joinRoom = useCallback((code: string, role: 'player' | 'spectator' = 'player') => {
    if (!token) return;
    const socket = getSocket(token);
    socket.emit('room:join', { roomCode: code.toUpperCase(), role });
  }, [token]);

  const toggleReady = useCallback((code: string) => {
    if (!token) return;
    const socket = getSocket(token);
    socket.emit('room:ready_toggle', { roomCode: code.toUpperCase() });
  }, [token]);

  const submitCode = useCallback((payload: {
    roomCode: string; code: string; language: string;
    timeComplexity: string; spaceComplexity: string; problemIndex?: number;
  }) => {
    if (!token) return;
    const socket = getSocket(token);
    socket.emit('match:submit', payload);
  }, [token]);

  const sendCodeUpdate = useCallback((payload: {
    roomCode: string; linesOfCode: number; hasError: boolean; language: string;
  }) => {
    if (!token) return;
    const socket = getSocket(token);
    socket.emit('match:code_update', payload);
  }, [token]);

  return { joinRoom, toggleReady, submitCode, sendCodeUpdate };
}
