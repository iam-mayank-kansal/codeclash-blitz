import { Router, Request, Response } from 'express';
import { prisma } from '../services/prisma';

export const rankingRouter = Router();

// GET /api/ranking/global — Top 100 players
rankingRouter.get('/global', async (_req: Request, res: Response) => {
  const rankings = await prisma.user.findMany({
    select: { id: true, username: true, avatar: true, elo: true, wins: true, losses: true, rank: true, winStreak: true },
    orderBy: { elo: 'desc' },
    take: 100,
  });
  res.json({ rankings: rankings.map((u, i) => ({ ...u, position: i + 1 })) });
});

// GET /api/ranking/user/:userId — User's rank position
rankingRouter.get('/user/:userId', async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.userId },
    select: { id: true, username: true, elo: true, rank: true, wins: true, losses: true, winStreak: true, maxWinStreak: true },
  });
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }

  // Count players above this user
  const position = await prisma.user.count({ where: { elo: { gt: user.elo } } }) + 1;
  res.json({ user, position });
});
