import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { prisma } from '../services/prisma';
import { getRoomState, setRoomState, deleteRoomState } from '../services/redis';
import { runAgainstTestCases } from '../services/codeExecution';
import { calculateClashScore, updateElo, getRankTier, ComplexityClass } from '../services/scoring';

interface AuthSocket extends Socket {
  userId?:   string;
  username?: string;
}

// ── Auth Middleware ────────────────────────────────────────────────────────────
function authenticateSocket(socket: AuthSocket, next: (err?: Error) => void) {
  const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
  if (!token) { next(new Error('AUTH_REQUIRED')); return; }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; username: string };
    socket.userId   = payload.userId;
    socket.username = payload.username;
    next();
  } catch {
    next(new Error('INVALID_TOKEN'));
  }
}

// ── Active match timers (in-memory) ──────────────────────────────────────────
const matchTimers = new Map<string, NodeJS.Timeout>();

export function registerSocketHandlers(io: Server) {
  io.use(authenticateSocket);

  io.on('connection', (rawSocket) => {
    const socket = rawSocket as AuthSocket;
    console.log(`[WS] ${socket.username} connected (${socket.id})`);

    // ── Lobby Events ───────────────────────────────────────────────────────────

    // Join a room (both host after create and joiner via code)
    socket.on('room:join', async ({ roomCode, role }: { roomCode: string; role: 'player' | 'spectator' }) => {
      const code = roomCode.toUpperCase();
      const room = await getRoomState(code);

      if (!room) { socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found or expired' }); return; }

      socket.join(`room:${code}`);

      if (role === 'spectator') {
        const spectators: unknown[] = Array.isArray(room.spectators) ? room.spectators as unknown[] : [];
        const alreadyIn = spectators.some((s: unknown) => (s as { userId: string }).userId === socket.userId);
        if (!alreadyIn) {
          spectators.push({ userId: socket.userId, username: socket.username });
          await setRoomState(code, { ...room, spectators });
        }
        io.to(`room:${code}`).emit('room:spectators_updated', { spectators });
        socket.emit('room:joined', { room, role: 'spectator' });
        return;
      }

      // Player joining (player2 slot)
      if ((room.player2 as { userId: string } | null)?.userId !== socket.userId &&
          (room.player1 as { userId: string }).userId !== socket.userId) {
        if (room.player2) { socket.emit('error', { code: 'ROOM_FULL', message: 'Room is full' }); return; }

        const updatedRoom = {
          ...room,
          player2: { userId: socket.userId, username: socket.username, ready: false },
          status:  'READY_CHECK',
        };
        await setRoomState(code, updatedRoom);
        await prisma.match.update({
          where: { id: room.matchId as string },
          data: {
            player2Id: socket.userId,
            status: 'READY',
          },
        });
        io.to(`room:${code}`).emit('room:player_joined', { player: updatedRoom.player2 });
        io.to(`room:${code}`).emit('room:state', { room: updatedRoom });
      } else {
        socket.emit('room:state', { room });
      }
    });

    // Toggle ready state
    socket.on('room:ready_toggle', async ({ roomCode }: { roomCode: string }) => {
      const code = roomCode.toUpperCase();
      const room = await getRoomState(code);
      console.log(`[READY_TOGGLE] Received from ${socket.username} for room ${code}`);
      if (!room) return;
      if (room.status === 'ACTIVE' || room.status === 'COMPLETED') return;
      if (room.countdownStarted) {
        const startedAt = Number(room.countdownStartedAt || 0);
        if (startedAt > 0 && Date.now() - startedAt < 8000) return;
      }

      const p1 = room.player1 as { userId: string; username: string; ready: boolean };
      const p2 = room.player2 as { userId: string; username: string; ready: boolean } | null;

      let updated = { ...room };
      if (p1.userId === socket.userId) {
        updated = { ...updated, player1: { ...p1, ready: true } };
      } else if (p2 && p2.userId === socket.userId) {
        updated = { ...updated, player2: { ...p2, ready: true } };
      }

      await setRoomState(code, updated);
      io.to(`room:${code}`).emit('room:ready_state', {
        player1Ready: (updated.player1 as { ready: boolean }).ready,
        player2Ready: (updated.player2 as { ready: boolean } | null)?.ready ?? false,
      });

      // Both ready → start countdown
      const newP1 = updated.player1 as { ready: boolean };
      const newP2 = updated.player2 as { ready: boolean } | null;
      if (newP1.ready && newP2?.ready) {
        await setRoomState(code, { ...updated, countdownStarted: true, countdownStartedAt: Date.now() });
        io.to(`room:${code}`).emit('room:countdown_start', { seconds: 3 });
        setTimeout(() => startMatch(io, code), 3000);
      }
    });

    // ── Match Events ────────────────────────────────────────────────────────────

    // Submit code for judging
    socket.on('match:submit', async ({
      roomCode, code, language, timeComplexity, spaceComplexity, problemIndex,
    }: {
      roomCode: string;
      code: string;
      language: string;
      timeComplexity: ComplexityClass;
      spaceComplexity: ComplexityClass;
      problemIndex?: number;
    }) => {
      const roomCodeUpper = roomCode.toUpperCase();
      const room = await getRoomState(roomCodeUpper);
      if (!room || room.status !== 'ACTIVE') { socket.emit('error', { code: 'MATCH_NOT_ACTIVE' }); return; }

      const matchId = room.matchId as string;

      // Notify opponent of submission attempt
      socket.to(`room:${roomCodeUpper}`).emit('match:opponent_submitting', { userId: socket.userId });
      socket.emit('match:judging_start', {});

      // Resolve selected problem index (supports arena switching)
      const problemIds = Array.isArray(room.problemIds)
        ? room.problemIds.filter((id): id is string => typeof id === 'string')
        : [];
      const fallbackIndex = Number(room.currentProblemIndex || 0);
      const requestedIndex = typeof problemIndex === 'number' ? Math.trunc(problemIndex) : fallbackIndex;
      const boundedIndex = Number.isFinite(requestedIndex)
        ? Math.max(0, Math.min(requestedIndex, Math.max(problemIds.length - 1, 0)))
        : fallbackIndex;

      const selectedProblemId = problemIds[boundedIndex] || (room.problemId as string | null);
      if (!selectedProblemId) { socket.emit('error', { code: 'NO_PROBLEM' }); return; }

      // Fetch hidden test cases
      const problem = await prisma.problem.findUnique({ where: { id: selectedProblemId } });
      if (!problem) { socket.emit('error', { code: 'PROBLEM_NOT_FOUND' }); return; }

      const testCases = problem.testCases as Array<{ input: string; expectedOutput: string }>;
      const executionProvider = String(room.executionProvider || 'JUDGE0').toUpperCase() === 'JUDGE0'
        ? 'judge0'
        : 'piston';

      // Run against all test cases
      const { results, passed, total } = await runAgainstTestCases(
        code, language, testCases, problem.timeLimitMs, executionProvider,
      );

      // Determine who is submitting
      const isPlayer1 = (room.player1 as { userId: string }).userId === socket.userId;
      const playerKey = isPlayer1 ? 'player1' : 'player2';

      // Track submission attempts (stored in Redis)
      const attempts = ((room[`${playerKey}Attempts`] as number) || 0) + 1;
      const updatedRoom: Record<string, unknown> = {
        ...room,
        [`${playerKey}Attempts`]:    attempts,
        [`${playerKey}TestsPassed`]: passed,
        [`${playerKey}TotalTests`]:  total,
      };

      socket.emit('match:submission_result', { results, passed, total });
      io.to(`room:${roomCodeUpper}`).emit('match:progress_update', {
        userId:      socket.userId,
        testsPassed: passed,
        totalTests:  total,
        isPlayer1,
      });

      await setRoomState(roomCodeUpper, updatedRoom);

      // All tests passed
      if (passed === total) {
        const solvedProblemIndexes = Array.isArray(room.solvedProblemIndexes)
          ? room.solvedProblemIndexes.filter((idx): idx is number => typeof idx === 'number' && Number.isInteger(idx))
          : [];
        const solvedSet = new Set<number>(solvedProblemIndexes);
        solvedSet.add(boundedIndex);
        const newSolvedCount = solvedSet.size;
        const totalProblems = problemIds.length || 1;

        console.log(`[PROBLEM_SOLVED] user=${socket.userId} problem=${boundedIndex} solvedCount=${newSolvedCount}/${totalProblems}`);

        if (problemIds.length > 0 && solvedSet.size < problemIds.length) {
          const nextProblemIndex = problemIds.findIndex((_, idx) => !solvedSet.has(idx));
          const safeNextIndex = nextProblemIndex >= 0 ? nextProblemIndex : boundedIndex;
          const nextProblemId = problemIds[safeNextIndex];
          const nextProblem = await prisma.problem.findUnique({ where: { id: nextProblemId } });

          const nextRoom: Record<string, unknown> = {
            ...updatedRoom,
            currentProblemIndex: safeNextIndex,
            problemId: nextProblemId,
            solvedProblemIndexes: Array.from(solvedSet).sort((a, b) => a - b),
            player1TestsPassed: 0,
            player1TotalTests: 0,
            player2TestsPassed: 0,
            player2TotalTests: 0,
          };

          await prisma.match.update({
            where: { id: matchId },
            data: {
              problemId: nextProblem?.id,
              problemTitle: nextProblem?.title,
              problemSlug: nextProblem?.slug,
            },
          });

          await setRoomState(roomCodeUpper, nextRoom);
          io.to(`room:${roomCodeUpper}`).emit('room:state', { room: nextRoom });
          io.to(`room:${roomCodeUpper}`).emit('match:next_problem', {
            current: safeNextIndex + 1,
            total: problemIds.length,
          });
          console.log(`[NEXT_PROBLEM] moving to problem ${safeNextIndex + 1}/${problemIds.length}`);
          return;
        }

        // !! CRITICAL: ALL PROBLEMS SOLVED BUT MATCH CONTINUES UNTIL TIMER EXPIRES !!
        const completedRoom: Record<string, unknown> = {
          ...updatedRoom,
          solvedProblemIndexes: Array.from(solvedSet).sort((a, b) => a - b),
        };
        console.log(`[ALL_PROBLEMS_SOLVED] Match continues - waiting for timer to expire. Setting status remains ACTIVE`);
        await setRoomState(roomCodeUpper, completedRoom);
        io.to(`room:${roomCodeUpper}`).emit('room:state', { room: completedRoom });
        // !! DO NOT EMIT match:end - that only happens when timer expires !!
        return;
      }
    });

    // Power-up use
    socket.on('match:use_powerup', async ({ roomCode, powerUpType }: { roomCode: string; powerUpType: string }) => {
      void roomCode;
      void powerUpType;
      socket.emit('error', { code: 'POWERUP_DISABLED', message: 'Power-ups are temporarily disabled' });
    });

    // AI Commentator feed (client sends code state, server echoes commentary)
    socket.on('match:code_update', async ({ roomCode, linesOfCode, hasError, language }: {
      roomCode: string; linesOfCode: number; hasError: boolean; language: string;
    }) => {
      const rCode = roomCode.toUpperCase();
      const comment = generateAIComment({ username: socket.username!, linesOfCode, hasError, language });
      io.to(`room:${rCode}`).emit('match:ai_comment', { comment, timestamp: Date.now(), userId: socket.userId });
    });

    // ── Disconnect ──────────────────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      console.log(`[WS] ${socket.username} disconnected (${socket.id})`);
      // TODO: grace period before marking abandoned
    });
  });
}

// ── Helper: Start Match ────────────────────────────────────────────────────────
async function startMatch(io: Server, roomCode: string) {
  try {
    const room = await getRoomState(roomCode);
    if (!room) return;
    if (room.status === 'ACTIVE' || room.status === 'COMPLETED') return;

    const durationSecs = Math.max(60, Number(room.durationSecs) || 1200);
    const durationMs = durationSecs * 1000;
    
    const updatedRoom = { ...room, status: 'ACTIVE', countdownStarted: false, countdownStartedAt: null, startedAt: Date.now() };
    await setRoomState(roomCode, updatedRoom);

    await prisma.match.update({
      where: { id: room.matchId as string },
      data:  { status: 'ACTIVE', startedAt: new Date() },
    });

    io.to(`room:${roomCode}`).emit('room:state', { room: updatedRoom });
    io.to(`room:${roomCode}`).emit('match:start', {
      problem:     room.problemId,
      durationSecs: durationSecs,
      startedAt:   updatedRoom.startedAt,
    });

    console.log(`[MATCH_START] room=${roomCode} duration=${durationSecs}s`);
    
    // CRITICAL: Timer must only be cleared explicitly by endMatch()
    const timer = setTimeout(
      () => {
        console.log(`[MATCH_TIMER_EXPIRED] room=${roomCode} - ending match after ${durationSecs}s`);
        endMatch(io, roomCode, null, durationMs, null);
      },
      durationMs,
    );
    matchTimers.set(roomCode, timer);
  } catch (error) {
    console.error(`[MATCH_START_ERROR] room=${roomCode}`, error);
    const room = await getRoomState(roomCode);
    if (room && room.status !== 'ACTIVE' && room.status !== 'COMPLETED') {
      await setRoomState(roomCode, { ...room, countdownStarted: false, countdownStartedAt: null });
    }
  }
}

// ── Helper: End Match ─────────────────────────────────────────────────────────
async function endMatch(
  io: Server,
  roomCode: string,
  winnerId: string | null,
  submissionTimeMs: number,
  complexityData: { timeComplexity: ComplexityClass; spaceComplexity: ComplexityClass } | null,
) {
  console.log(`[END_MATCH_CALLED] room=${roomCode} winnerId=${winnerId}`);
  
  const timer = matchTimers.get(roomCode);
  if (timer) { clearTimeout(timer); matchTimers.delete(roomCode); }

  const room = await getRoomState(roomCode);
  if (!room) {
    console.log(`[END_MATCH_SKIPPED] room=${roomCode} - room not found in Redis`);
    return;
  }
  
  if (room.status === 'COMPLETED') {
    console.log(`[END_MATCH_SKIPPED] room=${roomCode} - already COMPLETED`);
    return;
  }

  // CRITICAL: Only allow timer to end match, no manual endings
  if (winnerId !== null) {
    console.warn(`[END_MATCH_REJECTED] room=${roomCode} - attempted manual end with winnerId=${winnerId}, ignoring`);
    return;
  }

  console.log(`[END_MATCH_PROCESSING] room=${roomCode} - marking as COMPLETED and calculating scores`);
  await setRoomState(roomCode, { ...room, status: 'COMPLETED' });

  const matchId = room.matchId as string;
  const p1 = room.player1 as { userId: string };
  const p2 = room.player2 as { userId: string } | null;

  const p1TestsPassed = (room.player1TestsPassed as number) || 0;
  const p2TestsPassed = (room.player2TestsPassed as number) || 0;
  const p1Total       = (room.player1TotalTests  as number) || 0;
  const p2Total       = (room.player2TotalTests  as number) || 0;
  const p1Attempts    = (room.player1Attempts    as number) || 0;
  const p2Attempts    = (room.player2Attempts    as number) || 0;
  const matchDurMs    = (room.durationSecs       as number) * 1000;

  const p1Score = calculateClashScore({
    testsPassed:       p1TestsPassed,
    totalTests:        p1Total || 5,
    submissionTimeMs:  matchDurMs,
    matchDurationMs:   matchDurMs,
    failedSubmissions: Math.max(0, p1Attempts - 1),
    timeComplexity:    complexityData?.timeComplexity ?? 'unknown',
    spaceComplexity:   complexityData?.spaceComplexity ?? 'unknown',
  });

  const p2Score = p2 ? calculateClashScore({
    testsPassed:       p2TestsPassed,
    totalTests:        p2Total || 5,
    submissionTimeMs:  matchDurMs,
    matchDurationMs:   matchDurMs,
    failedSubmissions: Math.max(0, p2Attempts - 1),
    timeComplexity:    'unknown',
    spaceComplexity:   'unknown',
  }) : null;

  const resolvedWinnerId = winnerId ?? (
    p1Score.total > (p2Score?.total ?? 0) ? p1.userId :
    (p2Score?.total ?? 0) > p1Score.total ? p2?.userId ?? null : null
  );

  console.log(`[MATCH_SCORES] room=${roomCode} p1=${p1Score.total}pts p2=${p2Score?.total}pts winner=${resolvedWinnerId}`);

  // Elo update
  if (resolvedWinnerId && p2) {
    const winner = await prisma.user.findUnique({ where: { id: resolvedWinnerId } });
    const loserId = resolvedWinnerId === p1.userId ? p2.userId : p1.userId;
    const loser   = await prisma.user.findUnique({ where: { id: loserId } });

    if (winner && loser) {
      const { newWinnerElo, newLoserElo } = updateElo(winner.elo, loser.elo);
      await Promise.all([
        prisma.user.update({ where: { id: winner.id }, data: { elo: newWinnerElo, wins: { increment: 1 }, totalMatches: { increment: 1 }, rank: getRankTier(newWinnerElo), winStreak: { increment: 1 } } }),
        prisma.user.update({ where: { id: loser.id  }, data: { elo: newLoserElo,  losses: { increment: 1 }, totalMatches: { increment: 1 }, rank: getRankTier(newLoserElo), winStreak: 0 } }),
      ]);
    }
  }

  // Persist match result
  await prisma.match.update({
    where: { id: matchId },
    data: {
      status:              'COMPLETED',
      winnerId:            resolvedWinnerId,
      endedAt:             new Date(),
      player1ClashScore:   p1Score.total,
      player2ClashScore:   p2Score?.total,
      player1TestsPassed:  p1TestsPassed,
      player2TestsPassed:  p2TestsPassed,
      player1TotalTests:   p1Total || 5,
      player2TotalTests:   p2Total || 5,
    },
  });

  console.log(`[MATCH_COMPLETED] room=${roomCode} - emitting match:end event`);
  io.to(`room:${roomCode}`).emit('match:end', {
    winnerId: resolvedWinnerId,
    matchId,
    scores: {
      player1: p1Score,
      player2: p2Score,
    },
  });

  // Cleanup Redis room after 5 min
  setTimeout(() => deleteRoomState(roomCode), 5 * 60 * 1000);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function randPowerUp(): string {
  const powers = ['FREEZE_5S', 'HIDE_SYNTAX', 'EXTRA_TIME_30S', 'BLUR_EDITOR'];
  return powers[Math.floor(Math.random() * powers.length)];
}

function generateAIComment({ username, linesOfCode, hasError, language }: {
  username: string; linesOfCode: number; hasError: boolean; language: string;
}): string {
  if (hasError) {
    const errorComments = [
      `🔥 ${username} is wrestling with a syntax beast in ${language}!`,
      `⚡ Uh-oh! ${username} just hit a compilation wall! Can they recover?`,
      `💀 ${username}'s code just exploded — the crowd gasps!`,
      `🚨 Error detected in ${username}'s solution! Pressure rising!`,
    ];
    return errorComments[Math.floor(Math.random() * errorComments.length)];
  }
  if (linesOfCode < 5) {
    return `🧠 ${username} is thinking deeply... only ${linesOfCode} lines so far.`;
  }
  if (linesOfCode > 30) {
    return `📜 ${username} going verbose with ${linesOfCode} lines! Bold strategy!`;
  }
  const goodComments = [
    `✅ ${username} is cooking something elegant in ${language}!`,
    `⚡ ${username} is typing at lightning speed — ${linesOfCode} lines in!`,
    `🎯 ${username} looks confident with ${linesOfCode} lines committed!`,
  ];
  return goodComments[Math.floor(Math.random() * goodComments.length)];
}
