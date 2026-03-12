import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../services/prisma';
import { requireAuth } from '../middleware/auth';

export const userRouter = Router();

const UpdateProfileSchema = z.object({
  avatar: z.string().url().optional(),
  bio:    z.string().max(200).optional(),
});

// GET /api/user/:username — Public profile
userRouter.get('/:username', async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { username: req.params.username },
    select: {
      id: true, username: true, avatar: true, bio: true,
      elo: true, rank: true, totalMatches: true, wins: true,
      losses: true, winStreak: true, maxWinStreak: true, createdAt: true,
    },
  });
  if (!user) { res.status(404).json({ error: 'User not found' }); return; }
  res.json({ user });
});

// PATCH /api/user/profile — Update own profile
userRouter.patch('/profile', requireAuth, async (req: Request, res: Response) => {
  const parsed = UpdateProfileSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Validation failed' }); return; }

  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data:  parsed.data,
    select: { id: true, username: true, avatar: true, bio: true },
  });
  res.json({ user });
});
