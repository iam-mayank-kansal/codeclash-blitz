import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../services/prisma';
import { requireAuth } from '../middleware/auth';
import { setRoomState, getRoomState } from '../services/redis';

export const matchRouter = Router();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

const CreateMatchSchema = z.object({
  difficulty:  z.enum(['EASY', 'MEDIUM', 'HARD']),
  topics:      z.array(z.string()).min(1).max(5),
  durationSecs: z.number().min(60).max(3600),
  totalProblems: z.number().int().min(1).max(10).optional().default(1),
  executionProvider: z.enum(['PISTON', 'JUDGE0']).optional().default('JUDGE0'),
});

// POST /api/match/create  — Host a new room
matchRouter.post('/create', requireAuth, async (req: Request, res: Response) => {
  const parsed = CreateMatchSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Validation failed', issues: parsed.error.issues }); return; }

  const { difficulty, topics, durationSecs, totalProblems, executionProvider } = parsed.data;

  // Pick a problem from DB matching criteria
  let problems = await prisma.problem.findMany({ where: { difficulty, topics: { hasSome: topics } } });
  if (problems.length === 0) {
    problems = await prisma.problem.findMany({ where: { difficulty } });
  }
  if (problems.length === 0) {
    problems = await prisma.problem.findMany();
  }
  const shuffledProblems = [...problems].sort(() => Math.random() - 0.5);
  const selectedProblems = shuffledProblems.slice(0, totalProblems);
  const problem = selectedProblems[0] ?? null;

  let code = generateRoomCode();
  // Ensure uniqueness
  let existing = await prisma.match.findUnique({ where: { roomCode: code } });
  while (existing?.status === 'WAITING' || existing?.status === 'READY' || existing?.status === 'ACTIVE') {
    code = generateRoomCode();
    existing = await prisma.match.findUnique({ where: { roomCode: code } });
  }

  const match = await prisma.match.create({
    data: {
      roomCode:     code,
      player1Id:    req.user!.userId,
      difficulty,
      topics,
      durationSecs,
      problemId:    problem?.id,
      problemTitle: problem?.title,
      problemSlug:  problem?.slug,
      status:       'WAITING',
    },
  });

  // Cache room state in Redis
  await setRoomState(code, {
    matchId:      match.id,
    roomCode:     code,
    hostId:       req.user!.userId,
    player1:      { userId: req.user!.userId, username: req.user!.username, ready: false },
    player2:      null,
    difficulty,
    topics,
    durationSecs,
    totalProblems: selectedProblems.length || 1,
    executionProvider,
    problemIds: selectedProblems.map((p) => p.id),
    solvedProblemIndexes: [],
    currentProblemIndex: 0,
    player1PowerUpUsed: false,
    player2PowerUpUsed: false,
    problemId:    problem?.id ?? null,
    status:       'WAITING',
    spectators:   [],
  });

  res.status(201).json({ match, roomCode: code });
});

// POST /api/match/join  — Join via room code
matchRouter.post('/join', requireAuth, async (req: Request, res: Response) => {
  const { roomCode } = req.body;
  if (!roomCode || typeof roomCode !== 'string') { res.status(400).json({ error: 'roomCode required' }); return; }

  const room = await getRoomState(roomCode.toUpperCase());
  if (!room) { res.status(404).json({ error: 'Room not found or expired' }); return; }
  if (room.status !== 'WAITING') { res.status(409).json({ error: 'Room is not open for joining' }); return; }
  if (room.player2) { res.status(409).json({ error: 'Room is full' }); return; }
  if ((room.player1 as { userId: string }).userId === req.user!.userId) {
    res.status(409).json({ error: 'Cannot join your own room' });
    return;
  }

  res.json({ room });
});

// GET /api/match/:id — Get match details
matchRouter.get('/:id', requireAuth, async (req: Request, res: Response) => {
  const match = await prisma.match.findUnique({
    where: { id: req.params.id },
    include: {
      player1: { select: { id: true, username: true, elo: true, rank: true, avatar: true } },
      player2: { select: { id: true, username: true, elo: true, rank: true, avatar: true } },
    },
  });
  if (!match) { res.status(404).json({ error: 'Match not found' }); return; }
  res.json({ match });
});

// GET /api/match/history/:userId — Match history
matchRouter.get('/history/:userId', requireAuth, async (req: Request, res: Response) => {
  const matches = await prisma.match.findMany({
    where: {
      OR: [{ player1Id: req.params.userId }, { player2Id: req.params.userId }],
      status: 'COMPLETED',
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  res.json({ matches });
});
